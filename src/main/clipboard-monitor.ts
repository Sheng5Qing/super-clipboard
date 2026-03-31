import { clipboard, nativeImage } from 'electron';
import { EventEmitter } from 'events';
import fs from 'fs';
import path from 'path';
import { app } from 'electron';

export interface ClipboardChange {
  type: 'text' | 'image';
  text?: string;
  imagePath?: string;
}

export class ClipboardMonitor extends EventEmitter {
  private interval: ReturnType<typeof setInterval> | null = null;
  private lastText = '';
  private lastImageHash = '';
  private imageDir: string;
  private skipUntil = 0;
  private resuming = false;

  /** Ignore clipboard changes for the next N ms (used when app itself copies) */
  pause(ms = 1500): void {
    this.skipUntil = Date.now() + ms;
    this.resuming = true;
  }

  constructor() {
    super();
    this.imageDir = path.join(app.getPath('userData'), 'images');
    if (!fs.existsSync(this.imageDir)) {
      fs.mkdirSync(this.imageDir, { recursive: true });
    }
  }

  start(pollMs = 500): void {
    if (this.interval) return;
    this.lastText = clipboard.readText() ?? '';
    const img = clipboard.readImage();
    if (!img.isEmpty()) {
      this.lastImageHash = img.toDataURL().slice(0, 200);
    }
    this.interval = setInterval(() => this.poll(), pollMs);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  private poll(): void {
    if (Date.now() < this.skipUntil) return;

    // First poll after pause: sync state without emitting
    if (this.resuming) {
      this.resuming = false;
      this.lastText = clipboard.readText() ?? '';
      const img = clipboard.readImage();
      this.lastImageHash = img.isEmpty() ? '' : img.toDataURL().slice(0, 200);
      return;
    }

    try {
      const img = clipboard.readImage();
      if (!img.isEmpty()) {
        const hash = img.toDataURL().slice(0, 200);
        if (hash !== this.lastImageHash) {
          this.lastImageHash = hash;
          const filename = `${Date.now()}.png`;
          const imagePath = path.join(this.imageDir, filename);
          fs.writeFileSync(imagePath, img.toPNG());
          this.emit('change', { type: 'image', imagePath } as ClipboardChange);
          return;
        }
      }

      const text = clipboard.readText();
      if (text && text !== this.lastText) {
        this.lastText = text;
        this.lastImageHash = '';
        this.emit('change', { type: 'text', text } as ClipboardChange);
      }
    } catch (err) {
      console.error('Clipboard poll error:', err);
    }
  }
}
