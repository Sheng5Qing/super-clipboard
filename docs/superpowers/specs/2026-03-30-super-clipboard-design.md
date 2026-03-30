# Super Clipboard - Design Spec

## Overview

A desktop clipboard manager built with Electron that monitors system clipboard, auto-classifies content (text, code, links, images, files), provides local OCR for images, keyword extraction via Chinese segmentation, and a visual kanban-style dashboard for browsing history.

## Target Users

Developers as primary audience, with full support for general office use. Hybrid scenario: code snippets, terminal commands, technical docs alongside meeting notes, chat messages, and screenshots.

## Tech Stack

| Module | Technology | Rationale |
|--------|-----------|-----------|
| Framework | Electron + React + TypeScript | Cross-platform, rich ecosystem |
| Clipboard Monitor | Polling (500ms) via `electron.clipboard` API | Electron native, macOS has no true event hook |
| Storage | better-sqlite3 + FTS5 (trigram tokenizer) | High performance, built-in Chinese substring search |
| OCR | RapidOCR + onnxruntime-node (PaddleOCR PP-OCRv4) | 95%+ Chinese accuracy, no Python dependency |
| Chinese Segmentation | @node-rs/jieba | Rust N-API, prebuilt binaries, high performance |
| UI | React + TailwindCSS | Rapid card-based UI development |
| Global Shortcut | electron globalShortcut | System-level window toggle |

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Electron App                      │
│  ┌───────────────────┐  ┌─────────────────────────┐ │
│  │   Main Process     │  │   Renderer Process      │ │
│  │                    │  │                         │ │
│  │  - Clipboard       │  │  - React UI (kanban)    │ │
│  │    Monitor         │◄─┤  - Search / Filter      │ │
│  │  - SQLite DB       │  │  - Card preview render  │ │
│  │  - OCR Pipeline    │  │  - Keyword tag display  │ │
│  │  - Jieba Segmenter │  │                         │ │
│  │  - Tray Icon       │  │                         │ │
│  └───────────────────┘  └─────────────────────────┘ │
│           │                                          │
│  ┌────────▼──────────┐                              │
│  │  SQLite + FTS5    │                              │
│  │  - clips table    │                              │
│  │  - clips_fts      │                              │
│  │  - images/ dir    │                              │
│  └───────────────────┘                              │
└─────────────────────────────────────────────────────┘
```

IPC between Main and Renderer via Electron `ipcMain` / `ipcRenderer` with typed channels.

## Data Model

### clips table

```sql
CREATE TABLE clips (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  content     TEXT,           -- text content (for images: OCR result)
  raw_type    TEXT NOT NULL,  -- original MIME: text/plain, image/png...
  category    TEXT NOT NULL,  -- auto-classified: text|code|link|image|file
  sub_type    TEXT,           -- sub-type: javascript|python|sql|github|...
  image_path  TEXT,           -- local image path (images only)
  ocr_text    TEXT,           -- OCR extracted text (images only)
  keywords    TEXT,           -- jieba-extracted keywords as JSON array
  source_app  TEXT,           -- source application name
  is_pinned   INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);
