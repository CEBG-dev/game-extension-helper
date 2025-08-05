import * as vscode from 'vscode';

/**
 * Configuration Manager - Provides multiple configuration storage options as fallback solutions
 */
export class ConfigManager {
    private context: vscode.ExtensionContext;
    
    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    /**
     * Save AI service configuration (using VS Code built-in configuration)
     */
    async saveAiSettingsVSCode(settings: any): Promise<boolean> {
        try {
            const config = vscode.workspace.getConfiguration('gameExtensionHelper');
            
            // Save configuration for each AI service
            if (settings.aiService) {
                await config.update('aiService.endpoint', settings.aiService.endpoint, vscode.ConfigurationTarget.Global);
                await config.update('aiService.apiKey', settings.aiService.apiKey, vscode.ConfigurationTarget.Global);
                await config.update('aiService.model', settings.aiService.model, vscode.ConfigurationTarget.Global);
            }
            
            if (settings.imageAiService) {
                await config.update('imageAiService.endpoint', settings.imageAiService.endpoint, vscode.ConfigurationTarget.Global);
                await config.update('imageAiService.apiKey', settings.imageAiService.apiKey, vscode.ConfigurationTarget.Global);
                await config.update('imageAiService.model', settings.imageAiService.model, vscode.ConfigurationTarget.Global);
            }
            
            if (settings.videoAiService) {
                await config.update('videoAiService.endpoint', settings.videoAiService.endpoint, vscode.ConfigurationTarget.Global);
                await config.update('videoAiService.apiKey', settings.videoAiService.apiKey, vscode.ConfigurationTarget.Global);
                await config.update('videoAiService.model', settings.videoAiService.model, vscode.ConfigurationTarget.Global);
            }
            
            if (settings.audioAiService) {
                await config.update('audioAiService.endpoint', settings.audioAiService.endpoint, vscode.ConfigurationTarget.Global);
                await config.update('audioAiService.apiKey', settings.audioAiService.apiKey, vscode.ConfigurationTarget.Global);
                await config.update('audioAiService.model', settings.audioAiService.model, vscode.ConfigurationTarget.Global);
            }
            
            if (settings.voiceAiService) {
                await config.update('voiceAiService.endpoint', settings.voiceAiService.endpoint, vscode.ConfigurationTarget.Global);
                await config.update('voiceAiService.apiKey', settings.voiceAiService.apiKey, vscode.ConfigurationTarget.Global);
                await config.update('voiceAiService.model', settings.voiceAiService.model, vscode.ConfigurationTarget.Global);
            }
            
            // Wait for configuration to be written
            await new Promise(resolve => setTimeout(resolve, 100));
            
            return true;
        } catch (error) {
            console.error('Failed to save AI settings via VS Code config:', error);
            return false;
        }
    }

    /**
     * Load AI service configuration (using VS Code built-in configuration)
     */
    loadAiSettingsVSCode(): any {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        
        return {
            aiService: {
                endpoint: config.get('aiService.endpoint', ''),
                apiKey: config.get('aiService.apiKey', ''),
                model: config.get('aiService.model', 'gpt-4')
            },
            imageAiService: {
                endpoint: config.get('imageAiService.endpoint', ''),
                apiKey: config.get('imageAiService.apiKey', ''),
                model: config.get('imageAiService.model', 'dall-e-3')
            },
            videoAiService: {
                endpoint: config.get('videoAiService.endpoint', ''),
                apiKey: config.get('videoAiService.apiKey', ''),
                model: config.get('videoAiService.model', 'runway-gen3')
            },
            audioAiService: {
                endpoint: config.get('audioAiService.endpoint', ''),
                apiKey: config.get('audioAiService.apiKey', ''),
                model: config.get('audioAiService.model', 'musicgen')
            },
            voiceAiService: {
                endpoint: config.get('voiceAiService.endpoint', ''),
                apiKey: config.get('voiceAiService.apiKey', ''),
                model: config.get('voiceAiService.model', 'elevenlabs')
            }
        };
    }

    /**
     * Save AI service configuration (using globalState as fallback)
     */
    async saveAiSettingsGlobalState(settings: any): Promise<boolean> {
        try {
            await this.context.globalState.update('gameExtensionHelper.aiSettings', settings);
            return true;
        } catch (error) {
            console.error('Failed to save AI settings via globalState:', error);
            return false;
        }
    }

