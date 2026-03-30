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
  rust: ['fn', 'pub', 'impl', 'struct', 'enum', 'trait', 'mod', 'use', 'mut'],
  go: ['func', 'package', 'import', 'struct', 'interface', 'go', 'chan', 'defer'],
  java: ['public', 'private', 'protected', 'class', 'interface', 'extends', 'implements', 'void'],
  typescript: ['interface', 'type', 'enum', 'namespace', 'declare', 'readonly', 'keyof'],
  cpp: ['#include', 'namespace', 'template', 'class', 'virtual', 'nullptr', 'std::'],
};

const SYNTAX_CHARS = /[{}();=><\[\]|&!@#]/g;
const WIN_PATH_RE = /^[A-Z]:\\[\w\\.\-\s]+$/;
const UNIX_PATH_RE = /^\/[\w/.\-]+\.\w+$/;

function getExtension(p: string): string | null {
  const match = p.match(/(\.\w+)$/);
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

  // Shell commands often start with a CLI tool name as the first token
  const firstToken = words[0]?.toLowerCase();
  if (firstToken && LANG_KEYWORDS.shell.includes(firstToken) && bestLang === 'shell') {
    return 'shell';
  }

  const syntaxMatches = content.match(SYNTAX_CHARS);
  const density = syntaxMatches ? syntaxMatches.length / content.length : 0;
  if (density >= 0.05) return bestLang ?? 'unknown';

  return null;
}

export function classify(text: string): ClassifyResult {
  const trimmed = text.trim();
  const firstLine = trimmed.split('\n')[0].trim();

  if (URL_RE.test(firstLine)) {
    let domain: string | null = null;
    try { domain = new URL(firstLine).hostname; } catch { /* ignore */ }
    return { category: 'link', sub_type: domain };
  }

  const lang = detectLanguage(trimmed);
  if (lang) return { category: 'code', sub_type: lang };

  if (WIN_PATH_RE.test(firstLine)) return { category: 'file', sub_type: getExtension(firstLine) };
  if (UNIX_PATH_RE.test(firstLine)) return { category: 'file', sub_type: getExtension(firstLine) };

  return { category: 'text', sub_type: null };
}
