export type EventType =
  | 'college fest'
  | 'workshop'
  | 'birthday party'
  | 'wedding function'
  | 'other';

export type VenueType = 'indoor' | 'outdoor';

export type VolunteerLanguage = 'English' | 'Hinglish' | 'Marathi';

export interface EventInput {
  eventName?: string;
  eventType: EventType;
  date: string; // YYYY-MM-DD
  totalBudget: number; // INR
  guests: number;
  city?: string;
  venueType?: VenueType;
  durationHours?: number;
}

export interface MastermindStep {
  id: string;
  title: string;
  instructions: string;
  assigned_to: string;
}

export interface ScheduleItem {
  start_time: string; // HH:MM (24h)
  end_time: string; // HH:MM (24h)
  activity: string;
  owner: string;
}

export interface BudgetItem {
  category: string;
  min: number;
  likely: number;
  max: number;
  percent: number;
  notes: string;
}

export interface ChecklistItem {
  id: string;
  task: string;
  deadline: string; // YYYY-MM-DD
  priority: 'high' | 'medium' | 'low';
  assignee: string;
  done: boolean;
}

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low';
export type IssueSection =
  | 'schedule'
  | 'budget'
  | 'checklist'
  | 'permissions'
  | 'safety'
  | 'general';

export interface ReviewIssue {
  id: string;
  severity: IssueSeverity;
  section: IssueSection;
  problem: string;
  suggested_fix: string;
  confirmed_by_code?: boolean;
}

export interface DevilsAdvocateReview {
  approved: boolean;
  risk_score: number;
  issues: ReviewIssue[];
}

export interface CodeCheckResult {
  passed: boolean;
  likelyTotal: number;
  minTotal: number;
  maxTotal: number;
  percentTotal: number;
  contingencyPercent: number;
  confirmedIssues: ReviewIssue[];
  indiaFlags: IndiaFlag[];
}

export interface IndiaFlag {
  category: 'weather' | 'academic' | 'festival' | 'permissions' | 'power' | 'safety';
  level: 'alert' | 'advisory' | 'ok';
  title: string;
  detail: string;
}

export interface PlanDraft {
  round: number;
  label: string;
  schedule: ScheduleItem[];
  budget: BudgetItem[];
  checklist: ChecklistItem[];
  codeChecks: CodeCheckResult;
  review: DevilsAdvocateReview;
  createdAt: string;
}

export interface PartialDraftPayload {
  round: number;
  schedule: ScheduleItem[];
  budget: BudgetItem[];
  checklist: ChecklistItem[];
  codeChecks: CodeCheckResult;
}

export type AgentName = 'Mastermind' | 'Workhorse' | "Devil's Advocate" | 'Verifier';

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  round: number;
  agent: AgentName;
  headline: string;
  detail: string;
  status: 'working' | 'done' | 'warning' | 'approved' | 'rejected';
  issues?: ReviewIssue[];
}

export interface FullPlanResult {
  id?: string;
  savedAt?: string;
  input: EventInput;
  steps: MastermindStep[];
  drafts: PlanDraft[];
  finalDraft: PlanDraft;
  verified: boolean; // Quality Gate: DA approved AND codeChecks.passed AND schemaValid
  schemaValid?: boolean;
  revisionsCount: number;
  logs: AgentLogEntry[];
  isSample?: boolean;
  actualSpend?: Record<string, number>;
}

export interface MurphyScenario {
  id: string;
  scenario: string;
  survives: boolean;
  impact: string;
  fallback_plan: string;
  patched?: boolean;
}

export interface MurphyReport {
  resilience_score: number;
  scenarios: MurphyScenario[];
}

export interface TugOfWarCut {
  category: string;
  old_likely: number;
  new_likely: number;
  saved_inr: number;
  reason: string;
  regret_score: number;
}

export interface TugOfWarResult {
  cut_percent: number;
  new_budget_total: number;
  summary: string;
  updated_budget: BudgetItem[];
  cuts_explained: TugOfWarCut[];
}

export interface AppealDebateTurn {
  agent: 'Mastermind' | 'Workhorse' | "Devil's Advocate";
  message: string;
}

export interface AppealResult {
  appeal_text: string;
  verdict: 'conceded' | 'conditional' | 'rejected_with_tradeoff';
  debate: AppealDebateTurn[];
  exact_cost_delta_inr: number;
  risk_delta: string;
  proposed_compromise: string;
  updated_budget?: BudgetItem[];
  updated_checklist?: ChecklistItem[];
}

