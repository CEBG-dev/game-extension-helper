import * as vscode from 'vscode';
import * as cp from 'child_process';
import * as path from 'path';
import * as fs from 'fs';

export interface MCPServerConfig {
    command: string;
    args?: string[];
    env?: Record<string, string>;
}

export interface MCPConnection {
    id: string;
    name: string;
    config: MCPServerConfig;
    status: 'connected' | 'disconnected' | 'error';
    process?: cp.ChildProcess;
}

export interface CocosCreatorMCPConfig {
    projectPath?: string;
    editorPath?: string;
    version?: string;
    port?: number;
}

export class MCPClient implements vscode.McpServerDefinitionProvider {
    private connections: Map<string, MCPConnection> = new Map();
    private serverPort: number;
    private disposables: vscode.Disposable[] = [];
    private cocosConfig: CocosCreatorMCPConfig = {};

    constructor() {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        this.serverPort = config.get('mcp.serverPort') || 3000;
        this.cocosConfig = config.get('mcp.cocosCreator') || {};
        
        // Register as MCP server definition provider
        // this.disposables.push(
        //     vscode.lm.registerMcpServerDefinitionProvider('gameExtensionHelper.mcp-servers', this)
        // );
    }

    dispose() {
        this.disposables.forEach(d => d.dispose());
        this.disconnectAll();
    }

    // MCP Server Definition Provider implementation
    provideMcpServerDefinitions(token: vscode.CancellationToken): vscode.ProviderResult<vscode.McpStdioServerDefinition[]> {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        const mcpServers = config.get<Record<string, MCPServerConfig>>('mcp.servers') || {};
        
        const definitions: vscode.McpStdioServerDefinition[] = [];
        
        // Add configured MCP servers
        Object.entries(mcpServers).forEach(([name, serverConfig]) => {
            definitions.push(new vscode.McpStdioServerDefinition(
                name,
                serverConfig.command,
                serverConfig.args,
                serverConfig.env
            ));
        });

        // Add Cocos Creator MCP server if configured
        if (this.isCocosCreatorConfigured()) {
            definitions.push(new vscode.McpStdioServerDefinition(
                'Cocos Creator MCP',
                'cocos-mcp',
                [],
                {
                    COCOS_PROJECT_PATH: this.cocosConfig.projectPath || '',
                    COCOS_EDITOR_PATH: this.cocosConfig.editorPath || '',
                    COCOS_MCP_PORT: (this.cocosConfig.port || 3001).toString()
                }
            ));
        }

        return definitions;
    }

    private isCocosCreatorConfigured(): boolean {
        return !!(this.cocosConfig.projectPath || this.cocosConfig.editorPath);
    }

    // Get MCP server configurations from VS Code settings
    private getMCPServerConfigurations(): Record<string, MCPServerConfig> {
        const config = vscode.workspace.getConfiguration('gameExtensionHelper');
        return config.get<Record<string, MCPServerConfig>>('mcp.servers') || {};
    }

    private getBlenderScriptPath(): string {
        return path.join(process.cwd(), 'blender_mcp.py');
    }

    private async disconnectAll(): Promise<void> {
        const promises = Array.from(this.connections.keys()).map(id => this.disconnectFromApp(id));
        await Promise.all(promises);
    }

