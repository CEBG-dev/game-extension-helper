# Debug Guide: Activity Bar Icon Not Displayed

## Diagnostic Steps

If you do not see the extension icon in the left activity bar after pressing F5 to start debugging in the VSCode Extension Development Host window, follow these steps to diagnose the issue:

## Step 1: Check Extension Activation

1. **Look for Info Message**: You should see a message: "Game Extension Helper activated successfully!"
2. **Check Developer Console**:
   - Press `Cmd+Shift+I` in the Extension Development Host window to open DevTools.
   - In the console, look for logs like:
     ```
     Game Extension Helper is now active!
     Game Extension Helper: View providers registered and context set
     ```

## Step 2: Check Command Registration

1. **Open Command Palette**: Press `Cmd+Shift+P`.
2. **Search for Extension Commands**: Type "Game Extension" or "gameExtensionHelper".
3. **You should see these commands**:
   - Open Game Extension Helper
   - Generate Task Configuration
   - Generate Game Asset
   - Connect to Blender
   - Show Project Analysis

## Step 3: Manually Check Activity Bar

1. **Look for the Game Icon**: Find the game controller icon 🎮 in the left activity bar.
2. **If not visible**:
   - Right-click on the activity bar's blank area.
   - Check if "Game Extension Helper" is listed.
   - If yes, enable it.

## Step 4: Check View Panel

1. **Test via Command Palette**:
   - Press `Cmd+Shift+P`.
   - Run "View: Show Game Extension Helper" or "Open Game Extension Helper".

## Step 5: Restart Debug Session

1. **Stop Current Debugging**:
   - Close the Extension Development Host window.
   - In the main VSCode window, press `Shift+F5` to stop debugging.
2. **Recompile**:
   ```bash
   npm run compile
   ```
3. **Restart Debugging**: Press `F5`.

## Step 6: Check Extension Configuration

If the issue persists, check the following files:

### package.json Configuration
Ensure the following configuration is correct:

```json
{
  "activationEvents": [
    "onStartupFinished"
  ],
  "contributes": {
    "viewsContainers": {
      "activitybar": [
        {
          "id": "gameExtensionHelper",
          "title": "Game Extension Helper",
          "icon": "$(game)"
        }
      ]
    },
    "views": {
      "gameExtensionHelper": [
        {
          "id": "gameExtensionHelper.projectView",
          "name": "Project Analysis",
          "icon": "$(search)"
        }
      ]
    }
  }
}
```

## Step 7: Clean and Rebuild

If the problem continues:

1. **Clean Build Files**:
   ```bash
   rm -rf dist/ out/
   ```
2. **Reinstall Dependencies**:
   ```bash
   npm install
   ```
3. **Recompile**:
   ```bash
   npm run compile
   ```
4. **Restart Debugging**: Press `F5`.

## Step 8: Check VSCode Version Compatibility

Make sure your VSCode version is compatible:
- Check the `engines.vscode` field in `package.json`.
- The current configuration requires VSCode version `^1.102.0`.

## Step 9: Manually Activate the Extension

If the extension still does not appear, try manual activation:

1. **Open Command Palette**: `Cmd+Shift+P`
2. **Run Command**: `Developer: Reload Window`
3. **Or Restart Extension Host**: `Developer: Restart Extension Host`

## Common Issues & Solutions

### Issue 1: Icon Not Displayed but Commands Work
- Usually a view container configuration issue.
- Check `viewsContainers.activitybar` settings.

### Issue 2: Extension Not Activated at All
- Check `activationEvents` configuration.
- Ensure the `main` field points to the correct file.

### Issue 3: Compilation Errors
- Run `npm run compile` to see errors.
- Check for TypeScript type errors.

## Success Criteria

When everything works, you should see:
1. ✅ Info message: "Game Extension Helper activated successfully!"
2. ✅ Game icon in the left activity bar
3. ✅ Three view panels after clicking the icon
4. ✅ All extension commands available in the command palette
5. ✅ Activation logs in the console

If you still cannot resolve the issue, check the debug console in the main VSCode window for error messages.
