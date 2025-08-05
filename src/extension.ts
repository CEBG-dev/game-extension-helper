// Video asset generator function
async function generateVideoAsset(videoGenerator: VideoGenerator) {
    const videoType = await vscode.window.showQuickPick([
        'Cutscene',
        'Intro Animation',
        'Gameplay Clip',
        'UI Animation',
        'Effect Clip'
    ], {
        placeHolder: 'Select the type of video asset to generate'
    });

    if (!videoType) {
        return;
    }

    const description = await vscode.window.showInputBox({
        prompt: 'Describe the video you want to generate',
        placeHolder: 'e.g., Hero running through forest, 3D style'
    });

    if (!description) {
        return;
    }

    const durationStr = await vscode.window.showInputBox({
        prompt: 'Enter video duration in seconds (default: 3)',
        placeHolder: '3'
    });
    const duration = durationStr ? parseInt(durationStr, 10) : 3;

    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Generating video asset...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            const generatedVideo = await videoGenerator.generateVideo(videoType, description, duration);
            progress.report({ increment: 100 });

            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (!workspaceFolder) {
                vscode.window.showErrorMessage('No workspace folder found');
                return;
            }
            const assetsFolder = vscode.Uri.joinPath(workspaceFolder.uri, 'assets');
            await vscode.workspace.fs.createDirectory(assetsFolder);
            const videoPath = vscode.Uri.joinPath(assetsFolder, `generated_video_${Date.now()}.mp4`);
            await vscode.workspace.fs.writeFile(videoPath, generatedVideo);
            vscode.window.showInformationMessage('Video asset generated successfully!');
            await vscode.commands.executeCommand('vscode.open', videoPath);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error generating video asset: ${error}`);
    }
}

// Audio asset generator function
async function generateAudioAsset(audioGenerator: AudioGenerator) {
    const audioType = await vscode.window.showQuickPick([
        'Background Music',
        'Sound Effect',
        'Ambient Sound',
        'UI Sound'
    ], {
        placeHolder: 'Select the type of audio asset to generate'
    });

    if (!audioType) {
        return;
    }

    const description = await vscode.window.showInputBox({
        prompt: 'Describe the audio you want to generate',
        placeHolder: 'e.g., Calm forest background music, orchestral style'
    });

    if (!description) {
        return;
    }

    const durationStr = await vscode.window.showInputBox({
        prompt: 'Enter audio duration in seconds (default: 10)',
        placeHolder: '10'
    });
    const duration = durationStr ? parseInt(durationStr, 10) : 10;

    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Generating audio asset...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            const generatedAudio = await audioGenerator.generateAudio(audioType, description, duration);
            progress.report({ increment: 100 });

            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (!workspaceFolder) {
                vscode.window.showErrorMessage('No workspace folder found');
                return;
            }
            const assetsFolder = vscode.Uri.joinPath(workspaceFolder.uri, 'assets');
            await vscode.workspace.fs.createDirectory(assetsFolder);
            const audioPath = vscode.Uri.joinPath(assetsFolder, `generated_audio_${Date.now()}.wav`);
            await vscode.workspace.fs.writeFile(audioPath, generatedAudio);
            vscode.window.showInformationMessage('Audio asset generated successfully!');
            await vscode.commands.executeCommand('vscode.open', audioPath);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error generating audio asset: ${error}`);
    }
}

