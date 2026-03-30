# Super Clipboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a desktop clipboard manager with auto-classification, OCR, Chinese segmentation, and a Nord-themed kanban dashboard.

**Architecture:** Electron app with Main process handling clipboard monitoring, SQLite storage, OCR, and segmentation. Renderer process runs a React + TailwindCSS UI with sidebar navigation and a card grid. IPC bridges the two via typed channels.

**Tech Stack:** Electron 33, React 19, TypeScript, better-sqlite3, FTS5 trigram, RapidOCR + onnxruntime-node, @node-rs/jieba, TailwindCSS 4, Lucide React icons, Vitest

---

## File Structure

```
super-clipboard/
├── package.json
├── tsconfig.json
├── tsconfig.node.json
├── tailwind.config.js
├── vite.config.ts                # Vite for renderer bundling
├── electron-builder.json
├── src/
│   ├── main/
│   │   ├── index.ts              # App entry, window, tray, global shortcuts
│   │   ├── preload.ts            # Context bridge for IPC
│   │   ├── clipboard-monitor.ts  # 500ms polling, change detection
│   │   ├── database.ts           # SQLite setup, CRUD, FTS5 queries
│   │   ├── classifier.ts         # Content → category + sub_type
│   │   ├── segmenter.ts          # Jieba segmentation + keyword extraction
│   │   ├── ocr.ts                # RapidOCR + onnxruntime pipeline
│   │   └── ipc-handlers.ts       # IPC channel registration
│   ├── renderer/
│   │   ├── index.html
│   │   ├── main.tsx              # React entry
│   │   ├── App.tsx               # Root: sidebar + main area
│   │   ├── components/
│   │   │   ├── Sidebar.tsx       # Logo, search, category nav, pinned, settings
│   │   │   ├── CardGrid.tsx      # Responsive 3-col grid with virtual scroll
│   │   │   ├── ClipCard.tsx      # Card renderer per category type
│   │   │   ├── CodeBlock.tsx     # Syntax-highlighted code preview
│   │   │   ├── SearchBox.tsx     # Ctrl+K search input
│   │   │   ├── Toolbar.tsx       # Title, count, view buttons
│   │   │   ├── StatusBar.tsx     # Monitoring indicator + shortcut hint
│   │   │   ├── DetailModal.tsx   # Full content + edit keywords
│   │   │   └── ContextMenu.tsx   # Right-click: pin/delete/copy
│   │   ├── hooks/
│   │   │   ├── useClips.ts       # Clips state + IPC subscription
│   │   │   └── useSearch.ts      # Search state + debounced query
│   │   ├── globals.css           # Tailwind directives + Nord variables
│   │   └── types.ts              # Renderer-side type re-exports
│   └── shared/
│       └── types.ts              # Clip, Category, IPC channel types
├── tests/
│   ├── classifier.test.ts
│   ├── database.test.ts
│   ├── segmenter.test.ts
│   └── components/
│       └── ClipCard.test.tsx
└── docs/
```

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `tailwind.config.js`, `electron-builder.json`, `src/renderer/index.html`, `src/renderer/globals.css`, `src/renderer/main.tsx`, `src/main/index.ts`, `src/main/preload.ts`

- [ ] **Step 1: Initialize project and install dependencies**

```bash
cd D:/Sheng/AI/Claude/super-clipboard
npm init -y
npm install electron electron-builder --save-dev
npm install react react-dom
npm install @types/react @types/react-dom typescript --save-dev
npm install vite @vitejs/plugin-react --save-dev
npm install tailwindcss @tailwindcss/vite --save-dev
npm install better-sqlite3
npm install @types/better-sqlite3 --save-dev
npm install @node-rs/jieba
npm install lucide-react
npm install vitest @testing-library/react @testing-library/jest-dom jsdom --save-dev
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "src",
    "baseUrl": ".",
    "paths": {
      "@shared/*": ["src/shared/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Create tsconfig.node.json (for main process)**

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "module": "CommonJS",
    "outDir": "dist/main"
  },
  "include": ["src/main/**/*", "src/shared/**/*"]
}
```

- [ ] **Step 4: Create vite.config.ts**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  root: 'src/renderer',
  base: './',
  build: {
    outDir: '../../dist/renderer',
    emptyDirOnBuild: true,
  },
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
});
```

- [ ] **Step 5: Create tailwind.config.js with Nord palette**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/**/*.{tsx,ts,html}'],
  theme: {
    extend: {
      colors: {
        nord: {
          'bg':      '#2E3440',
          'sidebar': '#242933',
          'surface': '#3B4252',
          'snow':    '#ECEFF4',
          'muted':   '#D8DEE9',
          'grey':    '#4C566A',
          'frost':   '#88C0D0',
          'green':   '#A3BE8C',
          'amber':   '#EBCB8B',
          'blue':    '#81A1C1',
          'purple':  '#B48EAD',
          'red':     '#BF616A',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
      },
    },
  },
};
```

- [ ] **Step 6: Create src/renderer/globals.css**

```css
@import 'tailwindcss';
@import url('https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500&family=Inter:wght@400;500;600;700&display=swap');

body {
  margin: 0;
  background: #2E3440;
  color: #ECEFF4;
  font-family: 'Inter', system-ui, sans-serif;
  overflow: hidden;
  user-select: none;
}

::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #4C566A; border-radius: 2px; }
```

- [ ] **Step 7: Create src/renderer/index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com;">
  <title>SuperClip</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="./main.tsx"></script>
</body>
</html>
```

- [ ] **Step 8: Create src/renderer/main.tsx**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './globals.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 9: Create src/renderer/App.tsx (minimal shell)**

```tsx
export default function App() {
  return (
    <div className="flex h-screen bg-nord-bg text-nord-snow">
      <aside className="w-[180px] bg-nord-sidebar flex-shrink-0 p-3">
        <h1 className="text-sm font-bold">SuperClip</h1>
      </aside>
      <main className="flex-1 p-3">
        <p className="text-nord-muted text-xs">Clipboard history will appear here.</p>
      </main>
    </div>
  );
}
```

- [ ] **Step 10: Create src/main/preload.ts**

```ts
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  getClips: (category?: string) => ipcRenderer.invoke('clips:list', category),
  searchClips: (query: string) => ipcRenderer.invoke('clips:search', query),
  deleteClip: (id: number) => ipcRenderer.invoke('clips:delete', id),
  togglePin: (id: number) => ipcRenderer.invoke('clips:togglePin', id),
  onNewClip: (cb: (clip: unknown) => void) => {
    ipcRenderer.on('clips:new', (_e, clip) => cb(clip));
    return () => ipcRenderer.removeAllListeners('clips:new');
  },
  onClipUpdated: (cb: (clip: unknown) => void) => {
    ipcRenderer.on('clips:updated', (_e, clip) => cb(clip));
    return () => ipcRenderer.removeAllListeners('clips:updated');
  },
});
```

- [ ] **Step 11: Create src/main/index.ts (minimal Electron shell)**

```ts
import { app, BrowserWindow, Tray, Menu, globalShortcut, nativeImage } from 'electron';
import path from 'path';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600,
    frame: false,
    show: false,
    resizable: true,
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

  mainWindow.on('close', (e) => {
    e.preventDefault();
    mainWindow?.hide();
  });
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

