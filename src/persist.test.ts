import { describe, expect, it } from 'vitest';
import { parseSettings } from './persist';

describe('parseSettings', () => {
  it('keeps each valid choice and gives every missing or unknown one its default', () => {
    expect(parseSettings({ theme: 'dark', motion: 'sideways', language: 'xx', twoClick: true, showTimer: 'no', sound: false })).toEqual({
      language: 'system',
      theme: 'dark',
      motion: 'system',
      twoClick: true,
      highlightErrors: false,
      showTimer: true,
      sound: false,
      haptics: false,
      confirmLeave: true,
    });
  });

  it('rejects data that is not an object', () => {
    expect(parseSettings(null)).toBeNull();
    expect(parseSettings('dark')).toBeNull();
  });
});
