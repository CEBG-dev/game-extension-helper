import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { ProjectAnalyzer, ProjectInfo } from './ProjectAnalyzer';
import { AIServiceUtil } from '../utils/AIServiceUtil';

export interface GameTaskConfig {
    id: string;
    name: string;
    description: string;
    type: 'quest' | 'battle' | 'puzzle' | 'collection' | 'social' | 'achievement';
    difficulty: 'easy' | 'medium' | 'hard' | 'expert';
    rewards: TaskReward[];
    requirements: TaskRequirement[];
    triggers: TaskTrigger[];
    objectives: TaskObjective[];
    metadata: TaskMetadata;
}

export interface TaskReward {
    type: 'experience' | 'currency' | 'item' | 'achievement';
    value: number;
    itemId?: string;
    description: string;
}

export interface TaskRequirement {
    type: 'level' | 'item' | 'completion' | 'skill';
    value: number | string;
    description: string;
}

export interface TaskTrigger {
    type: 'location' | 'interaction' | 'time' | 'event';
    condition: string;
    parameters: Record<string, any>;
}

export interface TaskObjective {
    id: string;
    description: string;
    type: 'kill' | 'collect' | 'reach' | 'interact' | 'craft' | 'survive';
    target: string;
    quantity: number;
    optional: boolean;
}

export interface TaskMetadata {
    category: string;
    tags: string[];
    estimatedTime: number; // in minutes
    repeatable: boolean;
    priority: number;
    version: string;
}

export class TaskConfigGenerator {
    private projectAnalyzer: ProjectAnalyzer;

    constructor() {
        this.projectAnalyzer = new ProjectAnalyzer();
    }

    /**
     * Generate task configuration based on game content analysis and user input
     */
    async generateTaskConfig(
        userInput: string,
        gameContentPath?: string,
        existingTasks?: GameTaskConfig[]
    ): Promise<GameTaskConfig[]> {
        try {
            // Analyze game content if path provided
            let gameAnalysis = '';
            if (gameContentPath) {
                gameAnalysis = await this.analyzeGameContent(gameContentPath);
            }

            // Analyze existing tasks to maintain consistency
            const taskAnalysis = existingTasks ? this.analyzeExistingTasks(existingTasks) : '';

            // Generate task configuration using AI
            const taskConfigs = await this.generateTasksWithAI(userInput, gameAnalysis, taskAnalysis);

            // Validate and refine generated tasks
            return this.validateAndRefineTaskConfigs(taskConfigs);
        } catch (error) {
            console.error('Error generating task configuration:', error);
            vscode.window.showErrorMessage(`Failed to generate task configuration: ${error}`);
            return [];
        }
    }

    /**
     * Analyze game content to understand game mechanics, assets, and structure
     */
    private async analyzeGameContent(gameContentPath: string): Promise<string> {
        try {
            const analysis = {
                gameType: 'unknown',
                mechanics: [] as string[],
                assets: [] as string[],
                characters: [] as string[],
                locations: [] as string[],
                items: [] as string[],
                systems: [] as string[]
            };

            // Analyze project structure
            const projectInfo = await this.projectAnalyzer.analyzeProject(gameContentPath);
            analysis.gameType = this.detectGameType(projectInfo);

            // Scan for game assets and configuration files
            await this.scanGameAssets(gameContentPath, analysis);

            // Analyze script files for game mechanics
            await this.analyzeGameScripts(gameContentPath, analysis);

            return this.formatGameAnalysis(analysis);
        } catch (error) {
            console.error('Error analyzing game content:', error);
            return 'Game content analysis failed.';
        }
    }

