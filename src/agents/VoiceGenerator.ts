import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import * as wav from 'wav';
import { AIServiceUtil } from '../utils/AIServiceUtil';
import { ModelUtil } from '../utils/ModelUtil';

export interface CharacterVoiceProfile {
    characterId: string;
    characterName: string;
    voiceId?: string;
    gender: 'male' | 'female' | 'neutral';
    age: 'child' | 'young' | 'adult' | 'elderly';
    personality: 'heroic' | 'villainous' | 'mysterious' | 'cheerful' | 'serious' | 'playful' | 'wise' | 'angry';
    accent?: string;
    pitch?: 'low' | 'medium' | 'high';
    speed?: 'slow' | 'normal' | 'fast';
}

export interface VoiceGenerationRequest {
    text: string;
    characterProfile: CharacterVoiceProfile;
    emotion?: 'neutral' | 'happy' | 'sad' | 'angry' | 'excited' | 'scared' | 'surprised' | 'disgusted';
    context?: string;
    duration?: number;
    format?: 'wav' | 'mp3' | 'ogg';
}

export class VoiceGenerator {
    private voiceAiEndpoint: string;
    private voiceAiApiKey: string;
    private voiceAiModel: string;
    private fallbackAiEndpoint: string;
    private fallbackApiKey: string;
    private characterVoiceCache: Map<string, string> = new Map();

    constructor() {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        
        // AI service configuration specifically for voice generation
        this.voiceAiEndpoint = config.get('voiceAiService.endpoint') || '';
        this.voiceAiApiKey = config.get('voiceAiService.apiKey') || '';
        this.voiceAiModel = config.get('voiceAiService.model') || 'elevenlabs';
        
        // If no dedicated voice AI service is configured, use audio AI service as fallback
        this.fallbackAiEndpoint = config.get('audioAiService.endpoint') || config.get('aiService.endpoint') || '';
        this.fallbackApiKey = config.get('audioAiService.apiKey') || config.get('aiService.apiKey') || '';
    }

    private getActiveAiConfig(): { endpoint: string; apiKey: string; model: string } {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        
        // Get configuration values
        const dedicatedEndpoint = String(config.get('voiceAiService.endpoint') || '');
        const dedicatedApiKey = String(config.get('voiceAiService.apiKey') || '');
        const model = String(config.get('voiceAiService.model') || 'elevenlabs');
        
        // Check if it's a Google GenAI model that only needs API key
        if (ModelUtil.isApiKeyOnlyModel(model)) {
            const apiKey = dedicatedApiKey || String(config.get('aiService.apiKey') || '');
            return {
                endpoint: '',
                apiKey: apiKey,
                model: model
            };
        }
        
        // Use dedicated configuration if available, otherwise fallback
        if (dedicatedEndpoint && dedicatedApiKey) {
            return {
                endpoint: dedicatedEndpoint,
                apiKey: dedicatedApiKey,
                model: model
            };
        }
        
        // Use fallback configuration
        return {
            endpoint: String(config.get('audioAiService.endpoint') || config.get('aiService.endpoint') || ''),
            apiKey: String(config.get('audioAiService.apiKey') || config.get('aiService.apiKey') || ''),
            model: model
        };
    }

    async generateCharacterVoice(request: VoiceGenerationRequest, gameAnalysis?: any): Promise<Buffer> {
        try {
            // Use aiService to generate optimized prompt with game analysis
            const enhancedPrompt = await this.buildOptimizedVoicePrompt(request, gameAnalysis);
            
            // Get or create character-specific voice ID
            const voiceId = await this.getCharacterVoiceId(request.characterProfile);
            
            // Call AI voice service
            const voiceBuffer = await this.callVoiceAiService(enhancedPrompt, request, voiceId);

            // Post-process voice (volume normalization, format conversion, etc.)
            return await this.postProcessVoice(voiceBuffer, request);
        } catch (error) {
            console.error('Character voice generation error:', error);
            // Return placeholder voice if generation fails
            return this.generatePlaceholderVoice(request);
        }
    }