// Voice asset generator function
async function generateVoiceAsset(voiceGenerator: VoiceGenerator) {
    const characterName = await vscode.window.showInputBox({
        prompt: 'Enter the character name for the voice asset',
        placeHolder: 'e.g., Hero, Villain, Narrator'
    });
    if (!characterName) {
        return;
    }

    const text = await vscode.window.showInputBox({
        prompt: 'Enter the text to synthesize as voice',
        placeHolder: 'e.g., Welcome to the adventure!'
    });
    if (!text) {
        return;
    }

    // Collect additional character profile info
    const gender = await vscode.window.showQuickPick(['male', 'female', 'neutral'], { placeHolder: 'Select gender' });
    if (!gender) { return; }
    const age = await vscode.window.showQuickPick(['child', 'young', 'adult', 'elderly'], { placeHolder: 'Select age' });
    if (!age) { return; }
    const personality = await vscode.window.showQuickPick([
        'heroic', 'villainous', 'mysterious', 'cheerful', 'serious', 'playful', 'wise', 'angry'
    ], { placeHolder: 'Select personality' });
    if (!personality) { return; }

    // Optional fields
    const accent = await vscode.window.showInputBox({ prompt: 'Accent (optional)', placeHolder: 'e.g., British, American' });
    const pitch = await vscode.window.showQuickPick(['low', 'medium', 'high'], { placeHolder: 'Select pitch (optional)' });
    const speed = await vscode.window.showQuickPick(['slow', 'normal', 'fast'], { placeHolder: 'Select speed (optional)' });

    const characterProfile: any = {
        characterId: characterName.toLowerCase().replace(/\s+/g, '_'),
        characterName,
        gender,
        age,
        personality,
        accent: accent || undefined,
        pitch: pitch || undefined,
        speed: speed || undefined
    };

    const request: any = {
        text,
        characterProfile
    };

    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Generating voice asset...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            const generatedVoice = await voiceGenerator.generateCharacterVoice(request);
            progress.report({ increment: 100 });

            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (!workspaceFolder) {
                vscode.window.showErrorMessage('No workspace folder found');
                return;
            }
            const assetsFolder = vscode.Uri.joinPath(workspaceFolder.uri, 'assets');
            await vscode.workspace.fs.createDirectory(assetsFolder);
            const voicePath = vscode.Uri.joinPath(assetsFolder, `generated_voice_${Date.now()}.wav`);
            await vscode.workspace.fs.writeFile(voicePath, generatedVoice);
            vscode.window.showInformationMessage('Voice asset generated successfully!');
            await vscode.commands.executeCommand('vscode.open', voicePath);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error generating voice asset: ${error}`);
    }
}
import * as vscode from 'vscode';
import { ProjectAnalyzer } from './agents/ProjectAnalyzer';
import { AssetGenerator } from './agents/AssetGenerator';
import { VideoGenerator } from './agents/VideoGenerator';
import { AudioGenerator } from './agents/AudioGenerator';
import { VoiceGenerator } from './agents/VoiceGenerator';
import { TaskConfigGenerator } from './agents/TaskConfigGenerator';
import { WorkflowOrchestrator } from './agents/WorkflowOrchestrator';
import { MCPClient } from './mcp/MCPClient';
import { GameExtensionPanel } from './panels/GameExtensionPanel';
import { ProjectViewProvider } from './views/ProjectViewProvider';
import { AssetViewProvider } from './views/AssetViewProvider';
import { MCPViewProvider } from './views/MCPViewProvider';
import { TaskViewProvider } from './views/TaskViewProvider';
import { registerDemoCommands } from './demo/WorkflowDemo';

export function activate(context: vscode.ExtensionContext) {
    try {
        // Use both console.log and showInformationMessage for debugging
        console.log('Game Extension Helper is now active!');
        
        // Show activation message
        vscode.window.showInformationMessage('Game Extension Helper activated successfully!');

        // Initialize agents
        const projectAnalyzer = new ProjectAnalyzer();
        const assetGenerator = new AssetGenerator();
        const videoGenerator = new VideoGenerator();
        const audioGenerator = new AudioGenerator();
        const voiceGenerator = new VoiceGenerator();
        const taskConfigGenerator = new TaskConfigGenerator();
        const workflowOrchestrator = new WorkflowOrchestrator();
        const mcpClient = new MCPClient();

        // Add MCP client to subscriptions for proper disposal
        context.subscriptions.push(mcpClient);

        // Initialize view providers
        const projectViewProvider = new ProjectViewProvider(context);
        const assetViewProvider = new AssetViewProvider(context);
        const mcpViewProvider = new MCPViewProvider();
        const taskViewProvider = new TaskViewProvider(context);

        // Register view providers
        vscode.window.registerTreeDataProvider('gameExtensionHelper.projectView', projectViewProvider);
        vscode.window.registerTreeDataProvider('gameExtensionHelper.assetView', assetViewProvider);
        vscode.window.registerTreeDataProvider('gameExtensionHelper.mcpView', mcpViewProvider);
        vscode.window.registerTreeDataProvider('gameExtensionHelper.taskView', taskViewProvider);

        // Set context to show views (this should make the activity bar icon appear)
        vscode.commands.executeCommand('setContext', 'gameExtensionHelper.active', true);
        
        console.log('Game Extension Helper: View providers registered and context set');

        // Listen for configuration changes
        const configListener = vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration('gameExtensionHelper')) {
                console.log('Game Extension Helper configuration changed');
                const config = vscode.workspace.getConfiguration('gameExtensionHelper');
                
                // Log the current configuration
                const currentConfig = {
                    aiService: {
                        endpoint: config.get('aiService.endpoint', ''),
                        apiKey: config.get('aiService.apiKey', ''),
                        model: config.get('aiService.model', '')
                    },
                    imageAiService: {
                        endpoint: config.get('imageAiService.endpoint', ''),
                        apiKey: config.get('imageAiService.apiKey', ''),
                        model: config.get('imageAiService.model', '')
                    },
                    videoAiService: {
                        endpoint: config.get('videoAiService.endpoint', ''),
                        apiKey: config.get('videoAiService.apiKey', ''),
                        model: config.get('videoAiService.model', '')
                    },
                    audioAiService: {
                        endpoint: config.get('audioAiService.endpoint', ''),
                        apiKey: config.get('audioAiService.apiKey', ''),
                        model: config.get('audioAiService.model', '')
                    },
                    voiceAiService: {
                        endpoint: config.get('voiceAiService.endpoint', ''),
                        apiKey: config.get('voiceAiService.apiKey', ''),
                        model: config.get('voiceAiService.model', '')
                    }
                };
                
                console.log('Updated configuration:', currentConfig);
            }
        });
        
        context.subscriptions.push(configListener);

        // Register commands
        const commands = [
            // Test command for debugging
            vscode.commands.registerCommand('gameExtensionHelper.test', () => {
                vscode.window.showInformationMessage('Game Extension Helper test command works!');
                console.log('Test command executed successfully');
            }),

            // AI Configuration panel command
            vscode.commands.registerCommand('gameExtensionHelper.openAiConfigPanel', () => {
                // This will open the main panel which contains AI configuration
                GameExtensionPanel.createOrShow(context.extensionUri, context);
                // Send a message to the panel to focus on AI configuration section
                vscode.commands.executeCommand('gameExtensionHelper.focusAiConfig');
            }),

            // Focus AI Config section in the main panel
            vscode.commands.registerCommand('gameExtensionHelper.focusAiConfig', () => {
                // If the main panel is open, send a message to focus on AI config
                if (GameExtensionPanel.currentPanel) {
                    // We'll implement this method in GameExtensionPanel
                    GameExtensionPanel.currentPanel.focusAiConfigSection();
                } else {
                    // If panel is not open, open it first
                    GameExtensionPanel.createOrShow(context.extensionUri, context);
                }
                console.log('Focusing on AI configuration section');
            }),

            // Main panel command
            vscode.commands.registerCommand('gameExtensionHelper.openPanel', () => {
                GameExtensionPanel.createOrShow(context.extensionUri, context);
            }),

            // Complete workflow execution
            vscode.commands.registerCommand('gameExtensionHelper.executeCompleteWorkflow', async (data?: any) => {
                try {
                    const result = await workflowOrchestrator.executeCompleteWorkflow(data);
                    
                    if (result.success) {
                        // Show results to user
                        const message = `Workflow completed successfully!\n` +
                                      `Game Type: ${result.analysis.gameType}\n` +
                                      `Platform: ${result.analysis.targetPlatform}\n` +
                                      `Tasks Generated: ${result.taskConfigs.length}\n` +
                                      `Assets Generated: ${result.generatedAssets.length}`;
                        
                        vscode.window.showInformationMessage(message, 'View Results', 'Open Assets Folder')
                            .then(selection => {
                                if (selection === 'View Results') {
                                    // Show detailed results in a new document
                                    showWorkflowResults(result);
                                } else if (selection === 'Open Assets Folder') {
                                    // Open assets folder if it exists
                                    openAssetsFolder();
                                }
                            });
                    } else {
                        vscode.window.showErrorMessage(`Workflow failed: ${result.message}`);
                    }
                } catch (error) {
                    vscode.window.showErrorMessage(`Failed to execute workflow: ${error}`);
                }
            }),

            // Task configuration generator
            vscode.commands.registerCommand('gameExtensionHelper.generateTaskConfig', async (data?: any) => {
                await generateGameTaskConfiguration(taskConfigGenerator, data);
            }),

            // Task configuration management
            vscode.commands.registerCommand('gameExtensionHelper.manageTaskConfig', async (data?: any) => {
                await manageGameTaskConfiguration(taskConfigGenerator, data);
            }),

            // Task configuration validation
            vscode.commands.registerCommand('gameExtensionHelper.validateTaskConfig', async () => {
                const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
                if (!workspaceFolder) {
                    vscode.window.showErrorMessage('No workspace folder found');
                    return;
                }
                await validateTaskConfiguration(taskConfigGenerator, workspaceFolder);
            }),

            // Task configuration loading
            vscode.commands.registerCommand('gameExtensionHelper.loadTaskConfig', async () => {
                const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
                if (!workspaceFolder) {
                    vscode.window.showErrorMessage('No workspace folder found');
                    return;
                }
                await loadTaskConfiguration(taskConfigGenerator, workspaceFolder);
            }),


            // Game asset generator
            vscode.commands.registerCommand('gameExtensionHelper.generateGameAsset', async () => {
                await generateGameAsset(assetGenerator);
            }),

            // Video asset generator
            vscode.commands.registerCommand('gameExtensionHelper.generateVideoAsset', async () => {
                await generateVideoAsset(videoGenerator);
            }),

            // Audio asset generator
            vscode.commands.registerCommand('gameExtensionHelper.generateAudioAsset', async () => {
                await generateAudioAsset(audioGenerator);
            }),

            // Voice asset generator
            vscode.commands.registerCommand('gameExtensionHelper.generateVoiceAsset', async () => {
                await generateVoiceAsset(voiceGenerator);
            }),

            // MCP connection commands
            vscode.commands.registerCommand('gameExtensionHelper.connectBlender', () => {
                connectToBlender(mcpClient);
            }),

            vscode.commands.registerCommand('gameExtensionHelper.connectCocosCreator', () => {
                connectToCocosCreator(mcpClient);
            }),

            vscode.commands.registerCommand('gameExtensionHelper.connectAllMCPServers', () => {
                connectAllMCPServers(mcpClient);
            }),

            // Cocos Creator commands
            vscode.commands.registerCommand('gameExtensionHelper.createCocosScene', () => {
                createCocosScene(mcpClient);
            }),

            vscode.commands.registerCommand('gameExtensionHelper.createCocosNode', () => {
                createCocosNode(mcpClient);
            }),

            vscode.commands.registerCommand('gameExtensionHelper.importCocosAsset', () => {
                importCocosAsset(mcpClient);
            }),

            vscode.commands.registerCommand('gameExtensionHelper.buildCocosProject', () => {
                buildCocosProject(mcpClient);
            }),

            vscode.commands.registerCommand('gameExtensionHelper.getCocosProjectInfo', () => {
                getCocosProjectInfo(mcpClient);
            }),

            // Project analysis
            vscode.commands.registerCommand('gameExtensionHelper.showProjectAnalysis', async () => {
                await showProjectAnalysis(projectAnalyzer);
            }),

            // Task view commands
            vscode.commands.registerCommand('gameExtensionHelper.executeTaskAction', async (actionName: string) => {
                await executeTaskAction(actionName, taskConfigGenerator, taskViewProvider);
            }),

            vscode.commands.registerCommand('gameExtensionHelper.openTaskConfig', async (taskConfig: any) => {
                await openTaskConfiguration(taskConfig);
            }),

            // 测试通用AI服务配置
            vscode.commands.registerCommand('gameExtensionHelper.testAiConfig', async () => {
                try {
                    const config = vscode.workspace.getConfiguration('gameExtensionHelper');
                    const endpoint = config.get<string>('aiService.endpoint', '');
                    const apiKey = config.get<string>('aiService.apiKey', '');
                    const model = config.get<string>('aiService.model', 'gpt-4');

                    if (!endpoint || !apiKey) {
                        vscode.window.showErrorMessage('❌ General AI service not configured. Please set endpoint and API key.');
                        return;
                    }

                    // 简单的配置验证测试
                    const testResult = {
                        success: true,
                        message: `General AI service configured: ${model} at ${endpoint.substring(0, 30)}...`
                    };

                    if (testResult.success) {
                        vscode.window.showInformationMessage(`✅ ${testResult.message}`);
                    } else {
                        vscode.window.showErrorMessage(`❌ ${testResult.message}`);
                    }
                } catch (error) {
                    vscode.window.showErrorMessage(`❌ Failed to test general AI configuration: ${error}`);
                }
            }),

            // Debug command to check configuration
            vscode.commands.registerCommand('gameExtensionHelper.debugConfig', async () => {
                const config = vscode.workspace.getConfiguration('gameExtensionHelper');
                const allConfig = {
                    aiService: {
                        endpoint: config.get('aiService.endpoint', ''),
                        apiKey: config.get('aiService.apiKey', ''),
                        model: config.get('aiService.model', '')
                    },
                    imageAiService: {
                        endpoint: config.get('imageAiService.endpoint', ''),
                        apiKey: config.get('imageAiService.apiKey', ''),
                        model: config.get('imageAiService.model', '')
                    },
                    videoAiService: {
                        endpoint: config.get('videoAiService.endpoint', ''),
                        apiKey: config.get('videoAiService.apiKey', ''),
                        model: config.get('videoAiService.model', '')
                    },
                    audioAiService: {
                        endpoint: config.get('audioAiService.endpoint', ''),
                        apiKey: config.get('audioAiService.apiKey', ''),
                        model: config.get('audioAiService.model', '')
                    },
                    voiceAiService: {
                        endpoint: config.get('voiceAiService.endpoint', ''),
                        apiKey: config.get('voiceAiService.apiKey', ''),
                        model: config.get('voiceAiService.model', '')
                    }
                };
                
                console.log('Current Complete AI Configuration:', allConfig);
                
                // 检查是否有任何配置不为空
                const hasAnyConfig = Object.values(allConfig).some(service => 
                    service.endpoint || service.apiKey || service.model
                );
                
                if (hasAnyConfig) {
                    vscode.window.showInformationMessage(
                        `AI Configurations loaded successfully. Check console for details.`
                    );
                } else {
                    vscode.window.showWarningMessage(
                        `No AI configurations found. All settings are empty.`
                    );
                }
            }),

            // Test configuration persistence command
            vscode.commands.registerCommand('gameExtensionHelper.testConfigPersistence', async () => {
                try {
                    const config = vscode.workspace.getConfiguration('gameExtensionHelper');
                    const testData = {
                        endpoint: 'https://api.test.com/v1',
                        apiKey: 'test-key-' + Date.now(),
                        model: 'test-model'
                    };
                    
                    // Save test configuration
                    await config.update('aiService.endpoint', testData.endpoint, vscode.ConfigurationTarget.Global);
                    await config.update('aiService.apiKey', testData.apiKey, vscode.ConfigurationTarget.Global);
                    await config.update('aiService.model', testData.model, vscode.ConfigurationTarget.Global);
                    
                    // Wait a bit for the configuration to be saved
                    await new Promise(resolve => setTimeout(resolve, 100));
                    
                    // Read back configuration
                    const newConfig = vscode.workspace.getConfiguration('gameExtensionHelper');
                    const readBack = {
                        endpoint: newConfig.get('aiService.endpoint', ''),
                        apiKey: newConfig.get('aiService.apiKey', ''),
                        model: newConfig.get('aiService.model', '')
                    };
                    
                    console.log('Test data saved:', testData);
                    console.log('Test data read back:', readBack);
                    
                    // Check if values match
                    const matches = testData.endpoint === readBack.endpoint &&
                                  testData.apiKey === readBack.apiKey &&
                                  testData.model === readBack.model;
                    
                    if (matches) {
                        vscode.window.showInformationMessage(
                            `✅ Configuration persistence test PASSED`
                        );
                    } else {
                        vscode.window.showErrorMessage(
                            `❌ Configuration persistence test FAILED. Check console for details.`
                        );
                    }
                } catch (error) {
                    console.error('Configuration persistence test error:', error);
                    vscode.window.showErrorMessage(
                        `❌ Configuration persistence test ERROR: ${error}`
                    );
                }
            }),

            // 测试图片AI服务配置
            vscode.commands.registerCommand('gameExtensionHelper.testImageAiConfig', async () => {
                const result = await assetGenerator.testAiConfiguration();
                if (result.success) {
                    vscode.window.showInformationMessage(`✅ ${result.message}`);
                } else {
                    vscode.window.showErrorMessage(`❌ ${result.message}`);
                }
            }),

            // 测试视频AI服务配置
            vscode.commands.registerCommand('gameExtensionHelper.testVideoAiConfig', async () => {
                const result = await videoGenerator.testVideoAiConfiguration();
                if (result.success) {
                    vscode.window.showInformationMessage(`✅ ${result.message}`);
                } else {
                    vscode.window.showErrorMessage(`❌ ${result.message}`);
                }
            }),

            // 测试音频AI服务配置
            vscode.commands.registerCommand('gameExtensionHelper.testAudioAiConfig', async () => {
                const result = await audioGenerator.testAudioAiConfiguration();
                if (result.success) {
                    vscode.window.showInformationMessage(`✅ ${result.message}`);
                } else {
                    vscode.window.showErrorMessage(`❌ ${result.message}`);
                }
            }),

            // 测试语音AI服务配置
            vscode.commands.registerCommand('gameExtensionHelper.testVoiceAiConfig', async () => {
                const result = await voiceGenerator.testVoiceAiConfiguration();
                if (result.success) {
                    vscode.window.showInformationMessage(`✅ ${result.message}`);
                } else {
                    vscode.window.showErrorMessage(`❌ ${result.message}`);
                }
            })
        ];

        // Add all commands to subscriptions
        commands.forEach(command => context.subscriptions.push(command));

        // Register the panel serializer
        if (vscode.window.registerWebviewPanelSerializer) {
            vscode.window.registerWebviewPanelSerializer(GameExtensionPanel.viewType, {
                async deserializeWebviewPanel(webviewPanel: vscode.WebviewPanel, state: any) {
                    GameExtensionPanel.revive(webviewPanel, context.extensionUri, context);
                }
            });
        }

        console.log('Game Extension Helper: All features initialized successfully');
        
    } catch (error) {
        console.error('Error during Game Extension Helper activation:', error);
        vscode.window.showErrorMessage(`Game Extension Helper activation failed: ${error}`);
    }
}

async function generateGameTaskConfiguration(taskConfigGenerator: TaskConfigGenerator, webviewData?: any) {
    let taskType: string | undefined;
    let userInput: string | undefined;

    // Use data from webview if provided, otherwise show UI prompts
    if (webviewData) {
        taskType = webviewData.type ? `${webviewData.type.charAt(0).toUpperCase()}${webviewData.type.slice(1)} Tasks` : undefined;
        userInput = webviewData.description;
    } else {
        taskType = await vscode.window.showQuickPick([
            'Quest Tasks',
            'Battle Tasks',
            'Puzzle Tasks',
            'Collection Tasks',
            'Social Tasks',
            'Achievement Tasks',
            'Custom Tasks'
        ], {
            placeHolder: 'Select the type of game tasks to generate'
        });

        if (!taskType) {
            return;
        }

        userInput = await vscode.window.showInputBox({
            prompt: 'Describe the game tasks you want to generate',
            placeHolder: 'e.g., Create a series of beginner quests for a fantasy RPG with monsters and treasure'
        });
    }

    if (!userInput) {
        return;
    }

    try {
        const progressTitle = webviewData ? 
            `Generating ${webviewData.quantity || 1} ${webviewData.type || 'task'} configuration(s)...` : 
            'Generating game task configuration...';

        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: progressTitle,
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (!workspaceFolder) {
                vscode.window.showErrorMessage('No workspace folder found');
                return;
            }

            // Load existing task configurations if available
            const existingTasksPath = vscode.Uri.joinPath(workspaceFolder.uri, 'game_tasks.json');
            let existingTasks = undefined;
            try {
                const existingContent = await vscode.workspace.fs.readFile(existingTasksPath);
                const existingData = JSON.parse(existingContent.toString());
                existingTasks = existingData.tasks;
            } catch (error) {
                // No existing tasks file, which is fine
            }

            progress.report({ increment: 30 });

            // Generate task configuration
            const taskConfigs = await taskConfigGenerator.generateTaskConfig(
                userInput,
                workspaceFolder.uri.fsPath,
                existingTasks
            );

            progress.report({ increment: 80 });

            if (taskConfigs.length === 0) {
                const message = 'No task configurations were generated';
                vscode.window.showWarningMessage(message);
                
                // Update panel if available
                if (GameExtensionPanel.currentPanel) {
                    GameExtensionPanel.currentPanel.updateTaskGenerationStatus('error', message);
                }
                return;
            }

            // Save the generated configuration
            const outputPath = vscode.Uri.joinPath(workspaceFolder.uri, 'game_tasks.json');
            await taskConfigGenerator.saveTaskConfig(taskConfigs, outputPath.fsPath);
            
            progress.report({ increment: 100 });

            // Show preview of generated tasks
            const taskNames = taskConfigs.map(task => `• ${task.name} (${task.type})`).join('\n');
            const message = `Generated ${taskConfigs.length} task configuration(s):\n\n${taskNames}`;
            
            // Update panel if available
            if (GameExtensionPanel.currentPanel) {
                GameExtensionPanel.currentPanel.updateTaskGenerationStatus('success', 
                    `Generated ${taskConfigs.length} task configuration(s) successfully!`);
                GameExtensionPanel.currentPanel.showTaskGenerationResult(taskConfigs);
            }
            
            const action = await vscode.window.showInformationMessage(
                message,
                'Open File',
                'Generate More',
                'Close'
            );

            if (action === 'Open File') {
                const document = await vscode.workspace.openTextDocument(outputPath);
                await vscode.window.showTextDocument(document);
            } else if (action === 'Generate More') {
                // Recursively call this function to generate more tasks
                await generateGameTaskConfiguration(taskConfigGenerator);
            }
        });
    } catch (error) {
        const errorMessage = `Error generating game task configuration: ${error}`;
        vscode.window.showErrorMessage(errorMessage);
        
        // Update panel if available
        if (GameExtensionPanel.currentPanel) {
            GameExtensionPanel.currentPanel.updateTaskGenerationStatus('error', errorMessage);
        }
    }
}

async function manageGameTaskConfiguration(taskConfigGenerator: TaskConfigGenerator, data?: any) {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
        vscode.window.showErrorMessage('No workspace folder found');
        return;
    }

    const action = await vscode.window.showQuickPick([
        'View Existing Tasks',
        'Load Task Configuration',
        'Generate New Tasks',
        'Validate Task Configuration'
    ], {
        placeHolder: 'Select task configuration action'
    });

    if (!action) {
        return;
    }

    try {
        switch (action) {
            case 'View Existing Tasks':
                await viewExistingTasks(taskConfigGenerator, workspaceFolder);
                break;
            case 'Load Task Configuration':
                await loadTaskConfiguration(taskConfigGenerator, workspaceFolder);
                break;
            case 'Generate New Tasks':
                await generateGameTaskConfiguration(taskConfigGenerator);
                break;
            case 'Validate Task Configuration':
                await validateTaskConfiguration(taskConfigGenerator, workspaceFolder);
                break;
        }
    } catch (error) {
        vscode.window.showErrorMessage(`Error managing task configuration: ${error}`);
    }
}

async function viewExistingTasks(taskConfigGenerator: TaskConfigGenerator, workspaceFolder: vscode.WorkspaceFolder) {
    const tasksPath = vscode.Uri.joinPath(workspaceFolder.uri, 'game_tasks.json');
    
    try {
        const existingTasks = await taskConfigGenerator.loadTaskConfig(tasksPath.fsPath);
        
        if (existingTasks.length === 0) {
            vscode.window.showInformationMessage('No existing task configurations found');
            return;
        }

        const taskItems = existingTasks.map(task => ({
            label: task.name,
            detail: task.description,
            description: `${task.type} - ${task.difficulty}`,
            task: task
        }));

        const selectedItem = await vscode.window.showQuickPick(taskItems, {
            placeHolder: `Select a task to view details (${existingTasks.length} tasks found)`
        });

        if (selectedItem) {
            const taskDetails = JSON.stringify(selectedItem.task, null, 2);
            const doc = await vscode.workspace.openTextDocument({
                content: taskDetails,
                language: 'json'
            });
            await vscode.window.showTextDocument(doc);
        }
    } catch (error) {
        vscode.window.showWarningMessage('No existing task configuration file found');
    }
}

async function loadTaskConfiguration(taskConfigGenerator: TaskConfigGenerator, workspaceFolder: vscode.WorkspaceFolder) {
    const fileUri = await vscode.window.showOpenDialog({
        canSelectFiles: true,
        canSelectFolders: false,
        canSelectMany: false,
        filters: {
            'JSON Files': ['json']
        },
        title: 'Select task configuration file'
    });

    if (!fileUri || fileUri.length === 0) {
        return;
    }

    try {
        const tasks = await taskConfigGenerator.loadTaskConfig(fileUri[0].fsPath);
        
        if (tasks.length === 0) {
            vscode.window.showWarningMessage('No valid tasks found in the selected file');
            return;
        }

        const saveUri = vscode.Uri.joinPath(workspaceFolder.uri, 'game_tasks.json');
        await taskConfigGenerator.saveTaskConfig(tasks, saveUri.fsPath);
        
        vscode.window.showInformationMessage(`Loaded ${tasks.length} task(s) from configuration file`);
    } catch (error) {
        vscode.window.showErrorMessage(`Error loading task configuration: ${error}`);
    }
}

async function validateTaskConfiguration(taskConfigGenerator: TaskConfigGenerator, workspaceFolder: vscode.WorkspaceFolder) {
    const tasksPath = vscode.Uri.joinPath(workspaceFolder.uri, 'game_tasks.json');
    
    try {
        const tasks = await taskConfigGenerator.loadTaskConfig(tasksPath.fsPath);
        
        if (tasks.length === 0) {
            vscode.window.showWarningMessage('No task configuration found to validate');
            return;
        }

        // Basic validation checks
        const validationResults = [];
        const errors = [];

        for (const task of tasks) {
            const taskErrors = [];
            
            // Check required fields
            if (!task.name || task.name.trim() === '') {
                taskErrors.push('Missing task name');
            }
            
            if (!task.description || task.description.trim() === '') {
                taskErrors.push('Missing task description');
            }
            
            if (!task.objectives || task.objectives.length === 0) {
                taskErrors.push('No objectives defined');
            }
            
            if (!task.rewards || task.rewards.length === 0) {
                taskErrors.push('No rewards defined');
            }
            
            if (taskErrors.length > 0) {
                errors.push(`Task "${task.name || 'Unknown'}": ${taskErrors.join(', ')}`);
            } else {
                validationResults.push(`✓ Task "${task.name}" is valid`);
            }
        }

        // Show validation results
        let message = `Validation completed for ${tasks.length} task(s):\n\n`;
        
        if (validationResults.length > 0) {
            message += 'Valid tasks:\n' + validationResults.join('\n') + '\n\n';
        }
        
        if (errors.length > 0) {
            message += 'Issues found:\n' + errors.join('\n');
        }

        const doc = await vscode.workspace.openTextDocument({
            content: message,
            language: 'plaintext'
        });
        
        await vscode.window.showTextDocument(doc);
        
        if (errors.length === 0) {
            vscode.window.showInformationMessage('All task configurations are valid!');
        } else {
            vscode.window.showWarningMessage(`Found ${errors.length} validation issue(s)`);
        }
        
    } catch (error) {
        vscode.window.showErrorMessage(`Error validating task configuration: ${error}`);
    }
}

async function generateGameAsset(assetGenerator: AssetGenerator) {
    const assetType = await vscode.window.showQuickPick([
        'Character Sprite',
        'Background Image',
        'UI Icon',
        'Texture',
        'Animated Sprite'
    ], {
        placeHolder: 'Select the type of game asset to generate'
    });

    if (!assetType) {
        return;
    }

    const description = await vscode.window.showInputBox({
        prompt: 'Describe the asset you want to generate',
        placeHolder: 'e.g., A fantasy warrior with sword and shield, pixel art style'
    });

    if (!description) {
        return;
    }

    const styleReference = await vscode.window.showOpenDialog({
        canSelectFiles: true,
        canSelectFolders: false,
        canSelectMany: false,
        filters: {
            'Images': ['png', 'jpg', 'jpeg', 'gif', 'bmp']
        },
        title: 'Select a style reference image (optional)'
    });

    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Generating game asset...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });

            const styleReferencePath = styleReference?.[0]?.fsPath;
            const generatedAsset = await assetGenerator.generateAsset(assetType, description, styleReferencePath);
            progress.report({ increment: 100 });

            // Save the generated asset
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (!workspaceFolder) {
                vscode.window.showErrorMessage('No workspace folder found');
                return;
            }

            const assetsFolder = vscode.Uri.joinPath(workspaceFolder.uri, 'assets');
            await vscode.workspace.fs.createDirectory(assetsFolder);
            
            const assetPath = vscode.Uri.joinPath(assetsFolder, `generated_${Date.now()}.png`);
            await vscode.workspace.fs.writeFile(assetPath, generatedAsset);
            
            vscode.window.showInformationMessage('Game asset generated successfully!');
            
            // Open the generated asset
            await vscode.commands.executeCommand('vscode.open', assetPath);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error generating game asset: ${error}`);
    }
}

