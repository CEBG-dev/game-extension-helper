# 🎮 Game Extension Helper

An AI-powered VSCode extension for game development that generates assets, tasks, and workflows using advanced AI models. Features native MCP (Model Context Protocol) integration for seamless connectivity with external game development tools like Blender and Cocos Creator.

## 🚀 Core Capabilities

### 🤖 AI-Powered Asset Generation
- **Image Assets**: Generate character sprites, backgrounds, UI icons, and textures using DALL-E, Stable Diffusion, or Midjourney
- **Video Assets**: Create cutscenes, intro animations, gameplay clips, UI animations, and effect clips
- **Audio Assets**: Generate background music, sound effects, ambient sounds, and UI sounds
- **Voice Assets**: Create character voices with configurable personality, age, gender, accent, and emotional tone

### 🎯 Game Task Configuration
- **Intelligent Task Generation**: Automatically create quest, battle, puzzle, collection, social, and achievement tasks
- **Game Type Detection**: Supports Unity, Unreal Engine, Phaser.js, PixiJS, Cocos2d, Godot, and generic web games
- **Configurable Difficulty**: Set task difficulty levels with appropriate rewards and challenges
- **JSON Format Export**: Tasks are saved as structured game_tasks.json files

### 🔄 MCP Workflow Orchestration(Under development)
- **Complete Workflows**: Execute end-to-end game development workflows combining analysis, asset creation, and task generation
- **Platform Detection**: Automatically identify target platforms and optimize accordingly
- **Asset Pipeline**: Manage generated assets across multiple folders and platforms

### 🔧 MCP Integration (Under development)
- **Blender Integration**: 3D modeling, rendering, mesh creation, and scene building
- **Cocos Creator Support**: Scene creation, node management, asset importing, project building
- **Cross-Platform**: Available for macOS, Windows, and Linux
- **Extensible Protocol**: Easy to add support for new external tools

## 🚀 Quick Start

### 1. Installation & Setup
- Install from VS Code marketplace
- Open your game development project in VS Code
- Click the 🎮 Game Extension Helper icon in the activity bar
- **Initial Configuration**: Set your AI service endpoints and API keys

### 2. AI Service Configuration
Configure separate endpoints for different AI capabilities:
- **General AI**: GPT-4, Claude-3, or Gemini
- **Image Generation**: DALL-E 3, Stable Diffusion, Midjourney
- **Video Generation**: Runway Gen-2, Pika Labs, Stable Video
- **Audio Generation**: MusicGen, ElevenLabs, Mubert
- **Voice Synthesis**: ElevenLabs, AWS Polly, Google Cloud Speech

## ⚙️ Configuration Options

### AI Service Settings
```json
{
  "gameExtensionHelper.aiService": {
    "endpoint": "https://api.openai.com/v1",
    "apiKey": "your-api-key",
    "model": "gpt-4"
  },
  "gameExtensionHelper.imageAiService": {
    "endpoint": "https://api.openai.com/v1/images",
    "apiKey": "your-api-key",
    "model": "dall-e-3"
  },
  "gameExtensionHelper.videoAiService": {
    "endpoint": "https://api.runwayml.com/v2",
    "apiKey": "your-api-key",
    "model": "runway-gen2"
  },
  "gameExtensionHelper.audioAiService": {
    "endpoint": "https://api.musicgen.com/v1",
    "apiKey": "your-api-key",
    "model": "musicgen"
  },
  "gameExtensionHelper.voiceAiService": {
    "endpoint": "https://api.elevenlabs.io/v1",
    "apiKey": "your-api-key",
    "model": "elevenlabs"
  }
}
```

### MCP Integration Setup
Configure MCP servers for external tool integration:

#### Blender Configuration
```json
{
  "gameExtensionHelper.blender.executablePath": "/Applications/Blender.app/Contents/MacOS/Blender",
  "gameExtensionHelper.mcp.servers": {
    "blender": {
      "command": "/Applications/Blender.app/Contents/MacOS/Blender",
      "args": ["--background", "--python", "blender_mcp.py"]
    }
  }
}
```

#### Cocos Creator Configuration
```json
{
  "gameExtensionHelper.mcp.cocosCreator": {
    "projectPath": "/path/to/cocos/project",
    "editorPath": "/path/to/CocosCreator.app/Contents/MacOS/CocosCreator",
    "version": "3.8.0",
    "port": 3001
  }
}
```

## 🎯 Usage Guide

## 🎯 Step-by-Step Usage

### 1. AI Asset Generation Workflow