    async connectToBlender(blenderPath?: string): Promise<boolean> {
        try {
            const connectionId = 'blender';
            const mcpServers = this.getMCPServerConfigurations();
            
            // Check if Blender MCP server is configured
            if (!mcpServers.blender && !blenderPath) {
                vscode.window.showErrorMessage('Blender MCP server not configured. Please configure it in VS Code settings.');
                return false;
            }
            
            let serverConfig: MCPServerConfig;
            
            if (mcpServers.blender) {
                // Use configuration from VS Code settings
                serverConfig = mcpServers.blender;
            } else {
                // Fallback to provided blenderPath
                if (!blenderPath || !fs.existsSync(blenderPath)) {
                    vscode.window.showErrorMessage(`Blender executable not found at: ${blenderPath}`);
                    return false;
                }
                
                serverConfig = {
                    command: blenderPath,
                    args: ['--background', '--python', this.getBlenderScriptPath()]
                };
            }

            // Create MCP connection to Blender
            const connection: MCPConnection = {
                id: connectionId,
                name: 'Blender',
                config: serverConfig,
                status: 'disconnected'
            };

            // Generate and save the Blender Python script
            const pythonScript = this.generateBlenderMCPScript();
            const scriptPath = this.getBlenderScriptPath();
            
            fs.writeFileSync(scriptPath, pythonScript);

            // Start Blender process with MCP server
            const blenderProcess = cp.spawn(serverConfig.command, serverConfig.args || [], {
                stdio: ['pipe', 'pipe', 'pipe'],
                env: { ...process.env, ...serverConfig.env }
            });

            connection.process = blenderProcess;
            connection.status = 'connected';

            // Handle process events
            blenderProcess.on('error', (error) => {
                console.error('Blender process error:', error);
                connection.status = 'error';
                vscode.window.showErrorMessage(`Blender connection error: ${error.message}`);
            });

            blenderProcess.on('exit', (code) => {
                console.log(`Blender process exited with code ${code}`);
                connection.status = 'disconnected';
            });

            // Handle stdout/stderr
            blenderProcess.stdout?.on('data', (data) => {
                console.log(`Blender stdout: ${data}`);
            });

            blenderProcess.stderr?.on('data', (data) => {
                console.error(`Blender stderr: ${data}`);
            });

            this.connections.set(connectionId, connection);
            return true;

        } catch (error) {
            console.error('Error connecting to Blender:', error);
            return false;
        }
    }

    private generateBlenderMCPScript(): string {
        return `
import bpy
import json
import socket
import threading
import time
from mathutils import Vector

# MCP Server for Blender integration
class BlenderMCPServer:
    def __init__(self, port=3000):
        self.port = port
        self.server_socket = None
        self.running = False
        
    def start_server(self):
        self.server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.server_socket.bind(('localhost', self.port))
        self.server_socket.listen(5)
        self.running = True
        
        print(f"Blender MCP Server listening on port {self.port}")
        
        while self.running:
            try:
                client_socket, address = self.server_socket.accept()
                client_thread = threading.Thread(target=self.handle_client, args=(client_socket,))
                client_thread.daemon = True
                client_thread.start()
            except Exception as e:
                print(f"Server error: {e}")
                break
    
    def handle_client(self, client_socket):
        while self.running:
            try:
                data = client_socket.recv(1024).decode('utf-8')
                if not data:
                    break
                    
                request = json.loads(data)
                response = self.process_request(request)
                
                client_socket.send(json.dumps(response).encode('utf-8'))
                
            except Exception as e:
                print(f"Client handling error: {e}")
                break
        
        client_socket.close()
    
    def process_request(self, request):
        method = request.get('method', '')
        params = request.get('params', {})
        
        try:
            if method == 'create_mesh':
                return self.create_mesh(params)
            elif method == 'import_model':
                return self.import_model(params)
            elif method == 'export_model':
                return self.export_model(params)
            elif method == 'render_scene':
                return self.render_scene(params)
            elif method == 'list_objects':
                return self.list_objects()
            else:
                return {'error': f'Unknown method: {method}'}
        except Exception as e:
            return {'error': str(e)}
    
    def create_mesh(self, params):
        mesh_type = params.get('type', 'cube')
        location = params.get('location', [0, 0, 0])
        
        bpy.ops.mesh.primitive_cube_add(location=location)
        obj = bpy.context.active_object
        obj.name = params.get('name', 'GeneratedMesh')
        
        return {'success': True, 'object_name': obj.name}
    
    def import_model(self, params):
        file_path = params.get('file_path', '')
        
        if file_path.endswith('.obj'):
            bpy.ops.import_scene.obj(filepath=file_path)
        elif file_path.endswith('.fbx'):
            bpy.ops.import_scene.fbx(filepath=file_path)
        else:
            return {'error': 'Unsupported file format'}
        
        return {'success': True}
    
    def export_model(self, params):
        file_path = params.get('file_path', '')
        format_type = params.get('format', 'obj')
        
        if format_type == 'obj':
            bpy.ops.export_scene.obj(filepath=file_path)
        elif format_type == 'fbx':
            bpy.ops.export_scene.fbx(filepath=file_path)
        else:
            return {'error': 'Unsupported export format'}
        
        return {'success': True}
    
    def render_scene(self, params):
        output_path = params.get('output_path', '/tmp/render.png')
        
        bpy.context.scene.render.filepath = output_path
        bpy.ops.render.render(write_still=True)
        
        return {'success': True, 'output_path': output_path}
    
    def list_objects(self):
        objects = []
        for obj in bpy.context.scene.objects:
            objects.append({
                'name': obj.name,
                'type': obj.type,
                'location': list(obj.location)
            })
        
        return {'objects': objects}
    
    def stop_server(self):
        self.running = False
        if self.server_socket:
            self.server_socket.close()

# Start the MCP server
server = BlenderMCPServer(${this.serverPort})
server_thread = threading.Thread(target=server.start_server)
server_thread.daemon = True
server_thread.start()

# Keep Blender running
try:
    while True:
        time.sleep(1)
except KeyboardInterrupt:
    server.stop_server()
    print("Blender MCP Server stopped")
`;
    }