async function connectToBlender(mcpClient: MCPClient) {
    const blenderPath = vscode.workspace.getConfiguration('gameExtensionHelper').get<string>('blender.executablePath');
    
    if (!blenderPath) {
        const path = await vscode.window.showInputBox({
            prompt: 'Enter the path to Blender executable',
            placeHolder: '/Applications/Blender.app/Contents/MacOS/Blender'
        });
        
        if (!path) {
            return;
        }
        
        await vscode.workspace.getConfiguration('gameExtensionHelper').update('blender.executablePath', path, vscode.ConfigurationTarget.Global);
        
        try {
            vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Connecting to Blender...',
                cancellable: false
            }, async (progress) => {
                progress.report({ increment: 0 });
                
                const success = await mcpClient.connectToBlender(path);
                progress.report({ increment: 100 });
                
                if (success) {
                    vscode.window.showInformationMessage('Successfully connected to Blender!');
                } else {
                    vscode.window.showErrorMessage('Failed to connect to Blender');
                }
            });
        } catch (error) {
            vscode.window.showErrorMessage(`Error connecting to Blender: ${error}`);
        }
    } else {
        try {
            vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Connecting to Blender...',
                cancellable: false
            }, async (progress) => {
                progress.report({ increment: 0 });
                
                const success = await mcpClient.connectToBlender(blenderPath);
                progress.report({ increment: 100 });
                
                if (success) {
                    vscode.window.showInformationMessage('Successfully connected to Blender!');
                } else {
                    vscode.window.showErrorMessage('Failed to connect to Blender');
                }
            });
        } catch (error) {
            vscode.window.showErrorMessage(`Error connecting to Blender: ${error}`);
        }
    }
}

