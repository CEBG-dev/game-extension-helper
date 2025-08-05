import * as vscode from 'vscode';
import { ConfigManager } from '../utils/ConfigManager';

export class GameExtensionPanel {
    public static currentPanel: GameExtensionPanel | undefined;
    public static readonly viewType = 'gameExtensionHelper.panel';

    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionUri: vscode.Uri;
    private _disposables: vscode.Disposable[] = [];
    private _configManager: ConfigManager;

    public static createOrShow(extensionUri: vscode.Uri, context: vscode.ExtensionContext) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;

        if (GameExtensionPanel.currentPanel) {
            GameExtensionPanel.currentPanel._panel.reveal(column);
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            GameExtensionPanel.viewType,
            'Game Extension Helper',
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'media')]
            }
        );

        GameExtensionPanel.currentPanel = new GameExtensionPanel(panel, extensionUri, context);
    }

    public static revive(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, context: vscode.ExtensionContext) {
        GameExtensionPanel.currentPanel = new GameExtensionPanel(panel, extensionUri, context);
    }

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, context: vscode.ExtensionContext) {
        this._panel = panel;
        this._extensionUri = extensionUri;
        this._configManager = new ConfigManager(context);

        this._update();
        
        // Only check for first-time opening during initial construction
        this._autoLoadSettings();

        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

        this._panel.onDidChangeViewState(
            e => {
                if (this._panel.visible) {
                    this._update();
                }
            },
            null,
            this._disposables
        );

        this._panel.webview.onDidReceiveMessage(
            message => {
                switch (message.command) {
                    case 'executeCompleteWorkflow':
                        this.handleCompleteWorkflow(message.data);
                        return;
                    case 'generateTaskConfig':
                        this.handleGenerateTaskConfig(message.data);
                        return;
                    case 'manageTaskConfig':
                        vscode.commands.executeCommand('gameExtensionHelper.manageTaskConfig', message.data);
                        return;
                    case 'validateTaskConfig':
                        vscode.commands.executeCommand('gameExtensionHelper.validateTaskConfig');
                        return;
                    case 'loadTaskConfig':
                        vscode.commands.executeCommand('gameExtensionHelper.loadTaskConfig');
                        return;
                    case 'generateAsset':
                        vscode.commands.executeCommand('gameExtensionHelper.generateGameAsset');
                        return;
                    case 'connectBlender':
                        vscode.commands.executeCommand('gameExtensionHelper.connectBlender');
                        return;
                    case 'showProjectAnalysis':
                        vscode.commands.executeCommand('gameExtensionHelper.showProjectAnalysis');
                        return;
                    case 'saveAiSettings':
                        this.handleSaveAiSettings(message.data);
                        return;
                    case 'loadAiSettings':
                        this.handleLoadAiSettings();
                        return;
                    case 'testAiService':
                        this.handleTestAiService(message.data);
                        return;
                    case 'resetFirstTimeOpen':
                        this.handleResetFirstTimeOpen();
                        return;
                }
            },
            null,
            this._disposables
        );
    }

    public dispose() {
        GameExtensionPanel.currentPanel = undefined;

        this._panel.dispose();

        while (this._disposables.length) {
            const x = this._disposables.pop();
            if (x) {
                x.dispose();
            }
        }
    }

    private _update() {
        const webview = this._panel.webview;
        this._panel.title = 'Game Extension Helper';
        this._panel.webview.html = this._getHtmlForWebview(webview);
        
        // Only auto-load settings and check first time on initial creation
        // We'll handle this separately in the constructor
    }

    private _autoLoadSettings() {
        // Check if this is the first time opening the panel
        const isFirstTime = this._configManager.isFirstTimeOpenPanel();
        console.log('GameExtensionPanel _autoLoadSettings: isFirstTime =', isFirstTime);
        
        // Use setTimeout to ensure the webview has been fully initialized
        setTimeout(() => {
            this.handleLoadAiSettings();
            
            // Only auto-show settings on first time
            if (isFirstTime) {
                console.log('First time opening panel - showing settings and marking as opened');
                // Mark that panel has been opened
                this._configManager.markPanelAsOpened();
                
                // Auto-show settings panel on first time
                this._panel.webview.postMessage({
                    command: 'showSettingsOnFirstTime'
                });
            } else {
                console.log('Not first time - skipping auto-show of settings');
            }
        }, 500);
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        const scriptUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'media', 'main.js')
        );

        const styleResetUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'media', 'reset.css')
        );

        const styleVSCodeUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'media', 'vscode.css')
        );

        const styleMainUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'media', 'main.css')
        );

        const nonce = getNonce();

        return `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <link href="${styleResetUri}" rel="stylesheet">
                <link href="${styleVSCodeUri}" rel="stylesheet">
                <link href="${styleMainUri}" rel="stylesheet">
                <title>Game Extension Helper</title>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🎮 Game Extension Helper</h1>
                        <button id="settingsBtn" class="settings-btn" title="AI Services Settings">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M9.405 1.05c-.413-1.4-2.397-1.4-2.81 0l-.1.34a1.464 1.464 0 01-2.105.872l-.31-.17c-1.283-.698-2.686.705-1.987 1.987l.169.311c.446.82.023 1.841-.872 2.105l-.34.1c-1.4.413-1.4 2.397 0 2.81l.34.1a1.464 1.464 0 01.872 2.105l-.17.31c-.698 1.283.705 2.686 1.987 1.987l.311-.169a1.464 1.464 0 012.105.872l.1.34c.413 1.4 2.397 1.4 2.81 0l.1-.34a1.464 1.464 0 012.105-.872l.31.17c1.283.698 2.686-.705 1.987-1.987l-.169-.311a1.464 1.464 0 01.872-2.105l.34-.1c1.4-.413 1.4-2.397 0-2.81l-.34-.1a1.464 1.464 0 01-.872-2.105l.17-.31c.698-1.283-.705-2.686-1.987-1.987l-.311.169a1.464 1.464 0 01-2.105-.872l-.1-.34zM8 10.93a2.929 2.929 0 100-5.86 2.929 2.929 0 000 5.858z"/>
                            </svg>
                        </button>
                    </div>
                    
                    <!-- Settings Panel (initially hidden) -->
                    <div id="settingsPanel" class="settings-panel hidden">
                        <div class="settings-content">
                            <div class="settings-header">
                                <h3>⚙️ AI Services Configuration</h3>
                                <button id="closeSettingsBtn" class="close-btn">×</button>
                            </div>
                            
                            <div class="settings-tabs">
                                <button class="tab-btn active" data-tab="general">⚙️ General AI</button>
                                <button class="tab-btn" data-tab="image">🖼️ Image AI</button>
                                <button class="tab-btn" data-tab="video">🎬 Video AI</button>
                                <button class="tab-btn" data-tab="audio">🎵 Audio AI</button>
                                <button class="tab-btn" data-tab="voice">🗣️ Voice AI</button>
                            </div>
                            
                            <!-- General AI Settings -->
                            <div id="generalTab" class="tab-content active">
                                <div class="form-group">
                                    <label for="generalEndpoint">API Endpoint:</label>
                                    <input type="text" id="generalEndpoint" class="input" placeholder="https://api.openai.com/v1/chat/completions || https://generativelanguage.googleapis.com/v1beta/openai/chat/completions">
                                </div>
                                <div class="form-group">
                                    <label for="generalApiKey">API Key:</label>
                                    <input type="password" id="generalApiKey" class="input" placeholder="your-api-key">
                                </div>
                                <div class="form-group">
                                    <label for="generalModel">Model:</label>
                                    <select id="generalModel" class="select">
                                        <option value="gpt-4">GPT-4</option>
                                        <option value="gpt-4-turbo">GPT-4 Turbo</option>
                                        <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                                        <option value="claude-3">Claude-3</option>
                                        <option value="claude-3-sonnet">Claude-3 Sonnet</option>
                                        <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                                    </select>
                                </div>
                                <button id="testGeneralAi" class="button secondary">Test Connection</button>
                            </div>
                            
                            <!-- Image AI Settings -->
                            <div id="imageTab" class="tab-content">
                                <div class="form-group">
                                    <label for="imageEndpoint">API Endpoint:</label>
                                    <input type="text" id="imageEndpoint" class="input" placeholder="https://api.openai.com/v1/images/generations">
                                </div>
                                <div class="form-group">
                                    <label for="imageApiKey">API Key:</label>
                                    <input type="password" id="imageApiKey" class="input" placeholder="your-api-key">
                                </div>
                                <div class="form-group">
                                    <label for="imageModel">Model:</label>
                                    <select id="imageModel" class="select">
                                        <option value="dall-e-3">DALL-E 3</option>
                                        <option value="dall-e-2">DALL-E 2</option>
                                        <option value="stable-diffusion-xl">Stable Diffusion XL</option>
                                        <option value="midjourney">Midjourney</option>
                                        <option value="gemini-2.0-flash-preview-image-generation">gemini-2.0-flash-preview-image-generation</option>
                                        <option value="imagen-3.0-generate-002">imagen-3.0-generate-002</option>
                                    </select>
                                </div>
                                <button id="testImageAi" class="button secondary">Test Connection</button>
                            </div>
                            
                            <!-- Video AI Settings -->
                            <div id="videoTab" class="tab-content">
                                <div class="form-group">
                                    <label for="videoEndpoint">API Endpoint:</label>
                                    <input type="text" id="videoEndpoint" class="input" placeholder="https://api.runway.com/v1/videos">
                                </div>
                                <div class="form-group">
                                    <label for="videoApiKey">API Key:</label>
                                    <input type="password" id="videoApiKey" class="input" placeholder="your-api-key">
                                </div>
                                <div class="form-group">
                                    <label for="videoModel">Model:</label>
                                    <select id="videoModel" class="select">
                                        <option value="gen4_turbo">Runway Gen-4 Turbo</option>
                                        <option value="stable-video-diffusion">Stable Video Diffusion</option>
                                        <option value="pika-labs">Pika Labs</option>
                                        <option value="pixverse">PixVerse</option>
                                        <option value="veo-3.0-generate-preview">veo-3.0-generate-preview</option>
                                    </select>
                                </div>
                                <button id="testVideoAi" class="button secondary">Test Connection</button>
                            </div>
                            
                            <!-- Audio AI Settings -->
                            <div id="audioTab" class="tab-content">
                                <div class="form-group">
                                    <label for="audioEndpoint">API Endpoint:</label>
                                    <input type="text" id="audioEndpoint" class="input" placeholder="https://api.mubert.com/v1/generate">
                                </div>
                                <div class="form-group">
                                    <label for="audioApiKey">API Key:</label>
                                    <input type="password" id="audioApiKey" class="input" placeholder="your-api-key">
                                </div>
                                <div class="form-group">
                                    <label for="audioModel">Model:</label>
                                    <select id="audioModel" class="select">
                                        <option value="musicgen">MusicGen</option>
                                        <option value="musicgen-large">MusicGen Large</option>
                                        <option value="mubert">Mubert</option>
                                        <option value="elevenlabs">ElevenLabs</option>
                                        <option value="lyria-realtime-exp">Lyria Realtime Exp</option>
                                    </select>
                                </div>
                                <button id="testAudioAi" class="button secondary">Test Connection</button>
                            </div>
                            
                            <!-- Voice AI Settings -->
                            <div id="voiceTab" class="tab-content">
                                <div class="form-group">
                                    <label for="voiceEndpoint">API Endpoint:</label>
                                    <input type="text" id="voiceEndpoint" class="input" placeholder="https://api.elevenlabs.io/v1/text-to-speech">
                                </div>
                                <div class="form-group">
                                    <label for="voiceApiKey">API Key:</label>
                                    <input type="password" id="voiceApiKey" class="input" placeholder="your-api-key">
                                </div>
                                <div class="form-group">
                                    <label for="voiceModel">Model:</label>
                                    <select id="voiceModel" class="select">
                                        <option value="elevenlabs">ElevenLabs</option>
                                        <option value="bark">Bark</option>
                                        <option value="azure-cognitive">Azure Cognitive</option>
                                        <option value="gemini-2.5-flash-preview-tts">gemini-2.5-flash-preview-tts</option>
                                    </select>
                                </div>
                                <button id="testVoiceAi" class="button secondary">Test Connection</button>
                            </div>
                            
                            <div class="settings-actions">
                                <button id="saveSettings" class="button primary">💾 Save Settings</button>
                                <button id="loadSettings" class="button secondary">📂 Load Current Settings</button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h2>� Complete Game Development Workflow</h2>
                        <p>Execute a complete workflow: analyze project → detect game type → generate tasks → create assets</p>
                        
                        <div class="form-group">
                            <label for="workflowGameType">Game Type (Optional):</label>
                            <select id="workflowGameType" class="select">
                                <option value="">Auto-detect</option>
                                <option value="2D Platformer">2D Platformer</option>
                                <option value="3D Adventure">3D Adventure</option>
                                <option value="RPG">Role-Playing Game</option>
                                <option value="Puzzle Game">Puzzle Game</option>
                                <option value="Action Game">Action Game</option>
                                <option value="Strategy Game">Strategy Game</option>
                                <option value="Card Game">Card Game</option>
                                <option value="Racing Game">Racing Game</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="workflowTaskType">Primary Task Type:</label>
                            <select id="workflowTaskType" class="select">
                                <option value="quest">Quest</option>
                                <option value="battle">Battle</option>
                                <option value="puzzle">Puzzle</option>
                                <option value="collection">Collection</option>
                                <option value="social">Social</option>
                                <option value="achievement">Achievement</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="workflowDifficulty">Difficulty Level:</label>
                            <select id="workflowDifficulty" class="select">
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                                <option value="expert">Expert</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="workflowDescription">Game Description & Requirements:</label>
                            <textarea id="workflowDescription" class="textarea" placeholder="Describe your game concept, gameplay mechanics, target audience, and specific requirements (e.g., 'A 2D puzzle platformer where players control a robot collecting energy crystals while avoiding laser traps. Target audience: casual gamers, mobile-first design.')"></textarea>
                        </div>

                        <div class="form-group">
                            <label for="workflowPlatform">Target Platform:</label>
                            <select id="workflowPlatform" class="select">
                                <option value="">Auto-detect</option>
                                <option value="Web">Web Browser</option>
                                <option value="Mobile">Mobile (iOS/Android)</option>
                                <option value="Desktop">Desktop (Windows/Mac/Linux)</option>
                                <option value="Multi-platform">Multi-platform</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label>Generate Assets:</label>
                            <div class="checkbox-group">
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateSprites" checked>
                                    <span>Character Sprites</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateBackgrounds">
                                    <span>Background Images</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateUI">
                                    <span>UI Elements</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateIcons">
                                    <span>Game Icons</span>
                                </label>
                            </div>
                        </div>

                        <div class="form-group asset-style-group-hidden" id="assetStyleGroup">
                            <label for="assetStyle">Art Style:</label>
                            <select id="assetStyle" class="select">
                                <option value="pixel-art">Pixel Art</option>
                                <option value="cartoon">Cartoon</option>
                                <option value="realistic">Realistic</option>
                                <option value="minimalist">Minimalist</option>
                                <option value="fantasy">Fantasy</option>
                                <option value="sci-fi">Sci-Fi</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label>Generate Videos:</label>
                            <div class="checkbox-group">
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateCharacterAnimation">
                                    <span>Character Animation</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateEnvironmentShowcase">
                                    <span>Environment Showcase</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateGameplayDemo">
                                    <span>Gameplay Demo</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateUIAnimation">
                                    <span>UI Animation</span>
                                </label>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Generate Audio:</label>
                            <div class="checkbox-group">
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateBackgroundMusic">
                                    <span>Background Music</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateSoundEffects">
                                    <span>Sound Effects</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateAmbientSound">
                                    <span>Ambient Sound</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateUISound">
                                    <span>UI Sound Effects</span>
                                </label>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Generate Character Voices:</label>
                            <div class="checkbox-group">
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateMainCharacterVoice">
                                    <span>Main Character Voice</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateNPCVoices">
                                    <span>NPC Dialogue</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateNarratorVoice">
                                    <span>Narrator Voice</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateBossVoice">
                                    <span>Boss Voice</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="generateTutorialVoice">
                                    <span>Tutorial Voice</span>
                                </label>
                            </div>
                        </div>

                        <button id="executeCompleteWorkflow" class="button primary large">🚀 Execute Complete Workflow</button>
                        
                        <div class="info-box">
                            <h4>📋 Workflow Steps:</h4>
                            <ol>
                                <li>Analyze current workspace structure and dependencies</li>
                                <li>Detect or confirm game type and target platform</li>
                                <li>Generate comprehensive task configurations</li>
                                <li>Create game-ready assets based on detected style</li>
                                <li>Provide optimization recommendations</li>
                            </ol>
                        </div>
                    </div>

                    <div class="section">
                        <h2>�📊 Project Analysis</h2>
                        <p>Analyze your project structure and generate configuration files.</p>
                        <button id="analyzeProject" class="button">Analyze Project</button>
                    </div>
                    <div class="section">
                        <h2>📈 Status</h2>
                        <div id="statusContainer">
                            <p>Ready to help with your game development workflow!</p>
                        </div>
                    </div>
                </div>

                <script nonce="${nonce}" src="${scriptUri}"></script>
            </body>
            </html>`;
    }

    private async handleCompleteWorkflow(data: any) {
        try {
            // Show progress to user
            this._panel.webview.postMessage({
                command: 'updateStatus',
                status: 'info',
                message: 'Starting complete game development workflow...'
            });

            // Execute the complete workflow command with the provided data
            await vscode.commands.executeCommand('gameExtensionHelper.executeCompleteWorkflow', data);
            
        } catch (error) {
            this._panel.webview.postMessage({
                command: 'updateStatus',
                status: 'error',
                message: `Failed to execute workflow: ${error}`
            });
        }
    }

    private async handleGenerateTaskConfig(data: any) {
        try {
            // Execute the generate task config command with the provided data
            await vscode.commands.executeCommand('gameExtensionHelper.generateTaskConfig', data);
            
            // Update the webview to show success status
            this._panel.webview.postMessage({
                command: 'updateStatus',
                status: 'success',
                message: 'Task configuration generated successfully!'
            });
        } catch (error) {
            this._panel.webview.postMessage({
                command: 'updateStatus',
                status: 'error',
                message: `Failed to generate task configuration: ${error}`
            });
        }
    }

    public updateTaskGenerationStatus(status: 'success' | 'error' | 'info', message: string) {
        if (this._panel && this._panel.webview) {
            this._panel.webview.postMessage({
                command: 'updateStatus',
                status: status,
                message: message
            });
        }
    }

    public showTaskGenerationResult(taskConfigs: any[]) {
        if (this._panel && this._panel.webview) {
            this._panel.webview.postMessage({
                command: 'showTaskResult',
                tasks: taskConfigs
            });
        }
    }

    private async handleSaveAiSettings(settings: any) {
        try {
            console.log('Saving AI settings using ConfigManager:', settings);
            
            const success = await this._configManager.saveAiSettings(settings);
            
            if (success) {
                console.log('AI settings saved successfully');
                
                // Verify the settings were saved by reading them back
                const savedSettings = this._configManager.loadAiSettings();
                console.log('Settings verification after save:', savedSettings);
                
                // Notify the webview that settings were saved
                this._panel.webview.postMessage({
                    command: 'settingsSaved',
                    success: true
                });
            } else {
                throw new Error('Failed to save settings using all available methods');
            }

        } catch (error) {
            console.error('Error saving AI settings:', error);
            this._panel.webview.postMessage({
                command: 'updateStatus',
                status: 'error',
                message: `Failed to save AI settings: ${error}`
            });
        }
    }

    private async handleLoadAiSettings() {
        try {
            console.log('Loading AI settings using ConfigManager');
            
            const settings = this._configManager.loadAiSettings();
            
            console.log('Loaded AI settings:', settings);

            // Send settings to the webview
            this._panel.webview.postMessage({
                command: 'loadedAiSettings',
                data: settings
            });

        } catch (error) {
            console.error('Error loading AI settings:', error);
            this._panel.webview.postMessage({
                command: 'updateStatus',
                status: 'error',
                message: `Failed to load AI settings: ${error}`
            });
        }
    }

    private async handleTestAiService(data: { service: string }) {
        try {
            let command = '';
            switch (data.service) {
                case 'general':
                    command = 'gameExtensionHelper.testAiConfig';
                    break;
                case 'image':
                    command = 'gameExtensionHelper.testImageAiConfig';
                    break;
                case 'video':
                    command = 'gameExtensionHelper.testVideoAiConfig';
                    break;
                case 'audio':
                    command = 'gameExtensionHelper.testAudioAiConfig';
                    break;
                case 'voice':
                    command = 'gameExtensionHelper.testVoiceAiConfig';
                    break;
                default:
                    throw new Error(`Unknown AI service: ${data.service}`);
            }

            // Execute the test command
            await vscode.commands.executeCommand(command);
            
        } catch (error) {
            this._panel.webview.postMessage({
                command: 'aiTestResult',
                data: {
                    success: false,
                    message: `Failed to test ${data.service} AI service: ${error}`
                }
            });
        }
    }

    private async handleResetFirstTimeOpen() {
        try {
            // Show VS Code confirmation dialog
            const confirmed = await vscode.window.showWarningMessage(
                'Are you sure you want to reset the first time open state? This will make the settings panel auto-show the next time you open the extension.',
                { modal: true },
                'Yes, Reset',
                'Cancel'
            );

            if (confirmed === 'Yes, Reset') {
                await this._configManager.resetFirstTimeOpenState();
                this._panel.webview.postMessage({
                    command: 'updateStatus',
                    status: 'success',
                    message: 'First time open state has been reset. The settings panel will show automatically next time you open the extension.'
                });
            } else {
                this._panel.webview.postMessage({
                    command: 'updateStatus',
                    status: 'info',
                    message: 'Reset operation cancelled.'
                });
            }
        } catch (error) {
            console.error('Error resetting first time open state:', error);
            this._panel.webview.postMessage({
                command: 'updateStatus',
                status: 'error',
                message: `Failed to reset first time open state: ${error}`
            });
        }
    }

    public focusAiConfigSection() {
        // Send a message to the webview to focus on the AI configuration section
        this._panel.webview.postMessage({
            command: 'focusAiConfig'
        });
        
        // Also ensure the panel is visible
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;
        this._panel.reveal(column);
    }
}

function getNonce() {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}
