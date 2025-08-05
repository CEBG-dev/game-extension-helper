import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import { AIServiceUtil } from '../utils/AIServiceUtil';
import { ModelUtil } from '../utils/ModelUtil';

/**
 * AssetGenerator - Generates game assets using various AI image generation services
 * 
 * Supported models:
 * - dall-e-2, dall-e-3: OpenAI DALL-E models
 * - stable-diffusion: Stable Diffusion model
 * - gemini-2.0-flash-preview-image-generation: Google Gemini image generation
 * 
 * For Gemini, only apiKey is required (no endpoint needed)
 * For other models, both endpoint and apiKey are required
 */

export class AssetGenerator {
    private imageAiEndpoint: string = '';
    private imageAiApiKey: string = '';
    private imageAiModel: string = '';
    private fallbackAiEndpoint: string = '';
    private fallbackApiKey: string = '';

    constructor() {
        this.reloadConfiguration();
    }

    /**
     * Reload configuration from VS Code settings
     */
    private reloadConfiguration(): void {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        
        // AI service configuration specifically for image generation
        this.imageAiEndpoint = config.get('imageAiService.endpoint') || '';
        this.imageAiApiKey = config.get('imageAiService.apiKey') || '';
        this.imageAiModel = config.get('imageAiService.model') || 'dall-e-3';
        
        // Use general AI service as fallback if no dedicated image AI service is configured
        this.fallbackAiEndpoint = config.get('aiService.endpoint') || '';
        this.fallbackApiKey = config.get('aiService.apiKey') || '';
    }

    private getActiveAiConfig(): { endpoint: string; apiKey: string; model: string } {
        // Prioritize using dedicated image AI service
        if (this.imageAiEndpoint && this.imageAiApiKey) {
            return {
                endpoint: this.imageAiEndpoint,
                apiKey: this.imageAiApiKey,
                model: this.imageAiModel
            };
        }
        if (this.imageAiModel === 'gemini-2.0-flash-preview-image-generation') {
            // Gemini only requires API key, no endpoint needed
            if (!this.imageAiApiKey) {
                throw new Error('Gemini API key not configured. Please configure imageAiService.apiKey or aiService.apiKey in settings.');
            }
            return {
                endpoint: '',
                apiKey: this.imageAiApiKey,
                model: this.imageAiModel
            };
        }
        
        // If no dedicated image AI service is configured, use general AI service
        return {
            endpoint: this.fallbackAiEndpoint,
            apiKey: this.fallbackApiKey,
            model: 'dall-e-3' // Default model
        };
    }

    async generateAsset(assetType: string, description: string, styleReferencePath?: string, gameAnalysis?: any): Promise<Buffer> {
        try {
            // Reload configuration to ensure we have the latest settings
            this.reloadConfiguration();
            
            // If we have a style reference, analyze it first
            let styleAnalysis = '';
            if (styleReferencePath) {
                styleAnalysis = await this.analyzeStyleReference(styleReferencePath);
            }

            // Use aiService to generate optimized prompt with game analysis
            const optimizedPrompt = await this.buildOptimizedPrompt(assetType, description, styleAnalysis, gameAnalysis);
            console.log('Optimized prompt:', optimizedPrompt);
            // Generate the asset using the optimized prompt
            const imageBuffer = await this.callAIService(optimizedPrompt);

            // Post-process the image based on asset type
            return await this.postProcessImage(imageBuffer, assetType);
        } catch (error) {
            console.error('Error generating asset:', error);
            // Return a placeholder image if generation fails
            return this.generatePlaceholderImage(assetType);
        }
    }

    private async analyzeStyleReference(imagePath: string): Promise<string> {
        try {
            const imageBuffer = fs.readFileSync(imagePath);
            
            // Analyze the image for style characteristics
            // This is a simplified version - in reality, you would use image analysis AI
            const stats = fs.statSync(imagePath);
            const extension = path.extname(imagePath).toLowerCase();
            
            return `Style reference: ${extension} image, ${stats.size} bytes. ` +
                   `Please match the artistic style, color palette, and visual characteristics of the reference image.`;
        } catch (error) {
            console.error('Error analyzing style reference:', error);
            return 'No style reference available.';
        }
    }