    private async buildOptimizedVoicePrompt(request: VoiceGenerationRequest, gameAnalysis?: any): Promise<string> {
        const promptSystemPrompt = `You are an expert in character voice acting and AI prompt engineering. Your task is to optimize prompts for AI TTS (Text-to-Speech) services to create compelling character voices.

Please provide a detailed, optimized prompt that will generate exactly the right character voice. Be specific about:
- Voice characteristics, tone, and speaking style
- Emotional delivery and personality expression
- Technical voice settings (pitch, speed, breathiness, etc.)
- Language style and diction appropriate for the character

Focus on creating authentic, game-ready character voices.`;

        const projectContext = gameAnalysis ? 
            `Project Context: This voice is for ${gameAnalysis.gameType} game, ${gameAnalysis.theme || ''}. ` +
            `Target platform: ${gameAnalysis.platform || 'cross-platform'}. ` +
            `Game tone: ${gameAnalysis.tone || ''}. ` +
            `Art style: ${gameAnalysis.artStyle || ''}.` :
            'General game voice.';

        const promptForTTS = `Create an optimized character voice prompt for: ${request.characterProfile.characterName}

Character Profile:
- Gender: ${request.characterProfile.gender}
- Age: ${request.characterProfile.age}
- Personality: ${request.characterProfile.personality}
${request.characterProfile.accent ? `- Accent: ${request.characterProfile.accent}` : ''}
${request.emotion && request.emotion !== 'neutral' ? `- Emotion: ${request.emotion}` : ''}
${request.context ? `- Context: ${request.context}` : ''}
${projectContext}

To speak: "${request.text}"

Provide only the optimized prompt text for TTS generation, nothing else.`;

        try {
            const optimizedPrompt = await AIServiceUtil.callAIService(promptForTTS, undefined, promptSystemPrompt);
            return optimizedPrompt.trim();
        } catch (error) {
            console.error('Error generating optimized voice prompt:', error);
            
            // Fallback to manual prompt generation
            const { text, characterProfile, emotion, context } = request;
            
            let prompt = `Character: ${characterProfile.characterName}\n`;
            prompt += `Gender: ${characterProfile.gender}\n`;
            prompt += `Age: ${characterProfile.age}\n`;
            prompt += `Personality: ${characterProfile.personality}\n`;
            
            if (characterProfile.accent) {
                prompt += `Accent: ${characterProfile.accent}\n`;
            }
            
            if (emotion && emotion !== 'neutral') {
                prompt += `Emotion: ${emotion}\n`;
            }
            
            if (context) {
                prompt += `Context: ${context}\n`;
            }
            
            prompt += `\nSpoken text: "${text}"\n\n`;
            prompt += `Generate character voice with appropriate tone, emotion, and personality characteristics.`;
            
            return prompt;
        }
    }

    private async getCharacterVoiceId(characterProfile: CharacterVoiceProfile): Promise<string> {
        // If voiceId is already specified, use it directly
        if (characterProfile.voiceId) {
            return characterProfile.voiceId;
        }
        
        // Check if voice ID for this character already exists in cache
        const cacheKey = this.generateCharacterCacheKey(characterProfile);
        if (this.characterVoiceCache.has(cacheKey)) {
            return this.characterVoiceCache.get(cacheKey)!;
        }
        
        // Generate or select appropriate voice ID based on character traits
        const voiceId = await this.selectOrCreateVoiceId(characterProfile);
        this.characterVoiceCache.set(cacheKey, voiceId);
        
        return voiceId;
    }

    private generateCharacterCacheKey(characterProfile: CharacterVoiceProfile): string {
        return `${characterProfile.characterId}_${characterProfile.gender}_${characterProfile.age}_${characterProfile.personality}`;
    }

