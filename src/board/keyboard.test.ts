import { describe, expect, it } from 'vitest';
import { boardKey, type Key, shortcut } from './keyboard';

const key = (k: string, code: string, mods: Partial<Key> = {}): Key => ({ key: k, code, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...mods });

describe('shortcuts', () => {
  it('undoes with Ctrl or ⌘ + Z and redoes with Shift added, or with Ctrl+Y', () => {
    expect(shortcut(key('z', 'KeyZ', { ctrlKey: true }))).toBe('undo');
    expect(shortcut(key('z', 'KeyZ', { metaKey: true }))).toBe('undo');
    expect(shortcut(key('Z', 'KeyZ', { metaKey: true, shiftKey: true }))).toBe('redo');
    expect(shortcut(key('y', 'KeyY', { ctrlKey: true }))).toBe('redo');
    expect(shortcut(key('y', 'KeyY', { metaKey: true }))).toBeNull();
  });

  it('zooms with + (main row or keypad) and =, out with -, and back to 100% with 0', () => {
    expect(shortcut(key('+', 'Equal', { shiftKey: true }))).toBe('zoomIn');
    expect(shortcut(key('=', 'Equal'))).toBe('zoomIn');
    expect(shortcut(key('+', 'NumpadAdd'))).toBe('zoomIn');
    expect(shortcut(key('-', 'Minus'))).toBe('zoomOut');
    expect(shortcut(key('0', 'Digit0'))).toBe('zoomFit');
  });

  it('leaves Ctrl or ⌘ with the zoom keys to the browser', () => {
    expect(shortcut(key('=', 'Equal', { ctrlKey: true }))).toBeNull();
    expect(shortcut(key('-', 'Minus', { metaKey: true }))).toBeNull();
    expect(shortcut(key('0', 'Digit0', { metaKey: true }))).toBeNull();
  });

  it('finds the keys by their place on a layout that types another script', () => {
    // The Thai Kedmanee layout types ผ on Z and ข on the minus key.
    expect(shortcut(key('ผ', 'KeyZ', { ctrlKey: true }))).toBe('undo');
    expect(shortcut(key('ข', 'Minus'))).toBe('zoomOut');
    expect(shortcut(key('ผ', 'KeyZ'))).toBeNull();
  });
});

describe('board keys', () => {
  it('moves with the arrows, confirms with Enter and removes with Delete or Backspace', () => {
    expect(boardKey(key('ArrowUp', 'ArrowUp'))).toEqual({ type: 'move', dx: 0, dy: -1 });
    expect(boardKey(key('ArrowRight', 'ArrowRight'))).toEqual({ type: 'move', dx: 1, dy: 0 });
    expect(boardKey(key('Enter', 'Enter'))).toEqual({ type: 'confirm' });
    expect(boardKey(key('Backspace', 'Backspace'))).toEqual({ type: 'remove' });
    expect(boardKey(key('ArrowLeft', 'ArrowLeft', { metaKey: true }))).toBeNull();
  });
});
