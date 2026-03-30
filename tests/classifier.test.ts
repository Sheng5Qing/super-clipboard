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
});
