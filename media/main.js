// @ts-check

// This script will be run within the webview itself
// It cannot access the main VS Code APIs directly.
(function() {
    // @ts-ignore
    const vscode = acquireVsCodeApi();

    // Handle button clicks
    document.addEventListener('DOMContentLoaded', function() {
        const executeCompleteWorkflowBtn = document.getElementById('executeCompleteWorkflow');
        const analyzeProjectBtn = document.getElementById('analyzeProject');
        const generateTaskConfigBtn = document.getElementById('generateTaskConfig');
        const manageTaskConfigBtn = document.getElementById('manageTaskConfig');
        const validateTaskConfigBtn = document.getElementById('validateTaskConfig');
        const loadTaskConfigBtn = document.getElementById('loadTaskConfig');
        const generateAssetBtn = document.getElementById('generateAsset');
        const connectBlenderBtn = document.getElementById('connectBlender');
        const statusContainer = document.getElementById('statusContainer');

        // Settings Panel Elements
        const settingsBtn = document.getElementById('settingsBtn');
        const settingsPanel = document.getElementById('settingsPanel');
        const closeSettingsBtn = document.getElementById('closeSettingsBtn');
        const saveSettingsBtn = document.getElementById('saveSettings');
        const loadSettingsBtn = document.getElementById('loadSettings');
        const resetFirstTimeOpenBtn = document.getElementById('resetFirstTimeOpen');
        
        // Tab elements
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');
        
        // Test buttons
        const testGeneralAiBtn = document.getElementById('testGeneralAi');
        const testImageAiBtn = document.getElementById('testImageAi');
        const testVideoAiBtn = document.getElementById('testVideoAi');
        const testAudioAiBtn = document.getElementById('testAudioAi');
        const testVoiceAiBtn = document.getElementById('testVoiceAi');

        // Handle asset generation checkboxes
        const assetCheckboxes = [
            { id: 'generateSprites', type: 'character' },
            { id: 'generateBackgrounds', type: 'environment' },
            { id: 'generateUI', type: 'ui' },
            { id: 'generateIcons', type: 'item' }
        ];
        const videoCheckboxes = [
            { id: 'generateCharacterAnimation', type: 'character-animation' },
            { id: 'generateEnvironmentShowcase', type: 'environment-showcase' },
            { id: 'generateGameplayDemo', type: 'gameplay-demo' },
            { id: 'generateUIAnimation', type: 'ui-animation' }
        ];
        const audioCheckboxes = [
            { id: 'generateBackgroundMusic', type: 'background-music' },
            { id: 'generateSoundEffects', type: 'sound-effect' },
            { id: 'generateAmbientSound', type: 'ambient-sound' },
            { id: 'generateUISound', type: 'ui-sound' }
        ];
        const voiceCheckboxes = [
            { id: 'generateMainCharacterVoice', type: 'main-character' },
            { id: 'generateNPCVoices', type: 'npc-dialogue' },
            { id: 'generateNarratorVoice', type: 'narrator' },
            { id: 'generateBossVoice', type: 'boss-character' },
            { id: 'generateTutorialVoice', type: 'tutorial' }
        ];
        const assetStyleGroup = document.getElementById('assetStyleGroup');
        
        assetCheckboxes.forEach(checkboxId => {
            const checkbox = document.getElementById(checkboxId.id);
            if (checkbox) {
                checkbox.addEventListener('change', function() {
                    const anyChecked = assetCheckboxes.some(id => {
                        const cb = document.getElementById(id.id);
                        return cb && cb['checked'];
                    });
                    
                    if (assetStyleGroup) {
                        if (anyChecked) {
                            assetStyleGroup.classList.remove('asset-style-group-hidden');
                            assetStyleGroup.classList.add('asset-style-group-visible');
                        } else {
                            assetStyleGroup.classList.remove('asset-style-group-visible');
                            assetStyleGroup.classList.add('asset-style-group-hidden');
                        }
                    }
                });
            }
        });

        if (executeCompleteWorkflowBtn) {
            executeCompleteWorkflowBtn.addEventListener('click', function() {
                const workflowData = collectWorkflowFormData();
                if (workflowData) {
                    vscode.postMessage({
                        command: 'executeCompleteWorkflow',
                        data: workflowData
                    });
                    updateStatus('Executing complete game development workflow...', 'info');
                }
            });
        }

        if (analyzeProjectBtn) {
            analyzeProjectBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'showProjectAnalysis'
                });
                updateStatus('Analyzing project...', 'info');
            });
        }

        if (generateTaskConfigBtn) {
            generateTaskConfigBtn.addEventListener('click', function() {
                const taskData = collectTaskFormData();
                if (taskData) {
                    vscode.postMessage({
                        command: 'generateTaskConfig',
                        data: taskData
                    });
                    updateStatus('Generating task configuration...', 'info');
                }
            });
        }

        if (manageTaskConfigBtn) {
            manageTaskConfigBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'manageTaskConfig'
                });
                updateStatus('Opening task management...', 'info');
            });
        }

        if (validateTaskConfigBtn) {
            validateTaskConfigBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'validateTaskConfig'
                });
                updateStatus('Validating task configuration...', 'info');
            });
        }

        if (loadTaskConfigBtn) {
            loadTaskConfigBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'loadTaskConfig'
                });
                updateStatus('Loading task configuration...', 'info');
            });
        }

        if (generateAssetBtn) {
            generateAssetBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'generateAsset'
                });
                updateStatus('Generating game asset...', 'info');
            });
        }

        if (connectBlenderBtn) {
            connectBlenderBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'connectBlender'
                });
                updateStatus('Connecting to Blender...', 'info');
            });
        }

        // Settings Panel Event Listeners
        if (settingsBtn) {
            settingsBtn.addEventListener('click', function() {
                if (settingsPanel) {
                    settingsPanel.classList.remove('hidden');
                    loadCurrentSettings();
                }
            });
        }

        if (closeSettingsBtn) {
            closeSettingsBtn.addEventListener('click', function() {
                if (settingsPanel) {
                    settingsPanel.classList.add('hidden');
                }
            });
        }

        // Close settings when clicking outside
        if (settingsPanel) {
            settingsPanel.addEventListener('click', function(event) {
                if (event.target === settingsPanel) {
                    settingsPanel.classList.add('hidden');
                }
            });
        }

        // Tab switching
        tabBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const tabName = btn.getAttribute('data-tab');
                
                // Remove active class from all tabs and contents
                tabBtns.forEach(tab => tab.classList.remove('active'));
                tabContents.forEach(content => content.classList.remove('active'));
                
                // Add active class to clicked tab and corresponding content
                btn.classList.add('active');
                const targetContent = document.getElementById(tabName + 'Tab');
                if (targetContent) {
                    targetContent.classList.add('active');
                }
            });
        });

        // Save Settings
        if (saveSettingsBtn) {
            saveSettingsBtn.addEventListener('click', function() {
                const settings = collectSettingsData();
                vscode.postMessage({
                    command: 'saveAiSettings',
                    data: settings
                });
                updateStatus('Settings saved successfully!', 'success');
            });
        }

        // Load Settings
        if (loadSettingsBtn) {
            loadSettingsBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'loadAiSettings'
                });
            });
        }

        // Reset First Time Open
        if (resetFirstTimeOpenBtn) {
            resetFirstTimeOpenBtn.addEventListener('click', function() {
                // Don't use confirm() in webview, just send the command directly
                vscode.postMessage({
                    command: 'resetFirstTimeOpen'
                });
            });
        }

        // Test AI Services
        if (testGeneralAiBtn) {
            testGeneralAiBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'testAiService',
                    data: { service: 'general' }
                });
            });
        }

        if (testImageAiBtn) {
            testImageAiBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'testAiService',
                    data: { service: 'image' }
                });
            });
        }

        if (testVideoAiBtn) {
            testVideoAiBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'testAiService',
                    data: { service: 'video' }
                });
            });
        }

        if (testAudioAiBtn) {
            testAudioAiBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'testAiService',
                    data: { service: 'audio' }
                });
            });
        }

        if (testVoiceAiBtn) {
            testVoiceAiBtn.addEventListener('click', function() {
                vscode.postMessage({
                    command: 'testAiService',
                    data: { service: 'voice' }
                });
            });
        }

        function collectWorkflowFormData() {
            const workflowGameTypeEl = document.getElementById('workflowGameType');
            const workflowTaskTypeEl = document.getElementById('workflowTaskType');
            const workflowDifficultyEl = document.getElementById('workflowDifficulty');
            const workflowDescriptionEl = document.getElementById('workflowDescription');
            const workflowPlatformEl = document.getElementById('workflowPlatform');
            const assetStyleEl = document.getElementById('assetStyle');

            // Collect asset requirements
            const assetRequirements = {
                types: /** @type {string[]} */ ([]),
                style: assetStyleEl ? (assetStyleEl['value'] || 'pixel-art') : 'pixel-art',
                count: 1
            };

            // Collect video requirements
            const videoRequirements = {
                types: /** @type {string[]} */ ([]),
                duration: 5 // Default 5 seconds
            };

            // Collect audio requirements
            const audioRequirements = {
                types: /** @type {string[]} */ ([]),
                duration: 10 // Default 10 seconds
            };

            // Collect voice requirements
            const voiceRequirements = {
                characters: /** @type {Array<{characterId: string, characterName: string, dialogues: Array<{text: string, emotion?: string}>}>} */ ([])
            };

            assetCheckboxes.forEach(asset => {
                const checkbox = document.getElementById(asset.id);
                if (checkbox && checkbox['checked']) {
                    assetRequirements.types.push(asset.type);
                }
            });

            videoCheckboxes.forEach(video => {
                const checkbox = document.getElementById(video.id);
                if (checkbox && checkbox['checked']) {
                    videoRequirements.types.push(video.type);
                }
            });

            audioCheckboxes.forEach(audio => {
                const checkbox = document.getElementById(audio.id);
                if (checkbox && checkbox['checked']) {
                    audioRequirements.types.push(audio.type);
                }
            });

            voiceCheckboxes.forEach(voice => {
                const checkbox = document.getElementById(voice.id);
                if (checkbox && checkbox['checked']) {
                    // Create sample dialogue for each character type
                    const character = {
                        characterId: voice.type,
                        characterName: getCharacterDisplayName(voice.type),
                        dialogues: getDefaultDialogues(voice.type),
                        voiceProfile: getDefaultVoiceProfile(voice.type)
                    };
                    voiceRequirements.characters.push(character);
                }
            });

            const gameType = workflowGameTypeEl ? (workflowGameTypeEl['value'] || '') : '';
            const taskType = workflowTaskTypeEl ? (workflowTaskTypeEl['value'] || 'quest') : 'quest';
            const difficulty = workflowDifficultyEl ? (workflowDifficultyEl['value'] || 'medium') : 'medium';
            const description = workflowDescriptionEl ? (workflowDescriptionEl['value'] || '') : '';
            const platform = workflowPlatformEl ? (workflowPlatformEl['value'] || '') : '';

            if (!description || description.trim() === '') {
                updateStatus('Please provide a game description and requirements', 'error');
                return null;
            }

            return {
                gameType: gameType,
                taskType: taskType,
                difficulty: difficulty,
                description: description.trim(),
                platform: platform,
                assetRequirements: assetRequirements.types.length > 0 ? {
                    type: assetRequirements.types[0], // For now, use first selected type
                    style: assetRequirements.style,
                    count: assetRequirements.types.length
                } : null,
                videoRequirements: videoRequirements.types.length > 0 ? {
                    types: videoRequirements.types,
                    duration: videoRequirements.duration
                } : null,
                audioRequirements: audioRequirements.types.length > 0 ? {
                    types: audioRequirements.types,
                    duration: audioRequirements.duration
                } : null,
                voiceRequirements: voiceRequirements.characters.length > 0 ? voiceRequirements : null
            };
        }

        function collectTaskFormData() {
            const taskTypeEl = document.getElementById('taskType');
            const taskDifficultyEl = document.getElementById('taskDifficulty');
            const taskDescriptionEl = document.getElementById('taskDescription');
            const taskQuantityEl = document.getElementById('taskQuantity');

            // Use getAttribute or direct property access with fallbacks
            const taskType = taskTypeEl ? (taskTypeEl['value'] || 'quest') : 'quest';
            const taskDifficulty = taskDifficultyEl ? (taskDifficultyEl['value'] || 'medium') : 'medium';
            const taskDescription = taskDescriptionEl ? (taskDescriptionEl['value'] || '') : '';
            const taskQuantity = taskQuantityEl ? (taskQuantityEl['value'] || '1') : '1';

            if (!taskDescription || taskDescription.trim() === '') {
                updateStatus('Please provide a task description', 'error');
                return null;
            }

            return {
                type: taskType,
                difficulty: taskDifficulty,
                description: taskDescription.trim(),
                quantity: parseInt(taskQuantity) || 1
            };
        }

        function updateStatus(message, type) {
            if (statusContainer) {
                const statusClass = type === 'error' ? 'error' : 
                                  type === 'success' ? 'success' : 
                                  type === 'warning' ? 'warning' : '';
                
                statusContainer.innerHTML = `<p class="${statusClass}">${message}</p>`;
            }
        }

        // Settings Functions
        function collectSettingsData() {
            const getInputValue = (id) => {
                const element = document.getElementById(id);
                return (element && 'value' in element) ? (element.value || '') : '';
            };

            return {
                aiService: {
                    endpoint: getInputValue('generalEndpoint'),
                    apiKey: getInputValue('generalApiKey'),
                    model: getInputValue('generalModel') || 'gpt-4'
                },
                imageAiService: {
                    endpoint: getInputValue('imageEndpoint'),
                    apiKey: getInputValue('imageApiKey'),
                    model: getInputValue('imageModel') || 'dall-e-3'
                },
                videoAiService: {
                    endpoint: getInputValue('videoEndpoint'),
                    apiKey: getInputValue('videoApiKey'),
                    model: getInputValue('videoModel') || 'runway-gen3'
                },
                audioAiService: {
                    endpoint: getInputValue('audioEndpoint'),
                    apiKey: getInputValue('audioApiKey'),
                    model: getInputValue('audioModel') || 'musicgen'
                },
                voiceAiService: {
                    endpoint: getInputValue('voiceEndpoint'),
                    apiKey: getInputValue('voiceApiKey'),
                    model: getInputValue('voiceModel') || 'elevenlabs'
                }
            };
        }

        function loadCurrentSettings() {
            // This will be called when settings are received from the extension
            vscode.postMessage({
                command: 'loadAiSettings'
            });
        }

        function populateSettingsForm(settings) {
            const setInputValue = (id, value) => {
                const element = document.getElementById(id);
                if (element && 'value' in element) {
                    element.value = value;
                }
            };

            // General AI settings
            if (settings.aiService) {
                setInputValue('generalEndpoint', settings.aiService.endpoint || '');
                setInputValue('generalApiKey', settings.aiService.apiKey || '');
                setInputValue('generalModel', settings.aiService.model || 'gpt-4');
            }

            // Image AI settings
            if (settings.imageAiService) {
                setInputValue('imageEndpoint', settings.imageAiService.endpoint || '');
                setInputValue('imageApiKey', settings.imageAiService.apiKey || '');
                setInputValue('imageModel', settings.imageAiService.model || 'dall-e-3');
            }

            // Video AI settings
            if (settings.videoAiService) {
                setInputValue('videoEndpoint', settings.videoAiService.endpoint || '');
                setInputValue('videoApiKey', settings.videoAiService.apiKey || '');
                setInputValue('videoModel', settings.videoAiService.model || 'runway-gen3');
            }

            // Audio AI settings
            if (settings.audioAiService) {
                setInputValue('audioEndpoint', settings.audioAiService.endpoint || '');
                setInputValue('audioApiKey', settings.audioAiService.apiKey || '');
                setInputValue('audioModel', settings.audioAiService.model || 'musicgen');
            }

            // Voice AI settings
            if (settings.voiceAiService) {
                setInputValue('voiceEndpoint', settings.voiceAiService.endpoint || '');
                setInputValue('voiceApiKey', settings.voiceAiService.apiKey || '');
                setInputValue('voiceModel', settings.voiceAiService.model || 'elevenlabs');
            }
        }

        // Listen for messages from the extension
        window.addEventListener('message', event => {
            const message = event.data;
            
            switch (message.command) {
                case 'loadedAiSettings':
                    populateSettingsForm(message.data);
                    break;
                case 'settingsSaved':
                    updateStatus('Settings saved successfully!', 'success');
                    break;
                case 'aiTestResult':
                    const resultMessage = message.data.success 
                        ? `✅ ${message.data.message}` 
                        : `❌ ${message.data.message}`;
                    updateStatus(resultMessage, message.data.success ? 'success' : 'error');
                    break;
                case 'showSettingsOnFirstTime':
                    // Auto-show settings panel on first time opening
                    if (settingsPanel) {
                        settingsPanel.classList.remove('hidden');
                        loadCurrentSettings();
                        updateStatus('👋 Welcome! Please configure your AI services to get started.', 'info');
                    }
                    break;
                case 'updateStatus':
                    // Handle status updates from the extension
                    updateStatus(message.message, message.status);
                    break;
                case 'focusAiConfig':
                    // Open the settings panel and focus on AI configuration
                    const aiConfigPanel = document.getElementById('settingsPanel');
                    const aiConfigBtn = document.getElementById('settingsBtn');
                    if (aiConfigPanel && aiConfigBtn) {
                        aiConfigPanel.classList.remove('hidden');
                        
                        // Also focus on the general AI tab by default
                        const generalAiTab = document.querySelector('[data-tab="general-ai"]');
                        if (generalAiTab) {
                            // Simulate a click event
                            const clickEvent = new MouseEvent('click', {
                                bubbles: true,
                                cancelable: true,
                                view: window
                            });
                            generalAiTab.dispatchEvent(clickEvent);
                        }
                        
                        // Scroll to the top of the settings panel
                        aiConfigPanel.scrollTop = 0;
                    }
                    break;
            }
        });

        function showTaskResult(tasks) {
            if (tasks && tasks.length > 0) {
                const taskList = tasks.map(task => 
                    `• ${task.name} (${task.type}, ${task.difficulty})`
                ).join('\n');
                
                updateStatus(`Generated ${tasks.length} task(s):\n${taskList}`, 'success');
            }
        }

        // Helper functions for voice generation
        function getCharacterDisplayName(type) {
            const nameMap = {
                'main-character': 'Main Character',
                'npc-dialogue': 'NPC',
                'narrator': 'Narrator',
                'boss-character': 'Boss',
                'tutorial': 'Tutorial Assistant'
            };
            return nameMap[type] || type;
        }

        function getDefaultDialogues(type) {
            const dialogueMap = {
                'main-character': [
                    { text: "I will protect this world!", emotion: "heroic" },
                    { text: "Let's adventure together!", emotion: "excited" },
                    { text: "I won't give up!", emotion: "determined" }
                ],
                'npc-dialogue': [
                    { text: "Welcome to our village!", emotion: "cheerful" },
                    { text: "Here are the items you need.", emotion: "neutral" },
                    { text: "Be careful of the dangers ahead!", emotion: "worried" }
                ],
                'narrator': [
                    { text: "The story begins in a peaceful village...", emotion: "calm" },
                    { text: "Suddenly, darkness engulfed the land.", emotion: "serious" },
                    { text: "The hero's journey is about to begin.", emotion: "epic" }
                ],
                'boss-character': [
                    { text: "Foolish human, you dare challenge me?", emotion: "angry" },
                    { text: "Feel my power!", emotion: "threatening" },
                    { text: "This cannot be... how could I lose to you!", emotion: "defeated" }
                ],
                'tutorial': [
                    { text: "Welcome to the game! Let me teach you the basics.", emotion: "friendly" },
                    { text: "Very good! You learn quickly.", emotion: "encouraging" },
                    { text: "Now you can begin your real adventure!", emotion: "excited" }
                ]
            };
            return dialogueMap[type] || [{ text: "Sample dialogue", emotion: "neutral" }];
        }

        function getDefaultVoiceProfile(type) {
            const profileMap = {
                'main-character': { gender: 'male', age: 'young', personality: 'heroic' },
                'npc-dialogue': { gender: 'neutral', age: 'adult', personality: 'cheerful' },
                'narrator': { gender: 'male', age: 'adult', personality: 'wise' },
                'boss-character': { gender: 'male', age: 'adult', personality: 'villainous' },
                'tutorial': { gender: 'female', age: 'young', personality: 'cheerful' }
            };
            return profileMap[type] || { gender: 'neutral', age: 'adult', personality: 'cheerful' };
        }
    });
})();