    async sendCommandToBlender(command: string, params: any): Promise<any> {
        const connection = this.connections.get('blender');
        if (!connection || connection.status !== 'connected') {
            throw new Error('Blender not connected');
        }

        return new Promise((resolve, reject) => {
            const client = new (require('net').Socket)();
            
            client.connect(this.serverPort, 'localhost', () => {
                const request = {
                    method: command,
                    params: params
                };
                
                client.write(JSON.stringify(request));
            });

            client.on('data', (data: any) => {
                try {
                    const response = JSON.parse(data.toString());
                    client.destroy();
                    resolve(response);
                } catch (error) {
                    reject(error);
                }
            });

            client.on('error', (error: any) => {
                reject(error);
            });

            client.on('timeout', () => {
                reject(new Error('Connection timeout'));
            });

            client.setTimeout(5000);
        });
    }

    async createMeshInBlender(meshType: string, location: number[], name: string): Promise<any> {
        return this.sendCommandToBlender('create_mesh', {
            type: meshType,
            location: location,
            name: name
        });
    }

    async importModelToBlender(filePath: string): Promise<any> {
        return this.sendCommandToBlender('import_model', {
            file_path: filePath
        });
    }

    async exportModelFromBlender(filePath: string, format: string): Promise<any> {
        return this.sendCommandToBlender('export_model', {
            file_path: filePath,
            format: format
        });
    }

    async renderSceneInBlender(outputPath: string): Promise<any> {
        return this.sendCommandToBlender('render_scene', {
            output_path: outputPath
        });
    }

    async listBlenderObjects(): Promise<any> {
        return this.sendCommandToBlender('list_objects', {});
    }

    async connectToExternalApp(appName: string, executablePath: string): Promise<boolean> {
        // Generic method to connect to other external applications
        try {
            const connectionId = appName.toLowerCase();
            
            // Check if app is configured in MCP servers
            const mcpServers = this.getMCPServerConfigurations();
            const serverConfig = mcpServers[connectionId] || {
                command: executablePath,
                args: []
            };
            
            const connection: MCPConnection = {
                id: connectionId,
                name: appName,
                config: serverConfig,
                status: 'disconnected'
            };

            // For now, just track the connection
            // In the future, implement specific protocols for different apps
            connection.status = 'connected';
            this.connections.set(connectionId, connection);
            
            return true;
        } catch (error) {
            console.error(`Error connecting to ${appName}:`, error);
            return false;
        }
    }

    getConnections(): MCPConnection[] {
        return Array.from(this.connections.values());
    }

    async disconnectFromApp(connectionId: string): Promise<boolean> {
        const connection = this.connections.get(connectionId);
        if (!connection) {
            return false;
        }

        try {
            if (connection.process) {
                connection.process.kill();
            }
            
            connection.status = 'disconnected';
            this.connections.delete(connectionId);
            return true;
        } catch (error) {
            console.error(`Error disconnecting from ${connectionId}:`, error);
            return false;
        }
    }

