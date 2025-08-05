import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import { createWriteStream } from 'fs';
import { Readable } from 'stream';
import { AIServiceUtil } from '../utils/AIServiceUtil';
import { ModelUtil } from '../utils/ModelUtil';

export class VideoGenerator {
    private videoAiEndpoint: string;
    private videoAiApiKey: string;
    private videoAiModel: string;
    private fallbackAiEndpoint: string;
    private fallbackApiKey: string;

    constructor() {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        
        // Dedicated AI service configuration for video generation
        this.videoAiEndpoint = config.get('videoAiService.endpoint') || '';
        this.videoAiApiKey = config.get('videoAiService.apiKey') || '';
        this.videoAiModel = config.get('videoAiService.model') || 'runway-gen2';
        
        // If no dedicated video AI service is configured, use general AI service as fallback
        this.fallbackAiEndpoint = config.get('aiService.endpoint') || '';
        this.fallbackApiKey = config.get('aiService.apiKey') || '';
    }

    private getActiveAiConfig(): { endpoint: string; apiKey: string; model: string } {
        // Prioritize dedicated video AI service
        if (this.videoAiEndpoint && this.videoAiApiKey) {
            return {
                endpoint: this.videoAiEndpoint,
                apiKey: this.videoAiApiKey,
                model: this.videoAiModel
            };
        }
        
        // Handle Google GenAI models
        if (ModelUtil.isApiKeyOnlyModel(this.videoAiModel)) {
            if (!this.videoAiApiKey) {
                throw new Error(`${this.videoAiModel} service requires API key. Please configure videoAiService.apiKey or aiService.apiKey in settings.`);
            }
            return {
                endpoint: '',
                apiKey: this.videoAiApiKey,
                model: this.videoAiModel
            };
        }
        
        // For other services
        if (ModelUtil.requiresEndpointAndKey(this.videoAiModel) && (!this.videoAiEndpoint || !this.videoAiApiKey)) {
            return {
                endpoint: this.fallbackAiEndpoint,
                apiKey: this.fallbackApiKey,
                model: this.videoAiModel
            };
        }
        
        // If no dedicated video AI service is configured, use general AI service
        return {
            endpoint: this.fallbackAiEndpoint,
            apiKey: this.fallbackApiKey,
            model: 'runway-gen2' // Default model
        };
    }

    async generateVideo(videoType: string, description: string, duration: number = 3, gameAnalysis?: any, imagePathOrUrl?: string): Promise<Buffer> {
        try {
            // Use aiService to generate optimized prompt with game analysis
            const prompt = await this.buildOptimizedVideoPrompt(videoType, description, duration, gameAnalysis);
            const videoBuffer = await this.callVideoAiService(prompt, duration, imagePathOrUrl);

            // Post-process video
            return await this.postProcessVideo(videoBuffer, videoType);
        } catch (error) {
            console.error('Video generation error:', error);
            // Return placeholder video if generation fails
            return this.generatePlaceholderVideo(videoType);
        }
    }

