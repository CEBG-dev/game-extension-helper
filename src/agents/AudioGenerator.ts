import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import { AIServiceUtil } from '../utils/AIServiceUtil';
import { ModelUtil } from '../utils/ModelUtil';

export class AudioGenerator {
    private audioAiEndpoint: string;
    private audioAiApiKey: string;
    private audioAiModel: string;
    private fallbackAiEndpoint: string;
    private fallbackApiKey: string;

    constructor() {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        
        // AI service configuration specifically for audio generation
        this.audioAiEndpoint = config.get('audioAiService.endpoint') || '';
        this.audioAiApiKey = config.get('audioAiService.apiKey') || '';
        this.audioAiModel = config.get('audioAiService.model') || 'musicgen';
        
        // Use general AI service as fallback if no dedicated audio AI service is configured
        this.fallbackAiEndpoint = config.get('aiService.endpoint') || '';
        this.fallbackApiKey = config.get('aiService.apiKey') || '';
    }

    private getActiveAiConfig(): { endpoint: string; apiKey: string; model: string } {
        // Prioritize dedicated audio AI service
        if (this.audioAiEndpoint && this.audioAiApiKey) {
            return {
                endpoint: this.audioAiEndpoint,
                apiKey: this.audioAiApiKey,
                model: this.audioAiModel
            };
        }
        // Handle models that only need API key
        if (ModelUtil.isApiKeyOnlyModel(this.audioAiModel)) {
            if (!this.audioAiApiKey) {
                throw new Error(`${this.audioAiModel} service requires API key. Please configure audioAiService.apiKey or aiService.apiKey in settings.`);
            }
            return {
                endpoint: '',
                apiKey: this.audioAiApiKey, 
                model: this.audioAiModel
            };
        }
        
        // For other services, use fallback configuration
        return {
            endpoint: this.fallbackAiEndpoint,
            apiKey: this.fallbackApiKey,
            model: this.audioAiModel
        };
    }

    async generateAudio(audioType: string, description: string, duration: number = 10, gameAnalysis?: any): Promise<Buffer> {
        try {
            // Generate optimized prompt with game analysis context
            const prompt = await this.buildOptimizedAudioPrompt(audioType, description, duration, gameAnalysis);
            const audioBuffer = await this.callAudioAiService(prompt, duration);

            // Post-process audio
            return await this.postProcessAudio(audioBuffer, audioType);
        } catch (error) {
            console.error('Audio generation error:', error);
            // Return placeholder audio if generation fails
            return this.generatePlaceholderAudio(audioType);
        }
    }

    private async buildOptimizedAudioPrompt(audioType: string, description: string, duration: number, gameAnalysis?: any): Promise<string> {
        // Build comprehensive game context from analysis data
        const gameContext = this.buildGameContext(gameAnalysis);

        const systemPrompt = `You are an expert game audio designer. Create a detailed, optimized audio prompt for AI generation.

Requirements:
- Be specific about musical style, genre, and mood
- Include technical requirements (tempo, format characteristics)
- Consider game-specific audio needs and platform constraints
- Specify looping and seamless playback requirements where needed
- Keep concise but comprehensive, optimized for AI audio services

Context: ${gameContext}`;

        const userPrompt = `Create an optimized prompt for generating ${audioType} audio:

Description: ${description}
Duration: ${duration} seconds
Audio Type: ${audioType}

Generate only the optimized prompt text, no additional commentary.`;

        try {
            // Use AI service to generate optimized prompt
            const optimizedPrompt = await AIServiceUtil.callAIService(userPrompt, undefined, systemPrompt);
            return optimizedPrompt.trim();
        } catch (error) {
            console.error('Error generating optimized audio prompt:', error);
            
            // Enhanced fallback prompt generation with game context
            return this.buildManualPrompt(audioType, description, duration, gameAnalysis);
        }
    }

