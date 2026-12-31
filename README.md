# Desktop Wallpaper Studio (Windows 11)

A starter Electron app for animated desktop wallpapers. It imports local video and image files, previews them in a library, and creates a desktop-sized wallpaper window.

## Current features

- Import MP4, WebM, MOV, M4V, GIF, PNG, JPG, JPEG, and WebP files.
- Preview imported media in the library.
- Apply a looping video or image to the Windows desktop.
- Uses a small PowerShell/Win32 helper to place the wallpaper window in the desktop's WorkerW layer, underneath desktop icons.

## Requirements

- Windows 11
- Node.js 20 or newer
- npm
- PowerShell (included with Windows)

## Run it

1. Install Node.js from https://nodejs.org/
2. Extract this project.
3. Open PowerShell in the project folder.
4. Run:

   ```powershell
   npm install
   npm start
   ```

5. Click **Import wallpapers**, select a video or animated image, then click **Apply**.

## Important notes

This is an early MVP, not a finished replacement for Wallpaper Engine. Windows' undocumented WorkerW desktop-window behavior can vary across Windows builds and shell configurations. If the wallpaper appears as a normal window, behind the wrong desktop surface, or fails after Explorer restarts, close and relaunch the app.

The initial version targets the primary monitor. It does not yet include multi-monitor placement, pause-on-fullscreen detection, audio-reactive effects, Steam Workshop integration, or HTML wallpaper packages. Those are planned follow-up features.

The app stores imported media in Electron's per-user application data directory. It copies selected files there, so the original files can be moved later without breaking the library.

## Security

The Electron renderer has Node integration disabled and uses a context-isolated preload bridge. Only the main process handles file dialogs and filesystem operations.
