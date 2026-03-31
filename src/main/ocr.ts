import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';

let initialized = false;
let pythonPath = 'python';
let scriptPath = '';

export async function initOcr(): Promise<void> {
  scriptPath = path.join(__dirname, '../../scripts/ocr.py');
  if (!fs.existsSync(scriptPath)) {
    scriptPath = path.join(__dirname, '../../../scripts/ocr.py');
  }

  // Find python: prefer venv, then system python
  const candidates = [
    path.join(__dirname, '../../venv/Scripts/python.exe'),
    path.join(__dirname, '../../../venv/Scripts/python.exe'),
    'python',
  ];
  for (const c of candidates) {
    try {
      if (c === 'python' || fs.existsSync(c)) {
        // Verify it can import winrt
        const ok = await new Promise<boolean>((resolve) => {
          execFile(c, ['-c', 'import winrt.windows.media.ocr'], { timeout: 5000 }, (err) => {
            resolve(!err);
          });
        });
        if (ok) { pythonPath = c; break; }
      }
    } catch { /* skip */ }
  }

  initialized = true;
  console.log('OCR initialized, python:', pythonPath, 'script:', scriptPath);
}

export async function runOcr(imagePath: string): Promise<string> {
  if (!initialized) {
    console.warn('OCR not initialized');
    return '';
  }
  if (!fs.existsSync(imagePath)) return '';

  return new Promise((resolve) => {
    execFile(pythonPath, [scriptPath, imagePath], { timeout: 15000 }, (err, stdout) => {
      if (err) {
        console.error('OCR failed:', err.message);
        resolve('');
      } else {
        resolve(stdout.trim());
      }
    });
  });
}