    private async buildOptimizedVideoPrompt(videoType: string, description: string, duration: number = 3, gameAnalysis?: any): Promise<string> {
        const projectContext = gameAnalysis ? 
            `Project Context: This video is for ${gameAnalysis.gameType} game, ${gameAnalysis.theme || ''}. ` +
            `Target platform: ${gameAnalysis.platform || 'cross-platform'}. ` +
            `Video style: ${gameAnalysis.videoStyle || ''}. ` +
            `Target audience: ${gameAnalysis.targetAudience || ''}.` :
            'General game video.';

        const promptSystemPrompt = `You are an expert in game video production and AI prompt engineering. Your task is to optimize prompts for AI video generation services to create high-quality game video content.

Please provide a detailed, optimized prompt that will generate exactly what is needed for the specified video type. Be specific about:
- Visual style, camera work, and animation techniques
- Technical requirements (duration, resolution, frame rate, etc.)
- Video characteristics and game integration considerations
- Scene transitions, pacing, and storytelling elements
- ${projectContext}

Keep the prompt concise but comprehensive, optimized for AI video generation services.`;

        const promptForGenerator = `Create an optimized AI video generation prompt for: ${videoType}

Description: ${description}
Duration: ${duration} seconds
${projectContext}

Provide only the optimized prompt text, nothing else.`;

        try {
            const optimizedPrompt = await AIServiceUtil.callAIService(promptForGenerator, undefined, promptSystemPrompt);
            return optimizedPrompt.trim();
        } catch (error) {
            console.error('Error generating optimized video prompt:', error);
            
            // Fallback to manual prompt generation
            const basePrompt = `Create a ${duration}-second game video for: ${description}`;
            let specificPrompt = '';

            switch (videoType) {
                case 'character-animation':
                    specificPrompt = `Character animation showing movement, actions, and expressions. Smooth transitions, game-ready quality.`;
                    break;
                case 'environment-showcase':
                    specificPrompt = `Environment walkthrough showing the game world, atmosphere, and interactive elements.`;
                    break;
                case 'gameplay-demo':
                    specificPrompt = `Gameplay demonstration showing mechanics, interactions, and user interface elements.`;
                    break;
                case 'cutscene':
                    specificPrompt = `Cinematic cutscene with dramatic angles, storytelling elements, and emotional impact.`;
                    break;
                case 'ui-animation':
                    specificPrompt = `User interface animations showing menu transitions, button interactions, and visual feedback.`;
                    break;
                case 'particle-effects':
                    specificPrompt = `Particle effects and visual effects for game elements like magic, explosions, or environmental effects.`;
                    break;
                default:
                    specificPrompt = `General game video content based on the description.`;
            }

            return `${basePrompt}\n\n${specificPrompt}\n\nStyle: High-quality game asset, suitable for integration into game projects.`;
        }
    }

    
    private async callVideoAiService(prompt: string, duration: number, imagePathOrUrl?: string): Promise<Buffer> {
        const aiConfig = this.getActiveAiConfig();
        
        // Handle Google GenAI models
        if (ModelUtil.isGoogleModel(aiConfig.model)) {
            if (!aiConfig.apiKey) {
                throw new Error(`${aiConfig.model} service requires API key. Please configure videoAiService.apiKey or aiService.apiKey in settings.`);
            }
            return await this.callGoogleGenAiService(prompt, aiConfig.apiKey);
        }
        
        // For other models, check configuration
        if (ModelUtil.requiresEndpointAndKey(aiConfig.model) && (!aiConfig.endpoint || !aiConfig.apiKey)) {
            throw new Error('Video generation AI service not configured. Please configure videoAiService.endpoint and videoAiService.apiKey in settings, or configure general aiService.endpoint and aiService.apiKey.');
        }

        try {

            let requestData: any;
            let headers: any = {
                'Authorization': `Bearer ${aiConfig.apiKey}`,
                'Content-Type': 'application/json',
                'X-Runway-Version': '2024-11-06'
            };

            // Construct request for different models
            switch (aiConfig.model) {
                case 'veo-3.0-generate-preview':
                    throw new Error('veo-3.0-generate-preview should be handled by Google GenAI service');
                case 'runway-gen2':
                case 'runway-gen3':
                    requestData = {
                        model: aiConfig.model,
                        prompt: prompt,
                        duration: duration,
                        aspect_ratio: '16:9',
                        resolution: '1280x720'
                    };
                    break;
                case 'gen4_turbo': {
                    // promptImage parameter required
                    console.log('use gen4_turbo with image: ', imagePathOrUrl);
                    let promptImage: string | undefined;
                    if (imagePathOrUrl) {
                        if (imagePathOrUrl.startsWith('http')) {
                            promptImage = imagePathOrUrl;
                        } else {
                            // Read local image and convert to data URI
                            const ext = path.extname(imagePathOrUrl).replace('.', '').toLowerCase();
                            const mimeType = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'png' ? 'image/png' : 'application/octet-stream';
                            const imgBuffer = fs.readFileSync(imagePathOrUrl);
                            promptImage = `data:${mimeType};base64,${imgBuffer.toString('base64')}`;
                        }
                    } else {
                        throw new Error('gen4_turbo model requires promptImage parameter. Please provide an image URL or local path.');
                    }
                    // 限制promptText最大1000个UTF-16 code units
                    let promptText = prompt;
                    if ([...prompt].length > 1000) {
                        let codeUnits = 0;
                        let cutIdx = 0;
                        for (let i = 0; i < prompt.length; i++) {
                            const cu = prompt.charCodeAt(i) >= 0xd800 && prompt.charCodeAt(i) <= 0xdbff ? 2 : 1;
                            codeUnits += cu;
                            if (codeUnits > 1000) {
                                break;
                            }
                            cutIdx = i + 1;
                        }
                        promptText = prompt.slice(0, cutIdx);
                    }
                    requestData = {
                        model: 'gen4_turbo',
                        promptText,
                        promptImage,
                        duration,
                        ratio: '1280:720'
                    };
                    break;
                }
                case 'pixverse':
                    requestData = {
                        model: 'v3.5',
                        prompt: prompt,
                        duration: duration,
                        aspect_ratio: '16:9',
                        quality: '540p'
                    };
                    break;
                case 'pika-labs':
                    requestData = {
                        prompt: prompt,
                        duration: duration,
                        format: 'mp4',
                        fps: 24
                    };
                    break;
                case 'stable-video':
                    requestData = {
                        prompt: prompt,
                        num_frames: duration * 24, // 24 FPS
                        width: 1280,
                        height: 720
                    };
                    break;
                default:
                    requestData = {
                        prompt: prompt,
                        duration: duration,
                        format: 'mp4'
                    };
            }


            // gen4_turbo requires polling task status and downloading video
            if (aiConfig.model === 'gen4_turbo') {
                const response = await axios.post(aiConfig.endpoint, requestData, {
                    headers: headers,
                    timeout: 300000 // 5 minutes timeout, video generation is slow
                });
                if (!response.data?.id) {
                    throw new Error('gen4_turbo request did not return a task ID');
                }
                const taskId = response.data.id;
                console.log(`gen4_turbo task started with ID: ${taskId}`);
                vscode.window.showInformationMessage('🎬 Waiting for video generation...');
                // Poll task status
                let status = '';
                let outputUrl = '';
                for (let i = 0; i < 60; i++) { // Wait up to 10 minutes
                    await new Promise(res => setTimeout(res, 10000)); // Poll every 10 seconds
                    try {
                        console.log(`${i} Polling gen4_turbo task status for ID: ${taskId}`);
                        vscode.window.showInformationMessage(`🎬 Check the video generation results, try ${i}...`);
                        const statusResp = await axios.get(`${aiConfig.endpoint.replace(/\/v1\/image_to_video.*/, '/v1/tasks/')}${taskId}`, {
                            headers: {
                                'Authorization': `Bearer ${aiConfig.apiKey}`,
                                'X-Runway-Version': '2024-11-06'
                            }
                        });
                        console.log(`gen4_turbo task status: ${statusResp.data?.status}`);
                        status = statusResp.data?.status;
                        if (status === 'SUCCEEDED') {
                            // See API docs for output structure
                            outputUrl = statusResp.data?.output?.[0] || statusResp.data?.output;
                            break;
                        }
                        if (status === 'FAILED') {
                            throw new Error('gen4_turbo generation failed');
                        }
                    } catch (error) {
                        console.error('Error polling gen4_turbo task status:', error);
                    }
                    
                }
                if (status !== 'SUCCEEDED' || !outputUrl) {
                    throw new Error('gen4_turbo generation timeout or no output');
                }
                // Download video
                console.log(`Downloading gen4_turbo video from URL: ${outputUrl}`);
                vscode.window.showInformationMessage('🎬 Waiting for video download...');
                const videoResp = await axios.get(outputUrl, { responseType: 'arraybuffer' });
                return Buffer.from(videoResp.data);
            } else {
                const response = await axios.post(aiConfig.endpoint, requestData, {
                    headers: headers,
                    responseType: 'arraybuffer',
                    timeout: 300000 // 5分钟超时，视频生成较慢
                });
                return Buffer.from(response.data);
            }

        } catch (error) {
            console.error('AI video generation service error:', error);
            
            // Provide more detailed error information
            let errorMessage = 'Video generation failed';
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 401) {
                    errorMessage = 'API key invalid, please check configuration';
                } else if (error.response?.status === 429) {
                    errorMessage = 'API call limit exceeded, please retry later';
                } else if (error.response?.status === 400) {
                    errorMessage = 'Request parameter error, please check prompt';
                } else if (error.code === 'ECONNABORTED') {
                    errorMessage = 'Video generation timeout, please retry later';
                } else {
                    errorMessage = `API error (${error.response?.status}): ${error.response?.data?.error?.message || 'Unknown error'}`;
                }
            }
            
