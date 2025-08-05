import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { AIServiceUtil } from '../utils/AIServiceUtil';

export interface ProjectInfo {
    name: string;
    type: string;
    language: string;
    frameworks: string[];
    dependencies: string[];
    structure: FileStructure[];
    buildSystem: string;
    testFramework?: string;
    // New AI analysis result fields
    aiAnalysis?: {
        projectSummary: string;
        technicalDetails: string;
        recommendations: string[];
        complexity: 'low' | 'medium' | 'high';
        mainFeatures: string[];
        gameType: string;
        engine: string; // Game engine name
        engineVersion?: string; // Game engine version
        primaryLanguage: string; // Primary programming language used
    };
}

export interface FileStructure {
    name: string;
    type: 'file' | 'directory';
    path: string;
    children?: FileStructure[];
}

export interface ProjectJsonConfig {
    fileName: string;
    content: any;
    path: string;
}

export class ProjectAnalyzer {
    constructor() {
        // No longer need to manually manage AI configuration, use AIServiceUtil
    }

    async analyzeProject(projectPath: string): Promise<ProjectInfo> {
        const packageJsonPath = path.join(projectPath, 'package.json');
        const projectInfo: ProjectInfo = {
            name: path.basename(projectPath),
            type: 'unknown',
            language: 'javascript',
            frameworks: [],
            dependencies: [],
            structure: [],
            buildSystem: 'none'
        };

        try {
            // Read all file list
            const fileList = await this.getFileList(projectPath);
            
            // Read JSON files in project root directory (skip jsconfig.json and tsconfig.json)
            const jsonConfigs = await this.readProjectJsonConfigs(projectPath);

            // Analyze package.json if it exists
            if (fs.existsSync(packageJsonPath)) {
                const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
                projectInfo.name = packageJson.name || projectInfo.name;
                projectInfo.dependencies = Object.keys(packageJson.dependencies || {});
                
                // Detect frameworks
                projectInfo.frameworks = this.detectFrameworks(projectInfo.dependencies);
                
                // Detect language
                if (packageJson.devDependencies?.typescript || packageJson.dependencies?.typescript) {
                    projectInfo.language = 'typescript';
                }
                
                // Detect build system
                if (packageJson.scripts?.build) {
                    if (packageJson.scripts.build.includes('webpack')) {
                        projectInfo.buildSystem = 'webpack';
                    } else if (packageJson.scripts.build.includes('vite')) {
                        projectInfo.buildSystem = 'vite';
                    } else if (packageJson.scripts.build.includes('rollup')) {
                        projectInfo.buildSystem = 'rollup';
                    }
                }
                
                // Detect test framework
                if (projectInfo.dependencies.includes('jest') || packageJson.devDependencies?.jest) {
                    projectInfo.testFramework = 'jest';
                } else if (projectInfo.dependencies.includes('mocha') || packageJson.devDependencies?.mocha) {
                    projectInfo.testFramework = 'mocha';
                }
            }

            // Analyze project structure
            projectInfo.structure = await this.analyzeStructure(projectPath);
            
            // Detect project type based on structure and dependencies
            projectInfo.type = this.detectProjectType(projectInfo);

            // Use AI to analyze project information
            projectInfo.aiAnalysis = await this.analyzeProjectWithAI({
                fileList,
                jsonConfigs,
                basicInfo: projectInfo
            });

        } catch (error) {
            console.error('Error analyzing project:', error);
        }

        return projectInfo;
    }

    private detectFrameworks(dependencies: string[]): string[] {
        const frameworks: string[] = [];
        
        if (dependencies.includes('react')) {
            frameworks.push('React');
        }
        if (dependencies.includes('vue')) {
            frameworks.push('Vue');
        }
        if (dependencies.includes('angular')) {
            frameworks.push('Angular');
        }
        if (dependencies.includes('svelte')) {
            frameworks.push('Svelte');
        }
        if (dependencies.includes('next')) {
            frameworks.push('Next.js');
        }
        if (dependencies.includes('nuxt')) {
            frameworks.push('Nuxt.js');
        }
        if (dependencies.includes('express')) {
            frameworks.push('Express');
        }
        if (dependencies.includes('fastify')) {
            frameworks.push('Fastify');
        }
        if (dependencies.includes('nest')) {
            frameworks.push('NestJS');
        }
        
        return frameworks;
    }