    private async callAudioAiService(prompt: string, duration: number): Promise<Buffer> {
        const aiConfig = this.getActiveAiConfig();
        
        // Handle Google GenAI models
        if (ModelUtil.isGoogleModel(aiConfig.model)) {
            if (!aiConfig.apiKey) {
                throw new Error(`${aiConfig.model} service requires API key. Please configure audioAiService.apiKey or aiService.apiKey in settings.`);
            }
            return await this.callGoogleGenAI(prompt, duration, aiConfig.apiKey);
        }
        
        // For other models, check configuration
        if (ModelUtil.requiresEndpointAndKey(aiConfig.model) && (!aiConfig.endpoint || !aiConfig.apiKey)) {
            throw new Error('Audio generation AI service not configured. Please configure audioAiService.endpoint and audioAiService.apiKey, or general aiService.endpoint and aiService.apiKey in settings.');
        }

        try {
            let requestData: any;
            let headers: any = {
                'Authorization': `Bearer ${aiConfig.apiKey}`,
                'Content-Type': 'application/json'
            };

            // Build request based on different models
            switch (aiConfig.model) {
                case 'musicgen':
                case 'musicgen-large':
                    requestData = {
                        model: aiConfig.model,
                        prompt: prompt,
                        duration: duration,
                        format: 'wav',
                        sample_rate: 44100
                    };
                    break;
                case 'elevenlabs':
                    requestData = {
                        text: prompt,
                        voice_id: 'default',
                        model_id: 'eleven_monolingual_v1'
                    };
                    break;
                case 'bark':
                    requestData = {
                        prompt: prompt,
                        voice_preset: 'v2/en_speaker_0'
                    };
                    break;
                case 'mubert':
                    requestData = {
                        prompt: prompt,
                        duration: duration,
                        format: 'wav',
                        bitrate: '320'
                    };
                    break;
                default:
                    // Generic format
                    requestData = {
                        prompt: prompt,
                        duration: duration,
                        format: 'wav'
                    };
            }

            const response = await axios.post(aiConfig.endpoint, requestData, {
                headers: headers,
                responseType: 'arraybuffer',
                timeout: 120000 // 2 minute timeout, audio generation is slower
            });

            return Buffer.from(response.data);

        } catch (error) {
            console.error('AI audio generation service error:', error);
            
            // Provide more detailed error information
            let errorMessage = 'Audio generation failed';
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 401) {
                    errorMessage = 'Invalid API key, please check configuration';
                } else if (error.response?.status === 429) {
                    errorMessage = 'API rate limit exceeded, please try again later';
                } else if (error.response?.status === 400) {
                    errorMessage = 'Invalid request parameters, please check prompt';
                } else if (error.code === 'ECONNABORTED') {
                    errorMessage = 'Audio generation timeout, please try again later';
                } else {
                    errorMessage = `API error (${error.response?.status}): ${error.response?.data?.error?.message || 'Unknown error'}`;
                }
            }
            
