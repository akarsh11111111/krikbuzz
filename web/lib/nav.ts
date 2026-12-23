export type TabId = 'live' | 'scorecard' | 'predict' | 'chat' | 'ask';

export const TABS: { id: TabId; label: string }[] = [
  { id: 'live', label: 'Live' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'predict', label: 'Predict & Rank' },
  { id: 'chat', label: 'Fan Chat' },
  { id: 'ask', label: 'Ask AI' },
];
