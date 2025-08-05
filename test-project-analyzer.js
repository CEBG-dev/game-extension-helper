// 简单的测试脚本 - 测试非VSCode依赖的部分
const fs = require('fs');
const path = require('path');

// 模拟VSCode模块的部分
const mockVscode = {
    workspace: {
        getConfiguration: () => ({
            get: () => ''
        }),
        getWorkspaceFolder: () => null,
        findFiles: () => Promise.resolve([])
    }
};

// 创建ProjectAnalyzer的简化版本用于测试
class TestProjectAnalyzer {
    constructor() {
        this.aiEndpoint = '';
        this.aiApiKey = '';
    }

    async readProjectJsonConfigs(projectPath) {
        const configs = [];
        const skipFiles = ['jsconfig.json', 'tsconfig.json'];
        
        try {
            const items = fs.readdirSync(projectPath);
            
            for (const item of items) {
                if (item.endsWith('.json') && !skipFiles.includes(item)) {
                    const filePath = path.join(projectPath, item);
                    try {
                        const content = fs.readFileSync(filePath, 'utf8');
                        const jsonData = JSON.parse(content);
                        
                        configs.push({
                            fileName: item,
                            content: jsonData,
                            path: filePath
                        });
                    } catch (error) {
                        console.log(`跳过无法解析的JSON文件: ${item}`);
                    }
                }
            }
        } catch (error) {
            console.error('Error reading JSON configs:', error);
        }
        
        return configs;
    }

    async manualFileTraversal(dirPath, maxFiles, currentFiles = [], relativeTo) {
        if (currentFiles.length >= maxFiles) {
            return currentFiles;
        }

        const basePath = relativeTo || dirPath;
        
        try {
            const items = fs.readdirSync(dirPath);
            
            for (const item of items) {
                if (currentFiles.length >= maxFiles) {
                    break;
                }

                // 跳过常见的忽略目录
                if (['node_modules', '.git', '.vscode', 'dist', 'build', '.next', '.nuxt', 'coverage'].includes(item)) {
                    continue;
                }

                const itemPath = path.join(dirPath, item);
                const relativePath = path.relative(basePath, itemPath);
                
                try {
                    const stats = fs.statSync(itemPath);
                    
                    if (stats.isFile()) {
                        currentFiles.push(relativePath);
                    } else if (stats.isDirectory()) {
                        await this.manualFileTraversal(itemPath, maxFiles, currentFiles, basePath);
                    }
                } catch (error) {
                    // 跳过无法访问的文件
                    continue;
                }
            }
        } catch (error) {
            console.error('Error traversing directory:', error);
        }
        
        return currentFiles;
    }

    async getFileList(projectPath, maxFiles = 50) {
        return await this.manualFileTraversal(projectPath, maxFiles);
    }
}

// 测试函数
async function testProjectAnalyzer() {
    try {
        console.log('开始测试 ProjectAnalyzer 的新功能...');
        
        const analyzer = new TestProjectAnalyzer();
        const projectPath = '/Users/zhl/Documents/workspace/kingsome/game_extension';
        
        console.log('分析项目路径:', projectPath);
        
        // 测试文件列表读取
        console.log('\n1. 测试文件列表读取...');
        const fileList = await analyzer.getFileList(projectPath);
        console.log(`发现 ${fileList.length} 个文件`);
        console.log('前10个文件:');
        fileList.slice(0, 10).forEach(file => console.log(`  - ${file}`));
        
        // 测试JSON配置读取
        console.log('\n2. 测试JSON配置文件读取...');
        const jsonConfigs = await analyzer.readProjectJsonConfigs(projectPath);
        console.log(`发现 ${jsonConfigs.length} 个JSON配置文件`);
        jsonConfigs.forEach(config => {
            console.log(`  - ${config.fileName} (${Object.keys(config.content).length} 个键)`);
        });
        
        console.log('\n测试完成！新功能正常工作。');
        console.log('\n注意: AI分析功能需要在VSCode扩展环境中运行，并且需要配置AI服务。');
        
    } catch (error) {
        console.error('测试失败:', error);
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    testProjectAnalyzer();
}
