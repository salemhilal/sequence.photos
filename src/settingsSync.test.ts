// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { reloadSettings, ui } from './ui';

afterEach(() => {
  localStorage.clear();
});

describe('settings across tabs', () => {
  it('loads what another tab saved: the theme, desk color, status bar, and shortcut badges', () => {
    localStorage.setItem('photobook-theme', 'light');
    localStorage.setItem('photobook-desk', '#334455');
    localStorage.setItem('photobook-status-bar', 'hidden');
    localStorage.setItem('photobook-shortcut-badges', 'hidden');
    reloadSettings();
    expect(ui.get()).toMatchObject({ theme: 'light', deskColor: '#334455', statusBar: false, shortcutBadges: false });
    expect(document.documentElement.style.getPropertyValue('--desk')).toBe('#334455');
    localStorage.clear();
    reloadSettings();
    expect(ui.get()).toMatchObject({ theme: 'system', statusBar: true, shortcutBadges: true });
  });
});
