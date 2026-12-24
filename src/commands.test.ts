import { describe, expect, it } from 'vitest';
import { commands, commandTitle, matches, shortcutLabel } from './commands';
import { isMac } from './input';

describe('commands', () => {
  it('never bind the same key combination twice', () => {
    const seen = new Map<string, string>();
    for (const [id, c] of Object.entries(commands)) {
      for (const b of c.bindings) {
        const shifts = 'shift' in b && b.shift === 'any' ? [true, false] : ['shift' in b && b.shift === true];
        for (const shift of shifts) {
          const combo = `${'mod' in b && b.mod ? 'mod+' : ''}${'alt' in b && b.alt ? 'alt+' : ''}${shift ? 'shift+' : ''}${b.key}`;
          expect(seen.get(combo), `${combo} is bound by both ${seen.get(combo)} and ${id}`).toBeUndefined();
          seen.set(combo, id);
        }
      }
    }
  });

  it('labels shortcuts for display', () => {
    const labels = ['addPhotos', 'export', 'settings', 'redo', 'about'].map((id) =>
      shortcutLabel(id as keyof typeof commands),
    );
    expect(labels).toEqual(isMac ? ['⌘I', '⇧⌘E', '⌘,', '⇧⌘Z', ''] : ['Ctrl+I', 'Ctrl+Shift+E', 'Ctrl+,', 'Ctrl+Y', '']);
  });

  it('names commands in sentence case', () => {
    expect(commandTitle('exportProject')).toBe('Save project');
    expect(commandTitle('importProject')).toBe('Open project…');
    expect(commandTitle('addPhotos')).toBe('Add photos…');
  });
});

describe('page shortcuts (⌥⌘1–⌥⌘3)', () => {
  // The platform modifier: ⌘ on a Mac, Ctrl elsewhere.
  const mod = isMac ? { metaKey: true, ctrlKey: false } : { metaKey: false, ctrlKey: true };
  const press = (key: string, code: string, extra: Partial<KeyboardEvent> = {}) => ({
    key,
    code,
    altKey: true,
    shiftKey: false,
    ...mod,
    ...extra,
  });
  const preview = commands.preview.bindings[0]!;

  it('match by the key’s position, since Option changes the character it types', () => {
    expect(matches(preview, press('™', 'Digit2'))).toBe(true);
    expect(matches(preview, press('2', 'Digit2'))).toBe(true);
    expect(matches(preview, press('¡', 'Digit1'))).toBe(false);
  });

  it('need both Option and the modifier', () => {
    expect(matches(preview, press('2', 'Digit2', { altKey: false }))).toBe(false);
    expect(matches(preview, press('™', 'Digit2', { metaKey: false, ctrlKey: false }))).toBe(false);
  });

  it('cover the three pages, labeled with Option', () => {
    expect(['showDesk', 'preview', 'showExport'].map((id) => shortcutLabel(id as keyof typeof commands))).toEqual(
      ['1', '2', '3'].map((n) => (isMac ? `⌥⌘${n}` : `Ctrl+Alt+${n}`)),
    );
  });

  it('leave other shortcuts alone when Option is held', () => {
    expect(matches(commands.undo.bindings[0]!, { ...press('z', 'KeyZ'), altKey: true })).toBe(false);
    expect(matches(commands.undo.bindings[0]!, { ...press('z', 'KeyZ'), altKey: false })).toBe(true);
  });
});

describe('Layout’s shortcut (⌥⌘P)', () => {
  it('matches by the key’s position, and isn’t Preview’s ⌘P', () => {
    const mod = isMac ? { metaKey: true, ctrlKey: false } : { metaKey: false, ctrlKey: true };
    const layout = commands.layout.bindings[0]!;
    expect(matches(layout, { key: 'π', code: 'KeyP', altKey: true, shiftKey: false, ...mod })).toBe(true);
    expect(matches(layout, { key: 'p', code: 'KeyP', altKey: false, shiftKey: false, ...mod })).toBe(false);
    expect(shortcutLabel('layout')).toBe(isMac ? '⌥⌘P' : 'Ctrl+Alt+P');
  });
});