async function connectToCocosCreator(mcpClient: MCPClient) {
    const cocosConfig = vscode.workspace.getConfiguration('gameExtensionHelper').get<any>('mcp.cocosCreator') || {};
    
    if (!cocosConfig.projectPath) {
        const projectPath = await vscode.window.showInputBox({
            prompt: 'Enter the path to Cocos Creator project',
            placeHolder: '/Users/username/Documents/CocosCreatorProject'
        });
        
        if (!projectPath) {
            return;
        }
        
        cocosConfig.projectPath = projectPath;
        await vscode.workspace.getConfiguration('gameExtensionHelper').update('mcp.cocosCreator', cocosConfig, vscode.ConfigurationTarget.Global);
    }
    
    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Connecting to Cocos Creator...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const success = await mcpClient.connectToCocosCreator(cocosConfig.projectPath, cocosConfig.editorPath);
            progress.report({ increment: 100 });
            
            if (success) {
                vscode.window.showInformationMessage('Successfully connected to Cocos Creator!');
            } else {
                vscode.window.showErrorMessage('Failed to connect to Cocos Creator');
            }
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error connecting to Cocos Creator: ${error}`);
    }
}

async function connectAllMCPServers(mcpClient: MCPClient) {
    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Connecting to all MCP servers...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const success = await mcpClient.connectAllMCPServers();
            progress.report({ increment: 100 });
            
            if (success) {
                vscode.window.showInformationMessage('Successfully connected to MCP servers!');
            } else {
                vscode.window.showErrorMessage('Failed to connect to some MCP servers');
            }
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error connecting to MCP servers: ${error}`);
    }
}

