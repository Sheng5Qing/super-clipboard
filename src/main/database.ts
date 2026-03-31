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
    input.content, input.raw_type, input.category, input.sub_type,
    input.image_path, input.ocr_text, JSON.stringify(input.keywords), input.source_app,
  );
  const row = db.prepare('SELECT * FROM clips WHERE id = ?').get(result.lastInsertRowid) as ClipRow;
  return rowToClip(row);
}

export function getClips(db: Database.Database, category?: string, limit = 10, pinnedOnly = false): Clip[] {
  let sql = 'SELECT * FROM clips';
  const where: string[] = [];
  const params: unknown[] = [];
  if (category) { where.push('category = ?'); params.push(category); }
  if (pinnedOnly) { where.push('is_pinned = 1'); }
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY id DESC LIMIT ?';
  params.push(limit);
  const rows = db.prepare(sql).all(...params) as ClipRow[];
  return rows.map(rowToClip);
}

export function searchClips(db: Database.Database, query: string, limit = 50): Clip[] {
  if (!query) return [];
  try {
    const rows = db.prepare(`
      SELECT c.* FROM clips c
      JOIN clips_fts f ON c.id = f.rowid
      WHERE clips_fts MATCH ?
      ORDER BY c.created_at DESC
      LIMIT ?
    `).all(query, limit) as ClipRow[];
    return rows.map(rowToClip);
  } catch {
    return [];
  }
}

export function deleteClip(db: Database.Database, id: number): void {
  db.prepare('DELETE FROM clips WHERE id = ?').run(id);
}

export function togglePin(db: Database.Database, id: number): Clip {
  db.prepare("UPDATE clips SET is_pinned = 1 - is_pinned, updated_at = datetime('now') WHERE id = ?").run(id);
  const row = db.prepare('SELECT * FROM clips WHERE id = ?').get(id) as ClipRow;
  return rowToClip(row);
}

export function updateClipOcr(db: Database.Database, id: number, ocrText: string, keywords: string[]): Clip {
  db.prepare("UPDATE clips SET ocr_text = ?, keywords = ?, updated_at = datetime('now') WHERE id = ?")
    .run(ocrText, JSON.stringify(keywords), id);
  const row = db.prepare('SELECT * FROM clips WHERE id = ?').get(id) as ClipRow;
  return rowToClip(row);
}

/** Return true if the latest clip already has this exact content. */
export function isDuplicateText(db: Database.Database, content: string): boolean {
  const row = db.prepare('SELECT content FROM clips ORDER BY id DESC LIMIT 1').get() as { content: string } | undefined;
  return row?.content === content;
}

export function getCategoryCounts(db: Database.Database): CategoryCount[] {
  return db.prepare('SELECT category, COUNT(*) as count FROM clips GROUP BY category')
    .all() as CategoryCount[];
}
