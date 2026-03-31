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
    width: 960, height: 640, frame: false, show: false, resizable: true,
    minWidth: 720, minHeight: 480,
    backgroundColor: '#2E3440',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5188');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../renderer/index.html'));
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

function createTrayIcon(): Electron.NativeImage {
  // Generate a 16x16 BMP icon (clipboard with green border)
  const w = 16, h = 16;
  const pixels = Buffer.alloc(w * h * 4); // BGRA

  // Green: #5E81AC (nord-frost2) -> B=172, G=129, R=94, A=255
  // Dark bg: #2E3440 -> B=64, G=52, R=46
  const outline = [172, 129, 94, 255]; // BGRA
  const fill = [64, 52, 46, 255];

  function setPixel(x: number, y: number, color: number[]) {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const offset = (y * w + x) * 4;
    pixels[offset] = color[0]; pixels[offset + 1] = color[1];
    pixels[offset + 2] = color[2]; pixels[offset + 3] = color[3];
  }

  // Draw clipboard shape: rectangle border 3,3 to 12,12 + clip on top
  for (let x = 3; x <= 12; x++) { setPixel(x, 2, outline); setPixel(x, 13, outline); }
  for (let y = 3; y <= 12; y++) { setPixel(3, y, outline); setPixel(12, y, outline); }
  // Fill interior
  for (let x = 4; x <= 11; x++) for (let y = 3; y <= 12; y++) setPixel(x, y, fill);
  // Redraw border on top of fill
  for (let x = 3; x <= 12; x++) { setPixel(x, 2, outline); setPixel(x, 13, outline); }
  for (let y = 3; y <= 12; y++) { setPixel(3, y, outline); setPixel(12, y, outline); }
  // Clip on top: horizontal bar
  for (let x = 5; x <= 10; x++) { setPixel(x, 0, outline); setPixel(x, 1, outline); }
  setPixel(4, 1, outline); setPixel(11, 1, outline);

  // Text lines inside (light color)
  const light = [236, 239, 244, 255];
  for (let x = 5; x <= 10; x++) setPixel(x, 5, light);   // line 1
  for (let x = 5; x <= 9; x++) setPixel(x, 7, light);    // line 2
  for (let x = 5; x <= 10; x++) setPixel(x, 9, light);   // line 3
  for (let x = 5; x <= 7; x++) setPixel(x, 11, light);   // line 4

  return nativeImage.createFromBuffer(pixels, { width: w, height: h });
}

function createTray() {
  const icon = createTrayIcon();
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