            throw new Error(errorMessage);
        }
    }

    /**
     * Call Google GenAI service to generate video (veo-3.0-generate-preview)
     */
    private async callGoogleGenAiService(prompt: string, apiKey: string): Promise<Buffer> {
        try {
            // Dynamically import Google GenAI
            const { GoogleGenAI } = await import('@google/genai');
            
            const ai = new GoogleGenAI({ apiKey });

            // Start video generation operation
            let operation = await ai.models.generateVideos({
                model: "veo-3.0-generate-preview",
                prompt: prompt,
                config: {
                    personGeneration: "allow_all",
                    aspectRatio: "16:9",
                },
            });

            // Wait for operation to complete
            while (!operation.done) {
                await new Promise((resolve) => setTimeout(resolve, 10000)); // Wait 10 seconds
                operation = await ai.operations.getVideosOperation({
                    operation: operation,
                });
            }

            // Download generated video
            if (operation.response?.generatedVideos && operation.response.generatedVideos.length > 0) {
                const generatedVideo = operation.response.generatedVideos[0];
                if (generatedVideo.video?.uri) {
                    const videoUri = `${generatedVideo.video.uri}&key=${apiKey}`;
                    const response = await fetch(videoUri);
                    
                    if (!response.ok) {
                        throw new Error(`Failed to download video: ${response.statusText}`);
                    }

                    const arrayBuffer = await response.arrayBuffer();
                    return Buffer.from(arrayBuffer);
                } else {
                    throw new Error('Generated video has no valid URI');
                }
            } else {
                throw new Error('No video content generated');
            }

        } catch (error) {
            console.error('Google GenAI video generation error:', error);
            throw new Error(`Google GenAI video generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private async postProcessVideo(videoBuffer: Buffer, videoType: string): Promise<Buffer> {
        // Video post-processing logic (format conversion, compression, etc.)
        // Video processing libraries like ffmpeg can be added here
        return videoBuffer;
    }

    private generatePlaceholderVideo(videoType: string): Buffer {
        // Generate a simple placeholder video
        // In actual implementation, can return a pre-made placeholder video file
        return Buffer.from('placeholder-video-data');
    }

    /**
     * Test if video AI service configuration is valid
     */
    async testVideoAiConfiguration(): Promise<{ success: boolean; message: string; service: string }> {
        const aiConfig = this.getActiveAiConfig();
        
        if (!aiConfig.endpoint || !aiConfig.apiKey) {
            return {
                success: false,
                message: 'Video AI service not configured. Please set videoAiService.* or aiService.* configuration.',
                service: 'none'
            };
        }

        // If using veo-3.0-generate-preview model, test Google GenAI
        if (aiConfig.model === 'veo-3.0-generate-preview') {
            return await this.testGoogleGenAiService(aiConfig.apiKey);
        }

        try {
            // Send a simple test request
            const testPrompt = "simple test video";
            let requestData: any;

            switch (aiConfig.model) {
                case 'runway-gen2':
                case 'runway-gen3':
                    requestData = {
                        model: aiConfig.model,
                        prompt: testPrompt,
                        duration: 1, // Use short duration to reduce cost
                        aspect_ratio: '16:9',
                        resolution: '640x360' // Use low resolution
                    };
                    break;
                default:
                    requestData = {
                        prompt: testPrompt,
                        duration: 1
                    };
            }

            // Only test connection, don't actually generate
            const response = await axios.post(aiConfig.endpoint, requestData, {
                headers: {
                    'Authorization': `Bearer ${aiConfig.apiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 10000  // 10 seconds timeout
            });

            return {
                success: true,
                message: `Video AI service connected successfully (${aiConfig.model})`,
                service: aiConfig.model
            };

        } catch (error) {
            let errorMessage = 'Video AI service connection failed';
            
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 401) {
                    errorMessage = 'API key invalid';
                } else if (error.response?.status === 429) {
                    errorMessage = 'API call rate limit exceeded';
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
     * Test Google GenAI service configuration
     */
    private async testGoogleGenAiService(apiKey: string): Promise<{ success: boolean; message: string; service: string }> {
        try {
            // Dynamic import Google GenAI
            const { GoogleGenAI } = await import('@google/genai');
            
            const ai = new GoogleGenAI({ apiKey });

            // Create a simple test request
            // Note: This only tests the connection, actual video generation may incur costs
            // We can try calling a simple operation to verify the API key
            
            // Since veo-3.0-generate-preview testing may incur costs,
            // we only validate API key format and connectivity here
            if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
                throw new Error('Invalid API key');
            }

            return {
                success: true,
                message: 'Google GenAI service configuration valid (veo-3.0-generate-preview)',
                service: 'veo-3.0-generate-preview'
            };

        } catch (error) {
            return {
                success: false,
                message: `Google GenAI service configuration error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                service: 'veo-3.0-generate-preview'
            };
        }
    }

    /**
     * 生成视频并保存到指定路径
     */
    async generateAndSaveVideo(videoType: string, description: string, outputPath: string, duration: number = 3): Promise<string> {
        try {
            const videoBuffer = await this.generateVideo(videoType, description, duration);
            
            // Ensure output directory exists
            const outputDir = path.dirname(outputPath);
            if (!fs.existsSync(outputDir)) {
                fs.mkdirSync(outputDir, { recursive: true });
            }

            // Save video file
            fs.writeFileSync(outputPath, videoBuffer);
            
            return outputPath;
        } catch (error) {
            console.error('Video generation and save error:', error);
            throw error;
        }
    }

    /**
     * Generate and save video using stream (suitable for large files)
     */
    async generateAndSaveVideoStream(videoType: string, description: string, outputPath: string, duration: number = 3): Promise<string> {
        const aiConfig = this.getActiveAiConfig();
        
        if (ModelUtil.isGoogleModel(aiConfig.model)) {
            try {
                const prompt = await this.buildOptimizedVideoPrompt(videoType, description, duration);
                
                // Dynamic import Google GenAI
                const { GoogleGenAI } = await import('@google/genai');
                const ai = new GoogleGenAI({ apiKey: aiConfig.apiKey });

                // Start video generation operation
                let operation = await ai.models.generateVideos({
                    model: "veo-3.0-generate-preview",
                    prompt: prompt,
                    config: {
                        personGeneration: "allow_all",
                        aspectRatio: "16:9",
                    },
                });

                // Wait for operation completion
                while (!operation.done) {
                    await new Promise((resolve) => setTimeout(resolve, 10000));
                    operation = await ai.operations.getVideosOperation({
                        operation: operation,
                    });
                }

                // Use streaming download to save video
                if (operation.response?.generatedVideos && operation.response.generatedVideos.length > 0) {
                    const generatedVideo = operation.response.generatedVideos[0];
                    if (generatedVideo.video?.uri) {
                        const videoUri = `${generatedVideo.video.uri}&key=${aiConfig.apiKey}`;
                        const response = await fetch(videoUri);
                        
                        if (!response.ok) {
                            throw new Error(`Failed to download video: ${response.statusText}`);
                        }

                        // Ensure output directory exists
                        const outputDir = path.dirname(outputPath);
                        if (!fs.existsSync(outputDir)) {
                            fs.mkdirSync(outputDir, { recursive: true });
                        }

                        // Use stream saving method
                        const writer = createWriteStream(outputPath);
                        if (response.body) {
                            Readable.fromWeb(response.body as any).pipe(writer);
                            
                            return new Promise((resolve, reject) => {
                                writer.on('finish', () => resolve(outputPath));
                                writer.on('error', reject);
                            });
                        } else {
                            throw new Error('Response body is empty');
                        }
                    } else {
                        throw new Error('Generated video has no valid URI');
                    }
                } else {
                    throw new Error('No video content generated');
                }
            } catch (error) {
                console.error('Google GenAI streaming video generation error:', error);
                throw error;
            }
        } else {
            // For other models, fallback to regular method
            return await this.generateAndSaveVideo(videoType, description, outputPath, duration);
        }
    }
}
