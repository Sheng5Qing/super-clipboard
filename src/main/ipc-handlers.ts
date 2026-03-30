import { ipcMain, BrowserWindow } from 'electron';
import type Database from 'better-sqlite3';
import { getClips, searchClips, deleteClip, togglePin, insertClip, updateClipOcr, getCategoryCounts } from './database';
import { classify } from './classifier';
import { extractKeywords } from './segmenter';
import { ClipboardMonitor, ClipboardChange } from './clipboard-monitor';
import { runOcr } from './ocr';
import type { Clip } from '../shared/types';

export function registerIpcHandlers(db: Database.Database, monitor: ClipboardMonitor, getWindow: () => BrowserWindow | null): void {
  ipcMain.handle('clips:list', (_e, category?: string) => getClips(db, category));
  ipcMain.handle('clips:search', (_e, query: string) => searchClips(db, query));
  ipcMain.handle('clips:delete', (_e, id: number) => { deleteClip(db, id); });
  ipcMain.handle('clips:togglePin', (_e, id: number) => togglePin(db, id));
  ipcMain.handle('clips:counts', () => getCategoryCounts(db));

  monitor.on('change', (change: ClipboardChange) => {
    let clip: Clip;

    if (change.type === 'image' && change.imagePath) {
      clip = insertClip(db, {
        content: '',
        raw_type: 'image/png',
        category: 'image',
        sub_type: 'png',
        image_path: change.imagePath,
        ocr_text: null,
        keywords: [],
        source_app: null,
      });

      // Async OCR — non-blocking
      runOcr(change.imagePath).then((ocrText) => {
        if (ocrText) {
          const keywords = extractKeywords(ocrText);
          const updated = updateClipOcr(db, clip.id, ocrText, keywords);
          const w = getWindow();
          if (w && !w.isDestroyed()) {
            w.webContents.send('clips:updated', updated);
          }
        }
      });
    } else if (change.type === 'text' && change.text) {
      const result = classify(change.text);
      const keywords = extractKeywords(change.text);
      clip = insertClip(db, {
        content: change.text,
        raw_type: 'text/plain',
        category: result.category,
        sub_type: result.sub_type,
        image_path: null,
        ocr_text: null,
        keywords,
        source_app: null,
      });
    } else {
      return;
    }

    const win = getWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send('clips:new', clip);
    }
  });
}