async function createCocosScene(mcpClient: MCPClient) {
    const sceneName = await vscode.window.showInputBox({
        prompt: 'Enter the name for the new scene',
        placeHolder: 'MyScene'
    });
    
    if (!sceneName) {
        return;
    }
    
    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Creating Cocos Creator scene...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const result = await mcpClient.createCocosCreatorScene(sceneName);
            progress.report({ increment: 100 });
            
            vscode.window.showInformationMessage(`Scene "${sceneName}" created successfully!`);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error creating scene: ${error}`);
    }
}

async function createCocosNode(mcpClient: MCPClient) {
    const nodeName = await vscode.window.showInputBox({
        prompt: 'Enter the name for the new node',
        placeHolder: 'MyNode'
    });
    
    if (!nodeName) {
        return;
    }
    
    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Creating Cocos Creator node...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const result = await mcpClient.createCocosCreatorNode(nodeName);
            progress.report({ increment: 100 });
            
            vscode.window.showInformationMessage(`Node "${nodeName}" created successfully!`);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error creating node: ${error}`);
    }
}

async function importCocosAsset(mcpClient: MCPClient) {
    const assetFiles = await vscode.window.showOpenDialog({
        canSelectMany: false,
        openLabel: 'Select Asset to Import',
        filters: {
            'Images': ['png', 'jpg', 'jpeg', 'gif'],
            'Audio': ['mp3', 'wav', 'ogg'],
            'Models': ['fbx', 'obj', 'gltf'],
            'All Files': ['*']
        }
    });
    
    if (!assetFiles || assetFiles.length === 0) {
        return;
    }
    
    const assetPath = assetFiles[0].fsPath;
    const targetPath = await vscode.window.showInputBox({
        prompt: 'Enter the target path in the project (relative to assets folder)',
        placeHolder: 'textures/ui'
    });
    
    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Importing asset to Cocos Creator...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const result = await mcpClient.importCocosCreatorAsset(assetPath, targetPath);
            progress.report({ increment: 100 });
            
            vscode.window.showInformationMessage('Asset imported successfully!');
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error importing asset: ${error}`);
    }
}

async function buildCocosProject(mcpClient: MCPClient) {
    const platform = await vscode.window.showQuickPick([
        'web-mobile',
        'web-desktop',
        'native',
        'android',
        'ios',
        'mac',
        'windows'
    ], {
        placeHolder: 'Select the build platform'
    });
    
    if (!platform) {
        return;
    }
    
    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `Building Cocos Creator project for ${platform}...`,
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const result = await mcpClient.buildCocosCreatorProject(platform);
            progress.report({ increment: 100 });
            
            vscode.window.showInformationMessage(`Project built successfully for ${platform}!`);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error building project: ${error}`);
    }
}

