import type { ApplicationInput } from './LoanApplication'
export type Decision = 'Approve' | 'Refer to Underwriter' | 'Decline'
export type RuleStatus = 'pass' | 'fail' | 'refer'
export interface AuditLogEntry { readonly rule: string; readonly status: RuleStatus; readonly reason: string; readonly timestamp: string; readonly actual?: string; readonly required?: string }
export interface DecisionResult { readonly decision: Decision; readonly reasons: readonly string[]; readonly annualRate: number; readonly monthlyInstalment: number; readonly dti: number; readonly ltv: number | null; readonly affordabilityLimit: number; readonly audit: readonly AuditLogEntry[] }
export interface LoanRecord { id: string; createdAt: string; application: ApplicationInput; result: DecisionResult; isDemo?: boolean; ownerId?: string }
