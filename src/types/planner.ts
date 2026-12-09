export type CurrencyCode = 'INR' | 'USD';

export type ScriptLanguage = 'en' | 'hi' | 'mr';

export type ScriptLength = 'short' | 'medium' | 'long';

export type ScriptTone = 'formal' | 'energetic' | 'warm' | 'professional';

export interface AnchorScriptOptions {
  length: ScriptLength;
  tone: ScriptTone;
  draftIndex: 0 | 1 | 2; // Draft 1, 2, 3
  includeIcebreaker: boolean;
  simplerWords: boolean;
}

export type AreaUnit = 'sqft' | 'sqm';

export type WeatherCondition = 'sunny' | 'hot' | 'rainy' | 'cloudy';

export interface WeatherReport {
  city: string;
  temperatureC: number;
  humidity?: number;
  rainProbability: number; // 0-100
  condition: WeatherCondition;
  source: 'live' | 'seasonal';
  fetchedAt: string;
}

export interface VenueCapacityInfo {
  areaSqFt: number;
  seatedCapacity: number;
  standingCapacity: number;
  isOverSeated: boolean;
  isOverStanding: boolean;
  excessOverStanding: number;
}

export interface AnchorScriptSection {
  id: string;
  kind: 'emergency' | 'welcome' | 'guestIntro' | 'transitions' | 'engagement' | 'closing';
  title: string;
  timingCue: string;
  stageDirection: string;
  spokenText: string;
  transitions?: {
    slotTime: string;
    sessionTitle: string;
    location: string;
    cueLine: string;
  }[];
  isEmergency?: boolean;
}

export type EngineMode = 'simulation' | 'gemini';

export type AgentId = 'mastermind' | 'workhorse' | 'advocate';

export type PriorityLevel = 'High' | 'Medium' | 'Low';

export type AuditDecision = 'apply' | 'ignore';

export type ChaosScenarioId =
  | 'rainstorm'
  | 'budget-cut'
  | 'surprise-guests'
  | 'vendor-cancelled';

export interface ChaosScenarioMeta {
  id: ChaosScenarioId;
  emoji: string;
  label: string;
  shortDesc: string;
  severityLabel: string;
}

export interface ChaosEventLog {
  scenarioId: ChaosScenarioId;
  emoji: string;
  label: string;
  triggeredAt: string;
  advocateAlert: string;
  mastermindDirective: string;
  workhorseRecovery: string;
  impactMetrics: string[];
}

export interface EventInput {
  eventType: string;
  date: string;
  startTime: string; // "10:00" 24h
  endTime: string;   // "16:00" 24h
  pincode: string;
  state: string;
  district: string;
  taluka: string;
  village: string;
  location: string;
  locationVerified?: boolean;
  gpsCoords?: { lat: number; lon: number };
  venueArea: number;
  areaUnit: AreaUnit;
  currency: CurrencyCode;
  budget: number;
  guests: number;
}

export interface MastermindStep {
  id: string;
  pillar: string;
  directive: string;
  assignedTo: string;
  constraint: string;
}

export interface AuditIssue {
  id: string;
  category: 'Budget' | 'Schedule' | 'Logistics' | 'Weather' | 'Capacity';
  severity: 'critical' | 'warning';
  title: string;
  finding: string;
  impactMetric: string;
  targetAgent: 'Workhorse';
  resolutionSummary: string;
  beforeValue: string;
  afterValue: string;
  riskWeight: number;
  decision: AuditDecision;
}

export interface ScheduleSlot {
  id: string;
  startTime: string; // "09:00" 24h
  endTime: string;   // "09:45" 24h
  v1StartTime?: string;
  v1EndTime?: string;
  title: string;
  description: string;
  owner: string;
  location: string;
  track: string;
  wasRevised?: boolean;
  revisionNote?: string;
  adaptedByChaos?: boolean;
  adaptationNote?: string;
}

export interface BudgetCategory {
  id: string;
  category: string;
  amount: number;
  v1Amount: number;
  notes: string;
  color: string;
  wasRevised?: boolean;
  adaptedByChaos?: boolean;
  adaptationNote?: string;
}

export interface ChecklistTask {
  id: string;
  title: string;
  category: string;
  priority: PriorityLevel;
  dueLabel: string;
  completed: boolean;
  addedByAudit?: boolean;
  adaptedByChaos?: boolean;
  adaptationNote?: string;
}

export interface WarRoomTimeline {
  mastermindSummary: string;
  mastermindMetrics: {
    perGuestBudget: number;
    targetReservePct: number;
    plannedDurationHours: number;
    riskTier: 'Low' | 'Moderate' | 'High Complexity';
  };
  mastermindSteps: MastermindStep[];
  workhorseV1Summary: string;
  workhorseV1Stats: {
    draftTotalBudget: number;
    overspendAmount: number;
    clashCount: number;
    missingEssentialsCount: number;
  };
  advocateSummary: string;
  auditIssues: AuditIssue[];
  workhorseV2Summary: string;
  chaosEvent?: ChaosEventLog;
}

export interface EventPlan {
  id: string;
  generatedAt: string;
  engineUsed: EngineMode;
  fallbackNotice?: string;
  input: EventInput;
  weather: WeatherReport;
  capacity: VenueCapacityInfo;
  warRoom: WarRoomTimeline;
  schedule: ScheduleSlot[];
  budget: BudgetCategory[];
  checklist: ChecklistTask[];
}
