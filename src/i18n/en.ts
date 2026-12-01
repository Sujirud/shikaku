// English is the reference dictionary: every other language must provide the same keys.
const en = {
  appName: 'Shikaku',
  daily: 'Daily',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
  custom: 'Custom',
  difficulty: 'Difficulty',
  time: 'Time',
  stats: 'Stats',
  howToPlay: 'How to play',
  settings: 'Settings',
  newPuzzle: 'New Puzzle',
  newPuzzleShort: 'New',
  chooseSeed: 'Choose seed',
  replay: 'Replay',
  share: 'Share',
  undo: 'Undo',
  redo: 'Redo',
  clear: 'Clear',
  zoom: 'Zoom',
  board: 'Puzzle board, {width} by {height}',
  aimSize: '{width}×{height}={area}',
} satisfies Record<string, string>;

export default en;