    private detectProjectType(projectInfo: ProjectInfo): string {
        if (projectInfo.frameworks.includes('React') || projectInfo.frameworks.includes('Vue') || 
            projectInfo.frameworks.includes('Angular') || projectInfo.frameworks.includes('Svelte')) {
            return 'web-frontend';
        }
        
        if (projectInfo.frameworks.includes('Express') || projectInfo.frameworks.includes('Fastify') || 
            projectInfo.frameworks.includes('NestJS')) {
            return 'web-backend';
        }
        
        if (projectInfo.frameworks.includes('Next.js') || projectInfo.frameworks.includes('Nuxt.js')) {
            return 'web-fullstack';
        }
        
        if (projectInfo.dependencies.includes('electron')) {
            return 'desktop-app';
        }
        
        if (projectInfo.dependencies.includes('react-native')) {
            return 'mobile-app';
        }
        
        return 'library';
    }

    private async analyzeStructure(dirPath: string, maxDepth: number = 3, currentDepth: number = 0): Promise<FileStructure[]> {
        const structure: FileStructure[] = [];
        
        if (currentDepth >= maxDepth) {
            return structure;
        }

        try {
            const items = fs.readdirSync(dirPath);
            
            for (const item of items) {
                if (item.startsWith('.') && item !== '.vscode' && item !== '.github') {
                    continue; // Skip hidden files except important ones
                }
                
                const itemPath = path.join(dirPath, item);
                const stats = fs.statSync(itemPath);
                
                const fileStructure: FileStructure = {
                    name: item,
                    type: stats.isDirectory() ? 'directory' : 'file',
                    path: itemPath
                };
                
                if (stats.isDirectory()) {
                    fileStructure.children = await this.analyzeStructure(itemPath, maxDepth, currentDepth + 1);
                }
                
                structure.push(fileStructure);
            }
        } catch (error) {
            console.error('Error analyzing structure:', error);
        }
        
        return structure;
    }

    /**
     * Read all project file list
     */
    private async getFileList(projectPath: string, maxFiles: number = 1000): Promise<string[]> {
        try {
            // Use VSCode API to search files, this will automatically follow gitignore and other rules
            const workspaceFolder = vscode.workspace.getWorkspaceFolder(vscode.Uri.file(projectPath));
            if (workspaceFolder) {
                const files = await vscode.workspace.findFiles(
                    new vscode.RelativePattern(workspaceFolder, '**/*'),
                    new vscode.RelativePattern(workspaceFolder, '**/node_modules/**'),
                    maxFiles
                );
                return files.map(uri => path.relative(projectPath, uri.fsPath));
            }
            
            // Fallback: manual traversal
            return await this.manualFileTraversal(projectPath, maxFiles);
        } catch (error) {
            console.error('Error reading file list:', error);
            return [];
        }
    }

    /**
     * Manual file system traversal (fallback)
     */
    private async manualFileTraversal(dirPath: string, maxFiles: number, currentFiles: string[] = [], relativeTo?: string): Promise<string[]> {
        if (currentFiles.length >= maxFiles) {
            return currentFiles;
        }

        const basePath = relativeTo || dirPath;
        
        try {
            const items = fs.readdirSync(dirPath);
            
            for (const item of items) {
                if (currentFiles.length >= maxFiles) {
                    break;
                }

                // Skip common ignored directories
                if (['node_modules', '.git', '.vscode', 'dist', 'build', '.next', '.nuxt', 'coverage'].includes(item)) {
                    continue;
                }

                const itemPath = path.join(dirPath, item);
                const relativePath = path.relative(basePath, itemPath);
                
                try {
                    const stats = fs.statSync(itemPath);
                    
                    if (stats.isFile()) {
                        currentFiles.push(relativePath);
                    } else if (stats.isDirectory()) {
                        await this.manualFileTraversal(itemPath, maxFiles, currentFiles, basePath);
                    }
                } catch (error) {
                    // Skip inaccessible files
                    continue;
                }
            }
        } catch (error) {
            console.error('Error traversing directory:', error);
        }
        
        return currentFiles;
    }

    /**
     * Read JSON configuration files in project root directory
     */
    private async readProjectJsonConfigs(projectPath: string): Promise<ProjectJsonConfig[]> {
        const configs: ProjectJsonConfig[] = [];
        const skipFiles = ['jsconfig.json', 'tsconfig.json'];
        
        try {
            const items = fs.readdirSync(projectPath);
            
            for (const item of items) {
                if (item.endsWith('.json') && !skipFiles.includes(item)) {
                    const filePath = path.join(projectPath, item);
                    try {
                        const content = fs.readFileSync(filePath, 'utf8');
                        const jsonData = JSON.parse(content);
                        
                        configs.push({
                            fileName: item,
                            content: jsonData,
                            path: filePath
                        });
                    } catch (error) {
                        console.log(`Skip unparseable JSON file: ${item}`);
                    }
                }
            }
        } catch (error) {
            console.error('Error reading JSON configs:', error);
        }
        
        return configs;
    }

