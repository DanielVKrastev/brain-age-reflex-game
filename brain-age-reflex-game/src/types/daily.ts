export interface DailyChallengeState {
  /** Today's date in YYYY-MM-DD format */
  dateKey: string;
  /** IDs of the 3 selected levels for the day */
  levelIds: string[];
  /** Best stars for each of our daily levels for today */
  earnedStarsByLevelId: Record<string, 0 | 1 | 2 | 3>;
  /** Whether today's set is complete (all >= 1 star) */
  completedToday: boolean;
  /** Current streak of consecutive days */
  currentStreak: number;
  /** Record */
  bestStreak: number;
  /** The latest date (YYYY-MM-DD) on which a challenge was completed */
  lastCompletedDate: string | null;
}