#### Generate Images
1. **Command Palette**: `Game Extension Helper: Generate Game Asset`
2. **Select Type**: Character Sprite / Background / UI Icon / Texture / Animated Sprite
3. **Describe**: "Fantasy warrior with sword and shield, pixel art style"
4. **Reference** (optional): Upload a style reference image
5. **Export**: Saves to `assets/user-generated_images/` with timestamp

#### Generate Videos  
1. **Command Palette**: `Game Extension Helper: Generate Video Asset`
2. **Select Type**: Cutscene / Intro Animation / Gameplay Clip / UI Animation / Effect Clip
3. **Describe**: "Hero running through forest, 3D style"
4. **Duration**: Specify seconds (default: 3s)
5. **Export**: Saves to `assets/user-generated_videos/` as MP4

#### Generate Audio
1. **Command Palette**: `Game Extension Helper: Generate Audio Asset`
2. **Select Type**: Background Music / Sound Effect / Ambient Sound / UI Sound
3. **Describe**: "Calm forest background music, orchestral style"
4. **Duration**: Specify seconds (default: 10s)
5. **Export**: Saves to `assets/user-generated_audio/` as WAV

#### Generate Voice
1. **Command Palette**: `Game Extension Helper: Generate Voice Asset`
2. **Character Setup**: Name, gender, age, personality (heroic/villainous/mysterious/etc)
3. **Voice Settings**: Accent, pitch, speed
4. **Text Input**: "Welcome to the adventure!"
5. **Export**: Saves to `assets/user-generated_voices/` as WAV

### 2. Game Task Configuration

#### Generate Tasks
1. **Command Palette**: `Game Extension Helper: Generate Game Task Configuration`
2. **Select Type**: Quest / Battle / Puzzle / Collection / Social / Achievement
3. **Describe Context**: "Create beginner quests for fantasy RPG with monsters and treasure"
4. **AI Analysis**: Project structure and game type are auto-detected
5. **Output**: saves game_tasks.json with structured task definitions

#### Manage Tasks
1. **Command Palette**: `Game Extension Helper: Manage Game Task Configuration`
2. **Actions Available**:
   - View existing tasks
   - Load task configurations from file
   - Generate new task sets
   - Validate existing configuration

#### Task Validation
- **Checks Required Fields**: Task name, description, objectives, rewards
- **Difficulty Balancing**: Ensures consistent progression
- **Structure Analysis**: Validates JSON format and dependencies

### 3. MCP Integration Workflow

#### Setup External Tools

**Blender Integration**:
1. **Command Palette**: `Game Extension Helper: Connect to Blender`
2. **Path Configuration**: Specify Blender executable path if not configured
3. **Test Connection**: Verifies MCP server connectivity
4. **Commands Available**: Create meshes, import models, export scenes, render

**Cocos Creator Integration**:
1. **Command Palette**: `Game Extension Helper: Connect to Cocos Creator`
2. **Project Setup**: Configure Cocos Creator project path and editor location
3. **Scene Management**: `Create Cocos Creator Scene` - specify scene name
4. **Node Management**: `Create Cocos Creator Node` - add nodes to current scene
5. **Asset Import**: `Import Cocos Creator Asset` - import images, audio, models
6. **Project Building**: `Build Cocos Creator Project` - build for web, mobile, desktop
7. **Project Info**: `Get Cocos Creator Project Info` - display project structure

#### Complete Workflows
**End-to-End Development**:
1. **Command Palette**: `Game Extension Helper: Execute Complete Workflow`
2. **Project Analysis**: Auto-detects game type and target platform
3. **Multi-Asset Creation**: Simultaneously generate tasks, images, videos, audio
4. **Platform Optimization**: Configures for target platform automatically
5. **Report Generation**: Creates detailed workflow results summary

### 4. Testing & Validation

#### Configuration Testing
- **Test All AI Configurations**: `Game Extension Helper: Test All AI Configurations`
- **Test Image AI**: Verify image generation service connectivity
- **Test Video AI**: Verify video generation service configuration
- **Test Audio AI**: Verify audio generation service setup
- **Test Voice AI**: Verify voice synthesis capabilities
- **Debug Configuration**: Export current AI service settings for troubleshooting

#### Project Analysis
1. **Command Palette**: `Game Extension Helper: Show Project Analysis`
2. **Game Type Detection**: Automatically identifies Unity, Unreal, Phaser, etc.
3. **Structure Analysis**: Details project dependencies and organization
4. **Target Platform**: Identifies optimal build targets
5. **Asset Requirements**: Analyzes what assets are needed based on game type

## 📋 System Requirements