    private async selectOrCreateVoiceId(characterProfile: CharacterVoiceProfile): Promise<string> {
        const aiConfig = this.getActiveAiConfig();
        
        // Select or create voice ID based on different AI services
        switch (aiConfig.model) {
            case 'elevenlabs':
                return this.selectElevenLabsVoice(characterProfile);
            case 'bark':
                return this.selectBarkVoice(characterProfile);
            case 'azure-cognitive':
                return this.selectAzureVoice(characterProfile);
            case 'google-cloud':
                return this.selectGoogleCloudVoice(characterProfile);
            case 'gemini-2.5-flash-preview-tts':
                return this.selectGeminiVoice(characterProfile);
            default:
                return this.selectDefaultVoice(characterProfile);
        }
    }

    private selectGeminiVoice(characterProfile: CharacterVoiceProfile): string {
        // Gemini TTS voice selection - return voice name for configuration
        const voiceMap: { [key: string]: string } = {
            'male_young_heroic': 'Kore',
            'male_adult_serious': 'Charon',
            'female_young_cheerful': 'Aoede',
            'female_adult_wise': 'Puck',
            'male_elderly_wise': 'Charon',
            'female_young_playful': 'Aoede',
            'male_adult_villainous': 'Charon',
            'female_adult_mysterious': 'Puck',
        };
        
        const key = `${characterProfile.gender}_${characterProfile.age}_${characterProfile.personality}`;
        return voiceMap[key] || 'Kore'; // Default voice
    }

    private selectElevenLabsVoice(characterProfile: CharacterVoiceProfile): string {
        // ElevenLabs preset voice ID mapping
        const voiceMap: { [key: string]: string } = {
            'male_young_heroic': 'pNInz6obpgDQGcFmaJgB', // Adam
            'male_adult_serious': 'VR6AewLTigWG4xSOukaG', // Arnold
            'female_young_cheerful': 'EXAVITQu4vr4xnSDxMaL', // Bella
            'female_adult_wise': 'ErXwobaYiN019PkySvjV', // Antoni
            'male_elderly_wise': 'yoZ06aMxZJJ28mfd3POQ', // Sam
            'female_young_playful': 'AZnzlk1XvdvUeBnXmlld', // Domi
            'male_adult_villainous': 'CYw3kZ02Hs0563khs1Fj', // Dave
            'female_adult_mysterious': 'ThT5KcBeYPX3keUQqHPh'  // Dorothy
        };
        
        const key = `${characterProfile.gender}_${characterProfile.age}_${characterProfile.personality}`;
        return voiceMap[key] || voiceMap['male_adult_serious']; // Default voice
    }

    private selectBarkVoice(characterProfile: CharacterVoiceProfile): string {
        // Bark voice presets
        const voiceMap: { [key: string]: string } = {
            'male_young': 'v2/en_speaker_0',
            'male_adult': 'v2/en_speaker_1',
            'male_elderly': 'v2/en_speaker_2',
            'female_young': 'v2/en_speaker_3',
            'female_adult': 'v2/en_speaker_4',
            'female_elderly': 'v2/en_speaker_5'
        };
        
        const key = `${characterProfile.gender}_${characterProfile.age}`;
        return voiceMap[key] || voiceMap['male_adult'];
    }

    private selectAzureVoice(characterProfile: CharacterVoiceProfile): string {
        // Azure Cognitive Services voice names
        const voiceMap: { [key: string]: string } = {
            'male_young_heroic': 'en-US-ChristopherNeural',
            'male_adult_serious': 'en-US-EricNeural',
            'female_young_cheerful': 'en-US-JennyNeural',
            'female_adult_wise': 'en-US-AriaNeural',
            'male_elderly_wise': 'en-US-GuyNeural'
        };
        
        const key = `${characterProfile.gender}_${characterProfile.age}_${characterProfile.personality}`;
        return voiceMap[key] || 'en-US-JennyNeural';
    }

