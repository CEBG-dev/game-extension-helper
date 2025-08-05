import * as vscode from 'vscode';

export class MCPViewProvider implements vscode.TreeDataProvider<MCPItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<MCPItem | undefined | null | void> = new vscode.EventEmitter<MCPItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<MCPItem | undefined | null | void> = this._onDidChangeTreeData.event;

    getTreeItem(element: MCPItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: MCPItem): Thenable<MCPItem[]> {
        if (!element) {
            // Root level showing "Under Development"
            return Promise.resolve([
                new MCPItem(
                    '🚧 MCP Feature Under Development...',
                    vscode.TreeItemCollapsibleState.None
                ),
                new MCPItem(
                    '📋 External Tool Integration',
                    vscode.TreeItemCollapsibleState.Collapsed
                ),
                new MCPItem(
                    '🔧 Configuration Management',
                    vscode.TreeItemCollapsibleState.Collapsed
                )
            ]);
        } else {
            // Sub-level content
            switch (element.label) {
                case '📋 External Tool Integration':
                    return Promise.resolve([
                        new MCPItem('Blender Integration - Coming Soon', vscode.TreeItemCollapsibleState.None),
                        new MCPItem('Unity Integration - Coming Soon', vscode.TreeItemCollapsibleState.None),
                        new MCPItem('Cocos Creator Integration - Coming Soon', vscode.TreeItemCollapsibleState.None)
                    ]);
                case '🔧 Configuration Management':
                    return Promise.resolve([
                        new MCPItem('Server Configuration - Under Development', vscode.TreeItemCollapsibleState.None),
                        new MCPItem('Connection Status - Under Development', vscode.TreeItemCollapsibleState.None)
                    ]);
                default:
                    return Promise.resolve([]);
            }
        }
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }
}
export class MCPItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly command?: vscode.Command
    ) {
        super(label, collapsibleState);
    }

    contextValue = 'mcpItem';
}