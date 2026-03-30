import { describe, it, expect } from 'vitest';
import { extractKeywords } from '../src/main/segmenter';

describe('extractKeywords', () => {
  it('extracts Chinese keywords', () => {
    const keywords = extractKeywords('会议纪要：Q2产品规划讨论要点，需要完成用户反馈系统的迭代优化');
    expect(keywords.length).toBeGreaterThan(0);
    expect(keywords.length).toBeLessThanOrEqual(5);
  });

  it('extracts English keywords from code', () => {
    const keywords = extractKeywords('async function fetchClipboardData() { return await db.all(); }');
    expect(keywords.length).toBeGreaterThan(0);
  });

  it('returns empty array for empty input', () => {
    expect(extractKeywords('')).toEqual([]);
  });

  it('limits to maxKeywords', () => {
    const keywords = extractKeywords('这是一段非常长的中文文本，包含了很多不同的关键词和概念', 3);
    expect(keywords.length).toBeLessThanOrEqual(3);
  });
});
