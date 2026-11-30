export type DifficultyId = 'easy' | 'medium' | 'hard' | 'expert';

export const difficulties: readonly { id: DifficultyId; size: number }[] = [
  { id: 'easy', size: 5 },
  { id: 'medium', size: 8 },
  { id: 'hard', size: 12 },
  { id: 'expert', size: 16 },
];
