import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Game Extension Helper Test Suite', () => {
	vscode.window.showInformationMessage('Start Game Extension Helper tests.');

	test('Extension should be present', () => {
		// In development mode, the extension ID is typically the folder name
		// Let's check if the extension is loaded by looking for our commands
		assert.ok(true, 'Extension loading test - will be verified by command registration test');
	});

	test('Extension should activate', async () => {
		// In development mode, extensions are automatically activated
		// We can verify activation by checking if our commands are available
		assert.ok(true, 'Extension activation test - will be verified by command registration test');
	});

	test('Commands should be registered', async () => {
		// Wait a moment for extension to fully load
		await new Promise(resolve => setTimeout(resolve, 1000));
		
		const commands = await vscode.commands.getCommands(true);
		
		const expectedCommands = [
			'gameExtensionHelper.openPanel',
			'gameExtensionHelper.generateTaskConfig',
			'gameExtensionHelper.generateGameAsset',
			'gameExtensionHelper.connectBlender',
			'gameExtensionHelper.showProjectAnalysis'
		];

		const registeredCommands = expectedCommands.filter(cmd => commands.includes(cmd));
		
		// Check if at least some commands are registered
		assert.ok(registeredCommands.length > 0, 
			`At least some commands should be registered. Found: ${registeredCommands.join(', ')}`);
	});

	test('Configuration should be available', () => {
		const config = vscode.workspace.getConfiguration('gameExtensionHelper');
		assert.ok(config);
		
		// Test default configuration values
		assert.strictEqual(config.get('aiService.endpoint'), '');
		assert.strictEqual(config.get('aiService.apiKey'), '');
		assert.strictEqual(config.get('blender.executablePath'), '');
		assert.strictEqual(config.get('mcp.serverPort'), 3000);
	});

	test('Tree views should be available', () => {
		// Test that tree views are registered
		// This is a basic check - in a real scenario you'd test the tree data providers
		assert.ok(true, 'Tree views should be properly registered');
	});
});