    /**
     * Use AI to analyze project information
     */
    private async analyzeProjectWithAI(data: {
        fileList: string[];
        jsonConfigs: ProjectJsonConfig[];
        basicInfo: ProjectInfo;
    }): Promise<ProjectInfo['aiAnalysis']> {
        if (!AIServiceUtil.isAIServiceConfigured()) {
            console.log('AI service not configured, skipping AI analysis');
            return undefined;
        }

        try {
            // Build analysis prompt
            const analysisPrompt = this.buildAnalysisPrompt(data);
            
            // Call AI service
            const response = await AIServiceUtil.callAIService(analysisPrompt, {}, 'You are a professional project analysis expert, skilled at analyzing various types of software projects.');
            
            // Parse AI response
            return this.parseAIResponse(response);
            
        } catch (error) {
            console.error('AI analysis failed:', error);
            return undefined;
        }
    }

    /**
     * Build AI analysis prompt
     */
    private buildAnalysisPrompt(data: {
        fileList: string[];
        jsonConfigs: ProjectJsonConfig[];
        basicInfo: ProjectInfo;
    }): string {
        const { fileList, jsonConfigs, basicInfo } = data;
        
        let prompt = `Please analyze the following project information and return the analysis result in JSON format. In addition to the previous fields, also identify and return the game type (e.g. platformer, RPG, puzzle, etc.), the game engine name (e.g. Unity, Unreal, Cocos, Godot, etc.), and the engine version if possible. If not a game project, set these fields to null or "unknown".

## Basic Project Information
- Project Name: ${basicInfo.name}
- Detected Type: ${basicInfo.type}
- Main Language: ${basicInfo.language}
- Frameworks: ${basicInfo.frameworks.join(', ')}
- Build System: ${basicInfo.buildSystem}
- Dependencies Count: ${basicInfo.dependencies.length}

## File List (first 100)
${fileList.slice(0, 100).join('\n')}
${fileList.length > 100 ? `\n... and ${fileList.length - 100} more files` : ''}

## JSON Configuration Files
${jsonConfigs.map(config => `
### ${config.fileName}
\`\`\`json
${JSON.stringify(config.content, null, 2)}
\`\`\`
`).join('\n')}

