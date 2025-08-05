import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { ProjectAnalyzer, ProjectInfo } from './ProjectAnalyzer';
import { TaskConfigGenerator } from './TaskConfigGenerator';
import { AssetGenerator } from './AssetGenerator';
import { VideoGenerator } from './VideoGenerator';
import { AudioGenerator } from './AudioGenerator';
import { VoiceGenerator, VoiceGenerationRequest } from './VoiceGenerator';

export interface GameWorkflowRequest {
    gameType?: string;
    taskType?: string;
    difficulty?: string;
    description: string;
    assetRequirements?: {
        type: string;
        style: string;
        count: number;
    };
    videoRequirements?: {
        types: string[];
        duration: number;
    };
    audioRequirements?: {
        types: string[];
        duration: number;
    };
    voiceRequirements?: {
        characters: Array<{
            characterId: string;
            characterName: string;
            dialogues: Array<{
                text: string;
                emotion?: string;
                context?: string;
            }>;
            voiceProfile?: {
                gender: 'male' | 'female' | 'neutral';
                age: 'child' | 'young' | 'adult' | 'elderly';
                personality: string;
                accent?: string;
            };
        }>;
    };
    targetAudience?: string;
    platform?: string;
}

export interface GameAnalysisResult {
    gameType: string;
    gameEngine?: string;
    gameEngineVersion?: string;
    targetPlatform: string;
    projectStructure: any;
    recommendations: string[];
    summary?: string;
}

export interface WorkflowResult {
    analysis: GameAnalysisResult;
    taskConfigs: any[];
    generatedAssets: string[];
    generatedVideos: string[];
    generatedAudios: string[];
    generatedVoices: string[];
    success: boolean;
    message: string;
}

export class WorkflowOrchestrator {
    private projectAnalyzer: ProjectAnalyzer;
    private taskConfigGenerator: TaskConfigGenerator;
    private assetGenerator: AssetGenerator;
    private videoGenerator: VideoGenerator;
    private audioGenerator: AudioGenerator;
    private voiceGenerator: VoiceGenerator;

    constructor() {
        this.projectAnalyzer = new ProjectAnalyzer();
        this.taskConfigGenerator = new TaskConfigGenerator();
        this.assetGenerator = new AssetGenerator();
        this.videoGenerator = new VideoGenerator();
        this.audioGenerator = new AudioGenerator();
        this.voiceGenerator = new VoiceGenerator();
    }

    async executeCompleteWorkflow(request: GameWorkflowRequest): Promise<WorkflowResult> {
        const result: WorkflowResult = {
            analysis: {
                gameType: 'unknown',
                targetPlatform: 'unknown',
                projectStructure: null,
                recommendations: []
            },
            taskConfigs: [],
            generatedAssets: [],
            generatedVideos: [],
            generatedAudios: [],
            generatedVoices: [],
            success: false,
            message: ''
        };

        try {
            // Step 1: Analyze current workspace
            vscode.window.showInformationMessage('🔍 Analyzing workspace...');
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders || workspaceFolders.length === 0) {
                throw new Error('Workspace folder not found');
            }

            const workspacePath = workspaceFolders[0].uri.fsPath;
            const projectInfo = await this.projectAnalyzer.analyzeProject(workspacePath);
            
            // Step 2: Determine game type and platform
            const gameAnalysis = await this.analyzeGameProject(projectInfo, request);
            result.analysis = gameAnalysis;

            vscode.window.showInformationMessage(`🎮 Detected game type: ${gameAnalysis.gameType}`);

            // Step 3: Generate batch directory
            const batchDir = this.generateBatchDirectory();
            console.log(`Creating batch directory: ${batchDir}`);

            // Step 4: Generate task configurations
            vscode.window.showInformationMessage('⚙️ Generating task configurations...');
            const taskConfigs = await this.generateTaskConfigurations(request, gameAnalysis, batchDir);
            result.taskConfigs = taskConfigs;

            // Step 5: Generate game assets if requested
            let imagePathOrUrl: string | undefined;
            if (request.assetRequirements) {
                vscode.window.showInformationMessage('🎨 Generating game assets...');
                const assets = await this.generateGameAssets(request.assetRequirements, gameAnalysis, batchDir);
                result.generatedAssets = assets;
                imagePathOrUrl = assets[0];
            }

            // Step 6: Generate videos if requested
            if (request.videoRequirements) {
                vscode.window.showInformationMessage('🎬 Generating game videos...');
                const videos = await this.generateGameVideos(request.videoRequirements, gameAnalysis, batchDir, imagePathOrUrl);
                result.generatedVideos = videos;
            }

            // Step 7: Generate audio if requested
            if (request.audioRequirements) {
                vscode.window.showInformationMessage('🎵  Generating game audio...');
                const audios = await this.generateGameAudios(request.audioRequirements, gameAnalysis, batchDir);
                result.generatedAudios = audios;
            }

            // Step 8: Generate character voices if requested
            if (request.voiceRequirements) {
                vscode.window.showInformationMessage('🗣️ Generating character voices...');
                const voices = await this.generateCharacterVoices(request.voiceRequirements, gameAnalysis, batchDir);
                result.generatedVoices = voices;
            }

            result.success = true;
            result.message = `Successfully completed ${gameAnalysis.gameType} game development workflow`;
            
            vscode.window.showInformationMessage(`✅ ${result.message}`);

            // Step 9: Generate comprehensive markdown report
            vscode.window.showInformationMessage('📝 Generating workflow report...');
            await this.generateWorkflowReport(batchDir, result, request);

            // Create batch summary
            await this.createBatchSummary(batchDir, result);

        } catch (error) {
            result.success = false;
            result.message = `Workflow failed: ${error instanceof Error ? error.message : String(error)}`;
            vscode.window.showErrorMessage(result.message);
        }