    private selectGoogleCloudVoice(characterProfile: CharacterVoiceProfile): string {
        // Google Cloud Text-to-Speech voice names
        const voiceMap: { [key: string]: string } = {
            'male_young': 'en-US-Standard-B',
            'male_adult': 'en-US-Standard-D',
            'female_young': 'en-US-Standard-C',
            'female_adult': 'en-US-Standard-E'
        };
        
        const key = `${characterProfile.gender}_${characterProfile.age}`;
        return voiceMap[key] || 'en-US-Standard-C';
    }

    private selectDefaultVoice(characterProfile: CharacterVoiceProfile): string {
        // Default voice selection logic
        return `${characterProfile.gender}_${characterProfile.age}_${characterProfile.personality}`;
    }

    private async callVoiceAiService(prompt: string, request: VoiceGenerationRequest, voiceId: string): Promise<Buffer> {
        const aiConfig = this.getActiveAiConfig();
        // Handle Gemini TTS model specially
        
        if (aiConfig.model === 'gemini-2.5-flash-preview-tts') {
            return await this.generateGeminiTTS(request);
        }
        if (!aiConfig.endpoint || !aiConfig.apiKey) {
            throw new Error('Voice generation AI service not configured. Please configure voiceAiService.endpoint and voiceAiService.apiKey in settings.');
        }

        if (aiConfig.model === 'gemini-2.5-flash-preview-tts') {
            return await this.generateGeminiTTS(request);
        }

        try {
            let requestData: any;
            let headers: any = {
                'Authorization': `Bearer ${aiConfig.apiKey}`,
                'Content-Type': 'application/json'
            };

            // 根据不同的模型构造请求
            switch (aiConfig.model) {
                case 'elevenlabs':
                    requestData = {
                        text: request.text,
                        voice_settings: {
                            stability: 0.75,
                            similarity_boost: 0.75,
                            style: request.emotion === 'neutral' ? 0.0 : 0.5,
                            use_speaker_boost: true
                        },
                        model_id: 'eleven_monolingual_v1'
                    };
                    // ElevenLabs uses different endpoint format
                    aiConfig.endpoint = `${aiConfig.endpoint.replace('/v1/text-to-speech', '')}/v1/text-to-speech/${voiceId}`;
                    break;

                case 'bark':
                    requestData = {
                        prompt: prompt,
                        voice_preset: voiceId,
                        text: request.text
                    };
                    break;

                case 'azure-cognitive':
                    requestData = {
                        ssml: this.buildSSML(request, voiceId),
                        outputFormat: 'riff-24khz-16bit-mono-pcm'
                    };
                    headers['Content-Type'] = 'application/ssml+xml';
                    break;

                case 'google-cloud':
                    requestData = {
                        input: { text: request.text },
                        voice: {
                            languageCode: 'en-US',
                            name: voiceId,
                            ssmlGender: request.characterProfile.gender.toUpperCase()
                        },
                        audioConfig: {
                            audioEncoding: 'LINEAR16',
                            speakingRate: this.getSpeakingRate(request.characterProfile.speed),
                            pitch: this.getPitch(request.characterProfile.pitch)
                        }
                    };
                    break;

                case 'gemini':
                    return this.generateGeminiTTS(request);

                default:
                    // Generic format
                    requestData = {
                        text: request.text,
                        voice_id: voiceId,
                        prompt: prompt,
                        format: request.format || 'wav'
                    };
            }

            const response = await axios.post(aiConfig.endpoint, requestData, {
                headers: headers,
                responseType: 'arraybuffer',
                timeout: 60000 // 1 minute timeout
            });

            return Buffer.from(response.data);

        } catch (error) {
            console.error('AI voice generation service error:', error);
            
            let errorMessage = 'Voice generation failed';
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 401) {
                    errorMessage = 'Invalid API key, please check configuration';
                } else if (error.response?.status === 429) {
                    errorMessage = 'API rate limit exceeded, please try again later';
                } else if (error.response?.status === 400) {
                    errorMessage = 'Invalid request parameters, please check text content';
                } else if (error.code === 'ECONNABORTED') {
                    errorMessage = 'Voice generation timeout, please try again later';
                } else {
                    errorMessage = `API error (${error.response?.status}): ${error.response?.data?.error?.message || 'Unknown error'}`;
                }
            }
            