    /**
     * Load AI service configuration (using globalState as fallback)
     */
    loadAiSettingsGlobalState(): any {
        const settings = this.context.globalState.get('gameExtensionHelper.aiSettings', {}) as any;
        
        // Ensure returning complete structure
        return {
            aiService: {
                endpoint: settings.aiService?.endpoint || '',
                apiKey: settings.aiService?.apiKey || '',
                model: settings.aiService?.model || 'gpt-4'
            },
            imageAiService: {
                endpoint: settings.imageAiService?.endpoint || '',
                apiKey: settings.imageAiService?.apiKey || '',
                model: settings.imageAiService?.model || 'dall-e-3'
            },
            videoAiService: {
                endpoint: settings.videoAiService?.endpoint || '',
                apiKey: settings.videoAiService?.apiKey || '',
                model: settings.videoAiService?.model || 'runway-gen3'
            },
            audioAiService: {
                endpoint: settings.audioAiService?.endpoint || '',
                apiKey: settings.audioAiService?.apiKey || '',
                model: settings.audioAiService?.model || 'musicgen'
            },
            voiceAiService: {
                endpoint: settings.voiceAiService?.endpoint || '',
                apiKey: settings.voiceAiService?.apiKey || '',
                model: settings.voiceAiService?.model || 'elevenlabs'
            }
        };
    }

    /**
     * Save AI service configuration (using hybrid approach: try VS Code config first, fall back to globalState if it fails)
     */
    async saveAiSettings(settings: any): Promise<boolean> {
        console.log('Attempting to save AI settings with hybrid approach...');
        
        // Try using VS Code configuration first
        const vscodeSuccess = await this.saveAiSettingsVSCode(settings);
        if (vscodeSuccess) {
            console.log('Successfully saved via VS Code configuration');
            return true;
        }
        
        // If VS Code configuration fails, use globalState as fallback
        console.log('VS Code configuration failed, trying globalState...');
        const globalStateSuccess = await this.saveAiSettingsGlobalState(settings);
        if (globalStateSuccess) {
            console.log('Successfully saved via globalState');
            return true;
        }
        
        console.error('All save methods failed');
        return false;
    }

    /**
     * Load AI service configuration (using hybrid approach: try VS Code config first, then try globalState)
     */
    loadAiSettings(): any {
        console.log('Loading AI settings with hybrid approach...');
        
        // Try to load from VS Code configuration first
        const vscodeSettings = this.loadAiSettingsVSCode();
        
        // Check if there are any non-empty configurations
        const hasVSCodeConfig = this.hasAnyConfig(vscodeSettings);
        if (hasVSCodeConfig) {
            console.log('Loaded from VS Code configuration');
            return vscodeSettings;
        }
        
        // If VS Code configuration is empty, try loading from globalState
        console.log('VS Code configuration is empty, trying globalState...');
        const globalStateSettings = this.loadAiSettingsGlobalState();
        
        console.log('Loaded from globalState');
        return globalStateSettings;
    }

    /**
     * Check if configuration contains any non-empty values
     */
    private hasAnyConfig(settings: any): boolean {
        return Object.values(settings).some((service: any) => 
            service.endpoint || service.apiKey || service.model
        );
    }

    /**
     * Clear all AI service configurations
     */
    async clearAiSettings(): Promise<boolean> {
        try {
            // Clear VS Code configuration
            const config = vscode.workspace.getConfiguration('gameExtensionHelper');
            const services = ['aiService', 'imageAiService', 'videoAiService', 'audioAiService', 'voiceAiService'];
            
            for (const service of services) {
                await config.update(`${service}.endpoint`, undefined, vscode.ConfigurationTarget.Global);
                await config.update(`${service}.apiKey`, undefined, vscode.ConfigurationTarget.Global);
                await config.update(`${service}.model`, undefined, vscode.ConfigurationTarget.Global);
            }
            
            // Clear globalState
            await this.context.globalState.update('gameExtensionHelper.aiSettings', undefined);
            
            return true;
        } catch (error) {
            console.error('Failed to clear AI settings:', error);
            return false;
        }
    }

    /**
     * Check if this is the first time opening the panel
     */
    isFirstTimeOpenPanel(): boolean {
        const hasOpened = this.context.globalState.get('gameExtensionHelper.panelOpenedBefore', false);
        console.log('ConfigManager isFirstTimeOpenPanel: hasOpened =', hasOpened, 'returning', !hasOpened);
        return !hasOpened;
    }

    /**
     * Mark panel as having been opened
     */
    async markPanelAsOpened(): Promise<void> {
        console.log('ConfigManager markPanelAsOpened: marking panel as opened');
        await this.context.globalState.update('gameExtensionHelper.panelOpenedBefore', true);
        // Verify the state was saved correctly
        const hasOpened = this.context.globalState.get('gameExtensionHelper.panelOpenedBefore', false);
        console.log('ConfigManager markPanelAsOpened: verification - hasOpened =', hasOpened);
    }

    /**
     * Reset first time open state (for testing or reset purposes)
     */
    async resetFirstTimeOpenState(): Promise<void> {
        await this.context.globalState.update('gameExtensionHelper.panelOpenedBefore', false);
    }
}