async function getCocosProjectInfo(mcpClient: MCPClient) {
    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Getting Cocos Creator project info...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const projectInfo = await mcpClient.getCocosCreatorProjectInfo();
            progress.report({ increment: 100 });
            
            // Display project information in a new document
            const doc = await vscode.workspace.openTextDocument({
                content: JSON.stringify(projectInfo, null, 2),
                language: 'json'
            });
            
            await vscode.window.showTextDocument(doc);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error getting project info: ${error}`);
    }
}

async function showProjectAnalysis(projectAnalyzer: ProjectAnalyzer) {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
        vscode.window.showErrorMessage('No workspace folder found');
        return;
    }

    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Analyzing project...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const projectInfo = await projectAnalyzer.analyzeProject(workspaceFolder.uri.fsPath);
            progress.report({ increment: 100 });
            
            // Show analysis results in a new document
            const analysisDoc = await vscode.workspace.openTextDocument({
                content: JSON.stringify(projectInfo, null, 2),
                language: 'json'
            });
            
            await vscode.window.showTextDocument(analysisDoc);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error analyzing project: ${error}`);
    }
}

async function executeTaskAction(actionName: string, taskConfigGenerator: TaskConfigGenerator, taskViewProvider: any) {
    try {
        switch (actionName) {
            case 'Generate Quest':
                await generateSpecificTaskType('quest', taskConfigGenerator, taskViewProvider);
                break;
            case 'Generate Battle':
                await generateSpecificTaskType('battle', taskConfigGenerator, taskViewProvider);
                break;
            case 'Generate Puzzle':
                await generateSpecificTaskType('puzzle', taskConfigGenerator, taskViewProvider);
                break;
            case 'Generate Collection':
                await generateSpecificTaskType('collection', taskConfigGenerator, taskViewProvider);
                break;
            case 'Generate Social':
                await generateSpecificTaskType('social', taskConfigGenerator, taskViewProvider);
                break;
            case 'Generate Achievement':
                await generateSpecificTaskType('achievement', taskConfigGenerator, taskViewProvider);
                break;
            case 'Validate Task Config':
                const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
                if (workspaceFolder) {
                    await validateTaskConfiguration(taskConfigGenerator, workspaceFolder);
                } else {
                    vscode.window.showErrorMessage('No workspace folder found');
                }
                break;
            case 'Test Task Logic':
                await testTaskLogic();
                break;
            case 'Balance Check':
                await performBalanceCheck();
                break;
            case 'Dependency Check':
                await performDependencyCheck();
                break;
            default:
                vscode.window.showInformationMessage(`Executing task action: ${actionName}`);
        }
    } catch (error) {
        vscode.window.showErrorMessage(`Error executing task action: ${error}`);
    }
}

