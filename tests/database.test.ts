import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { createDatabase, insertClip, getClips, searchClips, deleteClip, togglePin, getCategoryCounts } from '../src/main/database';

let db: Database.Database;

beforeEach(() => { db = createDatabase(':memory:'); });
afterEach(() => { db.close(); });

const textClip = (content: string, category = 'text', sub_type: string | null = null) => ({
  content, raw_type: 'text/plain', category, sub_type,
  image_path: null, ocr_text: null, keywords: [] as string[], source_app: null,
});

describe('insertClip', () => {
  it('inserts a text clip and returns it with id', () => {
    const clip = insertClip(db, { ...textClip('hello world'), keywords: ['hello', 'world'] });
    expect(clip.id).toBe(1);
    expect(clip.content).toBe('hello world');
    expect(clip.keywords).toEqual(['hello', 'world']);
  });
});

describe('getClips', () => {
  it('returns clips ordered by created_at desc', () => {
    insertClip(db, textClip('first'));
    insertClip(db, textClip('second'));
    const clips = getClips(db);
    expect(clips).toHaveLength(2);
    expect(clips[0].content).toBe('second');
  });

  it('filters by category', () => {
    insertClip(db, textClip('text', 'text'));
    insertClip(db, textClip('code', 'code', 'js'));
    const clips = getClips(db, 'code');
    expect(clips).toHaveLength(1);
    expect(clips[0].category).toBe('code');
  });
});

describe('searchClips', () => {
  it('finds clips by trigram substring match', () => {
    insertClip(db, textClip('剪切板管理器'));
    insertClip(db, textClip('hello world'));
    const results = searchClips(db, '剪切板');
    expect(results).toHaveLength(1);
    expect(results[0].content).toBe('剪切板管理器');
  });
});

describe('deleteClip', () => {
  it('removes a clip by id', () => {
    const clip = insertClip(db, textClip('delete me'));
    deleteClip(db, clip.id);
    expect(getClips(db)).toHaveLength(0);
  });
});

describe('togglePin', () => {
  it('toggles is_pinned from false to true', () => {
    const clip = insertClip(db, textClip('pin me'));
    const updated = togglePin(db, clip.id);
    expect(updated.is_pinned).toBe(true);
  });
});

describe('getCategoryCounts', () => {
  it('returns count per category', () => {
    insertClip(db, textClip('a', 'text'));
    insertClip(db, textClip('b', 'text'));
    insertClip(db, textClip('c', 'code', 'js'));
    const counts = getCategoryCounts(db);
    expect(counts.find(c => c.category === 'text')?.count).toBe(2);
    expect(counts.find(c => c.category === 'code')?.count).toBe(1);
  });
});