            throw new Error(errorMessage);
        }
    }

    /**
     * Handle Google GenAI lyria-realtime-exp model for music generation
     */
    private async callGoogleGenAI(prompt: string, duration: number, apiKey: string): Promise<Buffer> {
        try {
            // Dynamic import for Google GenAI
            const { GoogleGenAI } = await import('@google/genai');
            
            const ai = new GoogleGenAI({
                apiKey: apiKey,
                apiVersion: 'v1alpha',
            });

            // Create session object to control music generation
            const audioChunks: Buffer[] = [];
            let sessionClosed = false;
            let sessionError: Error | null = null;

            return new Promise(async (resolve, reject) => {
                try {
                    const session = await ai.live.music.connect({
                        model: 'models/lyria-realtime-exp',
                        callbacks: {
                            onmessage: (message: any) => {
                                // Buffer audio data for processing
                                if (message.audioData) {
                                    audioChunks.push(Buffer.from(message.audioData));
                                }
                            },
                            onerror: (error: any) => {
                                console.error('Lyria music session error:', error);
                                sessionError = error;
                                sessionClosed = true;
                                reject(error);
                            },
                            onclose: () => {
                                console.log('Lyria RealTime stream closed.');
                                sessionClosed = true;
                                if (!sessionError) {
                                    // Combine all audio chunks into a single buffer
                                    const combinedBuffer = Buffer.concat(audioChunks);
                                    resolve(combinedBuffer);
                                }
                            }
                        }
                    });

                    // Configure and start the session
                    await this.configureLyriaSession(session, prompt, duration);
                    
                    // Start generation
                    await session.play();
                    
                    // Set a timeout to close the session after specified duration
                    setTimeout(() => {
                        if (!sessionClosed) {
                            session.stop();
                        }
                    }, duration * 1000 + 2000); // Add 2 seconds buffer

                } catch (error) {
                    sessionError = error as Error;
                    reject(error);
                }
            });

        } catch (error) {
            console.error('Google GenAI initialization error:', error);
            throw new Error(`Google GenAI initialization failed: ${error}`);
        }
    }

    /**
     * Configure Lyria session with prompts and generation config
     */
    private async configureLyriaSession(session: any, prompt: string, duration: number): Promise<void> {
        try {
            // Send initial prompts and config
            await session.setWeightedPrompts({
                weightedPrompts: [{ text: prompt, weight: 1.0 }],
            });

            // Configure music generation parameters
            const bpm = this.extractBpmFromPrompt(prompt) || 120; // Default BPM
            const temperature = 1.0; // Creative temperature

            await session.setMusicGenerationConfig({
                musicGenerationConfig: { 
                    bpm: bpm, 
                    temperature: temperature,
                    duration: duration
                },
            });
        } catch (error) {
            console.error('Lyria session configuration error:', error);
            throw error;
        }
    }

    /**
     * Extract BPM from prompt if specified
     */
    private extractBpmFromPrompt(prompt: string): number | null {
        const bpmMatch = prompt.match(/(\d+)\s*bpm/i);
        if (bpmMatch) {
            const bpm = parseInt(bpmMatch[1]);
            return (bpm >= 60 && bpm <= 200) ? bpm : null;
        }
        return null;
    }

    private async postProcessAudio(audioBuffer: Buffer, audioType: string): Promise<Buffer> {
        // Audio post-processing logic (such as format conversion, volume adjustment, etc.)
        // Here you can add calls to audio processing libraries like ffmpeg
        return audioBuffer;
    }

    private generatePlaceholderAudio(audioType: string): Buffer {
        // Generate a simple placeholder audio
        // In actual implementation, can return a preset placeholder audio file
        return Buffer.from('placeholder-audio-data');
    }

    /**
     * Test if audio AI service configuration is valid
     */
    async testAudioAiConfiguration(): Promise<{ success: boolean; message: string; service: string }> {
        const aiConfig = this.getActiveAiConfig();
        
        // Handle Google GenAI models (like lyria-realtime-exp)
        if (ModelUtil.isGoogleModel(aiConfig.model)) {
            if (!aiConfig.apiKey) {
                return {
                    success: false,
                    message: `API key not configured for ${aiConfig.model}. Please set audioAiService.apiKey or aiService.apiKey.`,
                    service: aiConfig.model
                };
            }
            return await this.testGoogleGenAIConfiguration(aiConfig.apiKey);
        }
        
        // For other models
        if (ModelUtil.requiresEndpointAndKey(aiConfig.model) && (!aiConfig.endpoint || !aiConfig.apiKey)) {
            return {
                success: false,
                message: 'Audio AI service not configured. Please set audioAiService.* or aiService.* configuration items.',
                service: 'none'
            };
        }

        try {
            // Send a simple test request
            const testPrompt = "simple test audio";
            let requestData: any;

            switch (aiConfig.model) {
                case 'musicgen':
                case 'musicgen-large':
                    requestData = {
                        model: aiConfig.model,
                        prompt: testPrompt,
                        duration: 3, // Use short duration to reduce cost
                        format: 'wav'
                    };
                    break;
                default:
                    requestData = {
                        prompt: testPrompt,
                        duration: 3
                    };
            }

            // Only test connection, don't actually generate
            const response = await axios.post(aiConfig.endpoint, requestData, {
                headers: {
                    'Authorization': `Bearer ${aiConfig.apiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 10000  // 10 second timeout
            });

            return {
                success: true,
                message: `Audio AI service connection successful (${aiConfig.model})`,
                service: aiConfig.model
            };

        } catch (error) {
            let errorMessage = 'Audio AI service connection failed';
            
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 401) {
                    errorMessage = 'Invalid API key';
                } else if (error.response?.status === 429) {
                    errorMessage = 'API rate limit exceeded';
                } else if (error.code === 'ECONNREFUSED') {
                    errorMessage = 'Unable to connect to service endpoint';
                } else {
                    errorMessage = `Service error (${error.response?.status || error.code})`;
                }
            }

            return {
                success: false,
                message: errorMessage,
                service: aiConfig.model
            };
        }
    }

    /**
     * Test Google GenAI configuration for lyria-realtime-exp
     */
    private async testGoogleGenAIConfiguration(apiKey: string): Promise<{ success: boolean; message: string; service: string }> {
        try {
            // Dynamic import for Google GenAI
            const { GoogleGenAI } = await import('@google/genai');
            
            const ai = new GoogleGenAI({
                apiKey: apiKey,
                apiVersion: 'v1alpha',
            });

            // Try to create a session to test the connection
            // We don't actually start generation, just test the connection
            try {
                const session = await ai.live.music.connect({
                    model: 'models/lyria-realtime-exp',
                    callbacks: {
                        onmessage: () => {},
                        onerror: () => {},
                        onclose: () => {}
                    }
                });

                // If we get here, the connection is successful
                return {
                    success: true,
                    message: 'Google GenAI Lyria service connection successful',
                    service: 'lyria-realtime-exp'
                };
            } catch (sessionError) {
                return {
                    success: false,
                    message: `Lyria session creation failed: ${sessionError}`,
                    service: 'lyria-realtime-exp'
                };
            }

        } catch (error) {
            return {
                success: false,
                message: `Google GenAI initialization failed: ${error}`,
                service: 'lyria-realtime-exp'
            };
        }
    }

    /**
     * Build comprehensive game context from analysis data
     */
    private buildGameContext(gameAnalysis?: any): string {
        if (!gameAnalysis) {
            return 'General game audio context.';
        }

        const parts: string[] = [];
        
        if (gameAnalysis.gameType) {
            parts.push(`Game Type: ${gameAnalysis.gameType}`);
        }
        if (gameAnalysis.theme) {
            parts.push(`Theme: ${gameAnalysis.theme}`);
        }
        if (gameAnalysis.genre) {
            parts.push(`Genre: ${gameAnalysis.genre}`);
        }
        if (gameAnalysis.mood) {
            parts.push(`Mood: ${gameAnalysis.mood}`);
        }
        if (gameAnalysis.platform) {
            parts.push(`Platform: ${gameAnalysis.platform}`);
        } else {
            parts.push('Platform: cross-platform');
        }

        return parts.length > 0 ? parts.join(', ') : 'Game audio context not specified.';
    }

    /**
     * Build manual fallback prompt with game context integration
     */
    private buildManualPrompt(audioType: string, description: string, duration: number, gameAnalysis?: any): string {
        const gameContext = this.buildGameContext(gameAnalysis);
        let typeSpecificDetail = '';

        switch (audioType.toLowerCase()) {
            case 'background-music':
                typeSpecificDetail = 'Atmospheric background music suitable for continuous play. Seamless looping capability, non-intrusive mix levels, matching current game context.';
                break;
            case 'sound-effect':
                typeSpecificDetail = 'Clear, impactful sound effect for game interaction. Immediate recognition value, optimized for quick audio cue recognition based on game context.';
                break;
            case 'ambient-sound':
                typeSpecificDetail = 'Immersive ambient sound designed for environmental atmosphere. Seamless looping for extended play, supports the games thematic immersion.';
                break;
            case 'character-voice':
                typeSpecificDetail = 'Character voice or vocal sound that matches game art style and character personality. Clear audio with suitable emotional tone for game context.';
                break;
            case 'ui-sound':
                typeSpecificDetail = 'Clean, professional user interface sound for feedback and interaction. Balanced frequency response suitable for various playback devices.';
                break;
            case 'combat-sound':
                typeSpecificDetail = 'Dynamic combat sound effect with strong impact presence. Frequency optimized for mobile and desktop speakers, matching combat intensity requirements.';
                break;
            case 'nature-sound':
                typeSpecificDetail = 'Realistic or stylized natural environmental audio. Looping ambient design for outdoor game scenes, platform appropriate dynamics.';
                break;
            default:
                typeSpecificDetail = 'High-quality game audio content optimized for described application and game context.';
        }

        return `Generate ${duration} seconds of ${audioType} audio for the following description: ${description}

Audio Requirements: ${typeSpecificDetail}

Game Context: ${gameContext}

Technical Specifications: High-quality game audio, suitable for game integration, appropriate volume levels for game balance, optimized for current target platform.`;
    }
}
