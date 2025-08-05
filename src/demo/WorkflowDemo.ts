import * as vscode from 'vscode';
import { WorkflowOrchestrator } from '../agents/WorkflowOrchestrator';
import { AssetGenerator } from '../agents/AssetGenerator';
import { VideoGenerator } from '../agents/VideoGenerator';
import { AudioGenerator } from '../agents/AudioGenerator';
import { VoiceGenerator } from '../agents/VoiceGenerator';

/**
 * Demo script that showcases the complete game development workflow
 * This can be executed from the command palette for testing purposes
 */
export class WorkflowDemo {
    private workflowOrchestrator: WorkflowOrchestrator;

    constructor() {
        this.workflowOrchestrator = new WorkflowOrchestrator();
    }

    /**
     * Run a simple demo workflow for a 2D platformer game
     */
    async runPlatformerDemo(): Promise<void> {
        try {
            vscode.window.showInformationMessage('Starting Game Extension Helper Demo...');

            const demoRequirements = {
                projectAnalysis: true,
                taskGeneration: true,
                assetGeneration: {
                    images: [
                        {
                            type: 'character',
                            description: 'Pixel art hero character - a brave adventurer with a blue cape, 32x32 pixels, retro game style'
                        },
                        {
                            type: 'environment',
                            description: 'Forest level background with trees, grass, and mountains in the distance, pixel art style'
                        }
                    ],
                    videos: [
                        {
                            type: 'intro-animation',
                            description: 'Simple character introduction animation, 5 seconds, showing the hero appearing in the forest',
                            duration: 5
                        }
                    ],
                    audio: [
                        {
                            type: 'background-music',
                            description: 'Upbeat adventure music for forest levels, chiptune style, suitable for looping',
                            duration: 20
                        },
                        {
                            type: 'sound-effect',
                            description: 'Jump sound effect for platformer game, bouncy and satisfying',
                            duration: 1
                        }
                    ]
                }
            };

            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (!workspaceFolder) {
                vscode.window.showErrorMessage('No workspace folder found. Please open a project folder first.');
                return;
            }

            // Execute the workflow
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Running Game Development Workflow Demo',
                cancellable: false
            }, async (progress) => {
                progress.report({ increment: 0, message: 'Starting workflow...' });

                const result = await this.workflowOrchestrator.executeCompleteWorkflow({
                    description: 'Demo 2D platformer game assets',
                    gameType: '2D Platformer',
                    difficulty: 'beginner',
                    assetRequirements: {
                        type: 'mixed',
                        style: 'pixel art',
                        count: 4
                    },
                    videoRequirements: {
                        types: ['intro-animation', 'gameplay-demo'],
                        duration: 15
                    },
                    audioRequirements: {
                        types: ['background-music', 'sound-effect', 'ambient-sound'],
                        duration: 60
                    },
                    voiceRequirements: {
                        characters: [
                            {
                                characterId: 'hero',
                                characterName: '勇敢的骑士',
                                dialogues: [
                                    { text: '我要保护这个世界！', emotion: 'heroic' },
                                    { text: '让我们开始冒险吧！', emotion: 'excited' }
                                ],
                                voiceProfile: {
                                    gender: 'male',
                                    age: 'young',
                                    personality: 'heroic'
                                }
                            },
                            {
                                characterId: 'guide',
                                characterName: '智慧长者',
                                dialogues: [
                                    { text: '欢迎来到我们的世界，年轻的勇士。', emotion: 'wise' },
                                    { text: '前方的路充满挑战，小心前行。', emotion: 'serious' }
                                ],
                                voiceProfile: {
                                    gender: 'male',
                                    age: 'elderly',
                                    personality: 'wise'
                                }
                            }
                        ]
                    },
                    targetAudience: 'casual gamers',
                    platform: 'web'
                });

                progress.report({ increment: 100, message: 'Demo completed!' });

                // Show results
                const message = this.formatDemoResults(result);
                vscode.window.showInformationMessage(message);
            });

        } catch (error) {
            console.error('Demo workflow error:', error);
            vscode.window.showErrorMessage(`Demo failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Run a minimal demo that just tests AI service configuration
     */
    async runConfigurationTest(): Promise<void> {
        try {
            vscode.window.showInformationMessage('Testing AI service configurations...');

            // Test each AI service
            const results = {
                imageAi: await this.testImageAiService(),
                videoAi: await this.testVideoAiService(),
                audioAi: await this.testAudioAiService(),
                voiceAi: await this.testVoiceAiService()
            };

            // Show comprehensive results
            const message = this.formatConfigTestResults(results);
            
            if (results.imageAi.success || results.videoAi.success || results.audioAi.success) {
                vscode.window.showInformationMessage(message);
            } else {
                vscode.window.showWarningMessage(message);
            }

        } catch (error) {
            console.error('Configuration test error:', error);
            vscode.window.showErrorMessage(`Configuration test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private async testImageAiService(): Promise<{ success: boolean; message: string; service: string }> {
        try {
            const assetGenerator = new AssetGenerator();
            return await assetGenerator.testAiConfiguration();
        } catch (error) {
            return {
                success: false,
                message: 'Failed to test image AI service',
                service: 'unknown'
            };
        }
    }

    private async testVideoAiService(): Promise<{ success: boolean; message: string; service: string }> {
        try {
            const videoGenerator = new VideoGenerator();
            return await videoGenerator.testVideoAiConfiguration();
        } catch (error) {
            return {
                success: false,
                message: 'Failed to test video AI service',
                service: 'unknown'
            };
        }
    }

    private async testAudioAiService(): Promise<{ success: boolean; message: string; service: string }> {
        try {
            const audioGenerator = new AudioGenerator();
            return await audioGenerator.testAudioAiConfiguration();
        } catch (error) {
            return {
                success: false,
                message: 'Failed to test audio AI service',
                service: 'unknown'
            };
        }
    }

    private async testVoiceAiService(): Promise<{ success: boolean; message: string; service: string }> {
        try {
            const voiceGenerator = new VoiceGenerator();
            return await voiceGenerator.testVoiceAiConfiguration();
        } catch (error) {
            return {
                success: false,
                message: 'Failed to test voice AI service',
                service: 'unknown'
            };
        }
    }

    private formatDemoResults(result: any): string {
        const parts = ['🎮 Game Extension Helper Demo Results:'];

        if (result.projectAnalysis) {
            parts.push(`✅ Project analyzed: ${result.projectAnalysis.type} project`);
        }

        if (result.taskGeneration) {
            parts.push(`✅ Task configuration generated`);
        }

        if (result.assetGeneration) {
            const { images, videos, audio, voices } = result.assetGeneration;
            
            if (images && images.length > 0) {
                parts.push(`🖼️ Generated ${images.length} images`);
            }
            
            if (videos && videos.length > 0) {
                parts.push(`🎬 Generated ${videos.length} videos`);
            }
            
            if (audio && audio.length > 0) {
                parts.push(`🎵 Generated ${audio.length} audio files`);
            }
            
            if (voices && voices.length > 0) {
                parts.push(`🗣️ Generated ${voices.length} character voices`);
            }
        }

        parts.push('📁 Check the assets/ folder for generated content');
        
        return parts.join('\n');
    }

    private formatConfigTestResults(results: any): string {
        const parts = ['🔧 AI Service Configuration Test Results:'];

        // Image AI
        if (results.imageAi.success) {
            parts.push(`✅ Image AI (${results.imageAi.service}): ${results.imageAi.message}`);
        } else {
            parts.push(`❌ Image AI: ${results.imageAi.message}`);
        }

        // Video AI
        if (results.videoAi.success) {
            parts.push(`✅ Video AI (${results.videoAi.service}): ${results.videoAi.message}`);
        } else {
            parts.push(`❌ Video AI: ${results.videoAi.message}`);
        }

        // Audio AI
        if (results.audioAi.success) {
            parts.push(`✅ Audio AI (${results.audioAi.service}): ${results.audioAi.message}`);
        } else {
            parts.push(`❌ Audio AI: ${results.audioAi.message}`);
        }

        // Voice AI
        if (results.voiceAi.success) {
            parts.push(`✅ Voice AI (${results.voiceAi.service}): ${results.voiceAi.message}`);
        } else {
            parts.push(`❌ Voice AI: ${results.voiceAi.message}`);
        }

        const successCount = [results.imageAi, results.videoAi, results.audioAi, results.voiceAi]
            .filter(r => r.success).length;

        if (successCount === 0) {
            parts.push('\n⚠️ No AI services are properly configured. Please check your settings.');
            parts.push('💡 Configure at least one AI service to use the asset generation features.');
        } else if (successCount < 4) {
            parts.push(`\n✨ ${successCount}/4 AI services configured. You can generate ${this.getAvailableAssetTypes(results)}.`);
        } else {
            parts.push('\n🎉 All AI services configured! You can generate images, videos, audio, and character voices.');
        }

        return parts.join('\n');
    }

    private getAvailableAssetTypes(results: any): string {
        const types = [];
        if (results.imageAi.success) {
            types.push('images');
        }
        if (results.videoAi.success) {
            types.push('videos');
        }
        if (results.audioAi.success) {
            types.push('audio');
        }
        if (results.voiceAi.success) {
            types.push('character voices');
        }
        return types.join(', ');
    }
}

/**
 * Register demo commands with VS Code
 */
export function registerDemoCommands(context: vscode.ExtensionContext): void {
    const demo = new WorkflowDemo();

    // Register platformer demo command
    const platformerDemoCommand = vscode.commands.registerCommand(
        'gameExtensionHelper.runPlatformerDemo',
        () => demo.runPlatformerDemo()
    );

    // Register configuration test command
    const configTestCommand = vscode.commands.registerCommand(
        'gameExtensionHelper.testAllConfigurations',
        () => demo.runConfigurationTest()
    );

    context.subscriptions.push(platformerDemoCommand, configTestCommand);
}