    // Connect to MCP server using VS Code configuration
    async connectToMCPServer(serverId: string): Promise<boolean> {
        try {
            const mcpServers = this.getMCPServerConfigurations();
            const serverConfig = mcpServers[serverId];
            
            if (!serverConfig) {
                vscode.window.showErrorMessage(`MCP server '${serverId}' not found in configuration`);
                return false;
            }

            const connection: MCPConnection = {
                id: serverId,
                name: serverId,
                config: serverConfig,
                status: 'disconnected'
            };

            // Start the MCP server process
            const serverProcess = cp.spawn(serverConfig.command, serverConfig.args || [], {
                stdio: ['pipe', 'pipe', 'pipe'],
                env: { ...process.env, ...serverConfig.env }
            });

            connection.process = serverProcess;
            connection.status = 'connected';

            // Handle process events
            serverProcess.on('error', (error) => {
                console.error(`MCP server ${serverId} error:`, error);
                connection.status = 'error';
                vscode.window.showErrorMessage(`MCP server ${serverId} connection error: ${error.message}`);
            });

            serverProcess.on('exit', (code) => {
                console.log(`MCP server ${serverId} exited with code ${code}`);
                connection.status = 'disconnected';
            });

            // Handle stdout/stderr
            serverProcess.stdout?.on('data', (data) => {
                console.log(`MCP server ${serverId} stdout: ${data}`);
            });

            serverProcess.stderr?.on('data', (data) => {
                console.error(`MCP server ${serverId} stderr: ${data}`);
            });

            this.connections.set(serverId, connection);
            return true;

        } catch (error) {
            console.error(`Error connecting to MCP server ${serverId}:`, error);
            return false;
        }
    }

    // Connect to all configured MCP servers
    async connectToAllMCPServers(): Promise<boolean[]> {
        const mcpServers = this.getMCPServerConfigurations();
        const promises = Object.keys(mcpServers).map(serverId => this.connectToMCPServer(serverId));
        return Promise.all(promises);
    }

    // Get available MCP servers from configuration
    getAvailableMCPServers(): string[] {
        const mcpServers = this.getMCPServerConfigurations();
        return Object.keys(mcpServers);
    }

    async connectToCocosCreator(projectPath?: string, editorPath?: string): Promise<boolean> {
        try {
            const connectionId = 'cocos-creator';
            
            // Update configuration if parameters provided
            if (projectPath) {
                this.cocosConfig.projectPath = projectPath;
            }
            if (editorPath) {
                this.cocosConfig.editorPath = editorPath;
            }
            
            // Validate required paths
            if (!this.cocosConfig.projectPath && !projectPath) {
                vscode.window.showErrorMessage('Cocos Creator project path is required. Please configure it in VS Code settings.');
                return false;
            }
            
            const finalProjectPath = projectPath || this.cocosConfig.projectPath;
            const finalEditorPath = editorPath || this.cocosConfig.editorPath;
            
            // Verify project path exists
            if (!fs.existsSync(finalProjectPath!)) {
                vscode.window.showErrorMessage(`Cocos Creator project not found at: ${finalProjectPath}`);
                return false;
            }
            
            // Create MCP connection to Cocos Creator
            const connection: MCPConnection = {
                id: connectionId,
                name: 'Cocos Creator',
                config: {
                    command: 'cocos-mcp',
                    args: [],
                    env: {
                        COCOS_PROJECT_PATH: finalProjectPath!,
                        COCOS_EDITOR_PATH: finalEditorPath || '',
                        COCOS_MCP_PORT: (this.cocosConfig.port || 3001).toString()
                    }
                },
                status: 'disconnected'
            };
            
            // Start cocos-mcp server process
            const cocosProcess = cp.spawn(connection.config.command, connection.config.args || [], {
                stdio: ['pipe', 'pipe', 'pipe'],
                env: { ...process.env, ...connection.config.env }
            });
            
            connection.process = cocosProcess;
            connection.status = 'connected';
            
            // Handle process events
            cocosProcess.on('error', (error) => {
                console.error('Cocos Creator MCP process error:', error);
                connection.status = 'error';
                vscode.window.showErrorMessage(`Cocos Creator MCP connection error: ${error.message}`);
            });
            
            cocosProcess.on('exit', (code) => {
                console.log(`Cocos Creator MCP process exited with code ${code}`);
                connection.status = 'disconnected';
            });
            
            // Handle stdout/stderr
            cocosProcess.stdout?.on('data', (data) => {
                console.log(`Cocos Creator MCP stdout: ${data}`);
            });
            
            cocosProcess.stderr?.on('data', (data) => {
                console.error(`Cocos Creator MCP stderr: ${data}`);
            });
            
            this.connections.set(connectionId, connection);
            
            vscode.window.showInformationMessage('Successfully connected to Cocos Creator MCP server');
            return true;
            
        } catch (error) {
            console.error('Error connecting to Cocos Creator:', error);
            vscode.window.showErrorMessage(`Failed to connect to Cocos Creator: ${error}`);
            return false;
        }
    }

