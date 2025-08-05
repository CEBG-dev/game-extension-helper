const vscode = require('vscode');

// 模拟配置保存和加载的测试
async function testConfigSaveLoad() {
    console.log('Testing configuration save/load...');
    
    try {
        // 获取配置
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        
        // 测试保存配置
        console.log('Saving test configuration...');
        await config.update('aiService.endpoint', 'https://api.openai.com/v1', vscode.ConfigurationTarget.Global);
        await config.update('aiService.apiKey', 'test-api-key-123', vscode.ConfigurationTarget.Global);
        await config.update('aiService.model', 'gpt-4', vscode.ConfigurationTarget.Global);
        
        console.log('Configuration saved. Now reading back...');
        
        // 重新获取配置
        const newConfig = vscode.workspace.getConfiguration('gameExtensionHelper');
        const endpoint = newConfig.get('aiService.endpoint', '');
        const apiKey = newConfig.get('aiService.apiKey', '');
        const model = newConfig.get('aiService.model', '');
        
        console.log('Read back configuration:');
        console.log('- Endpoint:', endpoint);
        console.log('- API Key:', apiKey);
        console.log('- Model:', model);
        
        // 检查是否保存成功
        if (endpoint === 'https://api.openai.com/v1' && 
            apiKey === 'test-api-key-123' && 
            model === 'gpt-4') {
            console.log('✅ Configuration save/load test PASSED');
        } else {
            console.log('❌ Configuration save/load test FAILED');
            console.log('Expected: https://api.openai.com/v1, test-api-key-123, gpt-4');
            console.log('Got:', endpoint, apiKey, model);
        }
        
    } catch (error) {
        console.error('❌ Error testing configuration:', error);
    }
}

// 导出测试函数
module.exports = { testConfigSaveLoad };
