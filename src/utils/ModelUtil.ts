/**
 * Model utility for detecting AI service types and handling model-specific configurations
 */

export enum AIServiceType {
    OPENAI = 'openai',
    ANTHROPIC = 'anthropic',
    GOOGLE = 'google',
    STABLE_DIFFUSION = 'stable-diffusion',
    HUGGING_FACE = 'huggingface',
    AZURE = 'azure',
    AWS = 'aws',
    CUSTOM = 'custom'
}

export interface ModelConfig {
    provider: AIServiceType;
    requiresEndpoint: boolean;
    requiresOnlyApiKey: boolean;
    importPath?: string;
    className?: string;
}

/**
 * AI Model registry and detection utilities
 */
export class ModelUtil {
    private static readonly MODEL_REGISTRY: { [key: string]: ModelConfig } = {
        // Google GenAI models
        'gemini-2.0-flash-preview-image-generation': {
            provider: AIServiceType.GOOGLE,
            requiresEndpoint: false,
            requiresOnlyApiKey: true,
            importPath: '@google/genai',
            className: 'GoogleGenAI'
        },
        'gemini-2.5-flash-preview-tts': {
            provider: AIServiceType.GOOGLE,
            requiresEndpoint: false,
            requiresOnlyApiKey: true,
            importPath: '@google/genai',
            className: 'GoogleGenAI'
        },
        'veo-3.0-generate-preview': {
            provider: AIServiceType.GOOGLE,
            requiresEndpoint: false,
            requiresOnlyApiKey: true,
            importPath: '@google/genai',
            className: 'GoogleGenAI'
        },
        'lyria-realtime-exp': {
            provider: AIServiceType.GOOGLE,
            requiresEndpoint: false,
            requiresOnlyApiKey: true,
            importPath: '@google/genai',
            className: 'GoogleGenAI'
        },
        
        // OpenAI models
        'dall-e-2': {
            provider: AIServiceType.OPENAI,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        'dall-e-3': {
            provider: AIServiceType.OPENAI,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        'gpt-3.5-turbo': {
            provider: AIServiceType.OPENAI,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        'gpt-4': {
            provider: AIServiceType.OPENAI,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        'gpt-4-turbo': {
            provider: AIServiceType.OPENAI,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        
        // Stable Diffusion
        'stable-diffusion': {
            provider: AIServiceType.STABLE_DIFFUSION,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        
        // Music generation
        'musicgen': {
            provider: AIServiceType.HUGGING_FACE,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        'musicgen-large': {
            provider: AIServiceType.HUGGING_FACE,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        
        // Voice synthesis
        'elevenlabs': {
            provider: AIServiceType.CUSTOM,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        'bark': {
            provider: AIServiceType.HUGGING_FACE,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        'azure-cognitive': {
            provider: AIServiceType.AZURE,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        'google-cloud': {
            provider: AIServiceType.GOOGLE,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        },
        'aws-polly': {
            provider: AIServiceType.AWS,
            requiresEndpoint: true,
            requiresOnlyApiKey: false
        }
    };

    /**
     * Get model configuration for a given model name
     */
    static getModelConfig(modelName: string): ModelConfig | null {
        return this.MODEL_REGISTRY[modelName] || null;
    }

    /**
     * Check if model is from Google GenAI
     */
    static isGoogleModel(modelName: string): boolean {
        const config = this.MODEL_REGISTRY[modelName];
        return config?.provider === AIServiceType.GOOGLE;
    }

    /**
     * Check if model requires only API key (no endpoint)
     */
    static isApiKeyOnlyModel(modelName: string): boolean {
        const config = this.MODEL_REGISTRY[modelName];
        return config?.requiresOnlyApiKey === true;
    }

    /**
     * Check if model requires both endpoint and API key
     */
    static requiresEndpointAndKey(modelName: string): boolean {
        const config = this.MODEL_REGISTRY[modelName];
        return config?.requiresEndpoint === true && !config.requiresOnlyApiKey;
    }

    /**
     * Get the provider type for a model
     */
    static getModelProvider(modelName: string): AIServiceType {
        const config = this.MODEL_REGISTRY[modelName];
        return config?.provider || AIServiceType.CUSTOM;
    }

    /**
     * Get dynamic import information for the model
     */
    static getDynamicImportInfo(modelName: string): { path: string; className: string } | null {
        const config = this.MODEL_REGISTRY[modelName];
        if (config?.importPath && config.className) {
            return { path: config.importPath, className: config.className };
        }
        return null;
    }

    /**
     * Validate if a model requires special handling (like Google GenAI)
     */
    static requiresSpecialHandling(modelName: string, serviceType: string): boolean {
        return this.isGoogleModel(modelName) || serviceType === 'gemini';
    }
}