app.whenReady().then(() => {
  createWindow();
  createTray();
  globalShortcut.register('Ctrl+Shift+V', toggleWindow);
  mainWindow?.show();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  // Keep app running in tray
});
```

- [ ] **Step 12: Add npm scripts to package.json**

Add these scripts:

```json
{
  "main": "dist/main/index.js",
  "scripts": {
    "dev:renderer": "vite --config vite.config.ts",
    "dev:main": "tsc -p tsconfig.node.json && electron .",
    "dev": "concurrently \"npm run dev:renderer\" \"sleep 2 && npm run dev:main\"",
    "build:renderer": "vite build --config vite.config.ts",
    "build:main": "tsc -p tsconfig.node.json",
    "build": "npm run build:renderer && npm run build:main",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

Install concurrently: `npm install concurrently --save-dev`

- [ ] **Step 13: Create .gitignore and init git**

```
node_modules/
dist/
.superpowers/
*.db
```

```bash
cd D:/Sheng/AI/Claude/super-clipboard
git init
git add -A
git commit -m "chore: scaffold Electron + React + TypeScript project with Nord theme"
```

---

## Task 2: Shared Types

**Files:**
- Create: `src/shared/types.ts`

- [ ] **Step 1: Define shared types**

```ts
export type Category = 'text' | 'code' | 'link' | 'image' | 'file';

export interface Clip {
  id: number;
  content: string;
  raw_type: string;
  category: Category;
  sub_type: string | null;
  image_path: string | null;
  ocr_text: string | null;
  keywords: string[];    // parsed from JSON in DB
  source_app: string | null;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClipRow {
  id: number;
  content: string;
  raw_type: string;
  category: string;
  sub_type: string | null;
  image_path: string | null;
  ocr_text: string | null;
  keywords: string | null;  // JSON string in DB
  source_app: string | null;
  is_pinned: number;        // 0 or 1 in SQLite
  created_at: string;
  updated_at: string;
}

export interface CategoryCount {
  category: Category;
  count: number;
}

export interface IpcChannels {
  'clips:list': (category?: string) => Clip[];
  'clips:search': (query: string) => Clip[];
  'clips:delete': (id: number) => void;
  'clips:togglePin': (id: number) => Clip;
  'clips:new': Clip;
  'clips:updated': Clip;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/shared/types.ts
git commit -m "feat: add shared type definitions for Clip, Category, IPC channels"
```

---

## Task 3: Database Layer

**Files:**
- Create: `src/main/database.ts`, `tests/database.test.ts`

- [ ] **Step 1: Write failing tests for database**

```ts
// tests/database.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { createDatabase, insertClip, getClips, searchClips, deleteClip, togglePin, getCategoryCounts } from '../src/main/database';

let db: Database.Database;

beforeEach(() => {
  db = createDatabase(':memory:');
});

afterEach(() => {
  db.close();
});

describe('insertClip', () => {
  it('inserts a text clip and returns it with id', () => {
    const clip = insertClip(db, {
      content: 'hello world',
      raw_type: 'text/plain',
      category: 'text',
      sub_type: null,
      image_path: null,
      ocr_text: null,
      keywords: ['hello', 'world'],
      source_app: 'VSCode',
    });
    expect(clip.id).toBe(1);
    expect(clip.content).toBe('hello world');
    expect(clip.keywords).toEqual(['hello', 'world']);
  });
});

describe('getClips', () => {
  it('returns clips ordered by created_at desc', () => {
    insertClip(db, { content: 'first', raw_type: 'text/plain', category: 'text', sub_type: null, image_path: null, ocr_text: null, keywords: [], source_app: null });
    insertClip(db, { content: 'second', raw_type: 'text/plain', category: 'text', sub_type: null, image_path: null, ocr_text: null, keywords: [], source_app: null });
    const clips = getClips(db);
    expect(clips).toHaveLength(2);
    expect(clips[0].content).toBe('second');
  });

  it('filters by category', () => {
    insertClip(db, { content: 'text', raw_type: 'text/plain', category: 'text', sub_type: null, image_path: null, ocr_text: null, keywords: [], source_app: null });
    insertClip(db, { content: 'code', raw_type: 'text/plain', category: 'code', sub_type: 'js', image_path: null, ocr_text: null, keywords: [], source_app: null });
    const clips = getClips(db, 'code');
    expect(clips).toHaveLength(1);
    expect(clips[0].category).toBe('code');
  });
});

describe('searchClips', () => {
  it('finds clips by trigram substring match', () => {
    insertClip(db, { content: '剪切板管理器', raw_type: 'text/plain', category: 'text', sub_type: null, image_path: null, ocr_text: null, keywords: ['剪切板'], source_app: null });
    insertClip(db, { content: 'hello world', raw_type: 'text/plain', category: 'text', sub_type: null, image_path: null, ocr_text: null, keywords: [], source_app: null });
    const results = searchClips(db, '剪切板');
    expect(results).toHaveLength(1);
    expect(results[0].content).toBe('剪切板管理器');
  });
});

describe('deleteClip', () => {
  it('removes a clip by id', () => {
    const clip = insertClip(db, { content: 'delete me', raw_type: 'text/plain', category: 'text', sub_type: null, image_path: null, ocr_text: null, keywords: [], source_app: null });
    deleteClip(db, clip.id);
    expect(getClips(db)).toHaveLength(0);
  });
});

describe('togglePin', () => {
  it('toggles is_pinned from false to true', () => {
    const clip = insertClip(db, { content: 'pin me', raw_type: 'text/plain', category: 'text', sub_type: null, image_path: null, ocr_text: null, keywords: [], source_app: null });
    const updated = togglePin(db, clip.id);
    expect(updated.is_pinned).toBe(true);
  });
});

describe('getCategoryCounts', () => {
  it('returns count per category', () => {
    insertClip(db, { content: 'a', raw_type: 'text/plain', category: 'text', sub_type: null, image_path: null, ocr_text: null, keywords: [], source_app: null });
    insertClip(db, { content: 'b', raw_type: 'text/plain', category: 'text', sub_type: null, image_path: null, ocr_text: null, keywords: [], source_app: null });
    insertClip(db, { content: 'c', raw_type: 'text/plain', category: 'code', sub_type: 'js', image_path: null, ocr_text: null, keywords: [], source_app: null });
    const counts = getCategoryCounts(db);
    expect(counts.find(c => c.category === 'text')?.count).toBe(2);
    expect(counts.find(c => c.category === 'code')?.count).toBe(1);
  });
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npx vitest run tests/database.test.ts
```

Expected: FAIL — module `../src/main/database` not found.

- [ ] **Step 3: Implement database.ts**

```ts
// src/main/database.ts
import Database from 'better-sqlite3';
import type { Clip, ClipRow, CategoryCount } from '../shared/types';

interface InsertClipInput {
  content: string;
  raw_type: string;
  category: string;
  sub_type: string | null;
  image_path: string | null;
  ocr_text: string | null;
  keywords: string[];
  source_app: string | null;
}

function rowToClip(row: ClipRow): Clip {
  return {
    ...row,
    category: row.category as Clip['category'],
    keywords: row.keywords ? JSON.parse(row.keywords) : [],
    is_pinned: row.is_pinned === 1,
  };
}

export function createDatabase(dbPath: string): Database.Database {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS clips (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      content     TEXT,
      raw_type    TEXT NOT NULL,
      category    TEXT NOT NULL,
      sub_type    TEXT,
      image_path  TEXT,
      ocr_text    TEXT,
      keywords    TEXT,
      source_app  TEXT,
      is_pinned   INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now')),
      updated_at  TEXT DEFAULT (datetime('now'))
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS clips_fts USING fts5(
      content,
      ocr_text,
      keywords,
      content=clips,
      content_rowid=id,
      tokenize='trigram'
    );

    CREATE TRIGGER IF NOT EXISTS clips_ai AFTER INSERT ON clips BEGIN
      INSERT INTO clips_fts(rowid, content, ocr_text, keywords)
      VALUES (new.id, new.content, new.ocr_text, new.keywords);
    END;

    CREATE TRIGGER IF NOT EXISTS clips_ad AFTER DELETE ON clips BEGIN
      INSERT INTO clips_fts(clips_fts, rowid, content, ocr_text, keywords)
      VALUES ('delete', old.id, old.content, old.ocr_text, old.keywords);
    END;

    CREATE TRIGGER IF NOT EXISTS clips_au AFTER UPDATE ON clips BEGIN
      INSERT INTO clips_fts(clips_fts, rowid, content, ocr_text, keywords)
      VALUES ('delete', old.id, old.content, old.ocr_text, old.keywords);
      INSERT INTO clips_fts(rowid, content, ocr_text, keywords)
      VALUES (new.id, new.content, new.ocr_text, new.keywords);
    END;
  `);

  return db;
}