    private async buildOptimizedPrompt(assetType: string, description: string, styleAnalysis: string = '', gameAnalysis?: any): Promise<string> {
        const projectContext = gameAnalysis ? 
            `Project Context: This asset is for ${gameAnalysis.gameType} game, ${gameAnalysis.theme || ''}. ` +
            `Target platform: ${gameAnalysis.platform || 'cross-platform'}. ` +
            `Art style: ${gameAnalysis.artStyle || ''}. ` +
            `Target audience: ${gameAnalysis.targetAudience || ''}.` :
            'General game asset.';

        const promptSystemPrompt = `You are an expert in game asset design and AI prompt engineering. Your task is to optimize prompts for AI image generation services to create high-quality game assets. 

Please provide a detailed, optimized prompt that will generate exactly what is needed for the specified game asset type. Be specific about:
- Visual style and artistic direction
- Technical requirements (resolution, format, etc.)
- Game-specific considerations
- Style matching ${styleAnalysis || 'no reference provided'}
- ${projectContext}

Keep the prompt concise but comprehensive, optimized for AI image generation.`;

        const promptForGenerator = `Create an optimized AI image generation prompt for game asset: ${assetType}

Description: ${description}

Style reference: ${styleAnalysis}
${projectContext}

Provide only the optimized prompt text, nothing else.`;

        try {
            const optimizedPrompt = await AIServiceUtil.callAIService(promptForGenerator, undefined, promptSystemPrompt);
            return optimizedPrompt.trim();
        } catch (error) {
            console.error('Error generating optimized prompt:', error);
            
            // Fallback to manual prompt generation
            const basePrompt = `Generate a ${assetType.toLowerCase()} for a game with the following description: ${description}`;
            
            let specificPrompt = '';
            
            switch (assetType) {
                case 'Character Sprite':
                    specificPrompt = `Create a character sprite suitable for a 2D game. The sprite should be clear, well-defined, and game-ready. Include proper proportions and clear details.`;
                    break;
                case 'Background Image':
                    specificPrompt = `Create a background image suitable for a game scene. The image should be atmospheric and provide good contrast for game elements.`;
                    break;
                case 'UI Icon':
                    specificPrompt = `Create a UI icon that is clear, recognizable, and suitable for game interfaces. The icon should be simple yet distinctive.`;
                    break;
                case 'Texture':
                    specificPrompt = `Create a seamless texture that can be tiled. The texture should be high quality and suitable for 3D game assets.`;
                    break;
                case 'Animated Sprite':
                    specificPrompt = `Create a sprite sheet for animation. Include multiple frames showing the described action or state.`;
                    break;
                default:
                    specificPrompt = `Create a game asset as described.`;
            }

            return `${basePrompt}\n\n${specificPrompt}\n\n${styleAnalysis}`;
        }
    }

    private async callAIService(prompt: string): Promise<Buffer> {
        const aiConfig = this.getActiveAiConfig();
        
        // Check if this is a Google GenAI model that only needs API key
        if (ModelUtil.isApiKeyOnlyModel(aiConfig.model)) {
            if (!aiConfig.apiKey) {
                throw new Error('API key not configured. Please configure imageAiService.apiKey or aiService.apiKey in settings.');
            }
            return await this.callGeminiImageService(prompt, aiConfig.apiKey);
        }
        
        // For other services, check both endpoint and API key
        if (ModelUtil.requiresEndpointAndKey(aiConfig.model) && (!aiConfig.endpoint || !aiConfig.apiKey)) {
            throw new Error('Image generation AI service not configured. Please configure imageAiService.endpoint and imageAiService.apiKey in settings, or configure general aiService.endpoint and aiService.apiKey.');
        }

        try {
            let requestData: any;
            let headers: any = {
                'Authorization': `Bearer ${aiConfig.apiKey}`,
                'Content-Type': 'application/json'
            };

            // Construct request based on different models
            switch (aiConfig.model) {
                case 'dall-e-2':
                case 'dall-e-3':
                    requestData = {
                        model: aiConfig.model,
                        prompt: prompt,
                        n: 1,
                        size: '512x512',
                        response_format: 'b64_json'
                    };
                    break;
                case 'stable-diffusion':
                    requestData = {
                        prompt: prompt,
                        width: 512,
                        height: 512,
                        steps: 20,
                        cfg_scale: 7
                    };
                    break;
                default:
                    // Generic format
                    requestData = {
                        prompt: prompt,
                        size: '512x512',
                        format: 'png'
                    };
            }

            const response = await axios.post(aiConfig.endpoint, requestData, {
                headers: headers,
                responseType: aiConfig.model.includes('dall-e') ? 'json' : 'arraybuffer'
            });

            // Handle different response formats
            if (aiConfig.model.includes('dall-e')) {
                // DALL-E returns base64 encoded images
                const base64Data = response.data.data[0].b64_json;
                return Buffer.from(base64Data, 'base64');
            } else {
                // Other services return image data directly
                return Buffer.from(response.data);
            }

        } catch (error) {
            console.error('AI image generation service error:', error);
            
            // Provide more detailed error information
            let errorMessage = 'Image generation failed';
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 401) {
                    errorMessage = 'Invalid API key, please check configuration';
                } else if (error.response?.status === 429) {
                    errorMessage = 'API rate limit exceeded, please try again later';
                } else if (error.response?.status === 400) {
                    errorMessage = 'Request parameter error, please check prompt';
                } else {
                    errorMessage = `API error (${error.response?.status}): ${error.response?.data?.error?.message || 'Unknown error'}`;
                }
            }
            