    async sendCocosCreatorCommand(command: string, parameters?: any): Promise<any> {
        const connection = this.connections.get('cocos-creator');
        if (!connection || connection.status !== 'connected') {
            throw new Error('Cocos Creator MCP is not connected');
        }
        
        try {
            const message = JSON.stringify({
                command,
                parameters: parameters || {}
            });
            
            // Send command to the MCP server
            connection.process?.stdin?.write(message + '\n');
            
            return new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Command timeout'));
                }, 30000); // 30 second timeout
                
                const onData = (data: Buffer) => {
                    try {
                        const response = JSON.parse(data.toString());
                        clearTimeout(timeout);
                        connection.process?.stdout?.removeListener('data', onData);
                        resolve(response);
                    } catch (error) {
                        // Data might be incomplete, continue listening
                    }
                };
                
                connection.process?.stdout?.on('data', onData);
            });
            
        } catch (error) {
            console.error('Error sending command to Cocos Creator:', error);
            throw error;
        }
    }

    async getCocosCreatorProjectInfo(): Promise<any> {
        return this.sendCocosCreatorCommand('getProjectInfo');
    }

    async createCocosCreatorScene(sceneName: string, sceneData?: any): Promise<any> {
        return this.sendCocosCreatorCommand('createScene', { name: sceneName, data: sceneData });
    }

    async createCocosCreatorNode(nodeName: string, nodeData?: any): Promise<any> {
        return this.sendCocosCreatorCommand('createNode', { name: nodeName, data: nodeData });
    }

    async addCocosCreatorComponent(nodeId: string, componentType: string, componentData?: any): Promise<any> {
        return this.sendCocosCreatorCommand('addComponent', { 
            nodeId, 
            componentType, 
            data: componentData 
        });
    }

    async importCocosCreatorAsset(assetPath: string, targetPath?: string): Promise<any> {
        return this.sendCocosCreatorCommand('importAsset', { 
            assetPath, 
            targetPath: targetPath || 'assets' 
        });
    }

    async buildCocosCreatorProject(platform: string, buildOptions?: any): Promise<any> {
        return this.sendCocosCreatorCommand('buildProject', { 
            platform, 
            options: buildOptions || {} 
        });
    }

    async connectAllMCPServers(): Promise<boolean> {
        try {
            const mcpServers = this.getMCPServerConfigurations();
            const promises: Promise<boolean>[] = [];
            
            // Connect to configured MCP servers
            for (const serverId of Object.keys(mcpServers)) {
                promises.push(this.connectToMCPServer(serverId));
            }
            
            // Connect to Cocos Creator if configured
            if (this.isCocosCreatorConfigured()) {
                promises.push(this.connectToCocosCreator());
            }
            
            const results = await Promise.all(promises);
            const successCount = results.filter(result => result).length;
            
            if (successCount > 0) {
                vscode.window.showInformationMessage(`Successfully connected to ${successCount} MCP server(s)`);
                return true;
            } else {
                vscode.window.showWarningMessage('No MCP servers were successfully connected');
                return false;
            }
        } catch (error) {
            console.error('Error connecting to all MCP servers:', error);
            vscode.window.showErrorMessage(`Failed to connect to MCP servers: ${error}`);
            return false;
        }
    }
}