Please return JSON in the following format:
{
    "projectSummary": "Brief description and main purpose of the project",
    "technicalDetails": "Detailed analysis of tech stack and architecture",
    "recommendations": ["Improvement suggestion 1", "Improvement suggestion 2"],
    "complexity": "low|medium|high",
    "mainFeatures": ["Main feature 1", "Main feature 2"],
    "gameType": "platformer|RPG|puzzle|shooter|strategy|simulation|unknown",
    "engine": "Unity|Unreal|Cocos|Godot|other|unknown",
    "engineVersion": "string or unknown",
    "primaryLanguage": "string or unknown"
}`;

        return prompt;
    }

    /**
     * Parse AI response
     */
    private parseAIResponse(response: string): ProjectInfo['aiAnalysis'] {
        try {
            // Use AIServiceUtil's JSON extraction functionality
            const aiAnalysis = AIServiceUtil.extractJSONFromResponse(response);
            return {
                projectSummary: aiAnalysis.projectSummary || 'Unable to generate project summary',
                technicalDetails: aiAnalysis.technicalDetails || 'Unable to analyze technical details',
                recommendations: Array.isArray(aiAnalysis.recommendations) ? aiAnalysis.recommendations : [],
                complexity: ['low', 'medium', 'high'].includes(aiAnalysis.complexity) ? aiAnalysis.complexity : 'medium',
                mainFeatures: Array.isArray(aiAnalysis.mainFeatures) ? aiAnalysis.mainFeatures : [],
                gameType: aiAnalysis.gameType || 'unknown',
                engine: aiAnalysis.engine || 'unknown',
                engineVersion: aiAnalysis.engineVersion || 'unknown',
                primaryLanguage: aiAnalysis.primaryLanguage || 'unknown'
            };
        } catch (error) {
            console.error('Failed to parse AI response:', error);
            // Return default values
            return {
                projectSummary: 'AI analysis failed, unable to generate project summary',
                technicalDetails: 'AI analysis failed, unable to analyze technical details',
                recommendations: ['Recommend configuring AI service for better analysis results'],
                complexity: 'medium',
                mainFeatures: [],
                gameType: 'unknown',
                engine: 'unknown',
                engineVersion: 'unknown',
                primaryLanguage: 'unknown'
            };
        }
    }

    async generateTaskConfig(projectInfo: ProjectInfo, taskType: string, requirements: string): Promise<any> {
        const taskConfig: any = {
            version: '2.0.0',
            tasks: []
        };

        // Generate task based on project analysis and requirements
        switch (taskType) {
            case 'Build Configuration':
                taskConfig.tasks = this.generateBuildTasks(projectInfo, requirements);
                break;
            case 'Test Configuration':
                taskConfig.tasks = this.generateTestTasks(projectInfo, requirements);
                break;
            case 'Deploy Configuration':
                taskConfig.tasks = this.generateDeployTasks(projectInfo, requirements);
                break;
            case 'Custom Configuration':
                taskConfig.tasks = this.generateCustomTasks(projectInfo, requirements);
                break;
        }

        return taskConfig;
    }

    private generateBuildTasks(projectInfo: ProjectInfo, requirements: string): any[] {
        const tasks = [];
        
        if (projectInfo.buildSystem === 'webpack') {
            tasks.push({
                label: 'Build with Webpack',
                type: 'shell',
                command: 'npm',
                args: ['run', 'build'],
                group: {
                    kind: 'build',
                    isDefault: true
                },
                presentation: {
                    echo: true,
                    reveal: 'always',
                    focus: false,
                    panel: 'shared'
                },
                problemMatcher: '$webpack-ts'
            });
        } else if (projectInfo.language === 'typescript') {
            tasks.push({
                label: 'Build TypeScript',
                type: 'shell',
                command: 'tsc',
                args: ['-p', '.'],
                group: {
                    kind: 'build',
                    isDefault: true
                },
                presentation: {
                    echo: true,
                    reveal: 'always',
                    focus: false,
                    panel: 'shared'
                },
                problemMatcher: '$tsc'
            });
        }

        // Add watch task if requested
        if (requirements.toLowerCase().includes('watch')) {
            tasks.push({
                label: 'Watch Build',
                type: 'shell',
                command: 'npm',
                args: ['run', 'watch'],
                group: 'build',
                isBackground: true,
                presentation: {
                    echo: true,
                    reveal: 'always',
                    focus: false,
                    panel: 'shared'
                },
                problemMatcher: '$webpack-ts'
            });
        }

        return tasks;
    }

    private generateTestTasks(projectInfo: ProjectInfo, requirements: string): any[] {
        const tasks = [];
        
        if (projectInfo.testFramework === 'jest') {
            tasks.push({
                label: 'Run Tests',
                type: 'shell',
                command: 'npm',
                args: ['test'],
                group: {
                    kind: 'test',
                    isDefault: true
                },
                presentation: {
                    echo: true,
                    reveal: 'always',
                    focus: false,
                    panel: 'shared'
                }
            });
        } else if (projectInfo.testFramework === 'mocha') {
            tasks.push({
                label: 'Run Tests',
                type: 'shell',
                command: 'npm',
                args: ['test'],
                group: {
                    kind: 'test',
                    isDefault: true
                },
                presentation: {
                    echo: true,
                    reveal: 'always',
                    focus: false,
                    panel: 'shared'
                }
            });
        }

        return tasks;
    }

    private generateDeployTasks(projectInfo: ProjectInfo, requirements: string): any[] {
        const tasks = [];
        
        // Example deploy task
        tasks.push({
            label: 'Deploy',
            type: 'shell',
            command: 'npm',
            args: ['run', 'deploy'],
            group: 'build',
            presentation: {
                echo: true,
                reveal: 'always',
                focus: false,
                panel: 'shared'
            }
        });

        return tasks;
    }

    private generateCustomTasks(projectInfo: ProjectInfo, requirements: string): any[] {
        const tasks = [];
        
        // Parse requirements and generate custom tasks
        tasks.push({
            label: 'Custom Task',
            type: 'shell',
            command: 'echo',
            args: [`Custom task for ${projectInfo.name}`],
            group: 'build',
            presentation: {
                echo: true,
                reveal: 'always',
                focus: false,
                panel: 'shared'
            }
        });

        return tasks;
    }
}