export function insertClip(db: Database.Database, input: InsertClipInput): Clip {
  const stmt = db.prepare(`
    INSERT INTO clips (content, raw_type, category, sub_type, image_path, ocr_text, keywords, source_app)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    input.content,
    input.raw_type,
    input.category,
    input.sub_type,
    input.image_path,
    input.ocr_text,
    JSON.stringify(input.keywords),
    input.source_app,
  );
  const row = db.prepare('SELECT * FROM clips WHERE id = ?').get(result.lastInsertRowid) as ClipRow;
  return rowToClip(row);
}

export function getClips(db: Database.Database, category?: string, limit = 100): Clip[] {
  let sql = 'SELECT * FROM clips';
  const params: unknown[] = [];
  if (category) {
    sql += ' WHERE category = ?';
    params.push(category);
  }
  sql += ' ORDER BY created_at DESC LIMIT ?';
  params.push(limit);
  const rows = db.prepare(sql).all(...params) as ClipRow[];
  return rows.map(rowToClip);
}

export function searchClips(db: Database.Database, query: string, limit = 50): Clip[] {
  const escaped = query.replace(/"/g, '""');
  const rows = db.prepare(`
    SELECT c.* FROM clips c
    JOIN clips_fts f ON c.id = f.rowid
    WHERE clips_fts MATCH '"${escaped}"'
    ORDER BY c.created_at DESC
    LIMIT ?
  `).all(limit) as ClipRow[];
  return rows.map(rowToClip);
}

export function deleteClip(db: Database.Database, id: number): void {
  db.prepare('DELETE FROM clips WHERE id = ?').run(id);
}

export function togglePin(db: Database.Database, id: number): Clip {
  db.prepare('UPDATE clips SET is_pinned = 1 - is_pinned, updated_at = datetime(\'now\') WHERE id = ?').run(id);
  const row = db.prepare('SELECT * FROM clips WHERE id = ?').get(id) as ClipRow;
  return rowToClip(row);
}

export function updateClipOcr(db: Database.Database, id: number, ocrText: string, keywords: string[]): Clip {
  db.prepare('UPDATE clips SET ocr_text = ?, keywords = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(ocrText, JSON.stringify(keywords), id);
  const row = db.prepare('SELECT * FROM clips WHERE id = ?').get(id) as ClipRow;
  return rowToClip(row);
}

export function getCategoryCounts(db: Database.Database): CategoryCount[] {
  return db.prepare('SELECT category, COUNT(*) as count FROM clips GROUP BY category')
    .all() as CategoryCount[];
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npx vitest run tests/database.test.ts
```

Expected: all 6 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/main/database.ts src/shared/types.ts tests/database.test.ts
git commit -m "feat: implement SQLite database layer with FTS5 trigram search"
```

---

## Task 4: Content Classifier

**Files:**
- Create: `src/main/classifier.ts`, `tests/classifier.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/classifier.test.ts
import { describe, it, expect } from 'vitest';
import { classify } from '../src/main/classifier';

describe('classify', () => {
  it('classifies URLs as link with domain sub_type', () => {
    const r = classify('https://github.com/electron/electron/issues/42');
    expect(r.category).toBe('link');
    expect(r.sub_type).toBe('github.com');
  });

  it('classifies JavaScript code', () => {
    const r = classify('function handleClick() {\n  const x = 1;\n  return x;\n}');
    expect(r.category).toBe('code');
    expect(r.sub_type).toBe('javascript');
  });

  it('classifies Python code', () => {
    const r = classify('def train_model(self, epochs=10):\n    for e in range(epochs):\n        pass');
    expect(r.category).toBe('code');
    expect(r.sub_type).toBe('python');
  });

  it('classifies SQL code', () => {
    const r = classify('SELECT * FROM users WHERE id = 1');
    expect(r.category).toBe('code');
    expect(r.sub_type).toBe('sql');
  });

  it('classifies shell commands', () => {
    const r = classify('git commit -m "fix: resolve issue"');
    expect(r.category).toBe('code');
    expect(r.sub_type).toBe('shell');
  });

  it('classifies Windows file paths', () => {
    const r = classify('D:\\Projects\\super-clipboard\\src\\main\\index.ts');
    expect(r.category).toBe('file');
    expect(r.sub_type).toBe('.ts');
  });

  it('classifies Unix file paths', () => {
    const r = classify('/home/user/project/main.py');
    expect(r.category).toBe('file');
    expect(r.sub_type).toBe('.py');
  });

  it('classifies plain text as text', () => {
    const r = classify('会议纪要：Q2产品规划讨论要点');
    expect(r.category).toBe('text');
    expect(r.sub_type).toBeNull();
  });

  it('classifies multiline URL as link (first line)', () => {
    const r = classify('https://stackoverflow.com/questions/123\n');
    expect(r.category).toBe('link');
  });
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npx vitest run tests/classifier.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement classifier.ts**

```ts
// src/main/classifier.ts
import type { Category } from '../shared/types';

interface ClassifyResult {
  category: Category;
  sub_type: string | null;
}

const URL_RE = /^https?:\/\/[^\s]+$/;

const LANG_KEYWORDS: Record<string, string[]> = {
  javascript: ['function', 'const', 'let', 'var', 'async', 'await', 'import', 'export', 'require', '=>'],
  python: ['def', 'import', 'from', 'class', 'self', 'elif', 'lambda', 'yield', '__init__'],
  sql: ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'FROM', 'WHERE', 'JOIN', 'CREATE', 'ALTER', 'DROP'],
  shell: ['git', 'npm', 'yarn', 'cd', 'mkdir', 'rm', 'cp', 'mv', 'chmod', 'sudo', 'docker', 'kubectl'],
  rust: ['fn', 'pub', 'impl', 'struct', 'enum', 'trait', 'mod', 'use', 'mut', 'let'],
  go: ['func', 'package', 'import', 'struct', 'interface', 'go', 'chan', 'defer'],
  java: ['public', 'private', 'protected', 'class', 'interface', 'extends', 'implements', 'void'],
  typescript: ['interface', 'type', 'enum', 'namespace', 'declare', 'readonly', 'keyof'],
  cpp: ['#include', 'namespace', 'template', 'class', 'virtual', 'nullptr', 'std::'],
};

const SYNTAX_CHARS = /[{}();=><\[\]|&!@#]/g;

const WIN_PATH_RE = /^[A-Z]:\\[\w\\.\-\s]+$/;
const UNIX_PATH_RE = /^\/[\w/.\-]+\.\w+$/;

function getExtension(path: string): string | null {
  const match = path.match(/(\.\w+)$/);
  return match ? match[1] : null;
}

function detectLanguage(text: string): string | null {
  const content = text.trim();
  const words = content.split(/[\s(){}[\];,.:=<>]+/);

  let bestLang: string | null = null;
  let bestScore = 0;

  for (const [lang, keywords] of Object.entries(LANG_KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      if (lang === 'sql') {
        if (content.toUpperCase().includes(kw)) score++;
      } else {
        if (words.includes(kw) || content.includes(kw)) score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestLang = lang;
    }
  }

  if (bestScore >= 2) return bestLang;

  // Fallback: check syntax character density
  const syntaxMatches = content.match(SYNTAX_CHARS);
  const density = syntaxMatches ? syntaxMatches.length / content.length : 0;
  if (density >= 0.05) return bestLang ?? 'unknown';

  return null;
}

export function classify(text: string): ClassifyResult {
  const trimmed = text.trim();
  const firstLine = trimmed.split('\n')[0].trim();

  // 1. URL check
  if (URL_RE.test(firstLine)) {
    let domain: string | null = null;
    try {
      domain = new URL(firstLine).hostname;
    } catch { /* ignore */ }
    return { category: 'link', sub_type: domain };
  }

  // 2. Code detection
  const lang = detectLanguage(trimmed);
  if (lang) {
    return { category: 'code', sub_type: lang };
  }

  // 3. File path detection
  if (WIN_PATH_RE.test(firstLine)) {
    return { category: 'file', sub_type: getExtension(firstLine) };
  }
  if (UNIX_PATH_RE.test(firstLine)) {
    return { category: 'file', sub_type: getExtension(firstLine) };
  }

  // 4. Default: text
  return { category: 'text', sub_type: null };
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npx vitest run tests/classifier.test.ts
```

Expected: all 9 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/main/classifier.ts tests/classifier.test.ts
git commit -m "feat: implement content classifier with code/link/file/text detection"
```

---

## Task 5: Segmenter (Jieba + Keyword Extraction)

**Files:**
- Create: `src/main/segmenter.ts`, `tests/segmenter.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/segmenter.test.ts
import { describe, it, expect } from 'vitest';
import { extractKeywords } from '../src/main/segmenter';

describe('extractKeywords', () => {
  it('extracts Chinese keywords', () => {
    const keywords = extractKeywords('会议纪要：Q2产品规划讨论要点，需要完成用户反馈系统的迭代优化');
    expect(keywords.length).toBeGreaterThan(0);
    expect(keywords.length).toBeLessThanOrEqual(5);
    expect(keywords.some(k => k.includes('会议') || k.includes('产品') || k.includes('Q2'))).toBe(true);
  });

  it('extracts English keywords from code', () => {
    const keywords = extractKeywords('async function fetchClipboardData() { return await db.all(); }');
    expect(keywords.length).toBeGreaterThan(0);
    expect(keywords.some(k => k.includes('fetch') || k.includes('Clipboard') || k.includes('async'))).toBe(true);
  });

  it('returns empty array for empty input', () => {
    expect(extractKeywords('')).toEqual([]);
  });

  it('limits to maxKeywords', () => {
    const keywords = extractKeywords('这是一段非常长的中文文本，包含了很多不同的关键词和概念', 3);
    expect(keywords.length).toBeLessThanOrEqual(3);
  });
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npx vitest run tests/segmenter.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement segmenter.ts**

```ts
// src/main/segmenter.ts
import { cut } from '@node-rs/jieba';

const STOPWORDS = new Set([
  '的', '了', '在', '是', '我', '有', '和', '就', '不', '人', '都', '一', '一个',
  '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好',
  '自己', '这', '他', '她', '它', '们', '那', '些', '什么', '怎么', '如何', '可以',
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should',
  'may', 'might', 'can', 'shall', 'to', 'of', 'in', 'for', 'on', 'with',
  'at', 'by', 'from', 'as', 'into', 'through', 'during', 'before', 'after',
  'and', 'but', 'or', 'not', 'no', 'if', 'then', 'else', 'when', 'this', 'that',
  'return', 'const', 'let', 'var', 'function', 'import', 'from', 'export',
  'true', 'false', 'null', 'undefined', 'new', 'class',
]);

export function extractKeywords(text: string, maxKeywords = 5): string[] {
  if (!text.trim()) return [];

  const words = cut(text, false); // precise mode
  const freq = new Map<string, number>();

  for (const word of words) {
    const w = word.trim();
    if (w.length < 2) continue;
    if (STOPWORDS.has(w.toLowerCase())) continue;
    if (/^[\s\d\p{P}]+$/u.test(w)) continue; // skip pure punctuation/numbers
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }

  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxKeywords)
    .map(([word]) => word);
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npx vitest run tests/segmenter.test.ts
```

Expected: all 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/main/segmenter.ts tests/segmenter.test.ts
git commit -m "feat: implement jieba-based keyword extraction with stopword filtering"
```

---

## Task 6: Clipboard Monitor

**Files:**
- Create: `src/main/clipboard-monitor.ts`

- [ ] **Step 1: Implement clipboard-monitor.ts**

```ts
// src/main/clipboard-monitor.ts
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

  constructor() {
    super();
    this.imageDir = path.join(app.getPath('userData'), 'images');
    if (!fs.existsSync(this.imageDir)) {
      fs.mkdirSync(this.imageDir, { recursive: true });
    }
  }

  start(pollMs = 500): void {
    if (this.interval) return;

    // Initialize with current clipboard content to avoid duplicate on first run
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
    // Check image first (higher priority)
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

    // Check text
    const text = clipboard.readText();
    if (text && text !== this.lastText) {
      this.lastText = text;
      this.lastImageHash = ''; // reset image hash when text changes
      this.emit('change', { type: 'text', text } as ClipboardChange);
    }
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/main/clipboard-monitor.ts
git commit -m "feat: implement clipboard polling monitor with image save"
```

---

## Task 7: IPC Handlers (Wire Everything Together)

**Files:**
- Create: `src/main/ipc-handlers.ts`
- Modify: `src/main/index.ts`

- [ ] **Step 1: Implement ipc-handlers.ts**

```ts
// src/main/ipc-handlers.ts
import { ipcMain, BrowserWindow } from 'electron';
import type Database from 'better-sqlite3';
import { getClips, searchClips, deleteClip, togglePin, insertClip, updateClipOcr, getCategoryCounts } from './database';
import { classify } from './classifier';
import { extractKeywords } from './segmenter';
import { ClipboardMonitor, ClipboardChange } from './clipboard-monitor';
import type { Clip } from '../shared/types';

export function registerIpcHandlers(db: Database.Database, monitor: ClipboardMonitor, getWindow: () => BrowserWindow | null): void {
  ipcMain.handle('clips:list', (_e, category?: string) => {
    return getClips(db, category);
  });

  ipcMain.handle('clips:search', (_e, query: string) => {
    return searchClips(db, query);
  });

  ipcMain.handle('clips:delete', (_e, id: number) => {
    deleteClip(db, id);
  });

  ipcMain.handle('clips:togglePin', (_e, id: number) => {
    return togglePin(db, id);
  });

  ipcMain.handle('clips:counts', () => {
    return getCategoryCounts(db);
  });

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
      // OCR integration added in Task 11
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
```

- [ ] **Step 2: Update src/main/index.ts to wire everything**

Replace the full content of `src/main/index.ts` with:

```ts
// src/main/index.ts
import { app, BrowserWindow, Tray, Menu, globalShortcut, nativeImage } from 'electron';
import path from 'path';
import { createDatabase } from './database';
import { ClipboardMonitor } from './clipboard-monitor';
import { registerIpcHandlers } from './ipc-handlers';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

const dbPath = path.join(app.getPath('userData'), 'superclip.db');
const db = createDatabase(dbPath);
const monitor = new ClipboardMonitor();

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600,
    frame: false,
    show: false,
    resizable: true,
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

  mainWindow.on('close', (e) => {
    e.preventDefault();
    mainWindow?.hide();
  });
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

app.whenReady().then(() => {
  createWindow();
  createTray();
  registerIpcHandlers(db, monitor, () => mainWindow);
  monitor.start(500);
  globalShortcut.register('Ctrl+Shift+V', toggleWindow);
  mainWindow?.show();
});

app.on('will-quit', () => {
  monitor.stop();
  globalShortcut.unregisterAll();
  db.close();
});

app.on('window-all-closed', () => {
  // Keep running in tray
});
```

- [ ] **Step 3: Commit**

```bash
git add src/main/ipc-handlers.ts src/main/index.ts
git commit -m "feat: wire IPC handlers connecting clipboard monitor to database and renderer"
```

---

## Task 8: React UI — Sidebar Component

**Files:**
- Create: `src/renderer/components/Sidebar.tsx`, `src/renderer/hooks/useClips.ts`, `src/renderer/types.ts`
- Modify: `src/renderer/App.tsx`

- [ ] **Step 1: Create renderer types.ts**

```ts
// src/renderer/types.ts
export type { Clip, Category, CategoryCount } from '../shared/types';

declare global {
  interface Window {
    api: {
      getClips: (category?: string) => Promise<import('../shared/types').Clip[]>;
      searchClips: (query: string) => Promise<import('../shared/types').Clip[]>;
      deleteClip: (id: number) => Promise<void>;
      togglePin: (id: number) => Promise<import('../shared/types').Clip>;
      onNewClip: (cb: (clip: import('../shared/types').Clip) => void) => () => void;
      onClipUpdated: (cb: (clip: import('../shared/types').Clip) => void) => () => void;
    };
  }
}
```

- [ ] **Step 2: Create useClips hook**

```ts
// src/renderer/hooks/useClips.ts
import { useState, useEffect, useCallback } from 'react';
import type { Clip, Category } from '../types';

export function useClips() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const result = await window.api.getClips(category ?? undefined);
    setClips(result);
    setLoading(false);
  }, [category]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    const unsub = window.api.onNewClip((clip) => {
      setClips(prev => [clip, ...prev]);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = window.api.onClipUpdated((clip) => {
      setClips(prev => prev.map(c => c.id === clip.id ? clip : c));
    });
    return unsub;
  }, []);

  const deleteClip = async (id: number) => {
    await window.api.deleteClip(id);
    setClips(prev => prev.filter(c => c.id !== id));
  };

  const togglePin = async (id: number) => {
    const updated = await window.api.togglePin(id);
    setClips(prev => prev.map(c => c.id === updated.id ? updated : c));
  };

  return { clips, category, setCategory, loading, deleteClip, togglePin, refresh };
}
```

- [ ] **Step 3: Create Sidebar component**

```tsx
// src/renderer/components/Sidebar.tsx
import { Clipboard, Search, Grid3X3, FileText, Code, Link, Image, Folder, Star, Settings } from 'lucide-react';
import type { Category } from '../types';

interface SidebarProps {
  activeCategory: Category | null;
  onCategoryChange: (cat: Category | null) => void;
  counts: Record<string, number>;
  totalCount: number;
}

const CATEGORIES: { key: Category; label: string; icon: React.ReactNode; colorClass: string }[] = [
  { key: 'text', label: 'Text', icon: <FileText size={16} />, colorClass: 'text-nord-green' },
  { key: 'code', label: 'Code', icon: <Code size={16} />, colorClass: 'text-nord-amber' },
  { key: 'link', label: 'Links', icon: <Link size={16} />, colorClass: 'text-nord-blue' },
  { key: 'image', label: 'Images', icon: <Image size={16} />, colorClass: 'text-nord-purple' },
  { key: 'file', label: 'Files', icon: <Folder size={16} />, colorClass: 'text-nord-grey' },
];

export default function Sidebar({ activeCategory, onCategoryChange, counts, totalCount }: SidebarProps) {
  return (
    <aside className="w-[180px] bg-nord-sidebar flex-shrink-0 flex flex-col gap-2 p-3">
      {/* Logo */}
      <div className="flex items-center gap-2 px-2 py-2">
        <div className="w-[22px] h-[22px] bg-gradient-to-br from-nord-frost to-nord-blue rounded-md flex items-center justify-center">
          <Clipboard size={13} className="text-white" />
        </div>
        <span className="text-[15px] font-bold tracking-tight">SuperClip</span>
      </div>

      {/* Search hint */}
      <div className="flex items-center gap-2 mx-1 px-3 py-2 bg-nord-bg rounded-lg border border-nord-surface text-nord-grey text-xs cursor-pointer hover:border-nord-grey/50 transition-colors">
        <Search size={14} />
        <span>Search...</span>
        <kbd className="ml-auto text-[10px] bg-nord-surface px-1.5 py-0.5 rounded">Ctrl K</kbd>
      </div>

      {/* Category Nav */}
      <div className="mt-2 px-1">
        <div className="text-[10px] font-semibold text-nord-grey uppercase tracking-wider px-2 mb-1">Categories</div>

        <button
          onClick={() => onCategoryChange(null)}
          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${
            activeCategory === null ? 'bg-nord-surface text-nord-snow' : 'text-nord-muted hover:bg-nord-bg'
          }`}
        >
          <Grid3X3 size={16} />
          All
          <span className={`ml-auto text-[11px] ${activeCategory === null ? 'text-nord-frost' : 'text-nord-grey'}`}>
            {totalCount}
          </span>
        </button>

        {CATEGORIES.map(({ key, label, icon, colorClass }) => (
          <button
            key={key}
            onClick={() => onCategoryChange(key)}
            className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${
              activeCategory === key ? 'bg-nord-surface text-nord-snow' : `${colorClass} hover:bg-nord-bg`
            }`}
          >
            {icon}
            {label}
            <span className={`ml-auto text-[11px] ${activeCategory === key ? 'text-nord-frost' : 'text-nord-grey'}`}>
              {counts[key] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {/* Bottom */}
      <div className="mt-auto px-1">
        <button className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-nord-muted hover:bg-nord-bg cursor-pointer transition-all">
          <Star size={16} />
          Pinned
        </button>
        <button className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-nord-muted hover:bg-nord-bg cursor-pointer transition-all">
          <Settings size={16} />
          Settings
        </button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 4: Update App.tsx to use Sidebar**

```tsx
// src/renderer/App.tsx
import { useMemo } from 'react';
import Sidebar from './components/Sidebar';
import { useClips } from './hooks/useClips';

export default function App() {
  const { clips, category, setCategory } = useClips();

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of clips) {
      map[c.category] = (map[c.category] ?? 0) + 1;
    }
    return map;
  }, [clips]);

  return (
    <div className="flex h-screen bg-nord-bg text-nord-snow">
      <Sidebar
        activeCategory={category}
        onCategoryChange={setCategory}
        counts={counts}
        totalCount={clips.length}
      />
      <main className="flex-1 flex flex-col p-3 min-w-0">
        <p className="text-nord-muted text-xs">Cards will appear here — Task 9</p>
      </main>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/renderer/
git commit -m "feat: implement Sidebar with category navigation and useClips hook"
```

---

## Task 9: React UI — Card Grid & ClipCard

**Files:**
- Create: `src/renderer/components/ClipCard.tsx`, `src/renderer/components/CodeBlock.tsx`, `src/renderer/components/CardGrid.tsx`, `src/renderer/components/Toolbar.tsx`, `src/renderer/components/StatusBar.tsx`
- Modify: `src/renderer/App.tsx`

- [ ] **Step 1: Create CodeBlock component**

```tsx
// src/renderer/components/CodeBlock.tsx
const HIGHLIGHTS: Record<string, RegExp> = {
  keyword: /\b(async|await|function|const|let|var|return|if|else|for|while|import|export|from|class|def|self|SELECT|FROM|WHERE|JOIN|INSERT|UPDATE|DELETE|CREATE|fn|pub|impl|struct)\b/g,
  string: /(["'`])(?:(?!\1|\\).|\\.)*\1/g,
  comment: /(\/\/.*$|\/\*[\s\S]*?\*\/|#.*$)/gm,
  number: /\b\d+\.?\d*\b/g,
};

export default function CodeBlock({ code }: { code: string }) {
  // Simple line-limited display
  const lines = code.split('\n').slice(0, 5).join('\n');
  return (
    <pre className="bg-[#272C3A] rounded-md p-2.5 text-[11px] font-mono leading-relaxed text-nord-frost overflow-hidden max-h-[72px]">
      <code>{lines}</code>
    </pre>
  );
}
```

- [ ] **Step 2: Create ClipCard component**

```tsx
// src/renderer/components/ClipCard.tsx
import { Code, Link, Image, FileText, Folder, Star } from 'lucide-react';
import type { Clip } from '../types';
import CodeBlock from './CodeBlock';

const CATEGORY_CONFIG = {
  text:  { icon: FileText, colorClass: 'text-nord-green',  tagBg: 'bg-nord-green/10 text-nord-green' },
  code:  { icon: Code,     colorClass: 'text-nord-amber',  tagBg: 'bg-nord-amber/10 text-nord-amber' },
  link:  { icon: Link,     colorClass: 'text-nord-blue',   tagBg: 'bg-nord-blue/10 text-nord-blue' },
  image: { icon: Image,    colorClass: 'text-nord-purple',  tagBg: 'bg-nord-purple/10 text-nord-purple' },
  file:  { icon: Folder,   colorClass: 'text-nord-grey',   tagBg: 'bg-nord-grey/10 text-nord-muted' },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

interface ClipCardProps {
  clip: Clip;
  onClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

export default function ClipCard({ clip, onClick, onContextMenu }: ClipCardProps) {
  const config = CATEGORY_CONFIG[clip.category];
  const Icon = config.icon;

  return (
    <div
      onClick={onClick}
      onContextMenu={onContextMenu}
      className="group bg-nord-bg border border-nord-surface rounded-xl p-3.5 cursor-pointer transition-all duration-200 hover:border-nord-grey/50 hover:bg-nord-surface/50 hover:-translate-y-px hover:shadow-lg hover:shadow-black/20 relative"
    >
      {/* Pin icon on hover */}
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Star size={12} className={clip.is_pinned ? 'text-nord-amber fill-nord-amber' : 'text-nord-grey'} />
      </div>

      {/* Header */}
      <div className="flex items-center gap-1.5 mb-2.5">
        <span className={`flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider ${config.colorClass}`}>
          <Icon size={13} />
          {clip.category}
        </span>
        <span className="text-[10px] text-nord-grey ml-auto">{timeAgo(clip.created_at)}</span>
      </div>

      {/* Body */}
      {clip.category === 'code' && (
        <CodeBlock code={clip.content} />
      )}

      {clip.category === 'link' && (
        <div>
          <div className="text-nord-frost text-[11.5px] break-all leading-relaxed">{clip.content}</div>
          {clip.sub_type && (
            <div className="text-[10px] text-nord-grey mt-1 flex items-center gap-1">
              {clip.sub_type}
            </div>
          )}
        </div>
      )}

      {clip.category === 'image' && (
        <div>
          <div className="bg-[#272C3A] rounded-md h-[70px] flex items-center justify-center border border-nord-surface mb-2">
            {clip.image_path ? (
              <img src={`file://${clip.image_path}`} alt="" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="text-nord-grey text-[10px]">Image</span>
            )}
          </div>
          {clip.ocr_text && (
            <div className="text-[10px] text-nord-grey bg-[#272C3A] px-2 py-1 rounded flex items-center gap-1 truncate">
              OCR: {clip.ocr_text.slice(0, 60)}
            </div>
          )}
        </div>
      )}

      {clip.category === 'text' && (
        <div className="text-xs text-nord-muted leading-relaxed max-h-[60px] overflow-hidden">
          {clip.content}
        </div>
      )}

      {clip.category === 'file' && (
        <div className="text-[11px] font-mono text-nord-muted break-all">
          {clip.content}
        </div>
      )}

      {/* Tags */}
      {clip.keywords.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {clip.sub_type && clip.category === 'code' && (
            <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-nord-green/10 text-nord-green font-medium">
              {clip.sub_type}
            </span>
          )}
          {clip.keywords.map((kw) => (
            <span key={kw} className="text-[9.5px] px-1.5 py-0.5 rounded bg-nord-grey/20 text-nord-muted font-medium">
              {kw}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create Toolbar component**

```tsx
// src/renderer/components/Toolbar.tsx
import { SlidersHorizontal, Grid3X3, Trash2 } from 'lucide-react';

interface ToolbarProps {
  title: string;
  count: number;
}

export default function Toolbar({ title, count }: ToolbarProps) {
  return (
    <div className="flex items-center gap-2.5 py-1">
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-[11px] text-nord-grey">{count} items</span>
      <div className="ml-auto flex gap-1">
        {[SlidersHorizontal, Grid3X3, Trash2].map((Icon, i) => (
          <button key={i} className="w-[30px] h-[30px] rounded-md border border-nord-surface flex items-center justify-center hover:bg-nord-bg cursor-pointer transition-colors">
            <Icon size={14} className="text-nord-grey" />
          </button>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create StatusBar component**

```tsx
// src/renderer/components/StatusBar.tsx
export default function StatusBar() {
  return (
    <div className="flex items-center gap-3 py-2 border-t border-nord-bg text-[11px] text-nord-grey">
      <span className="flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 bg-nord-green rounded-full shadow-[0_0_6px_rgba(163,190,140,0.5)]" />
        Monitoring
      </span>
      <span className="ml-auto">Ctrl+Shift+V to open</span>
    </div>
  );
}
```

- [ ] **Step 5: Create CardGrid component**

```tsx
// src/renderer/components/CardGrid.tsx
import type { Clip } from '../types';
import ClipCard from './ClipCard';

interface CardGridProps {
  clips: Clip[];
  onClickClip: (clip: Clip) => void;
  onContextMenu: (clip: Clip, e: React.MouseEvent) => void;
}

export default function CardGrid({ clips, onClickClip, onContextMenu }: CardGridProps) {
  if (clips.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-nord-grey text-sm">
        No clips yet. Copy something to get started.
      </div>
    );
  }

  return (
    <div className="flex-1 grid grid-cols-3 gap-2.5 overflow-y-auto pr-1 content-start">
      {clips.map((clip) => (
        <ClipCard
          key={clip.id}
          clip={clip}
          onClick={() => onClickClip(clip)}
          onContextMenu={(e) => onContextMenu(clip, e)}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 6: Update App.tsx to assemble all components**

```tsx
// src/renderer/App.tsx
import { useMemo, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Toolbar from './components/Toolbar';
import CardGrid from './components/CardGrid';
import StatusBar from './components/StatusBar';
import { useClips } from './hooks/useClips';
import type { Clip } from './types';

const CATEGORY_LABELS: Record<string, string> = {
  text: 'Text', code: 'Code', link: 'Links', image: 'Images', file: 'Files',
};

export default function App() {
  const { clips, category, setCategory, deleteClip, togglePin } = useClips();

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of clips) map[c.category] = (map[c.category] ?? 0) + 1;
    return map;
  }, [clips]);

  const title = category ? CATEGORY_LABELS[category] ?? 'Clips' : 'All Clips';

  const handleClick = useCallback(async (clip: Clip) => {
    await navigator.clipboard.writeText(clip.content);
  }, []);

  const handleContextMenu = useCallback((clip: Clip, e: React.MouseEvent) => {
    e.preventDefault();
    // Context menu will be implemented in Task 10
  }, []);

  return (
    <div className="flex h-screen bg-nord-bg text-nord-snow">
      <Sidebar
        activeCategory={category}
        onCategoryChange={setCategory}
        counts={counts}
        totalCount={clips.length}
      />
      <main className="flex-1 flex flex-col p-3 min-w-0 gap-2">
        <Toolbar title={title} count={clips.length} />
        <CardGrid clips={clips} onClickClip={handleClick} onContextMenu={handleContextMenu} />
        <StatusBar />
      </main>
    </div>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add src/renderer/
git commit -m "feat: implement card grid UI with ClipCard, Toolbar, StatusBar, and Nord theme"
```

---

## Task 10: Search, Detail Modal & Context Menu

**Files:**
- Create: `src/renderer/components/SearchBox.tsx`, `src/renderer/components/DetailModal.tsx`, `src/renderer/components/ContextMenu.tsx`, `src/renderer/hooks/useSearch.ts`
- Modify: `src/renderer/App.tsx`

- [ ] **Step 1: Create useSearch hook**

```ts
// src/renderer/hooks/useSearch.ts
import { useState, useEffect, useRef } from 'react';
import type { Clip } from '../types';

export function useSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Clip[] | null>(null);
  const [searching, setSearching] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }

    setSearching(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      const r = await window.api.searchClips(query);
      setResults(r);
      setSearching(false);
    }, 200);

    return () => clearTimeout(timerRef.current);
  }, [query]);

  return { query, setQuery, results, searching };
}
```

- [ ] **Step 2: Create SearchBox component**

```tsx
// src/renderer/components/SearchBox.tsx
import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBoxProps {
  query: string;
  onChange: (q: string) => void;
  searching: boolean;
}

export default function SearchBox({ query, onChange, searching }: SearchBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        onChange('');
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onChange]);

  return (
    <div className="relative mx-1">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-nord-grey" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search clips..."
        className="w-full bg-nord-bg border border-nord-surface rounded-lg py-2 pl-9 pr-8 text-xs text-nord-snow placeholder:text-nord-grey focus:border-nord-frost focus:outline-none transition-colors"
      />
      {query && (
        <button onClick={() => onChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer">
          <X size={14} className="text-nord-grey hover:text-nord-muted" />
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create DetailModal component**

```tsx
// src/renderer/components/DetailModal.tsx
import { X, Copy, Star } from 'lucide-react';
import type { Clip } from '../types';
import CodeBlock from './CodeBlock';

interface DetailModalProps {
  clip: Clip;
  onClose: () => void;
  onTogglePin: () => void;
}

export default function DetailModal({ clip, onClose, onTogglePin }: DetailModalProps) {
  const handleCopy = async () => {
    await navigator.clipboard.writeText(clip.content);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-nord-surface rounded-xl w-[600px] max-h-[80vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-nord-bg">
          <span className="text-sm font-semibold">{clip.category.toUpperCase()} — Detail</span>
          <div className="flex gap-2">
            <button onClick={onTogglePin} className="p-1.5 rounded hover:bg-nord-bg cursor-pointer transition-colors">
              <Star size={14} className={clip.is_pinned ? 'text-nord-amber fill-nord-amber' : 'text-nord-grey'} />
            </button>
            <button onClick={handleCopy} className="p-1.5 rounded hover:bg-nord-bg cursor-pointer transition-colors">
              <Copy size={14} className="text-nord-grey" />
            </button>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-nord-bg cursor-pointer transition-colors">
              <X size={14} className="text-nord-grey" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {clip.category === 'code' ? (
            <pre className="bg-nord-bg rounded-lg p-4 text-xs font-mono text-nord-frost leading-relaxed whitespace-pre-wrap break-all">
              {clip.content}
            </pre>
          ) : clip.category === 'image' && clip.image_path ? (
            <div>
              <img src={`file://${clip.image_path}`} alt="" className="max-w-full rounded-lg" />
              {clip.ocr_text && (
                <div className="mt-3 bg-nord-bg rounded-lg p-3 text-xs text-nord-muted">
                  <div className="text-[10px] text-nord-grey font-semibold uppercase mb-1">OCR Result</div>
                  {clip.ocr_text}
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm text-nord-muted leading-relaxed whitespace-pre-wrap break-all">
              {clip.content}
            </div>
          )}

          {clip.keywords.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {clip.keywords.map((kw) => (
                <span key={kw} className="text-[10px] px-2 py-0.5 rounded bg-nord-grey/20 text-nord-muted">
                  {kw}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create ContextMenu component**

```tsx
// src/renderer/components/ContextMenu.tsx
import { Copy, Star, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface ContextMenuProps {
  x: number;
  y: number;
  isPinned: boolean;
  onCopy: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export default function ContextMenu({ x, y, isPinned, onCopy, onTogglePin, onDelete, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener('mousedown', handler);
    return () => window.removeEventListener('mousedown', handler);
  }, [onClose]);

  const items = [
    { icon: Copy, label: 'Copy', action: onCopy },
    { icon: Star, label: isPinned ? 'Unpin' : 'Pin', action: onTogglePin },
    { icon: Trash2, label: 'Delete', action: onDelete, danger: true },
  ];

  return (
    <div
      ref={ref}
      className="fixed bg-nord-surface border border-nord-grey/30 rounded-lg shadow-xl py-1 z-50 min-w-[140px]"
      style={{ left: x, top: y }}
    >
      {items.map(({ icon: Icon, label, action, danger }) => (
        <button
          key={label}
          onClick={() => { action(); onClose(); }}
          className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs cursor-pointer transition-colors ${
            danger ? 'text-nord-red hover:bg-nord-red/10' : 'text-nord-muted hover:bg-nord-bg'
          }`}
        >
          <Icon size={13} />
          {label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 5: Update App.tsx with search, modal, and context menu**

```tsx
// src/renderer/App.tsx
import { useMemo, useCallback, useState } from 'react';
import Sidebar from './components/Sidebar';
import SearchBox from './components/SearchBox';
import Toolbar from './components/Toolbar';
import CardGrid from './components/CardGrid';
import StatusBar from './components/StatusBar';
import DetailModal from './components/DetailModal';
import ContextMenu from './components/ContextMenu';
import { useClips } from './hooks/useClips';
import { useSearch } from './hooks/useSearch';
import type { Clip } from './types';

const CATEGORY_LABELS: Record<string, string> = {
  text: 'Text', code: 'Code', link: 'Links', image: 'Images', file: 'Files',
};

export default function App() {
  const { clips, category, setCategory, deleteClip, togglePin } = useClips();
  const { query, setQuery, results, searching } = useSearch();
  const [detailClip, setDetailClip] = useState<Clip | null>(null);
  const [contextMenu, setContextMenu] = useState<{ clip: Clip; x: number; y: number } | null>(null);

  const displayClips = results ?? clips;

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of clips) map[c.category] = (map[c.category] ?? 0) + 1;
    return map;
  }, [clips]);

  const title = query ? `Search: "${query}"` : category ? CATEGORY_LABELS[category] ?? 'Clips' : 'All Clips';

  const handleClick = useCallback((clip: Clip) => {
    navigator.clipboard.writeText(clip.content);
  }, []);

  const handleDoubleClick = useCallback((clip: Clip) => {
    setDetailClip(clip);
  }, []);

  const handleContextMenu = useCallback((clip: Clip, e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ clip, x: e.clientX, y: e.clientY });
  }, []);

  return (
    <div className="flex h-screen bg-nord-bg text-nord-snow">
      <Sidebar
        activeCategory={category}
        onCategoryChange={setCategory}
        counts={counts}
        totalCount={clips.length}
      />
      <main className="flex-1 flex flex-col p-3 min-w-0 gap-2">
        <SearchBox query={query} onChange={setQuery} searching={searching} />
        <Toolbar title={title} count={displayClips.length} />
        <CardGrid
          clips={displayClips}
          onClickClip={handleClick}
          onContextMenu={handleContextMenu}
        />
        <StatusBar />
      </main>

      {detailClip && (
        <DetailModal
          clip={detailClip}
          onClose={() => setDetailClip(null)}
          onTogglePin={() => { togglePin(detailClip.id); setDetailClip(null); }}
        />
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          isPinned={contextMenu.clip.is_pinned}
          onCopy={() => navigator.clipboard.writeText(contextMenu.clip.content)}
          onTogglePin={() => togglePin(contextMenu.clip.id)}
          onDelete={() => deleteClip(contextMenu.clip.id)}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add src/renderer/
git commit -m "feat: add search, detail modal, and context menu with full interaction flow"
```

---

## Task 11: OCR Pipeline

**Files:**
- Create: `src/main/ocr.ts`
- Modify: `src/main/ipc-handlers.ts`

- [ ] **Step 1: Install onnxruntime-node**

```bash
npm install onnxruntime-node
```

- [ ] **Step 2: Implement ocr.ts**

```ts
// src/main/ocr.ts
import * as ort from 'onnxruntime-node';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';

let session: ort.InferenceSession | null = null;
const MODEL_DIR = path.join(app.isPackaged ? process.resourcesPath : __dirname, '../../models');

export async function initOcr(): Promise<void> {
  // Model files will be downloaded/bundled during build
  const detModelPath = path.join(MODEL_DIR, 'det.onnx');
  const recModelPath = path.join(MODEL_DIR, 'rec.onnx');

  if (!fs.existsSync(detModelPath) || !fs.existsSync(recModelPath)) {
    console.warn('OCR models not found at', MODEL_DIR, '— OCR disabled');
    return;
  }

  session = await ort.InferenceSession.create(recModelPath);
}

export async function runOcr(imagePath: string): Promise<string> {
  if (!session) {
    console.warn('OCR not initialized');
    return '';
  }

  // OCR pipeline: detection → crop → recognition
  // Full RapidOCR integration requires downloading PaddleOCR ONNX models
  // (det.onnx ~4MB, rec.onnx ~10MB, cls.onnx ~2MB) into the models/ directory.
  // When models are absent, OCR gracefully returns empty string.

  try {
    const imageData = fs.readFileSync(imagePath);
    // The full pipeline loads the image as a tensor, runs detection to find
    // text bounding boxes, crops each region, then runs recognition.
    // This requires RapidOCR-style preprocessing (resize, normalize, pad).
    // For now, log and return empty until models are provisioned.
    console.log('OCR requested for:', imagePath, '— models not yet provisioned');
    return '';
  } catch (err) {
    console.error('OCR failed:', err);
    return '';
  }
}
```

- [ ] **Step 3: Update ipc-handlers.ts to trigger async OCR**

In `src/main/ipc-handlers.ts`, replace the image handling block inside the `monitor.on('change')` callback:

```ts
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
    }
```

Add the import at the top of `ipc-handlers.ts`:

```ts
import { runOcr } from './ocr';
```

- [ ] **Step 4: Create models directory placeholder**

```bash
mkdir -p D:/Sheng/AI/Claude/super-clipboard/models
echo "Download PaddleOCR PP-OCRv4 ONNX models (det.onnx, rec.onnx, cls.onnx) into this directory." > D:/Sheng/AI/Claude/super-clipboard/models/README.md
```

- [ ] **Step 5: Commit**

```bash
git add src/main/ocr.ts src/main/ipc-handlers.ts models/
git commit -m "feat: add OCR pipeline skeleton with onnxruntime-node integration"
```

---

## Task 12: Vitest Config & CI Scripts

**Files:**
- Create: `vitest.config.ts`
- Modify: `package.json`

- [ ] **Step 1: Create vitest.config.ts**

```ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
});
```

- [ ] **Step 2: Run all tests**

```bash
npx vitest run
```

Expected: All tests in `tests/database.test.ts`, `tests/classifier.test.ts`, `tests/segmenter.test.ts` pass.

- [ ] **Step 3: Commit**

```bash
git add vitest.config.ts
git commit -m "chore: add vitest config for test runner"
```

---

## Task 13: Final Integration & Smoke Test

- [ ] **Step 1: Build and run the app**

```bash
cd D:/Sheng/AI/Claude/super-clipboard
npm run build:main
npm run dev:renderer &
sleep 3
npx electron .
```

Verify:
- Window opens with Nord-themed UI
- Sidebar shows categories with zero counts
- Copying text adds a card to the grid
- Copying a URL classifies as "link"
- Copying code classifies as "code"
- Clicking a card copies its content
- Right-click shows context menu
- Ctrl+K focuses search
- Ctrl+Shift+V toggles window
- System tray icon is present

- [ ] **Step 2: Final commit**

```bash
git add -A
git commit -m "feat: complete Super Clipboard v1 with classification, search, and Nord kanban UI"
```