async function generateSpecificTaskType(taskType: string, taskConfigGenerator: TaskConfigGenerator, taskViewProvider: any) {
    const userInput = await vscode.window.showInputBox({
        prompt: `Describe the ${taskType} task you want to generate`,
        placeHolder: `Enter details for the ${taskType} task...`
    });

    if (!userInput) {
        return;
    }

    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `Generating ${taskType} task...`,
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0 });
            
            const taskConfigs = await taskConfigGenerator.generateTaskConfig(userInput);
            progress.report({ increment: 100 });
            
            if (taskConfigs.length > 0) {
                // Add the generated task to the task view
                taskConfigs.forEach(config => {
                    taskViewProvider.addGeneratedTask(config);
                });
                
                vscode.window.showInformationMessage(`Successfully generated ${taskConfigs.length} ${taskType} task(s)`);
            } else {
                vscode.window.showWarningMessage(`No ${taskType} tasks were generated`);
            }
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error generating ${taskType} task: ${error}`);
    }
}

async function openTaskConfiguration(taskConfig: any) {
    try {
        // Create a new document with the task configuration
        const doc = await vscode.workspace.openTextDocument({
            content: JSON.stringify(taskConfig, null, 2),
            language: 'json'
        });
        
        await vscode.window.showTextDocument(doc);
    } catch (error) {
        vscode.window.showErrorMessage(`Error opening task configuration: ${error}`);
    }
}

async function testTaskLogic() {
    vscode.window.showInformationMessage('Task logic testing - Feature coming soon!');
}

async function performBalanceCheck() {
    vscode.window.showInformationMessage('Task balance checking - Feature coming soon!');
}

async function performDependencyCheck() {
    vscode.window.showInformationMessage('Task dependency checking - Feature coming soon!');
}

async function showWorkflowResults(result: any) {
    const document = await vscode.workspace.openTextDocument({
        content: generateWorkflowReport(result),
        language: 'markdown'
    });
    await vscode.window.showTextDocument(document);
}

function generateWorkflowReport(result: any): string {
    return `# Game Development Workflow Results

