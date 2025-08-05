import * as vscode from 'vscode';
import { TaskConfigGenerator, GameTaskConfig } from '../agents/TaskConfigGenerator';

export class TaskViewProvider implements vscode.TreeDataProvider<TaskItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<TaskItem | undefined | null | void> = new vscode.EventEmitter<TaskItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<TaskItem | undefined | null | void> = this._onDidChangeTreeData.event;

    private taskItems: TaskItem[] = [];
    private taskConfigGenerator: TaskConfigGenerator;

    constructor(private context: vscode.ExtensionContext) {
        this.taskConfigGenerator = new TaskConfigGenerator();
        this.refresh();
    }

    refresh(): void {
        this.loadTaskItems();
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: TaskItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: TaskItem): Thenable<TaskItem[]> {
        if (!element) {
            return Promise.resolve(this.taskItems);
        }
        return Promise.resolve(element.children || []);
    }

    private loadTaskItems(): void {
        this.taskItems = [
            // Workflow control - corresponds to the Complete Workflow feature in the main panel
            new TaskItem(
                'Game Development Workflow',
                'Execute complete game development workflows',
                vscode.TreeItemCollapsibleState.Expanded,
                'workflow',
                undefined,
                [
                    new TaskItem('Execute Complete Workflow', 'Run full game development pipeline', vscode.TreeItemCollapsibleState.None, 'rocket', {
                        command: 'gameExtensionHelper.executeCompleteWorkflow',
                        title: 'Execute Complete Workflow'
                    }),
                    new TaskItem('Analyze Project', 'Analyze current project structure', vscode.TreeItemCollapsibleState.None, 'search', {
                        command: 'gameExtensionHelper.showProjectAnalysis',
                        title: 'Analyze Project'
                    }),
                    new TaskItem('Generate Task Config', 'Generate task configuration file', vscode.TreeItemCollapsibleState.None, 'gear', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Task Config'
                    }),
                    new TaskItem('Workflow Settings', 'Configure workflow preferences', vscode.TreeItemCollapsibleState.None, 'settings-gear', {
                        command: 'gameExtensionHelper.openWorkflowSettings',
                        title: 'Workflow Settings'
                    })
                ]
            ),
            // Task type configuration - corresponds to the task type selection in the main panel
            new TaskItem(
                'Task Types',
                'Configure different types of game tasks',
                vscode.TreeItemCollapsibleState.Expanded,
                'tasklist',
                undefined,
                [
                    new TaskItem('Quest Tasks', 'Story-driven and exploration quests', vscode.TreeItemCollapsibleState.None, 'book', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Quest Tasks',
                        arguments: [{ type: 'quest' }]
                    }),
                    new TaskItem('Battle Tasks', 'Combat and challenge tasks', vscode.TreeItemCollapsibleState.None, 'flame', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Battle Tasks',
                        arguments: [{ type: 'battle' }]
                    }),
                    new TaskItem('Puzzle Tasks', 'Brain teasers and problem solving', vscode.TreeItemCollapsibleState.None, 'puzzle', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Puzzle Tasks',
                        arguments: [{ type: 'puzzle' }]
                    }),
                    new TaskItem('Collection Tasks', 'Resource gathering and collecting', vscode.TreeItemCollapsibleState.None, 'package', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Collection Tasks',
                        arguments: [{ type: 'collection' }]
                    }),
                    new TaskItem('Social Tasks', 'Multiplayer and community tasks', vscode.TreeItemCollapsibleState.None, 'organization', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Social Tasks',
                        arguments: [{ type: 'social' }]
                    }),
                    new TaskItem('Achievement Tasks', 'Goals and milestone tasks', vscode.TreeItemCollapsibleState.None, 'trophy', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Achievement Tasks',
                        arguments: [{ type: 'achievement' }]
                    })
                ]
            ),
            // Difficulty configuration - corresponds to the difficulty level settings in the main panel
            new TaskItem(
                'Difficulty Levels',
                'Configure task difficulty settings',
                vscode.TreeItemCollapsibleState.Expanded,
                'graph-line',
                undefined,
                [
                    new TaskItem('Easy Tasks', 'Beginner-friendly tasks', vscode.TreeItemCollapsibleState.None, 'thumbsup', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Easy Tasks',
                        arguments: [{ difficulty: 'easy' }]
                    }),
                    new TaskItem('Medium Tasks', 'Intermediate difficulty tasks', vscode.TreeItemCollapsibleState.None, 'dash', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Medium Tasks',
                        arguments: [{ difficulty: 'medium' }]
                    }),
                    new TaskItem('Hard Tasks', 'Challenging advanced tasks', vscode.TreeItemCollapsibleState.None, 'arrow-up', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Hard Tasks',
                        arguments: [{ difficulty: 'hard' }]
                    }),
                    new TaskItem('Expert Tasks', 'Master level challenges', vscode.TreeItemCollapsibleState.None, 'star', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Expert Tasks',
                        arguments: [{ difficulty: 'expert' }]
                    })
                ]
            ),
            // Platform-specific configuration - corresponds to the target platform settings in the main panel
            new TaskItem(
                'Target Platforms',
                'Platform-specific task configurations',
                vscode.TreeItemCollapsibleState.Expanded,
                'device-desktop',
                undefined,
                [
                    new TaskItem('Web Platform', 'Browser-based game tasks', vscode.TreeItemCollapsibleState.None, 'globe', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Web Tasks',
                        arguments: [{ platform: 'Web' }]
                    }),
                    new TaskItem('Mobile Platform', 'Mobile game tasks', vscode.TreeItemCollapsibleState.None, 'device-mobile', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Mobile Tasks',
                        arguments: [{ platform: 'Mobile' }]
                    }),
                    new TaskItem('Desktop Platform', 'Desktop game tasks', vscode.TreeItemCollapsibleState.None, 'desktop-download', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Desktop Tasks',
                        arguments: [{ platform: 'Desktop' }]
                    }),
                    new TaskItem('Multi-platform', 'Cross-platform tasks', vscode.TreeItemCollapsibleState.None, 'layers', {
                        command: 'gameExtensionHelper.generateTaskConfig',
                        title: 'Generate Multi-platform Tasks',
                        arguments: [{ platform: 'Multi-platform' }]
                    })
                ]
            ),
            // Task management and validation
            new TaskItem(
                'Task Management',
                'Manage and validate task configurations',
                vscode.TreeItemCollapsibleState.Collapsed,
                'checklist',
                undefined,
                [
                    new TaskItem('Validate Configuration', 'Validate task configuration files', vscode.TreeItemCollapsibleState.None, 'check', {
                        command: 'gameExtensionHelper.validateTaskConfig',
                        title: 'Validate Task Config'
                    }),
                    new TaskItem('Load Configuration', 'Load existing task configuration', vscode.TreeItemCollapsibleState.None, 'folder-opened', {
                        command: 'gameExtensionHelper.loadTaskConfig',
                        title: 'Load Task Config'
                    }),
                    new TaskItem('Manage Tasks', 'Manage task configurations', vscode.TreeItemCollapsibleState.None, 'list-selection', {
                        command: 'gameExtensionHelper.manageTaskConfig',
                        title: 'Manage Task Config'
                    }),
                    new TaskItem('Export Tasks', 'Export task configurations', vscode.TreeItemCollapsibleState.None, 'export', {
                        command: 'gameExtensionHelper.exportTaskConfig',
                        title: 'Export Task Config'
                    })
                ]
            ),
            // Generated task history
            new TaskItem(
                'Generated Tasks',
                'Previously generated task configurations',
                vscode.TreeItemCollapsibleState.Collapsed,
                'history',
                undefined,
                []
            ),
            // Task analysis and optimization
            new TaskItem(
                'Task Analytics',
                'Task performance analysis and optimization',
                vscode.TreeItemCollapsibleState.Collapsed,
                'graph',
                undefined,
                [
                    new TaskItem('Performance Metrics', 'View task performance data', vscode.TreeItemCollapsibleState.None, 'dashboard', {
                        command: 'gameExtensionHelper.showTaskAnalytics',
                        title: 'Show Task Analytics'
                    }),
                    new TaskItem('Balance Analysis', 'Analyze task balance and fairness', vscode.TreeItemCollapsibleState.None, 'scale', {
                        command: 'gameExtensionHelper.analyzeTaskBalance',
                        title: 'Analyze Task Balance'
                    }),
                    new TaskItem('Player Feedback', 'Review player feedback on tasks', vscode.TreeItemCollapsibleState.None, 'comment', {
                        command: 'gameExtensionHelper.showPlayerFeedback',
                        title: 'Show Player Feedback'
                    }),
                    new TaskItem('Optimization Suggestions', 'Get task optimization recommendations', vscode.TreeItemCollapsibleState.None, 'lightbulb', {
                        command: 'gameExtensionHelper.getOptimizationSuggestions',
                        title: 'Get Optimization Suggestions'
                    })
                ]
            )
        ];
    }

    /**
     * Add a generated task to the view
     */
    addGeneratedTask(taskConfig: GameTaskConfig): void {
        const generatedTasksItem = this.taskItems.find(item => item.label === 'Generated Tasks');
        if (generatedTasksItem) {
            if (!generatedTasksItem.children) {
                generatedTasksItem.children = [];
            }
            
            const taskItem = new TaskItem(
                taskConfig.name,
                taskConfig.description,
                vscode.TreeItemCollapsibleState.None,
                this.getTaskTypeIcon(taskConfig.type),
                {
                    command: 'gameExtensionHelper.openTaskConfig',
                    title: 'Open Task Configuration',
                    arguments: [taskConfig]
                }
            );
            
            generatedTasksItem.children.push(taskItem);
            this.refresh();
        }
    }

    /**
     * Get appropriate icon for task type
     */
    private getTaskTypeIcon(type: string): string {
        switch (type) {
            case 'quest': return 'search';
            case 'battle': return 'flame';
            case 'puzzle': return 'puzzle';
            case 'collection': return 'package';
            case 'social': return 'organization';
            case 'achievement': return 'trophy';
            default: return 'circle-outline';
        }
    }

    /**
     * Clear all generated tasks
     */
    clearGeneratedTasks(): void {
        const generatedTasksItem = this.taskItems.find(item => item.label === 'Generated Tasks');
        if (generatedTasksItem) {
            generatedTasksItem.children = [];
            this.refresh();
        }
    }
}

class TaskItem extends vscode.TreeItem {
    children: TaskItem[] | undefined;

    constructor(
        public readonly label: string,
        public readonly tooltip: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly iconName: string,
        public readonly command?: vscode.Command,
        children?: TaskItem[]
    ) {
        super(label, collapsibleState);

        this.tooltip = tooltip;
        this.description = '';
        this.children = children;
        this.iconPath = new vscode.ThemeIcon(iconName);

        // Set command for leaf items if not explicitly provided
        if (!children && !command) {
            this.command = {
                command: 'gameExtensionHelper.executeTaskAction',
                title: 'Execute Task Action',
                arguments: [this.label]
            };
        }
    }
}
