import * as vscode from 'vscode';

export class AssetViewProvider implements vscode.TreeDataProvider<AssetItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<AssetItem | undefined | null | void> = new vscode.EventEmitter<AssetItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<AssetItem | undefined | null | void> = this._onDidChangeTreeData.event;

    private assetItems: AssetItem[] = [];

    constructor(private context: vscode.ExtensionContext) {
        this.refresh();
    }

    refresh(): void {
        this.loadAssetItems();
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: AssetItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: AssetItem): Thenable<AssetItem[]> {
        if (!element) {
            return Promise.resolve(this.assetItems);
        }
        return Promise.resolve(element.children || []);
    }

    private loadAssetItems(): void {
        this.assetItems = [
            // Image asset generation - corresponds to the Image AI feature in the main panel
            new AssetItem(
                'Image Assets',
                'AI-generated visual assets',
                vscode.TreeItemCollapsibleState.Expanded,
                'image',
                undefined,
                [
                    new AssetItem('Character Sprites', 'Generate character sprite sheets', vscode.TreeItemCollapsibleState.None, 'person', {
                        command: 'gameExtensionHelper.generateGameAsset',
                        title: 'Generate Character Sprites',
                        arguments: ['character']
                    }),
                    new AssetItem('Background Images', 'Generate game backgrounds', vscode.TreeItemCollapsibleState.None, 'globe', {
                        command: 'gameExtensionHelper.generateGameAsset',
                        title: 'Generate Background Images',
                        arguments: ['background']
                    }),
                    new AssetItem('UI Elements', 'Generate UI components', vscode.TreeItemCollapsibleState.None, 'browser', {
                        command: 'gameExtensionHelper.generateGameAsset',
                        title: 'Generate UI Elements',
                        arguments: ['ui']
                    }),
                    new AssetItem('Game Icons', 'Generate game icons', vscode.TreeItemCollapsibleState.None, 'symbol-misc', {
                        command: 'gameExtensionHelper.generateGameAsset',
                        title: 'Generate Game Icons',
                        arguments: ['icons']
                    })
                ]
            ),
            // Video asset generation - corresponds to the Video AI feature in the main panel
            new AssetItem(
                'Video Assets',
                'AI-generated video content',
                vscode.TreeItemCollapsibleState.Expanded,
                'device-camera-video',
                undefined,
                [
                    new AssetItem('Character Animation', 'Generate character animations', vscode.TreeItemCollapsibleState.None, 'play-circle', {
                        command: 'gameExtensionHelper.generateVideoAsset',
                        title: 'Generate Character Animation',
                        arguments: ['character-animation']
                    }),
                    new AssetItem('Environment Showcase', 'Generate environment videos', vscode.TreeItemCollapsibleState.None, 'eye', {
                        command: 'gameExtensionHelper.generateVideoAsset',
                        title: 'Generate Environment Showcase',
                        arguments: ['environment-showcase']
                    }),
                    new AssetItem('Gameplay Demo', 'Generate gameplay demonstration', vscode.TreeItemCollapsibleState.None, 'game', {
                        command: 'gameExtensionHelper.generateVideoAsset',
                        title: 'Generate Gameplay Demo',
                        arguments: ['gameplay-demo']
                    }),
                    new AssetItem('UI Animation', 'Generate UI transitions', vscode.TreeItemCollapsibleState.None, 'layers', {
                        command: 'gameExtensionHelper.generateVideoAsset',
                        title: 'Generate UI Animation',
                        arguments: ['ui-animation']
                    })
                ]
            ),
            // Audio asset generation - corresponds to the Audio AI feature in the main panel
            new AssetItem(
                'Audio Assets',
                'AI-generated audio content',
                vscode.TreeItemCollapsibleState.Expanded,
                'unmute',
                undefined,
                [
                    new AssetItem('Background Music', 'Generate background music', vscode.TreeItemCollapsibleState.None, 'music', {
                        command: 'gameExtensionHelper.generateAudioAsset',
                        title: 'Generate Background Music',
                        arguments: ['background-music']
                    }),
                    new AssetItem('Sound Effects', 'Generate sound effects', vscode.TreeItemCollapsibleState.None, 'pulse', {
                        command: 'gameExtensionHelper.generateAudioAsset',
                        title: 'Generate Sound Effects',
                        arguments: ['sound-effects']
                    }),
                    new AssetItem('Ambient Sound', 'Generate ambient audio', vscode.TreeItemCollapsibleState.None, 'radio-tower', {
                        command: 'gameExtensionHelper.generateAudioAsset',
                        title: 'Generate Ambient Sound',
                        arguments: ['ambient-sound']
                    }),
                    new AssetItem('UI Sounds', 'Generate UI sound effects', vscode.TreeItemCollapsibleState.None, 'bell', {
                        command: 'gameExtensionHelper.generateAudioAsset',
                        title: 'Generate UI Sounds',
                        arguments: ['ui-sounds']
                    })
                ]
            ),
            // Voice asset generation - corresponds to the Voice AI feature in the main panel
            new AssetItem(
                'Voice Assets',
                'AI-generated voice content',
                vscode.TreeItemCollapsibleState.Expanded,
                'comment',
                undefined,
                [
                    new AssetItem('Main Character Voice', 'Generate main character voices', vscode.TreeItemCollapsibleState.None, 'account', {
                        command: 'gameExtensionHelper.generateVoiceAsset',
                        title: 'Generate Main Character Voice',
                        arguments: ['main-character']
                    }),
                    new AssetItem('NPC Dialogue', 'Generate NPC dialogue voices', vscode.TreeItemCollapsibleState.None, 'organization', {
                        command: 'gameExtensionHelper.generateVoiceAsset',
                        title: 'Generate NPC Dialogue',
                        arguments: ['npc-dialogue']
                    }),
                    new AssetItem('Narrator Voice', 'Generate narrator voice', vscode.TreeItemCollapsibleState.None, 'book', {
                        command: 'gameExtensionHelper.generateVoiceAsset',
                        title: 'Generate Narrator Voice',
                        arguments: ['narrator']
                    }),
                    new AssetItem('Boss Voice', 'Generate boss character voice', vscode.TreeItemCollapsibleState.None, 'flame', {
                        command: 'gameExtensionHelper.generateVoiceAsset',
                        title: 'Generate Boss Voice',
                        arguments: ['boss-voice']
                    }),
                    new AssetItem('Tutorial Voice', 'Generate tutorial voice', vscode.TreeItemCollapsibleState.None, 'mortar-board', {
                        command: 'gameExtensionHelper.generateVoiceAsset',
                        title: 'Generate Tutorial Voice',
                        arguments: ['tutorial-voice']
                    })
                ]
            ),
            new AssetItem(
                'Game Scene Assets',
                'AI-generated game scene content',
                vscode.TreeItemCollapsibleState.Expanded,
                'comment',
                undefined,
                [
                    new AssetItem('Under Development', 'Generate main character scenes', vscode.TreeItemCollapsibleState.None, 'account', {
                        command: '',
                        title: 'Under Development',
                    }),
                    
                ]
            ),
            // Asset management
            // new AssetItem(
            //     'Asset Management',
            //     'Manage generated assets',
            //     vscode.TreeItemCollapsibleState.Collapsed,
            //     'file-directory',
            //     undefined,
            //     [
            //         new AssetItem('Generated Assets', 'View all generated assets', vscode.TreeItemCollapsibleState.None, 'history', {
            //             command: 'gameExtensionHelper.viewGeneratedAssets',
            //             title: 'View Generated Assets'
            //         }),
            //         new AssetItem('Asset Library', 'Browse asset library', vscode.TreeItemCollapsibleState.None, 'library', {
            //             command: 'gameExtensionHelper.openAssetLibrary',
            //             title: 'Open Asset Library'
            //         }),
            //         new AssetItem('Export Assets', 'Export assets to project', vscode.TreeItemCollapsibleState.None, 'export', {
            //             command: 'gameExtensionHelper.exportAssets',
            //             title: 'Export Assets'
            //         }),
            //         new AssetItem('Clear Cache', 'Clear asset cache', vscode.TreeItemCollapsibleState.None, 'trash', {
            //             command: 'gameExtensionHelper.clearAssetCache',
            //             title: 'Clear Asset Cache'
            //         })
            //     ]
            // )
        ];
    }
}

class AssetItem extends vscode.TreeItem {
    children: AssetItem[] | undefined;

    constructor(
        public readonly label: string,
        public readonly tooltip: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly iconName: string,
        public readonly command?: vscode.Command,
        children?: AssetItem[]
    ) {
        super(label, collapsibleState);

        this.tooltip = tooltip;
        this.description = '';
        this.children = children;
        this.iconPath = new vscode.ThemeIcon(iconName);

        if (!children && !command) {
            // Default command for leaf items without explicit command
            this.command = {
                command: 'gameExtensionHelper.generateGameAsset',
                title: 'Generate Asset',
                arguments: [this.label]
            };
            this.contextValue = 'assetItem';
        } else {
            // Parent items represent categories
            this.contextValue = 'assetCategory';
        }
    }
}