        return result;
    }

    private async analyzeGameProject(projectInfo: ProjectInfo, request: GameWorkflowRequest): Promise<GameAnalysisResult> {
        const analysis: GameAnalysisResult = {
            gameType: 'unknown',
            targetPlatform: 'unknown',
            projectStructure: projectInfo,
            recommendations: []
        };
        const { aiAnalysis } = projectInfo;
        if (aiAnalysis ) {
            analysis.gameType = aiAnalysis.gameType;
            analysis.gameEngine = aiAnalysis.engine || 'unknown';
            analysis.gameEngineVersion = aiAnalysis.engineVersion || 'unknown';
            analysis.summary = aiAnalysis.projectSummary || 'No summary available';
        }
        
        // Detect platform
        if (projectInfo.dependencies.includes('electron')) {
            analysis.targetPlatform = 'Desktop';
        } else if (projectInfo.dependencies.includes('react-native') || projectInfo.dependencies.includes('ionic')) {
            analysis.targetPlatform = 'Mobile';
        }

        // Use user specified platform if provided
        if (request.platform) {
            analysis.targetPlatform = request.platform;
        }

        // Generate recommendations
        analysis.recommendations = this.generateRecommendations(analysis, projectInfo, request);

        return analysis;
    }

    private generateRecommendations(analysis: GameAnalysisResult, projectInfo: ProjectInfo, request: GameWorkflowRequest): string[] {
        const recommendations: string[] = [];

        // Game engine recommendations
        if (analysis.gameEngine === 'unknown') {
            if (request.description.toLowerCase().includes('2d')) {
                recommendations.push('Consider using Phaser.js for 2D web games');
            } else if (request.description.toLowerCase().includes('3d')) {
                recommendations.push('Consider using Three.js or Babylon.js for 3D web games');
            }
        }

        // Asset recommendations
        if (analysis.gameType.includes('2D')) {
            recommendations.push('Generate sprite sheets and 2D animations');
            recommendations.push('Consider pixel art style for retro games');
        } else if (analysis.gameType.includes('3D')) {
            recommendations.push('Generate 3D models and textures');
            recommendations.push('Implement proper lighting and materials');
        }

        // Platform-specific recommendations
        if (analysis.targetPlatform === 'Mobile') {
            recommendations.push('Optimize for touch controls and mobile performance');
            recommendations.push('Consider responsive UI design');
        } else if (analysis.targetPlatform === 'Web') {
            recommendations.push('Optimize for browser compatibility');
            recommendations.push('Implement progressive loading');
        }

        return recommendations;
    }

    /**
     * Generate current batch directory name (based on timestamp)
     */
    private generateBatchDirectory(): string {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hour = String(now.getHours()).padStart(2, '0');
        const minute = String(now.getMinutes()).padStart(2, '0');
        const second = String(now.getSeconds()).padStart(2, '0');
        
        return `batch_${year}${month}${day}_${hour}${minute}${second}`;
    }

    /**
     * Get full path of batch directory
     */
    private getBatchDirectoryPath(batchDir: string): string {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            throw new Error('Workspace folder not found');
        }
        
        return path.join(workspaceFolders[0].uri.fsPath, 'assets', 'generate', batchDir);
    }

    private async generateTaskConfigurations(request: GameWorkflowRequest, analysis: GameAnalysisResult, batchDir: string): Promise<any[]> {
        const userInput = `Generate ${request.taskType || 'quest'} tasks with ${request.difficulty || 'medium'} difficulty. ${request.description}. Game type: ${analysis.gameType}, Platform: ${analysis.targetPlatform}`;

        const taskConfigs = await this.taskConfigGenerator.generateTaskConfig(userInput);
        
        // Save generated JSON to batch directory
        if (taskConfigs && taskConfigs.length > 0) {
            const batchPath = this.getBatchDirectoryPath(batchDir);
            
            // Ensure batch directory exists
            if (!fs.existsSync(batchPath)) {
                fs.mkdirSync(batchPath, { recursive: true });
            }
            
            // Save task configuration JSON file
            const configPath = path.join(batchPath, 'task_configurations.json');
            const configData = {
                generated_at: new Date().toISOString(),
                batch_id: batchDir,
                request_info: {
                    taskType: request.taskType || 'quest',
                    difficulty: request.difficulty || 'medium',
                    description: request.description,
                    gameType: analysis.gameType,
                    targetPlatform: analysis.targetPlatform
                },
                task_configurations: taskConfigs
            };
            
            fs.writeFileSync(configPath, JSON.stringify(configData, null, 2), 'utf8');
            console.log(`Task configuration saved to: ${configPath}`);
        }

        return taskConfigs;
    }

    private async generateGameAssets(assetRequirements: any, analysis: GameAnalysisResult, batchDir: string): Promise<string[]> {
        const assetPrompts = [];

        // Generate context-aware prompts based on game type
        if (analysis.gameType.includes('2D')) {
            assetPrompts.push(`Generate ${assetRequirements.type} sprite in ${assetRequirements.style} style for a ${analysis.gameType.toLowerCase()}`);
        } else if (analysis.gameType.includes('3D')) {
            assetPrompts.push(`Generate ${assetRequirements.type} 3D model concept in ${assetRequirements.style} style for a ${analysis.gameType.toLowerCase()}`);
        }

        const generatedAssets: string[] = [];
        const batchPath = this.getBatchDirectoryPath(batchDir);
        const assetsPath = path.join(batchPath, 'assets');
        
        // Ensure assets directory exists
        if (!fs.existsSync(assetsPath)) {
            fs.mkdirSync(assetsPath, { recursive: true });
        }
        
        for (let i = 0; i < assetRequirements.count; i++) {
            try {
                const assetBuffer = await this.assetGenerator.generateAsset(
                    assetRequirements.type,
                    assetPrompts[0] || `Generate ${assetRequirements.type} for game`
                );
                
                // Save the asset to batch directory
                const assetPath = path.join(assetsPath, `generated_${assetRequirements.type}_${i + 1}.png`);
                fs.writeFileSync(assetPath, assetBuffer);
                generatedAssets.push(assetPath);
                console.log(`Asset saved to: ${assetPath}`);
            } catch (error) {
                console.error('Failed to generate asset:', error);
            }
        }

        return generatedAssets;
    }

    private async generateGameVideos(videoRequirements: any, analysis: GameAnalysisResult, batchDir: string, imagePathOrUrl?: string): Promise<string[]> {
        const generatedVideos: string[] = [];
        const batchPath = this.getBatchDirectoryPath(batchDir);
        const videosPath = path.join(batchPath, 'videos');
        
        // Ensure videos directory exists
        if (!fs.existsSync(videosPath)) {
            fs.mkdirSync(videosPath, { recursive: true });
        }
        
        for (const videoType of videoRequirements.types) {
            try {
                // Generate context-aware video description based on game type
                let videoDescription = `${analysis.gameType} game ${videoType}`;
                
                if (analysis.gameType.includes('2D')) {
                    videoDescription += ' with 2D pixel art or cartoon style';
                } else if (analysis.gameType.includes('3D')) {
                    videoDescription += ' with 3D rendered graphics';
                }

                const videoBuffer = await this.videoGenerator.generateVideo(
                    videoType,
                    videoDescription,
                    videoRequirements.duration || 5,
                    analysis,
                    imagePathOrUrl // Optional image input for video generation
                );
                
                // Save video to batch directory
                const videoPath = path.join(videosPath, `generated_${videoType}_${Date.now()}.mp4`);
                fs.writeFileSync(videoPath, videoBuffer);
                generatedVideos.push(videoPath);
                console.log(`Video saved to: ${videoPath}`);
            } catch (error) {
                console.error(`Failed to generate ${videoType} video:`, error);
                vscode.window.showWarningMessage(`Video generation failed (${videoType}): ${error}`);
            }
        }

        return generatedVideos;
    }

    private async generateGameAudios(audioRequirements: any, analysis: GameAnalysisResult, batchDir: string): Promise<string[]> {
        const generatedAudios: string[] = [];
        const batchPath = this.getBatchDirectoryPath(batchDir);
        const audioPath = path.join(batchPath, 'audio');
        
        // Ensure audio directory exists
        if (!fs.existsSync(audioPath)) {
            fs.mkdirSync(audioPath, { recursive: true });
        }
        
        for (const audioType of audioRequirements.types) {
            try {
                // Generate context-aware audio description based on game type
                let audioDescription = `${analysis.gameType} game ${audioType}`;
                
                if (analysis.gameType.includes('Fantasy')) {
                    audioDescription += ' with magical and mystical elements';
                } else if (analysis.gameType.includes('Sci-Fi')) {
                    audioDescription += ' with futuristic and electronic sounds';
                } else if (analysis.gameType.includes('Action')) {
                    audioDescription += ' with intense and dynamic energy';
                }

                const audioBuffer = await this.audioGenerator.generateAudio(
                    audioType,
                    audioDescription,
                    audioRequirements.duration || 10
                );
                
                // Save audio to batch directory
                const audioFilePath = path.join(audioPath, `generated_${audioType}_${Date.now()}.wav`);
                fs.writeFileSync(audioFilePath, audioBuffer);
                generatedAudios.push(audioFilePath);
                console.log(`Audio saved to: ${audioFilePath}`);
            } catch (error) {
                console.error(`Failed to generate ${audioType} audio:`, error);
                vscode.window.showWarningMessage(`Audio generation failed (${audioType}): ${error}`);
            }
        }

        return generatedAudios;
    }

    async analyzeGameType(workspacePath: string): Promise<string> {
        const projectInfo = await this.projectAnalyzer.analyzeProject(workspacePath);
        
        // Simple game type detection based on dependencies and file structure
        if (projectInfo.dependencies.includes('phaser')) {
            return 'Phaser 2D Game';
        }
        if (projectInfo.dependencies.includes('three')) {
            return 'Three.js 3D Game';
        }
        if (projectInfo.dependencies.includes('unity')) {
            return 'Unity Game';
        }
        if (projectInfo.dependencies.includes('cocos2d')) {
            return 'Cocos2d Game';
        }
        if (projectInfo.dependencies.includes('react-native')) {
            return 'React Native Mobile Game';
        }
        if (projectInfo.dependencies.includes('electron')) {
            return 'Electron Desktop Game';
        }
        
        // Check for common game file patterns
        const hasGameFiles = projectInfo.structure.some(file => 
            file.name.toLowerCase().includes('game') || 
            file.name.toLowerCase().includes('player') ||
            file.name.toLowerCase().includes('scene')
        );
        
        if (hasGameFiles) {
            if (projectInfo.frameworks.includes('React')) {
                return 'React Web Game';
            }
            if (projectInfo.frameworks.includes('Vue')) {
                return 'Vue Web Game';
            }
            return 'Web-based Game';
        }
        
        return 'General Project';
    }

    private async generateCharacterVoices(voiceRequirements: any, analysis: GameAnalysisResult, batchDir: string): Promise<string[]> {
        const voicePaths: string[] = [];
        
        try {
            // Ensure voice output directory exists
            const batchPath = this.getBatchDirectoryPath(batchDir);
            const voicesDir = path.join(batchPath, 'voices');
            
            if (!fs.existsSync(voicesDir)) {
                fs.mkdirSync(voicesDir, { recursive: true });
            }

            // Process voice requirements for each character
            for (const character of voiceRequirements.characters) {
                console.log(`Generating voice for character ${character.characterName}...`);

                // Build character voice configuration
                const characterProfile = {
                    characterId: character.characterId,
                    characterName: character.characterName,
                    gender: character.voiceProfile?.gender || 'neutral',
                    age: character.voiceProfile?.age || 'adult',
                    personality: character.voiceProfile?.personality || 'cheerful',
                    accent: character.voiceProfile?.accent
                };

                // Generate voice for each dialogue
                const voiceRequests: VoiceGenerationRequest[] = character.dialogues.map((dialogue: any, index: number) => ({
                    text: dialogue.text,
                    characterProfile: characterProfile,
                    emotion: dialogue.emotion || 'neutral',
                    context: dialogue.context || `${analysis.gameType} game dialogue`,
                    format: 'wav'
                }));

                // Generate voices in batch
                const characterVoices = await this.voiceGenerator.generateBatchCharacterVoices(voiceRequests);

                // Save voice files to batch directory
                for (const voice of characterVoices) {
                    const voicePath = path.join(voicesDir, voice.filename);
                    fs.writeFileSync(voicePath, voice.voiceData);
                    voicePaths.push(voicePath);
                    console.log(`Character voice saved to: ${voicePath}`);
                }
            }

            return voicePaths;

        } catch (error) {
            console.error('Character voice generation error:', error);
            vscode.window.showErrorMessage(`Character voice generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
            return voicePaths; // Return generated parts
        }
    }

    /**
     * Create batch summary information file
     */
    private async createBatchSummary(batchDir: string, result: WorkflowResult): Promise<void> {
        try {
            const batchPath = this.getBatchDirectoryPath(batchDir);
            const summaryPath = path.join(batchPath, 'batch_summary.json');
            
            const summary = {
                batch_id: batchDir,
                created_at: new Date().toISOString(),
                workflow_result: {
                    success: result.success,
                    message: result.message,
                    analysis: result.analysis
                },
                generated_content: {
                    task_configurations: {
                        count: result.taskConfigs.length,
                        file_path: result.taskConfigs.length > 0 ? 'task_configurations.json' : null
                    },
                    assets: {
                        count: result.generatedAssets.length,
                        paths: result.generatedAssets.map(p => path.relative(batchPath, p))
                    },
                    videos: {
                        count: result.generatedVideos.length,
                        paths: result.generatedVideos.map(p => path.relative(batchPath, p))
                    },
                    audios: {
                        count: result.generatedAudios.length,
                        paths: result.generatedAudios.map(p => path.relative(batchPath, p))
                    },
                    voices: {
                        count: result.generatedVoices.length,
                        paths: result.generatedVoices.map(p => path.relative(batchPath, p))
                    }
                },
                total_files_generated: result.taskConfigs.length + result.generatedAssets.length + 
                                     result.generatedVideos.length + result.generatedAudios.length + 
                                     result.generatedVoices.length
            };
            
            fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2), 'utf8');
            console.log(`Batch summary created: ${summaryPath}`);
            
            // Show friendly completion message
            const totalFiles = summary.total_files_generated;
            vscode.window.showInformationMessage(
                `✅ Batch ${batchDir} completed! Generated ${totalFiles} files total, saved to assets/generate/${batchDir}/`
            );
            
        } catch (error) {
            console.error('Failed to create batch summary:', error);
        }
    }

    /**
     * Generate complete workflow markdown report
     */
    private async generateWorkflowReport(batchDir: string, result: WorkflowResult, request: GameWorkflowRequest): Promise<void> {
        try {
            const batchPath = this.getBatchDirectoryPath(batchDir);
            const reportPath = path.join(batchPath, 'workflow_report.md');
            
            const markdown = this.buildMarkdownReport(batchDir, result, request);
            
            fs.writeFileSync(reportPath, markdown, 'utf8');
            console.log(`Workflow report generated: ${reportPath}`);
            
            // Open generated report in VS Code
            const uri = vscode.Uri.file(reportPath);
            await vscode.window.showTextDocument(uri, { preview: false });
            
            vscode.window.showInformationMessage(`📋 Workflow report generated and opened: ${path.basename(reportPath)}`);
            
        } catch (error) {
            console.error('Failed to generate workflow report:', error);
            vscode.window.showErrorMessage(`Report generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Build markdown report content
     */
    private buildMarkdownReport(batchDir: string, result: WorkflowResult, request: GameWorkflowRequest): string {
        const timestamp = new Date().toLocaleString('en-US', { 
            timeZone: 'America/New_York',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

        let markdown = `# Game Development Workflow Report

## 📋 Basic Information
- **Batch ID**: \`${batchDir}\`
- **Generation Time**: ${timestamp}
- **Workflow Status**: ${result.success ? '✅ Success' : '❌ Failed'}
- **Result Message**: ${result.message}

---

## 🎮 Project Analysis Results

### Game Information
- **Game Type**: ${result.analysis.gameType}
- **Target Platform**: ${result.analysis.targetPlatform}
${result.analysis.gameEngine ? `- **Game Engine**: ${result.analysis.gameEngine}` : ''}

### Project Structure Analysis
`;

        if (result.analysis.projectStructure) {
            const projectInfo = result.analysis.projectStructure as any;
            markdown += `- **Project Type**: ${projectInfo.projectType || 'Not detected'}\n`;
            markdown += `- **Primary Language**: ${projectInfo.primaryLanguage || 'Not detected'}\n`;
            
            if (projectInfo.frameworks && projectInfo.frameworks.length > 0) {
                markdown += `- **Frameworks**: ${projectInfo.frameworks.join(', ')}\n`;
            }
            
            if (projectInfo.dependencies && projectInfo.dependencies.length > 0) {
                markdown += `- **Key Dependencies**: ${projectInfo.dependencies.slice(0, 10).join(', ')}${projectInfo.dependencies.length > 10 ? '...' : ''}\n`;
            }
        }

        // Add recommendations
        if (result.analysis.recommendations && result.analysis.recommendations.length > 0) {
            markdown += `\n### 🎯 Development Recommendations\n`;
            result.analysis.recommendations.forEach((rec, index) => {
                markdown += `${index + 1}. ${rec}\n`;
            });
        }

        markdown += `\n---\n\n## 🎯 User Requirements\n`;
        markdown += `- **Description**: ${request.description}\n`;
        
        if (request.gameType) {
            markdown += `- **Specified Game Type**: ${request.gameType}\n`;
        }
        if (request.taskType) {
            markdown += `- **Task Type**: ${request.taskType}\n`;
        }
        if (request.difficulty) {
            markdown += `- **Difficulty**: ${request.difficulty}\n`;
        }
        if (request.targetAudience) {
            markdown += `- **Target Audience**: ${request.targetAudience}\n`;
        }
        if (request.platform) {
            markdown += `- **Specified Platform**: ${request.platform}\n`;
        }

        markdown += `\n---\n\n## 🔧 Agent Execution Results\n`;

        // Task configuration generator results
        markdown += `### ⚙️ Task Configuration Generator (TaskConfigGenerator)\n`;
        if (result.taskConfigs.length > 0) {
            markdown += `- **Status**: ✅ Successfully generated ${result.taskConfigs.length} task configurations\n`;
            markdown += `- **Configuration File**: \`task_configurations.json\`\n\n`;
            
            markdown += `#### Generated Task Configuration Overview\n`;
            result.taskConfigs.forEach((config, index) => {
                markdown += `${index + 1}. **${config.name || config.title || `Task ${index + 1}`}**\n`;
                if (config.description) {
                    markdown += `   - Description: ${config.description}\n`;
                }
                if (config.type) {
                    markdown += `   - Type: ${config.type}\n`;
                }
                if (config.difficulty) {
                    markdown += `   - Difficulty: ${config.difficulty}\n`;
                }
                markdown += `\n`;
            });
        } else {
            markdown += `- **Status**: ❌ No task configurations generated\n\n`;
        }

        // Asset generator results
        markdown += `### 🎨 Asset Generator (AssetGenerator)\n`;
        if (result.generatedAssets.length > 0) {
            markdown += `- **Status**: ✅ Successfully generated ${result.generatedAssets.length} game assets\n`;
            markdown += `- **Assets Directory**: \`assets/\`\n\n`;
            
            markdown += `#### Generated Asset Files\n`;
            result.generatedAssets.forEach((assetPath, index) => {
                const fileName = path.basename(assetPath);
                const relativePath = path.relative(this.getBatchDirectoryPath(batchDir), assetPath);
                markdown += `${index + 1}. ![${fileName}](${relativePath}) - \`${fileName}\`\n`;
            });
        } else if (request.assetRequirements) {
            markdown += `- **Status**: ❌ Asset generation failed or not completed\n`;
        } else {
            markdown += `- **Status**: ⏭️ Asset generation not requested\n`;
        }
        markdown += `\n`;

        // Video generator results
        markdown += `### 🎬 Video Generator (VideoGenerator)\n`;
        if (result.generatedVideos.length > 0) {
            markdown += `- **Status**: ✅ Successfully generated ${result.generatedVideos.length} game videos\n`;
            markdown += `- **Videos Directory**: \`videos/\`\n\n`;
            
            markdown += `#### Generated Video Files\n`;
            result.generatedVideos.forEach((videoPath, index) => {
                const fileName = path.basename(videoPath);
                const relativePath = path.relative(this.getBatchDirectoryPath(batchDir), videoPath);
                markdown += `${index + 1}. [${fileName}](${relativePath}) - \`${fileName}\`\n`;
            });
        } else if (request.videoRequirements) {
            markdown += `- **Status**: ❌ Video generation failed or not completed\n`;
        } else {
            markdown += `- **Status**: ⏭️ Video generation not requested\n`;
        }
        markdown += `\n`;

        // Audio generator results
        markdown += `### 🎵 Audio Generator (AudioGenerator)\n`;
        if (result.generatedAudios.length > 0) {
            markdown += `- **Status**: ✅ Successfully generated ${result.generatedAudios.length} audio files\n`;
            markdown += `- **Audio Directory**: \`audio/\`\n\n`;
            
            markdown += `#### Generated Audio Files\n`;
            result.generatedAudios.forEach((audioPath, index) => {
                const fileName = path.basename(audioPath);
                const relativePath = path.relative(this.getBatchDirectoryPath(batchDir), audioPath);
                markdown += `${index + 1}. [${fileName}](${relativePath}) - \`${fileName}\`\n`;
            });
        } else if (request.audioRequirements) {
            markdown += `- **Status**: ❌ Audio generation failed or not completed\n`;
        } else {
            markdown += `- **Status**: ⏭️ Audio generation not requested\n`;
        }
        markdown += `\n`;

        // Voice generator results
        markdown += `### 🗣️ Voice Generator (VoiceGenerator)\n`;
        if (result.generatedVoices.length > 0) {
            markdown += `- **Status**: ✅ Successfully generated ${result.generatedVoices.length} character voice files\n`;
            markdown += `- **Voice Directory**: \`voices/\`\n\n`;
            
            if (request.voiceRequirements) {
                markdown += `#### Character Voice Overview\n`;
                request.voiceRequirements.characters.forEach((character: any, index: number) => {
                    markdown += `**${character.characterName}** (${character.characterId})\n`;
                    markdown += `- Gender: ${character.voiceProfile?.gender || 'neutral'}\n`;
                    markdown += `- Age: ${character.voiceProfile?.age || 'adult'}\n`;
                    markdown += `- Personality: ${character.voiceProfile?.personality || 'cheerful'}\n`;
                    markdown += `- Dialogue Count: ${character.dialogues?.length || 0}\n\n`;
                });
            }
            
            markdown += `#### Generated Voice Files\n`;
            result.generatedVoices.forEach((voicePath, index) => {
                const fileName = path.basename(voicePath);
                const relativePath = path.relative(this.getBatchDirectoryPath(batchDir), voicePath);
                markdown += `${index + 1}. [${fileName}](${relativePath}) - \`${fileName}\`\n`;
            });
        } else if (request.voiceRequirements) {
            markdown += `- **Status**: ❌ Voice generation failed or not completed\n`;
        } else {
            markdown += `- **Status**: ⏭️ Voice generation not requested\n`;
        }

        markdown += `\n---\n\n## 📊 Generation Statistics\n`;
        const totalAssets = result.generatedAssets.length + result.generatedVideos.length + 
                          result.generatedAudios.length + result.generatedVoices.length;
        
        markdown += `| Type | Count |\n`;
        markdown += `|------|------|\n`;
        markdown += `| Task Configurations | ${result.taskConfigs.length} |\n`;
        markdown += `| Game Assets | ${result.generatedAssets.length} |\n`;
        markdown += `| Video Files | ${result.generatedVideos.length} |\n`;
        markdown += `| Audio Files | ${result.generatedAudios.length} |\n`;
        markdown += `| Voice Files | ${result.generatedVoices.length} |\n`;
        markdown += `| **Total** | **${totalAssets + result.taskConfigs.length}** |\n`;

        markdown += `\n## 📁 File Structure\n`;
        markdown += `\`\`\`\n`;
        markdown += `assets/generate/${batchDir}/\n`;
        markdown += `├── workflow_report.md          # This report file\n`;
        markdown += `├── batch_summary.json          # Batch summary information\n`;
        
        if (result.taskConfigs.length > 0) {
            markdown += `├── task_configurations.json    # Task configuration file\n`;
        }
        
        if (result.generatedAssets.length > 0) {
            markdown += `├── assets/                     # Game assets directory\n`;
            result.generatedAssets.forEach((assetPath) => {
                const fileName = path.basename(assetPath);
                markdown += `│   ├── ${fileName}\n`;
            });
        }
        
        if (result.generatedVideos.length > 0) {
            markdown += `├── videos/                     # Video files directory\n`;
            result.generatedVideos.forEach((videoPath) => {
                const fileName = path.basename(videoPath);
                markdown += `│   ├── ${fileName}\n`;
            });
        }
        
        if (result.generatedAudios.length > 0) {
            markdown += `├── audio/                      # Audio files directory\n`;
            result.generatedAudios.forEach((audioPath) => {
                const fileName = path.basename(audioPath);
                markdown += `│   ├── ${fileName}\n`;
            });
        }
        
        if (result.generatedVoices.length > 0) {
            markdown += `└── voices/                     # Character voice directory\n`;
            result.generatedVoices.forEach((voicePath, index) => {
                const fileName = path.basename(voicePath);
                const isLast = index === result.generatedVoices.length - 1;
                markdown += `    ${isLast ? '└──' : '├──'} ${fileName}\n`;
            });
        }
        
        markdown += `\`\`\`\n`;

        // Add usage suggestions
        markdown += `\n## 💡 Usage Suggestions\n`;
        markdown += `1. **Asset Files**: Generated image assets can be directly imported into game projects\n`;
        markdown += `2. **Task Configuration**: Use generated JSON configuration files to implement game logic\n`;
        markdown += `3. **Media Files**: Video and audio files are suitable for background music, sound effects, or cutscenes\n`;
        markdown += `4. **Voice Files**: Character voices can enhance game immersion and interactive experience\n`;
        markdown += `5. **Batch Management**: Each workflow generates independent batch directories for easy version control\n`;

        markdown += `\n## 🔗 Related Files\n`;
        markdown += `- [Batch Summary Information](./batch_summary.json)\n`;
        if (result.taskConfigs.length > 0) {
            markdown += `- [Task Configuration File](./task_configurations.json)\n`;
        }

        markdown += `\n---\n`;
        markdown += `*This report was automatically generated by Game Extension Helper at ${timestamp}*\n`;

        return markdown;
    }
}