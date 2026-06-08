export interface CompostBin {
  id: string;
  binNumber: string;
  volume: number;
  lastTurnDate: string;
  createdAt: string;
}

export interface TemperatureRecord {
  id: string;
  binNumber: string;
  recordDate: string;
  coreTemp: number;
  surfaceTemp: number;
  createdAt: string;
}

export interface DailyAvgDiff {
  binNumber: string;
  recordDate: string;
  avgDiff: number;
  avgCoreTemp: number;
  avgSurfaceTemp: number;
}

export interface TurnSuggestion {
  binNumber: string;
  volume: number;
  lastTurnDate: string;
  daysSinceLastTurn: number;
  consecutiveLowDiffDays: number;
  latestRecords: DailyAvgDiff[];
  isDataExpired?: boolean;
  daysSinceLatestRecord?: number;
}

export interface AnalysisResult {
  totalBins: number;
  binsNeedTurn: number;
  dailyAvgDiffs: DailyAvgDiff[];
  turnSuggestions: TurnSuggestion[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface ImportResult {
  success: boolean;
  imported: number;
  errors: string[];
}

export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface LowDiffRange {
  startDate: string;
  endDate: string;
  consecutiveDays: number;
}

export interface DataPointDetail {
  binNumber: string;
  recordDate: string;
  avgDiff: number;
  avgCoreTemp: number;
  avgSurfaceTemp: number;
  inLowDiffRange: boolean;
  consecutiveDays?: number;
}

export interface BrushRange {
  startIndex: number;
  endIndex: number;
  startDate: string;
  endDate: string;
}