    /**
     * Detect game type based on project structure and dependencies
     */
    private detectGameType(projectInfo: ProjectInfo): string {
        const frameworks = projectInfo.frameworks.join(' ').toLowerCase();
        const dependencies = projectInfo.dependencies.join(' ').toLowerCase();

        if (frameworks.includes('unity') || dependencies.includes('unity')) {
            return 'unity3d';
        } else if (frameworks.includes('unreal') || dependencies.includes('unreal')) {
            return 'unreal';
        } else if (frameworks.includes('phaser') || dependencies.includes('phaser')) {
            return 'phaser';
        } else if (frameworks.includes('pixi') || dependencies.includes('pixi')) {
            return 'pixijs';
        } else if (frameworks.includes('cocos') || dependencies.includes('cocos')) {
            return 'cocos2d';
        } else if (frameworks.includes('godot') || dependencies.includes('godot')) {
            return 'godot';
        } else if (dependencies.includes('three') || dependencies.includes('babylonjs')) {
            return 'web3d';
        } else if (dependencies.includes('canvas') || dependencies.includes('webgl')) {
            return 'webgame';
        }

        return 'generic';
    }

    /**
     * Scan for game assets and configuration files
     */
    private async scanGameAssets(basePath: string, analysis: any): Promise<void> {
        const assetExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.json', '.xml', '.yaml', '.yml'];
        const configFiles = ['config.json', 'game.json', 'settings.json', 'characters.json', 'items.json'];

        const scanDirectory = (dirPath: string, maxDepth: number = 3) => {
            if (maxDepth <= 0) {
                return;
            }

            try {
                const items = fs.readdirSync(dirPath);
                for (const item of items) {
                    const itemPath = path.join(dirPath, item);
                    const stat = fs.statSync(itemPath);

                    if (stat.isDirectory()) {
                        // Scan subdirectories
                        scanDirectory(itemPath, maxDepth - 1);
                    } else if (stat.isFile()) {
                        const ext = path.extname(item).toLowerCase();
                        const filename = path.basename(item).toLowerCase();

                        // Check for asset files
                        if (assetExtensions.includes(ext)) {
                            analysis.assets.push(itemPath);
                        }

                        // Check for configuration files
                        if (configFiles.includes(filename)) {
                            this.parseConfigFile(itemPath, analysis);
                        }
                    }
                }
            } catch (error) {
                // Skip directories that can't be read
            }
        };

        scanDirectory(basePath);
    }

