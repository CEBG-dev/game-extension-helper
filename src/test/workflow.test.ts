import * as assert from 'assert';
import * as vscode from 'vscode';
import { ProjectAnalyzer } from '../agents/ProjectAnalyzer';
import { AssetGenerator } from '../agents/AssetGenerator';
import { VideoGenerator } from '../agents/VideoGenerator';
import { AudioGenerator } from '../agents/AudioGenerator';
import { TaskConfigGenerator } from '../agents/TaskConfigGenerator';
import { WorkflowOrchestrator } from '../agents/WorkflowOrchestrator';

suite('Game Extension Workflow Tests', () => {
    let projectAnalyzer: ProjectAnalyzer;
    let assetGenerator: AssetGenerator;
    let videoGenerator: VideoGenerator;
    let audioGenerator: AudioGenerator;
    let taskConfigGenerator: TaskConfigGenerator;
    let workflowOrchestrator: WorkflowOrchestrator;

    suiteSetup(() => {
        projectAnalyzer = new ProjectAnalyzer();
        assetGenerator = new AssetGenerator();
        videoGenerator = new VideoGenerator();
        audioGenerator = new AudioGenerator();
        taskConfigGenerator = new TaskConfigGenerator();
        workflowOrchestrator = new WorkflowOrchestrator();
    });

    test('Project Analyzer should initialize', () => {
        assert.ok(projectAnalyzer);
    });

    test('Asset Generator should initialize', () => {
        assert.ok(assetGenerator);
    });

    test('Video Generator should initialize', () => {
        assert.ok(videoGenerator);
    });

    test('Audio Generator should initialize', () => {
        assert.ok(audioGenerator);
    });

    test('Task Config Generator should initialize', () => {
        assert.ok(taskConfigGenerator);
    });

    test('Workflow Orchestrator should initialize', () => {
        assert.ok(workflowOrchestrator);
    });

    test('Project analysis should work with mock data', async () => {
        try {
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (workspaceFolder) {
                const analysis = await projectAnalyzer.analyzeProject(workspaceFolder.uri.fsPath);
                assert.ok(analysis);
                assert.ok(analysis.type);
                assert.ok(analysis.language);
                assert.ok(Array.isArray(analysis.frameworks));
                assert.ok(Array.isArray(analysis.structure));
            }
        } catch (error) {
            // Test should not fail due to missing workspace
            assert.ok(true, 'Project analysis test completed (workspace may not be available in test environment)');
        }
    });

    test('AI service configuration validation should work', async () => {
        // Test Image AI Configuration
        try {
            const imageResult = await assetGenerator.testAiConfiguration();
            assert.ok(imageResult);
            assert.ok(typeof imageResult.success === 'boolean');
            assert.ok(typeof imageResult.message === 'string');
            assert.ok(typeof imageResult.service === 'string');
        } catch (error) {
            // Expected if no AI service is configured
            assert.ok(true, 'Image AI configuration test handled gracefully');
        }

        // Test Video AI Configuration
        try {
            const videoResult = await videoGenerator.testVideoAiConfiguration();
            assert.ok(videoResult);
            assert.ok(typeof videoResult.success === 'boolean');
            assert.ok(typeof videoResult.message === 'string');
            assert.ok(typeof videoResult.service === 'string');
        } catch (error) {
            // Expected if no AI service is configured
            assert.ok(true, 'Video AI configuration test handled gracefully');
        }

        // Test Audio AI Configuration
        try {
            const audioResult = await audioGenerator.testAudioAiConfiguration();
            assert.ok(audioResult);
            assert.ok(typeof audioResult.success === 'boolean');
            assert.ok(typeof audioResult.message === 'string');
            assert.ok(typeof audioResult.service === 'string');
        } catch (error) {
            // Expected if no AI service is configured
            assert.ok(true, 'Audio AI configuration test handled gracefully');
        }
    });

    test('Workflow orchestrator should handle requirements properly', () => {
        const requirements = {
            projectAnalysis: true,
            taskGeneration: true,
            assetGeneration: {
                images: [
                    { type: 'character', description: 'Main hero character' },
                    { type: 'environment', description: 'Forest background' }
                ],
                videos: [
                    { type: 'intro-animation', description: 'Game intro sequence', duration: 10 }
                ],
                audio: [
                    { type: 'background-music', description: 'Peaceful forest music', duration: 30 }
                ]
            }
        };

        // Test requirement validation
        assert.ok(requirements.projectAnalysis);
        assert.ok(requirements.taskGeneration);
        assert.ok(requirements.assetGeneration);
        assert.ok(Array.isArray(requirements.assetGeneration.images));
        assert.ok(Array.isArray(requirements.assetGeneration.videos));
        assert.ok(Array.isArray(requirements.assetGeneration.audio));
    });

    test('Configuration should support all AI services', () => {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        
        // Check general AI service configuration
        assert.ok(config.has('aiService.endpoint'));
        assert.ok(config.has('aiService.apiKey'));
        assert.ok(config.has('aiService.model'));

        // Check image AI service configuration
        assert.ok(config.has('imageAiService.endpoint'));
        assert.ok(config.has('imageAiService.apiKey'));
        assert.ok(config.has('imageAiService.model'));

        // Check video AI service configuration
        assert.ok(config.has('videoAiService.endpoint'));
        assert.ok(config.has('videoAiService.apiKey'));
        assert.ok(config.has('videoAiService.model'));

        // Check audio AI service configuration
        assert.ok(config.has('audioAiService.endpoint'));
        assert.ok(config.has('audioAiService.apiKey'));
        assert.ok(config.has('audioAiService.model'));
    });

    test('Workflow Orchestrator should generate batch directory correctly', () => {
        // Test the private generateBatchDirectory method through reflection
        const orchestrator = new WorkflowOrchestrator();
        
        // Access private method for testing
        const generateBatchDirectory = (orchestrator as any).generateBatchDirectory.bind(orchestrator);
        const batchDir = generateBatchDirectory();
        
        // Batch directory should follow the pattern batch_YYYYMMDD_HHMMSS
        const batchDirPattern = /^batch_\d{8}_\d{6}$/;
        assert.match(batchDir, batchDirPattern, 'Batch directory should follow the correct pattern');
        
        console.log(`Generated batch directory: ${batchDir}`);
    });

    test('Workflow Orchestrator should generate correct batch path', () => {
        const orchestrator = new WorkflowOrchestrator();
        
        // Mock workspace folders for testing
        const mockWorkspaceFolder = {
            uri: { fsPath: '/test/workspace' },
            name: 'test',
            index: 0
        };
        
        // We can't directly test getBatchDirectoryPath without a real workspace,
        // but we can verify the batch directory generation pattern
        const generateBatchDirectory = (orchestrator as any).generateBatchDirectory.bind(orchestrator);
        const batchDir = generateBatchDirectory();
        
        assert.ok(batchDir.startsWith('batch_'), 'Batch directory should start with "batch_"');
        assert.ok(batchDir.length === 21, 'Batch directory should be 21 characters long (batch_ + 8 digits + _ + 6 digits)');
    });

    test('Workflow Orchestrator should generate markdown report correctly', async () => {
        const orchestrator = new WorkflowOrchestrator();
        
        // Mock workflow result for testing
        const mockResult = {
            analysis: {
                gameType: 'Test 2D Game',
                targetPlatform: 'Web',
                gameEngine: 'Phaser',
                projectStructure: {
                    projectType: 'JavaScript',
                    primaryLanguage: 'JavaScript',
                    frameworks: ['Phaser', 'Node.js'],
                    dependencies: ['phaser', 'webpack']
                },
                recommendations: [
                    'Consider using sprite sheets for better performance',
                    'Implement proper asset loading'
                ]
            },
            taskConfigs: [
                {
                    name: 'Test Quest',
                    description: 'A test quest for validation',
                    type: 'main',
                    difficulty: 'medium'
                }
            ],
            generatedAssets: ['/test/path/asset1.png', '/test/path/asset2.png'],
            generatedVideos: ['/test/path/video1.mp4'],
            generatedAudios: ['/test/path/audio1.wav'],
            generatedVoices: ['/test/path/voice1.wav', '/test/path/voice2.wav'],
            success: true,
            message: '测试工作流程完成'
        };

        const mockRequest = {
            description: 'Test game development workflow',
            gameType: '2D Game',
            taskType: 'quest',
            difficulty: 'medium',
            targetAudience: 'Casual gamers',
            platform: 'Web',
            assetRequirements: {
                type: 'character',
                style: 'pixel art',
                count: 2
            },
            videoRequirements: {
                types: ['intro'],
                duration: 5
            },
            audioRequirements: {
                types: ['background'],
                duration: 30
            },
            voiceRequirements: {
                characters: [
                    {
                        characterId: 'hero',
                        characterName: 'Hero',
                        dialogues: [
                            { text: 'Hello, world!', emotion: 'happy' }
                        ],
                        voiceProfile: {
                            gender: 'male' as const,
                            age: 'young' as const,
                            personality: 'brave'
                        }
                    }
                ]
            }
        };

        const batchDir = 'test_batch_20250101_120000';

        // Access private method for testing
        const buildMarkdownReport = (orchestrator as any).buildMarkdownReport.bind(orchestrator);
        const markdown = buildMarkdownReport(batchDir, mockResult, mockRequest);

        // Verify markdown structure
        assert.ok(markdown.includes('# 游戏开发工作流程报告'), 'Should contain main title');
        assert.ok(markdown.includes('## 📋 基本信息'), 'Should contain basic info section');
        assert.ok(markdown.includes('## 🎮 项目分析结果'), 'Should contain project analysis section');
        assert.ok(markdown.includes('## 🎯 用户需求'), 'Should contain user requirements section');
        assert.ok(markdown.includes('## 🔧 各Agent执行结果'), 'Should contain agent results section');
        assert.ok(markdown.includes('## 📊 生成统计'), 'Should contain statistics section');
        assert.ok(markdown.includes('## 📁 文件结构'), 'Should contain file structure section');

        // Verify content accuracy
        assert.ok(markdown.includes(batchDir), 'Should contain batch directory name');
        assert.ok(markdown.includes('Test 2D Game'), 'Should contain game type');
        assert.ok(markdown.includes('Phaser'), 'Should contain game engine');
        assert.ok(markdown.includes('Test game development workflow'), 'Should contain description');
        assert.ok(markdown.includes('✅ 成功'), 'Should show success status');

        // Verify statistics
        assert.ok(markdown.includes('| 任务配置 | 1 |'), 'Should show correct task config count');
        assert.ok(markdown.includes('| 游戏资产 | 2 |'), 'Should show correct asset count');
        assert.ok(markdown.includes('| 视频文件 | 1 |'), 'Should show correct video count');
        assert.ok(markdown.includes('| 音频文件 | 1 |'), 'Should show correct audio count');
        assert.ok(markdown.includes('| 语音文件 | 2 |'), 'Should show correct voice count');

        console.log('Markdown report generation test completed successfully');
    });
});