export interface LiveDelaySlot extends ScheduleItem {
  status: 'completed' | 'shifted' | 'compressed' | 'unchanged';
  change_note: string;
}

export interface LiveDelayResult {
  delay_minutes: number;
  impact_summary: string;
  adjusted_schedule: LiveDelaySlot[];
}

export interface CourtCharge {
  id: string;
  charge_title: string;
  severity: 'critical' | 'high' | 'medium';
  prosecution_argument: string;
  workhorse_defense: string;
}

export interface AgentCourtResult {
  verdict: 'Guilty' | 'Not guilty' | 'Plea deal with fixes';
  verdict_summary: string;
  charges: CourtCharge[];
  plea_fixes_note: string;
  plea_checklist?: ChecklistItem[];
}

export interface TomorrowHeadlineResult {
  masthead: string;
  issue_line: string;
  dateline: string;
  headline: string;
  subheadline: string;
  story_paragraphs: string[];
  prevention_title: string;
  prevention_fixes: string[];
}

export interface GuestPersonaReview {
  id: string;
  persona_name: string;
  archetype: string;
  review: string;
  happiness_score: number;
  complaint: string;
  fix_suggestion: string;
  fixed?: boolean;
}

export interface GuestPersonasResult {
  overall_happiness_score: number;
  personas: GuestPersonaReview[];
}

export interface CrowdEnergyPoint {
  time_label: string;
  activity: string;
  energy_score: number;
  queue_pressure: number;
  zone_type: 'peak' | 'steady' | 'dead_zone' | 'rush_point';
  alert_note: string;
}

export interface CrowdEnergyResult {
  points: CrowdEnergyPoint[];
  suggested_tweaks: string[];
}

export interface SwapOption {
  tier: 'cheaper' | 'same' | 'premium';
  label: string;
  new_likely: number;
  cost_delta_inr: number;
  happiness_delta: string;
  risk_delta: string;
  notes: string;
}

export interface CategorySwapGroup {
  category: string;
  current_likely: number;
  options: SwapOption[];
}

export interface SwapMarketResult {
  categories: CategorySwapGroup[];
}

export interface TranslatedVolunteerBundle {
  language: VolunteerLanguage;
  tasks: Record<string, string>;
  schedule_labels: Record<string, string>;
  runsheet_header: string;
}

// === NEW FEATURE TYPES ===

export interface VendorQuoteTemplate {
  category: string;
  budget_range_inr: string;
  whatsapp_rfq: string;
  email_subject: string;
  email_body: string;
  key_requirements: string[];
}

export interface VendorQuoteKitResult {
  templates: VendorQuoteTemplate[];
}

export interface SponsorTier {
  tier: 'Bronze' | 'Silver' | 'Gold';
  suggested_inr: number;
  benefits: string[];
}

export interface SponsorPitchResult {
  tiers: SponsorTier[];
  pitch_subject: string;
  pitch_email: string;
  target_sponsorship_inr: number;
}

export interface SpendRebalanceSuggestion {
  trim_category: string;
  trim_by_inr: number;
  new_likely_inr: number;
  rationale: string;
}

export interface SpendRebalanceResult {
  overspend_total_inr: number;
  summary: string;
  suggestions: SpendRebalanceSuggestion[];
}

export interface EmceeCue {
  time: string;
  segment: string;
  cue_type: 'opening' | 'transition' | 'food' | 'safety' | 'spotlight' | 'closing';
  spoken_line: string;
  stage_note: string;
}

export interface EmceeScriptResult {
  cues: EmceeCue[];
}

export interface InviteStudioResult {
  tone: 'fun' | 'formal' | 'hype';
  language: VolunteerLanguage;
  headline: string;
  invite_text: string;
  dress_code_or_note: string;
  rsvp_line: string;
}

export interface SafetyPackResult {
  emergency_contacts: Array<{ role: string; placeholder: string }>;
  crowd_control_points: string[];
  fire_and_medical_plan: string[];
  accessibility_checklist: Array<{ id: string; item: string; checked: boolean }>;
}

export interface SavedPlanRecord {
  id: string;
  name: string;
  savedAt: string;
  plan: FullPlanResult;
  happinessScore?: number | null;
  resilienceScore?: number | null;
}

export interface SelfTestCheckResult {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'pass' | 'fail';
  durationMs?: number;
  detail: string;
  fixActionLabel?: string;
  fixType?: 'retry_ping' | 'fallback_storage' | 'reset_theme' | 'none';
}
