import { app, BrowserWindow, Tray, Menu, globalShortcut, nativeImage } from 'electron';
import path from 'path';
import { createDatabase } from './database';
import { ClipboardMonitor } from './clipboard-monitor';
import { registerIpcHandlers } from './ipc-handlers';
import { initOcr } from './ocr';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

const dbPath = path.join(app.getPath('userData'), 'superclip.db');
const db = createDatabase(dbPath);
const monitor = new ClipboardMonitor();

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900, height: 600, frame: false, show: false, resizable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }
  mainWindow.on('close', (e) => { e.preventDefault(); mainWindow?.hide(); });
}

function toggleWindow() {
  if (!mainWindow) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function createTray() {
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.setToolTip('SuperClip');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show', click: () => toggleWindow() },
    { type: 'separator' },
    { label: 'Quit', click: () => { mainWindow?.destroy(); app.quit(); } },
  ]));
  tray.on('click', () => toggleWindow());
}

app.whenReady().then(async () => {
  createWindow();
  createTray();
  registerIpcHandlers(db, monitor, () => mainWindow);
  monitor.start(500);
  await initOcr();
  globalShortcut.register('Ctrl+Shift+V', toggleWindow);
  mainWindow?.show();
});

app.on('will-quit', () => {
  monitor.stop();
  globalShortcut.unregisterAll();
  db.close();
});

app.on('window-all-closed', () => {});