### Minimum Requirements
- **VS Code**: 1.102.0 or higher
- **Node.js**: 16.x or higher (for MCP server functionality)
- **Operating System**: Windows 10+, macOS 10.15+, or Linux Ubuntu 18.04+
- **Network**: Internet connection for AI service integration

### Recommended Setup
- **VS Code**: Latest stable version
- **Memory**: 8GB+ RAM for large asset generation
- **Storage**: 1GB+ free space for generated assets
- **AI Services**: Active subscriptions to preferred AI platforms

## 🎪 Available Commands

### Core Commands
- **🎮 Open Panel** - Main extension interface with AI configuration
- **📝 Generate Game Task Configuration** - Create game tasks and quests
- **✅ Manage Game Task Configuration** - Task management and validation
- **🎨 Generate Game Asset** - Image generation with style matching

### AI Asset Commands
- **🎬 Generate Video Asset** - Create cutscenes and animations
- **🎵 Generate Audio Asset** - Generate sound effects and music
- **🗣️ Generate Voice Asset** - Create character voice lines

### MCP Integration Commands
- **🔌 Connect to Blender** - Establish Blender integration
- **🎮 Connect to Cocos Creator** - Setup Cocos Creator workflow
- **🔗 Connect to All MCP Servers** - Connect to configured tools
- **📋 Create Cocos Creator Scene** - Create new game scenes
- **🎯 Create Cocos Creator Node** - Add nodes to scenes
- **📥 Import Cocos Creator Asset** - Import multimedia assets
- **🏗️ Build Cocos Creator Project** - Build for multiple platforms
- **📊 Get Cocos Creator Project Info** - Display project overview

### Testing & Analysis Commands
- **🔍 Show Project Analysis** - Analyze current project structure
- **⚙️ Test All AI Configurations** - Validate AI service setup
- **🖼️ Test Image AI Configuration** - Check image generation
- **🎥 Test Video AI Configuration** - Check video generation
- **🎵 Test Audio AI Configuration** - Check audio generation
- **🎙️ Test Voice AI Configuration** - Check voice synthesis
- **🔧 Debug Configuration** - Export current settings

## 🔌 MCP Integration Details

### Supported MCP Applications
- **✅ Blender**: Complete 3D modeling and rendering workflow
- **✅ Cocos Creator**: Native integration with full scene management
- **🔗 Unity**: Planned support (roadmap item)
- **🔗 Godot**: Planned support with custom MCP server
- **🔗 Unreal Engine**: Experimental support phase

### MCP Command Interface
Once connected, MCP tools support these commands:

**Common Commands**:
- `listProjects` - List available game projects
- `getProjectInfo` - Detailed project analysis
- `createScene` - Create new game scenes
- `createNode` - Add nodes with specific types
- `addComponent` - Attach components to nodes
- `importAsset` - Import various asset types
- `exportAsset` - Export scenes or assets
- `buildProject` - Platform-specific building

**Blender-Specific**:
- `createMesh` - Generate 3D meshes programmatically
- `renderScene` - Render scenes with lighting
- `importModel` - Import external 3D models
- `exportModel` - Export to various 3D formats

**Cocos Creator-Specific**:
- `createScene` - Create scenes with names
- `createNode` - Add game objects with components
- `importAsset` - Handle images, audio, prefabs
- `buildProject` - Build for web-mobile, native, iOS, Android

## 🐛 Known Limitations

### Current Issues
- **API Reliance**: Asset generation requires active AI service subscriptions
- **Generation Time**: Large videos and complex assets can take 2-10 minutes
- **MCP Setup**: Initial configuration requires correct tool paths and environments
- **Cross-Platform**: Linux support varies by AI service availability
- **Network**: Changes to AI service APIs can temporarily break integration

### Workarounds
- **Progress Tracking**: All operations show installation progress
- **Timeout Handling**: Long-running operations include cancellation ability
- **Fallback Modes**: Template-based generation when AI services unavailable
- **Debug Mode**: Comprehensive logging for troubleshooting

## 🗺️ Development Roadmap

### ✅ Version 0.0.1 (Current)
- [x] Basic AI agent framework
- [x] Image, video, audio, voice generation
- [x] Task configuration system
- [x] Project analysis capabilities
- [x] VS Code activity bar integration