```

### FTS5 index

```sql
CREATE VIRTUAL TABLE clips_fts USING fts5(
  content,
  ocr_text,
  keywords,
  content=clips,
  content_rowid=id,
  tokenize='trigram'
);
```

Trigram tokenizer chosen for zero-dependency Chinese substring matching. Sufficient for clipboard-scale datasets (tens of thousands of items).

## Auto-Classification Rules

Priority order (first match wins):

| Rule | Category | Sub-type Detection |
|------|----------|-------------------|
| Clipboard contains image data | `image` | png, jpg by MIME |
| Matches URL regex `https?://...` | `link` | Domain extraction (github, stackoverflow, docs...) |
| Matches code heuristics (keywords + syntax density) | `code` | Language detection via keyword sets (function/const → JS, def/import → Python, SELECT → SQL, etc.) |
| Matches file path pattern (`/`, `\`, drive letter) | `file` | Extension extraction |
| Everything else | `text` | plain |

Code detection heuristic: check for language keywords (`function`, `def`, `class`, `import`, `SELECT`, `FROM`, `#include`, `fn`, `pub`) combined with syntax character density (`{}`, `()`, `;`, `=>`, `->` etc.). Threshold: 2+ keywords OR 5%+ syntax characters.

## OCR Pipeline

1. Clipboard image detected → save to `~/.superclip/images/{id}.png`
2. DB record created immediately with `category=image`, `ocr_text=null`
3. Async OCR job dispatched (non-blocking):
   - Load PaddleOCR PP-OCRv4 ONNX model via onnxruntime-node
   - Run detection → recognition pipeline
   - Supports Chinese + English mixed text
4. On completion: update `ocr_text` field, run jieba on OCR text for keywords
5. Notify Renderer to refresh the card

Model files stored in app resources (~50MB total for det + rec + cls models).

## Segmentation & Keyword Extraction

- Library: `@node-rs/jieba` in search engine mode
- Applied to: all text content, code content, OCR results
- Process: segment → filter stopwords → rank by TF → take top 5 keywords
- Output: stored as JSON array in `keywords` field, displayed as tags on cards
- Search: jieba is NOT used for search queries (FTS5 trigram handles Chinese substrings natively). Jieba is only for keyword extraction and tag display.

## UI Design

### Layout: Timeline + Sidebar Categories

- Left sidebar (180px): app logo, search box (Ctrl+K), category navigation with counts, pinned section, settings
- Right main area: toolbar (title + item count + view controls) + responsive card grid (3 columns) + bottom status bar

### Color Scheme: Nord Aurora

| Purpose | Hex | Name |
|---------|-----|------|
| Background | `#2E3440` | Polar Night |
| Sidebar | `#242933` | Deep Night |
| Card | `#3B4252` | Surface |
| Primary text | `#ECEFF4` | Snow Storm |
| Secondary text | `#D8DEE9` | Muted |
| Divider/weak | `#4C566A` | Grey |
| Text category | `#A3BE8C` | Green |
| Code category | `#EBCB8B` | Amber |
| Link category | `#81A1C1` | Blue |
| Image category | `#B48EAD` | Purple |
| Primary accent | `#88C0D0` | Frost |

### Typography

- UI text: Inter (400/500/600/700)
- Code blocks: Fira Code (400/500)
- Body size: 12-13px, card type labels: 10.5px uppercase

### Card Types

**Code card:** Header (type + timestamp) → syntax-highlighted code block (dark inner bg) → language + keyword tags

**Link card:** Header → clickable URL in accent color → domain with globe icon → domain + keyword tags

**Image card:** Header → thumbnail preview (placeholder or actual) → OCR text snippet below → OCR + keyword tags

**Text card:** Header → content preview (max 3 lines, overflow hidden) → keyword tags

**File card:** Header → file path in monospace → extension tag

### Interactions

- Hover: card lifts 1px, border brightens, pin icon appears (top-right)
- Single click: copy content to clipboard, show toast notification
- Double click: expand detail modal (full content, editable keywords)
- Right click: context menu (pin/unpin, delete, copy)

### Icons

SVG icons throughout (Lucide icon set). No emojis in UI.

## Search System

- `Ctrl+K` focuses search box, type-as-you-search (200ms debounce)
- Query goes directly to FTS5 trigram MATCH (trigram handles Chinese substrings natively, no pre-segmentation needed)
- Jieba is used only for keyword extraction (stored in `keywords` field for tag display), not for search queries
- Results ranked by relevance + recency (time decay weight)
- Matching fragments highlighted in card preview
- Category filter combinable with text search

## Global Shortcuts & Window Behavior

- `Ctrl+Shift+V`: toggle main window visibility (system tray resident)
- Window appears → search box auto-focused
- `ESC`: hide window
- System tray icon with context menu (show/quit)

## Data Lifecycle

- Default: retain all history, no auto-cleanup
- Configurable in settings: cleanup by age (e.g., >90 days) or count limit
- Pinned items exempt from cleanup
- Storage path: `%APPDATA%/superclip/` on Windows, `~/.superclip/` on macOS/Linux
- Images at `{storage_path}/images/`, DB at `{storage_path}/superclip.db`
- Use Electron `app.getPath('userData')` to resolve platform-appropriate path

## Industry References

Design informed by:
- **Paste (macOS)**: visual card grid paradigm, pinboard concept
- **Ditto (Windows)**: SQLite storage, system tray UX, search-first interaction
- **CopyQ (cross-platform)**: tab-based categorization, scripting extensibility
- **Maccy (macOS)**: lightweight Spotlight-style quick access
- **Nord theme**: color palette system for calm, eye-friendly dark mode