    /**
     * Parse configuration files to extract game information
     */
    private parseConfigFile(filePath: string, analysis: any): void {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const data = JSON.parse(content);

            // Extract characters
            if (data.characters || data.npcs) {
                const characters = data.characters || data.npcs;
                analysis.characters.push(...Object.keys(characters));
            }

            // Extract items
            if (data.items || data.inventory) {
                const items = data.items || data.inventory;
                analysis.items.push(...Object.keys(items));
            }

            // Extract locations
            if (data.locations || data.maps || data.scenes) {
                const locations = data.locations || data.maps || data.scenes;
                analysis.locations.push(...Object.keys(locations));
            }

            // Extract game mechanics
            if (data.mechanics || data.systems) {
                const mechanics = data.mechanics || data.systems;
                analysis.mechanics.push(...Object.keys(mechanics));
            }
        } catch (error) {
            // Skip files that can't be parsed
        }
    }

    /**
     * Analyze game scripts for mechanics and patterns
     */
    private async analyzeGameScripts(basePath: string, analysis: any): Promise<void> {
        const scriptExtensions = ['.js', '.ts', '.cs', '.cpp', '.h', '.py', '.gd'];
        const mechanicKeywords = [
            'player', 'enemy', 'npc', 'inventory', 'quest', 'task', 'mission',
            'level', 'score', 'health', 'mana', 'experience', 'skill',
            'weapon', 'armor', 'item', 'craft', 'build', 'combat', 'battle'
        ];

        const scanScripts = (dirPath: string, maxDepth: number = 2) => {
            if (maxDepth <= 0) {
                return;
            }

            try {
                const items = fs.readdirSync(dirPath);
                for (const item of items) {
                    const itemPath = path.join(dirPath, item);
                    const stat = fs.statSync(itemPath);

                    if (stat.isDirectory()) {
                        scanScripts(itemPath, maxDepth - 1);
                    } else if (stat.isFile()) {
                        const ext = path.extname(item).toLowerCase();
                        if (scriptExtensions.includes(ext)) {
                            this.analyzeScriptFile(itemPath, analysis, mechanicKeywords);
                        }
                    }
                }
            } catch (error) {
                // Skip directories that can't be read
            }
        };

        scanScripts(basePath);
    }

    /**
     * Analyze individual script file for game mechanics
     */
    private analyzeScriptFile(filePath: string, analysis: any, keywords: string[]): void {
        try {
            const content = fs.readFileSync(filePath, 'utf8').toLowerCase();
            
            for (const keyword of keywords) {
                if (content.includes(keyword) && !analysis.mechanics.includes(keyword)) {
                    analysis.mechanics.push(keyword);
                }
            }
        } catch (error) {
            // Skip files that can't be read
        }
    }

    /**
     * Format game analysis into a readable string
     */
    private formatGameAnalysis(analysis: any): string {
        return `Game Analysis:
- Game Type: ${analysis.gameType}
- Mechanics: ${analysis.mechanics.join(', ') || 'None detected'}
- Characters: ${analysis.characters.slice(0, 10).join(', ') || 'None detected'}
- Items: ${analysis.items.slice(0, 10).join(', ') || 'None detected'}
- Locations: ${analysis.locations.slice(0, 10).join(', ') || 'None detected'}
- Assets: ${analysis.assets.length} asset files found
- Systems: ${analysis.systems.join(', ') || 'None detected'}`;
    }

    /**
     * Analyze existing tasks to maintain consistency
     */
    private analyzeExistingTasks(tasks: GameTaskConfig[]): string {
        const analysis = {
            types: new Set<string>(),
            difficulties: new Set<string>(),
            categories: new Set<string>(),
            commonRewards: new Set<string>(),
            avgEstimatedTime: 0,
            totalTasks: tasks.length
        };

        let totalTime = 0;
        for (const task of tasks) {
            analysis.types.add(task.type);
            analysis.difficulties.add(task.difficulty);
            analysis.categories.add(task.metadata.category);
            
            for (const reward of task.rewards) {
                analysis.commonRewards.add(reward.type);
            }
            
            totalTime += task.metadata.estimatedTime;
        }

        analysis.avgEstimatedTime = totalTime / tasks.length;

        return `Existing Tasks Analysis:
- Total Tasks: ${analysis.totalTasks}
- Task Types: ${Array.from(analysis.types).join(', ')}
- Difficulty Levels: ${Array.from(analysis.difficulties).join(', ')}
- Categories: ${Array.from(analysis.categories).join(', ')}
- Common Rewards: ${Array.from(analysis.commonRewards).join(', ')}
- Average Estimated Time: ${analysis.avgEstimatedTime.toFixed(1)} minutes`;
    }

    /**
     * Generate tasks using AI service
     */
    private async generateTasksWithAI(
        userInput: string,
        gameAnalysis: string,
        taskAnalysis: string
    ): Promise<GameTaskConfig[]> {
        const prompt = this.buildTaskGenerationPrompt(userInput, gameAnalysis, taskAnalysis);
        
        try {
            const response = await this.callAIService(prompt);
            return this.parseAIResponse(response);
        } catch (error) {
            console.error('AI service error:', error);
            // Fallback to template-based generation
            return this.generateTasksFromTemplate(userInput);
        }
    }

    /**
     * Build prompt for AI task generation
     */
    private buildTaskGenerationPrompt(
        userInput: string,
        gameAnalysis: string,
        taskAnalysis: string
    ): string {
        return `You are a game designer AI assistant. Generate game task configurations based on the following information:

USER REQUEST: ${userInput}

${gameAnalysis}

${taskAnalysis}

Please generate 1-3 game task configurations in JSON format that match the GameTaskConfig interface. Each task should:
1. Be appropriate for the detected game type and mechanics
2. Include realistic objectives and rewards
3. Maintain consistency with existing tasks
4. Be balanced in difficulty and estimated completion time
5. Include proper triggers and requirements

Return the response as a JSON array of GameTaskConfig objects.`;
    }

    /**
     * Call AI service for task generation
     */
    private async callAIService(prompt: string): Promise<string> {
        return await AIServiceUtil.callAIService(
            prompt, 
            { temperature: 0.7 }, 
            'You are a game design expert.'
        );
    }

    /**
     * Parse AI response to extract task configurations
     */
    private parseAIResponse(response: string): GameTaskConfig[] {
        try {
            // Use AIServiceUtil to extract JSON
            const tasks = AIServiceUtil.extractJSONFromResponse(response);
            return Array.isArray(tasks) ? tasks.map((task: any) => this.normalizeTaskConfig(task)) : [];
        } catch (error) {
            console.error('Error parsing AI response:', error);
            return [];
        }
    }

    /**
     * Normalize task configuration to ensure all required fields are present
     */
    private normalizeTaskConfig(task: any): GameTaskConfig {
        return {
            id: task.id || `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: task.name || 'Unnamed Task',
            description: task.description || 'No description provided',
            type: task.type || 'quest',
            difficulty: task.difficulty || 'medium',
            rewards: task.rewards || [],
            requirements: task.requirements || [],
            triggers: task.triggers || [],
            objectives: task.objectives || [],
            metadata: {
                category: task.metadata?.category || 'general',
                tags: task.metadata?.tags || [],
                estimatedTime: task.metadata?.estimatedTime || 30,
                repeatable: task.metadata?.repeatable || false,
                priority: task.metadata?.priority || 1,
                version: task.metadata?.version || '1.0.0'
            }
        };
    }

    /**
     * Generate tasks from template when AI service is unavailable
     */
    private generateTasksFromTemplate(userInput: string): GameTaskConfig[] {
        const template: GameTaskConfig = {
            id: `task_${Date.now()}`,
            name: 'Generated Task',
            description: `Task generated from user input: ${userInput}`,
            type: 'quest',
            difficulty: 'medium',
            rewards: [
                {
                    type: 'experience',
                    value: 100,
                    description: 'Experience points'
                }
            ],
            requirements: [],
            triggers: [
                {
                    type: 'interaction',
                    condition: 'player_ready',
                    parameters: {}
                }
            ],
            objectives: [
                {
                    id: 'objective_1',
                    description: 'Complete the task objective',
                    type: 'interact',
                    target: 'target_object',
                    quantity: 1,
                    optional: false
                }
            ],
            metadata: {
                category: 'general',
                tags: ['auto-generated'],
                estimatedTime: 30,
                repeatable: false,
                priority: 1,
                version: '1.0.0'
            }
        };

        return [template];
    }

    /**
     * Validate and refine generated task configurations
     */
    private validateAndRefineTaskConfigs(tasks: GameTaskConfig[]): GameTaskConfig[] {
        return tasks.filter(task => {
            // Basic validation
            if (!task.name || !task.description) {
                return false;
            }

            // Ensure objectives are present
            if (!task.objectives || task.objectives.length === 0) {
                task.objectives = [{
                    id: 'default_objective',
                    description: 'Complete the task',
                    type: 'interact',
                    target: 'default_target',
                    quantity: 1,
                    optional: false
                }];
            }

            // Ensure rewards are present
            if (!task.rewards || task.rewards.length === 0) {
                task.rewards = [{
                    type: 'experience',
                    value: 50,
                    description: 'Task completion reward'
                }];
            }

            return true;
        });
    }

    /**
     * Save task configuration to file
     */
    async saveTaskConfig(tasks: GameTaskConfig[], outputPath: string): Promise<void> {
        try {
            const configData = {
                version: '1.0.0',
                generatedAt: new Date().toISOString(),
                tasks: tasks
            };

            const jsonContent = JSON.stringify(configData, null, 2);
            fs.writeFileSync(outputPath, jsonContent, 'utf8');
            
            vscode.window.showInformationMessage(`Task configuration saved to ${outputPath}`);
        } catch (error) {
            console.error('Error saving task configuration:', error);
            vscode.window.showErrorMessage(`Failed to save task configuration: ${error}`);
        }
    }

    /**
     * Load existing task configuration from file
     */
    async loadTaskConfig(configPath: string): Promise<GameTaskConfig[]> {
        try {
            const content = fs.readFileSync(configPath, 'utf8');
            const data = JSON.parse(content);
            return data.tasks || [];
        } catch (error) {
            console.error('Error loading task configuration:', error);
            return [];
        }
    }
}