            throw new Error(errorMessage);
        }
    }

    private buildSSML(request: VoiceGenerationRequest, voiceId: string): string {
        const { text, emotion, characterProfile } = request;
        
        let ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">`;
        ssml += `<voice name="${voiceId}">`;
        
        if (emotion && emotion !== 'neutral') {
            ssml += `<mstts:express-as style="${emotion}">`;
        }
        
        if (characterProfile.speed && characterProfile.speed !== 'normal') {
            const rate = characterProfile.speed === 'slow' ? '0.8' : '1.2';
            ssml += `<prosody rate="${rate}">`;
        }
        
        if (characterProfile.pitch && characterProfile.pitch !== 'medium') {
            const pitch = characterProfile.pitch === 'low' ? '-10%' : '+10%';
            ssml += `<prosody pitch="${pitch}">`;
        }
        
        ssml += text;
        
        if (characterProfile.pitch && characterProfile.pitch !== 'medium') {
            ssml += `</prosody>`;
        }
        
        if (characterProfile.speed && characterProfile.speed !== 'normal') {
            ssml += `</prosody>`;
        }
        
        if (emotion && emotion !== 'neutral') {
            ssml += `</mstts:express-as>`;
        }
        
        ssml += `</voice></speak>`;
        
        return ssml;
    }

    private getSpeakingRate(speed?: string): number {
        switch (speed) {
            case 'slow': return 0.8;
            case 'fast': return 1.2;
            default: return 1.0;
        }
    }

    private getPitch(pitch?: string): number {
        switch (pitch) {
            case 'low': return -2.0;
            case 'high': return 2.0;
            default: return 0.0;
        }
    }

    private async postProcessVoice(voiceBuffer: Buffer, request: VoiceGenerationRequest): Promise<Buffer> {
        // Voice post-processing logic (such as volume normalization, format conversion, etc.)
        // Here you can add calls to audio processing libraries like ffmpeg
        return voiceBuffer;
    }

    private generatePlaceholderVoice(request: VoiceGenerationRequest): Buffer {
        // Generate a simple placeholder voice
        // In actual implementation, can return a preset placeholder voice file
        return Buffer.from('placeholder-voice-data');
    }

    /**
     * Generate character voices in batch
     */
    async generateBatchCharacterVoices(requests: VoiceGenerationRequest[]): Promise<{ voiceData: Buffer; filename: string }[]> {
        const results: { voiceData: Buffer; filename: string }[] = [];
        
        for (let i = 0; i < requests.length; i++) {
            const request = requests[i];
            
            try {
                const voiceData = await this.generateCharacterVoice(request);
                const filename = this.generateVoiceFilename(request, i + 1);
                results.push({ voiceData, filename });
                
                console.log(`Character voice generation completed: ${filename}`);
            } catch (error) {
                console.error(`Character voice generation failed (${i + 1}):`, error);
                // Continue processing other requests
            }
        }
        
        return results;
    }

    private generateVoiceFilename(request: VoiceGenerationRequest, index: number): string {
        const { characterProfile, emotion } = request;
        const emotionSuffix = emotion && emotion !== 'neutral' ? `_${emotion}` : '';
        const format = request.format || 'wav';
        
        return `${characterProfile.characterName.toLowerCase().replace(/\s+/g, '_')}_voice_${String(index).padStart(3, '0')}${emotionSuffix}.${format}`;
    }

    async testVoiceAiConfiguration(): Promise<{ success: boolean; message: string; service: string }> {
        const aiConfig = this.getActiveAiConfig();
        
        // Skip endpoint check for Google GenAI models
        if (!ModelUtil.isApiKeyOnlyModel(aiConfig.model) && ModelUtil.requiresEndpointAndKey(aiConfig.model) && !aiConfig.endpoint) {
            return {
                success: false,
                message: 'Voice AI service not configured. Please set voiceAiService.* configuration items.',
                service: 'none'
            };
        }

        if (!aiConfig.apiKey) {
            return {
                success: false,
                message: 'API key not configured. Please set voiceAiService.apiKey or aiService.apiKey.',
                service: aiConfig.model
            };
        }

        try {
            // Create a simple test request
            const testRequest: VoiceGenerationRequest = {
                text: "Hello, this is a test.",
                characterProfile: {
                    characterId: 'test',
                    characterName: 'Test Character',
                    gender: 'female',
                    age: 'adult',
                    personality: 'cheerful'
                }
            };

            // Test connection based on model type
            if (ModelUtil.isGoogleModel(aiConfig.model)) {
                await this.generateGeminiTTS(testRequest);
            } else {
                const voiceId = await this.getCharacterVoiceId(testRequest.characterProfile);
                await this.callVoiceAiService('Test voice generation', testRequest, voiceId);
            }

            return {
                success: true,
                message: `Voice AI service connection successful (${aiConfig.model})`,
                service: aiConfig.model
            };

        } catch (error) {
            let errorMessage = 'Voice AI service connection failed';
            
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
            } else {
                errorMessage = error instanceof Error ? error.message : 'Unknown error';
            }

            return {
                success: false,
                message: errorMessage,
                service: aiConfig.model
            };
        }
    }

    /**
     * Get character voice profile
     */
    getCharacterVoiceProfile(characterId: string): CharacterVoiceProfile | null {
        // Get character voice configuration from configuration or cache
        const cacheKeys = Array.from(this.characterVoiceCache.keys());
        const matchingKey = cacheKeys.find(key => key.startsWith(characterId));
        
        if (matchingKey) {
            const [id, gender, age, personality] = matchingKey.split('_');
            return {
                characterId: id,
                characterName: characterId,
                gender: gender as any,
                age: age as any,
                personality: personality as any,
                voiceId: this.characterVoiceCache.get(matchingKey)
            };
        }
        
        return null;
    }

    /**
     * Save character voice profile
     */
    saveCharacterVoiceProfile(profile: CharacterVoiceProfile): void {
        const cacheKey = this.generateCharacterCacheKey(profile);
        if (profile.voiceId) {
            this.characterVoiceCache.set(cacheKey, profile.voiceId);
        }
    }

    /**
     * Save PCM audio data as WAV file
     */
    private async saveWaveFile(
        filename: string,
        pcmData: Buffer,
        channels: number = 1,
        rate: number = 24000,
        sampleWidth: number = 2,
    ): Promise<void> {
        return new Promise((resolve, reject) => {
            const writer = new wav.FileWriter(filename, {
                channels,
                sampleRate: rate,
                bitDepth: sampleWidth * 8,
            });

            writer.on('finish', resolve);
            writer.on('error', reject);

            writer.write(pcmData);
            writer.end();
        });
    }

    /**
     * Generate voice using Gemini 2.5 Flash Preview TTS
     */
    private async generateGeminiTTS(request: VoiceGenerationRequest): Promise<Buffer> {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        const geminiApiKey = config.get('voiceAiService.apiKey') || config.get('aiService.apiKey');
        
        if (!geminiApiKey) {
            throw new Error('Gemini API key not configured. Please set aiService.apiKey in settings.');
        }

        try {        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({
            apiKey: geminiApiKey as string
        });

            // Map character profile to Gemini voice configuration
            const voiceConfig = this.getGeminiVoiceConfig(request.characterProfile);
            
            // Build the text prompt with emotion and context
            const textPrompt = this.buildGeminiTextPrompt(request);

            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash-preview-tts",
                contents: [{ parts: [{ text: textPrompt }] }],
                config: {
                    responseModalities: ['AUDIO'],
                    speechConfig: {
                        voiceConfig,
                    },
                },
            });

            const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (!data) {
                throw new Error('No audio data received from Gemini TTS');
            }

            const audioBuffer = Buffer.from(data, 'base64');
            return audioBuffer;

        } catch (error) {
            console.error('Gemini TTS generation error:', error);
            throw new Error(`Gemini TTS failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Get Gemini voice configuration based on character profile
     */
    private getGeminiVoiceConfig(characterProfile: CharacterVoiceProfile): any {
        // Map character traits to Gemini voice names
        const voiceMap: { [key: string]: string } = {
            'male_young_heroic': 'Kore',
            'male_adult_serious': 'Charon',
            'female_young_cheerful': 'Aoede',
            'female_adult_wise': 'Puck',
            'male_elderly_wise': 'Charon',
            'female_young_playful': 'Aoede',
            'male_adult_villainous': 'Charon',
            'female_adult_mysterious': 'Puck',
        };

        const key = `${characterProfile.gender}_${characterProfile.age}_${characterProfile.personality}`;
        const voiceName = voiceMap[key] || 'Kore'; // Default to Kore

        return {
            prebuiltVoiceConfig: { voiceName },
        };
    }

    /**
     * Build text prompt for Gemini TTS with emotion and context
     */
    private buildGeminiTextPrompt(request: VoiceGenerationRequest): string {
        const { text, emotion, context, characterProfile } = request;
        
        let prompt = '';
        
        // Add emotion instruction
        if (emotion && emotion !== 'neutral') {
            const emotionMap: { [key: string]: string } = {
                'happy': 'cheerfully',
                'sad': 'sadly',
                'angry': 'angrily',
                'excited': 'excitedly',
                'scared': 'fearfully',
                'surprised': 'with surprise',
                'disgusted': 'with disgust'
            };
            
            const emotionInstruction = emotionMap[emotion] || emotion;
            prompt += `Say ${emotionInstruction}: `;
        }
        
        // Add personality modifier
        const personalityMap: { [key: string]: string } = {
            'heroic': 'with confidence and nobility',
            'villainous': 'with menace and authority',
            'mysterious': 'with intrigue and mystery',
            'cheerful': 'with joy and enthusiasm',
            'serious': 'with gravity and importance',
            'playful': 'with playfulness and fun',
            'wise': 'with wisdom and thoughtfulness',
            'angry': 'with anger and intensity'
        };
        
        const personalityModifier = personalityMap[characterProfile.personality];
        if (personalityModifier) {
            prompt += personalityModifier + ' ';
        }
        
        prompt += text;
        
        return prompt;
    }

    /**
     * Generate character voice and save as WAV file
     */
    async generateCharacterVoiceToFile(request: VoiceGenerationRequest, outputPath: string): Promise<string> {
        try {
            const voiceBuffer = await this.generateCharacterVoice(request);
            
            // Generate filename if outputPath is a directory
            let filePath = outputPath;
            if (fs.existsSync(outputPath) && fs.lstatSync(outputPath).isDirectory()) {
                const filename = this.generateVoiceFilename(request, 1);
                filePath = path.join(outputPath, filename);
            }
            
            // Ensure the directory exists
            const dir = path.dirname(filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            // For Gemini TTS, the buffer is already in WAV format
            const aiConfig = this.getActiveAiConfig();
            if (aiConfig.model === 'gemini-2.5-flash-preview-tts') {
                fs.writeFileSync(filePath, voiceBuffer);
            } else {
                // For other services, save as WAV using the wav library
                await this.saveWaveFile(filePath, voiceBuffer);
            }
            
            console.log(`Character voice saved to: ${filePath}`);
            return filePath;
            
        } catch (error) {
            console.error('Failed to generate character voice file:', error);
            throw error;
        }
    }
}