## Project Analysis
- **Game Type**: ${result.analysis.gameType}
- **Game Engine**: ${result.analysis.gameEngine || 'Not detected'}
- **Target Platform**: ${result.analysis.targetPlatform}

## Generated Tasks
- **Count**: ${result.taskConfigs.length}
- **Types**: ${result.taskConfigs.map((task: any) => task.type).join(', ')}

## Generated Assets
- **Count**: ${result.generatedAssets.length}
- **Paths**: 
${result.generatedAssets.map((asset: string) => `  - ${asset}`).join('\n')}

## Generated Videos
- **Count**: ${result.generatedVideos.length}
- **Paths**: 
${result.generatedVideos.map((video: string) => `  - ${video}`).join('\n')}

## Generated Audio
- **Count**: ${result.generatedAudios.length}
- **Paths**: 
${result.generatedAudios.map((audio: string) => `  - ${audio}`).join('\n')}

## Recommendations
${result.analysis.recommendations.map((rec: string) => `- ${rec}`).join('\n')}

## Status
${result.success ? '✅ Workflow completed successfully' : '❌ Workflow failed'}

---
*Generated by Game Extension Helper*
`;
}

async function openAssetsFolder() {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (workspaceFolders && workspaceFolders.length > 0) {
        const assetsPath = vscode.Uri.joinPath(workspaceFolders[0].uri, 'assets');
        try {
            await vscode.commands.executeCommand('revealFileInOS', assetsPath);
        } catch (error) {
            vscode.window.showInformationMessage('Assets folder not found or could not be opened');
        }
    }
}

export function deactivate() {
    // Clean up resources
}