### 📅 Planned Features
- [ ] **Cocos Creator MCP integration**: Support for Cocos Creator-specific workflows and asset management
- [ ] **Blender MCP integration**: Full support for Blender projects with task generation
- [ ] **Unity Engine Integration**: Full MCP support for Unity projects
- [ ] **Godot Engine Support**: Native Godot Editor integration
- [ ] **Advanced AI Models**: DALL-E 4, Sora video generation, MusicGen 3
- [ ] **Team Collaboration**: Shared asset libraries and task management
- [ ] **Plugin System**: Custom AI agents and external tool integrations
- [ ] **Asset Store Integration**: Direct access to Unity Asset Store, Epic Games Store
- [ ] **Advanced Analytics**: Project metrics, API usage tracking, cost optimization
- [ ] **Template Engine**: Custom asset and task templates

### 🚀 Future Vision
- [ ] **Real-time Collaboration**: Multi-developer asset generation
- [ ] **CI/CD Integration**: GitHub Actions for automated asset pipeline
- [ ] **Mobile Companion App**: Generate assets on mobile devices
- [ ] **VR/AR Support**: 3D asset creation for virtual/augmented reality games

## 📥 Installation Guide

### From VS Code Marketplace
1. Open VS Code
2. Go to Extensions (Ctrl+Shift+X)
3. Search "Game Extension Helper"
4. Click install

### Manual Installation
1. Download latest release from GitHub releases
2. Unzip to `~/.vscode/extensions/`
3. Restart VS Code
4. Verify "🎮 Game Extension Helper" appears in Activity Bar

## 📝 Version History

### v0.0.1 - Initial Release
- **Core Features**:
  - AI-powered task configuration generation
  - Image, video, audio, voice asset generation
  - Project type detection and analysis
  - Complete MCP integration framework

- **AI Services**:
  - OpenAI GPT-4/4-turbo/3.5-turbo support
  - Claude-3 / Claude Sonnet integration
  - Google Gemini Pro support
  - DALL-E 2/3 image generation
  - Runway Gen-2/Pika Labs video generation
  - MusicGen/ElevenLabs audio generation

- **MCP Tools**:
  - Blender 3D modeling integration
  - Cocos Creator scene management
  - Cross-platform MCP client

## 🤝 Developer Resources

### API Documentation
- **Development Guide**: [DEVELOPMENT.md](docs/DEVELOPMENT.md)
- **AI Configuration**: [AI_SERVICES.md](docs/AI_SERVICES.md)
- **MCP Setup**: [MCP_CONFIGURATION.md](docs/MCP_CONFIGURATION.md)
- **Task Configuration**: [TASK_CONFIG_GENERATOR.md](docs/TASK_CONFIG_GENERATOR.md)
- **Debug Guide**: [DEBUG_GUIDE.md](docs/DEBUG_GUIDE.md)

### Contributing
- **Issue Reports**: [GitHub Issues](https://github.com/username/game-extension-helper/issues)
- **Feature Requests**: Use GitHub Discussions
- **Pull Requests**: Follow [CONTRIBUTING.md](docs/CONTRIBUTING.md)
- **Code Style**: Use ESLint configuration included in project

### Development Setup
```bash
git clone https://github.com/username/game-extension-helper
cd game-extension-helper
npm install
npm run compile
```

## 📄 License & Attributions

### License
This extension is released under **MIT License**. See [LICENSE](LICENSE) for details.

### Third-Party Dependencies
- **VS Code Extension API** - Microsoft Corporation
- **Model Context Protocol** - Anthropic Inc.
- **AI Services** - OpenAI, Anthropic, Google, ElevenLabs, RunwayML
- **Code Quality Tools** - ESLint, TypeScript, Webpack

### Special Thanks
- VS Code extension development community
- Game development tool maintainers
- AI service providers for enabling creative workflows

---

## 🎮 Quick Reference Card

| Command | Description | Category |
|---------|-------------|----------|
| `Game Extension Helper: Generate Game Asset` | Create game art/images | AI Generation |
| `Game Extension Helper: Generate Video Asset` | Create animations/videos | AI Generation |
| `Game Extension Helper: Generate Audio Asset` | Create music/sounds | AI Generation |
| `Game Extension Helper: Generate Voice Asset` | Create character voices | AI Generation |
| `Game Extension Helper: Generate Game Task Configuration` | Create quests/missions | Game Design |
| `Game Extension Helper: Manage Game Task Configuration` | Edit existing tasks | Game Design |
| `Game Extension Helper: Show Project Analysis` | Analyze game project | Analysis |
| `Game Extension Helper: Connect to Blender` | 3D modeling integration | External Tools |
| `Game Extension Helper: Connect to Cocos Creator` | Game engine integration | External Tools |
| `Game Extension Helper: Test All AI Configurations` | Verify AI setup | Testing |

---

**Ready to revolutionize your game development workflow? Install Game Extension Helper and create amazing games with AI-powered assistance! 🚀🎮**