            throw new Error(errorMessage);
        }
    }

    /**
     * Call Gemini 2.0 flash preview image generation service
     */
    private async callGeminiImageService(prompt: string, apiKey: string): Promise<Buffer> {
        try {
            // Dynamic import to handle ES module
            const { GoogleGenAI, Modality } = await import("@google/genai");
            
            const ai = new GoogleGenAI({
                apiKey: apiKey
            });

            const response = await ai.models.generateContent({
                model: "gemini-2.0-flash-preview-image-generation",
                contents: prompt,
                config: {
                    responseModalities: [Modality.TEXT, Modality.IMAGE],
                },
            });

            // Check if response has candidates
            if (!response.candidates || response.candidates.length === 0) {
                throw new Error('No candidates found in Gemini response');
            }

            const candidate = response.candidates[0];
            if (!candidate.content || !candidate.content.parts) {
                throw new Error('No content parts found in Gemini response');
            }

            // Process the response parts
            for (const part of candidate.content.parts) {
                // If the part contains image data, return it as Buffer
                if (part.inlineData && part.inlineData.data) {
                    const imageData = part.inlineData.data;
                    return Buffer.from(imageData, "base64");
                }
            }

            throw new Error('No image data found in Gemini response');

        } catch (error) {
            console.error('Gemini image generation error:', error);
            throw new Error(`Gemini image generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private async postProcessImage(imageBuffer: Buffer, assetType: string): Promise<Buffer> {
        // In a real implementation, you would use image processing libraries
        // like Sharp to resize, crop, or apply filters based on asset type
        
        try {
            // For now, just return the original buffer
            // In the future, add specific processing for each asset type
            switch (assetType) {
                case 'Character Sprite':
                    // Remove background, adjust size, etc.
                    return this.processCharacterSprite(imageBuffer);
                case 'UI Icon':
                    // Resize to standard icon sizes, optimize for UI
                    return this.processUIIcon(imageBuffer);
                case 'Texture':
                    // Make seamless, adjust for tiling
                    return this.processTexture(imageBuffer);
                default:
                    return imageBuffer;
            }
        } catch (error) {
            console.error('Error post-processing image:', error);
            return imageBuffer;
        }
    }

    private processCharacterSprite(imageBuffer: Buffer): Buffer {
        // Placeholder for character sprite processing
        // In reality, this would:
        // - Remove background
        // - Ensure proper sprite dimensions
        // - Optimize for game engine
        return imageBuffer;
    }

    private processUIIcon(imageBuffer: Buffer): Buffer {
        // Placeholder for UI icon processing
        // In reality, this would:
        // - Resize to standard icon sizes (16x16, 32x32, 64x64)
        // - Optimize for UI clarity
        // - Generate multiple sizes
        return imageBuffer;
    }

    private processTexture(imageBuffer: Buffer): Buffer {
        // Placeholder for texture processing
        // In reality, this would:
        // - Make the texture seamlessly tileable
        // - Adjust resolution for game performance
        // - Generate normal maps if needed
        return imageBuffer;
    }

    private generatePlaceholderImage(assetType: string): Buffer {
        // Generate a simple placeholder image
        const width = 256;
        const height = 256;
        
        // Simple bitmap generation (in reality, you'd use a proper image library)
        const header = Buffer.alloc(54);
        const imageSize = width * height * 3;
        const fileSize = 54 + imageSize;
        
        // BMP header
        header.writeUInt16LE(0x4D42, 0); // BM
        header.writeUInt32LE(fileSize, 2);
        header.writeUInt32LE(54, 10); // offset to pixel data
        header.writeUInt32LE(40, 14); // header size
        header.writeUInt32LE(width, 18);
        header.writeUInt32LE(height, 22);
        header.writeUInt16LE(1, 26); // planes
        header.writeUInt16LE(24, 28); // bits per pixel
        
        // Generate simple pattern
        const pixels = Buffer.alloc(imageSize);
        for (let i = 0; i < imageSize; i += 3) {
            pixels[i] = 128; // Blue
            pixels[i + 1] = 128; // Green  
            pixels[i + 2] = 128; // Red
        }
        
        return Buffer.concat([header, pixels]);
    }

    async generateSpriteSheet(frames: string[], assetType: string): Promise<Buffer> {
        // Generate multiple frames and combine them into a sprite sheet
        const frameBuffers: Buffer[] = [];
        
        for (const frame of frames) {
            const frameBuffer = await this.generateAsset(assetType, frame);
            frameBuffers.push(frameBuffer);
        }
        
        // Combine frames into sprite sheet
        return this.combineFrames(frameBuffers);
    }

    private combineFrames(frameBuffers: Buffer[]): Buffer {
        // Placeholder for sprite sheet generation
        // In reality, this would arrange frames in a grid layout
        // For now, just return the first frame
        return frameBuffers[0] || this.generatePlaceholderImage('Sprite Sheet');
    }

    async generateAssetVariations(originalAsset: Buffer, variations: string[]): Promise<Buffer[]> {
        // Generate variations of an existing asset
        const variationBuffers: Buffer[] = [];
        
        for (const variation of variations) {
            // Apply variation (color change, style modification, etc.)
            const varied = await this.applyVariation(originalAsset, variation);
            variationBuffers.push(varied);
        }
        
        return variationBuffers;
    }

    private async applyVariation(originalBuffer: Buffer, variation: string): Promise<Buffer> {
        // Placeholder for applying variations
        // In reality, this would modify the image based on the variation description
        return originalBuffer;
    }

    /**
     * Test if AI service configuration is valid
     */
    async testAiConfiguration(): Promise<{ success: boolean; message: string; service: string }> {
        const aiConfig = this.getActiveAiConfig();
        
        // Handle Google GenAI models
        if (ModelUtil.isApiKeyOnlyModel(aiConfig.model)) {
            if (!aiConfig.apiKey) {
                return {
                    success: false,
                    message: 'API key not configured. Please set imageAiService.apiKey or aiService.apiKey configuration.',
                    service: aiConfig.model
                };
            }
            return await this.testGeminiConfiguration(aiConfig.apiKey);
        }
        
        // For other services, check both endpoint and API key
        if (ModelUtil.requiresEndpointAndKey(aiConfig.model) && (!aiConfig.endpoint || !aiConfig.apiKey)) {
            return {
                success: false,
                message: 'AI service not configured. Please set imageAiService.* or aiService.* configuration.',
                service: 'none'
            };
        }

        try {
            // Send a simple test request
            const testPrompt = "simple test image";
            let requestData: any;

            switch (aiConfig.model) {
                case 'dall-e-2':
                case 'dall-e-3':
                    requestData = {
                        model: aiConfig.model,
                        prompt: testPrompt,
                        n: 1,
                        size: '256x256'  // Use small size to reduce cost
                    };
                    break;
                default:
                    requestData = {
                        prompt: testPrompt,
                        width: 256,
                        height: 256
                    };
            }

            const response = await axios.post(aiConfig.endpoint, requestData, {
                headers: {
                    'Authorization': `Bearer ${aiConfig.apiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 10000  // 10 seconds timeout
            });

            return {
                success: true,
                message: `AI service connected successfully (${aiConfig.model})`,
                service: aiConfig.model
            };

        } catch (error) {
            let errorMessage = 'AI service connection failed';
            
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 401) {
                    errorMessage = 'Invalid API key';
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
     * Test Gemini configuration
     */
    private async testGeminiConfiguration(apiKey: string): Promise<{ success: boolean; message: string; service: string }> {
        try {
            // Dynamic import to handle ES module
            const { GoogleGenAI, Modality } = await import("@google/genai");
            
            const ai = new GoogleGenAI({
                apiKey: apiKey
            });

            // Test with a simple prompt - note: this will make an actual API call
            // In production, you might want to use a different test method
            const testPrompt = "small simple test image";
            const response = await ai.models.generateContent({
                model: "gemini-2.0-flash-preview-image-generation",
                contents: testPrompt,
                config: {
                    responseModalities: [Modality.TEXT, Modality.IMAGE],
                },
            });

            // Check if we got a valid response
            if (response.candidates && response.candidates.length > 0) {
                return {
                    success: true,
                    message: 'Gemini image generation service connected successfully',
                    service: 'gemini-2.0-flash-preview-image-generation'
                };
            } else {
                return {
                    success: false,
                    message: 'Gemini service response abnormal',
                    service: 'gemini-2.0-flash-preview-image-generation'
                };
            }

        } catch (error) {
            console.error('Gemini test error:', error);
            
            let errorMessage = 'Gemini service connection failed';
            if (error instanceof Error) {
                if (error.message.includes('API_KEY')) {
                    errorMessage = 'Gemini API key invalid';
                } else if (error.message.includes('quota')) {
                    errorMessage = 'Gemini API quota insufficient';
                } else {
                    errorMessage = `Gemini service error: ${error.message}`;
                }
            }

            return {
                success: false,
                message: errorMessage,
                service: 'gemini-2.0-flash-preview-image-generation'
            };
        }
    }
}
