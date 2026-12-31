const { app, BrowserWindow, dialog, ipcMain, screen } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { spawn } = require("node:child_process");

let dashboard;
let wallpaperWindow;
const wallpaperDir = () => path.join(app.getPath("userData"), "wallpapers");
const libraryFile = () => path.join(app.getPath("userData"), "library.json");

function readLibrary() {
  try { return JSON.parse(fs.readFileSync(libraryFile(), "utf8")); }
  catch { return []; }
}
function writeLibrary(items) {
  fs.mkdirSync(path.dirname(libraryFile()), { recursive: true });
  fs.writeFileSync(libraryFile(), JSON.stringify(items, null, 2));
}

function createDashboard() {
  dashboard = new BrowserWindow({
    width: 1180, height: 760, minWidth: 820, minHeight: 560,
    backgroundColor: "#0b0d13",
    title: "Desktop Wallpaper Studio",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  dashboard.loadFile(path.join(__dirname, "dashboard.html"));
}

function attachToDesktop(hwnd) {
  const script = path.join(__dirname, "..", "native", "attach-wallpaper.ps1");
  const child = spawn("powershell.exe", [
    "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script,
    "-Hwnd", String(hwnd)
  ], { windowsHide: true, stdio: "ignore" });
  child.on("error", err => console.error("Desktop attachment helper failed:", err));
}

function applyWallpaper(item) {
  if (wallpaperWindow && !wallpaperWindow.isDestroyed()) wallpaperWindow.close();

  const display = screen.getPrimaryDisplay();
  const { width, height } = display.bounds;
  wallpaperWindow = new BrowserWindow({
    x: display.bounds.x, y: display.bounds.y, width, height,
    frame: false, transparent: false, resizable: false,
    movable: false, minimizable: false, maximizable: false,
    show: false, skipTaskbar: true, focusable: false,
    backgroundColor: "#000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  wallpaperWindow.loadFile(path.join(__dirname, "wallpaper.html"), {
    query: { src: item.path, kind: item.kind }
  });

  wallpaperWindow.once("ready-to-show", () => {
    wallpaperWindow.showInactive();
    // The PowerShell helper reparents this window into the Windows desktop's
    // wallpaper WorkerW layer, underneath desktop icons.
    setTimeout(() => {
      if (!wallpaperWindow || wallpaperWindow.isDestroyed()) return;
      const handle = wallpaperWindow.getNativeWindowHandle();
      const hwnd = handle.length >= 8
        ? handle.readBigUInt64LE(0).toString()
        : String(handle.readUInt32LE(0));
      attachToDesktop(hwnd);
    }, 700);
  });
}

app.whenReady().then(() => {
  fs.mkdirSync(wallpaperDir(), { recursive: true });
  createDashboard();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createDashboard();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("library:list", () => readLibrary());

ipcMain.handle("library:import", async () => {
  const result = await dialog.showOpenDialog(dashboard, {
    title: "Import wallpapers",
    properties: ["openFile", "multiSelections"],
    filters: [
      { name: "Wallpaper media", extensions: ["mp4", "webm", "mov", "m4v", "gif", "png", "jpg", "jpeg", "webp"] }
    ]
  });
  if (result.canceled || result.filePaths.length === 0) return readLibrary();

  const items = readLibrary();
  for (const source of result.filePaths) {
    const ext = path.extname(source).toLowerCase();
    const kind = [".mp4", ".webm", ".mov", ".m4v"].includes(ext) ? "video" : "image";
    const safeName = `${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`;
    const destination = path.join(wallpaperDir(), safeName);
    fs.copyFileSync(source, destination);
    items.unshift({
      id: safeName,
      name: path.basename(source, ext),
      path: destination,
      kind
    });
  }
  writeLibrary(items);
  return items;
});

ipcMain.handle("wallpaper:apply", (_event, id) => {
  const item = readLibrary().find(entry => entry.id === id);
  if (!item || !fs.existsSync(item.path)) throw new Error("Wallpaper file was not found.");
  applyWallpaper(item);
  return true;
});

ipcMain.handle("wallpaper:stop", () => {
  if (wallpaperWindow && !wallpaperWindow.isDestroyed()) wallpaperWindow.close();
  wallpaperWindow = null;
  return true;
});
