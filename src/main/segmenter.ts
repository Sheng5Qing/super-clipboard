import { Jieba } from '@node-rs/jieba';

const jieba = new Jieba();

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

  const words = jieba.cut(text, false);
  const freq = new Map<string, number>();

  for (const word of words) {
    const w = word.trim();
    if (w.length < 2) continue;
    if (STOPWORDS.has(w.toLowerCase())) continue;
    if (/^[\s\d\p{P}]+$/u.test(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }

  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxKeywords)
    .map(([word]) => word);
}
