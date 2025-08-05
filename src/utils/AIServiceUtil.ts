import * as vscode from 'vscode';

/**
 * AI service configuration interface
 */
export interface AIServiceConfig {
    endpoint: string;
    apiKey: string;
    model?: string;
    maxTokens?: number;
    temperature?: number;
}

/**
 * AI service response interface
 */
export interface AIServiceResponse {
    content: string;
    usage?: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
}

/**
 * Shared AI service utility class
 * Provides unified AI service calling interface supporting multiple AI service providers
 */
export class AIServiceUtil {
    private static defaultConfig: Partial<AIServiceConfig> = {
        model: 'gpt-3.5-turbo',
        maxTokens: 2000,
        temperature: 0.7
    };

    /**
     * Get AI service configuration from VSCode settings
     */
    static getAIServiceConfig(serviceType: 'aiService' | 'imageAiService' | 'videoAiService' | 'audioAiService' | 'voiceAiService' = 'aiService'): AIServiceConfig {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        
        return {
            endpoint: config.get(`${serviceType}.endpoint`) || '',
            apiKey: config.get(`${serviceType}.apiKey`) || '',
            model: config.get(`${serviceType}.model`) || this.defaultConfig.model!,
            maxTokens: config.get(`${serviceType}.maxTokens`) || this.defaultConfig.maxTokens,
            temperature: config.get(`${serviceType}.temperature`) || this.defaultConfig.temperature
        };
    }

    /**
     * Call AI service - using fetch API
     * @param prompt user prompt
     * @param config AI service configuration
     * @param systemPrompt system prompt (optional)
     */
    static async callAIService(
        prompt: string, 
        config?: Partial<AIServiceConfig>,
        systemPrompt?: string
    ): Promise<string> {
        const aiConfig = { ...this.getAIServiceConfig(), ...config };
        
        if (!aiConfig.endpoint || !aiConfig.apiKey) {
            throw new Error('AI service not configured. Please configure aiService.endpoint and aiService.apiKey in settings.');
        }

        try {
            const messages: any[] = [];
            
            if (systemPrompt) {
                messages.push({ role: 'system', content: systemPrompt });
            }
            
            messages.push({ role: 'user', content: prompt });

            const response = await fetch(aiConfig.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${aiConfig.apiKey}`
                },
                body: JSON.stringify({
                    model: aiConfig.model,
                    messages: messages,
                    max_tokens: aiConfig.maxTokens,
                    temperature: aiConfig.temperature
                })
            });

            if (!response.ok) {
                throw new Error(`AI service request failed: ${response.status} ${response.statusText}`);
            }

            const data = await response.json() as any;
            
            if (!data.choices || !data.choices[0] || !data.choices[0].message) {
                throw new Error('Invalid response format from AI service');
            }

            return data.choices[0].message.content;
            
        } catch (error) {
            console.error('AI service call failed:', error);
            throw error;
        }
    }

    /**
     * Call AI service - advanced version, returns detailed response information
     */
    static async callAIServiceDetailed(
        prompt: string, 
        config?: Partial<AIServiceConfig>,
        systemPrompt?: string
    ): Promise<AIServiceResponse> {
        const aiConfig = { ...this.getAIServiceConfig(), ...config };
        
        if (!aiConfig.endpoint || !aiConfig.apiKey) {
            throw new Error('AI service not configured. Please configure aiService.endpoint and aiService.apiKey in settings.');
        }

        try {
            const messages: any[] = [];
            
            if (systemPrompt) {
                messages.push({ role: 'system', content: systemPrompt });
            }
            
            messages.push({ role: 'user', content: prompt });

            const response = await fetch(aiConfig.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${aiConfig.apiKey}`
                },
                body: JSON.stringify({
                    model: aiConfig.model,
                    messages: messages,
                    max_tokens: aiConfig.maxTokens,
                    temperature: aiConfig.temperature
                })
            });

            if (!response.ok) {
                throw new Error(`AI service request failed: ${response.status} ${response.statusText}`);
            }

            const data = await response.json() as any;
            
            if (!data.choices || !data.choices[0] || !data.choices[0].message) {
                throw new Error('Invalid response format from AI service');
            }

            return {
                content: data.choices[0].message.content,
                usage: data.usage ? {
                    promptTokens: data.usage.prompt_tokens || 0,
                    completionTokens: data.usage.completion_tokens || 0,
                    totalTokens: data.usage.total_tokens || 0
                } : undefined
            };
            
        } catch (error) {
            console.error('AI service call failed:', error);
            throw error;
        }
    }

    /**
     * Check if AI service is configured
     */
    static isAIServiceConfigured(serviceType: 'aiService' | 'imageAiService' | 'videoAiService' | 'audioAiService' | 'voiceAiService' = 'aiService'): boolean {
        const config = this.getAIServiceConfig(serviceType);
        return !!(config.endpoint && config.apiKey);
    }

    /**
     * Parse JSON content from AI response
     */
    static extractJSONFromResponse(response: string): any {
        try {
            // Try to parse the entire response directly
            return JSON.parse(response);
        } catch {
            // Try to extract JSON code blocks
            const codeBlockMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
            if (codeBlockMatch) {
                return JSON.parse(codeBlockMatch[1]);
            }
            
            // Try to extract plain JSON objects or arrays
            const jsonMatch = response.match(/[\{\[][\s\S]*[\}\]]/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            
            throw new Error('No valid JSON found in response');
        }
    }
}
