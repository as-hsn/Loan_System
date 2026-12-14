import type { LoanRecord } from "../domain/models/DecisionResult";

export interface LoanApplicationRepository {
  list(): Promise<LoanRecord[]>;
  saveMany(records: LoanRecord[]): Promise<void>;
  update(record: LoanRecord): Promise<void>;
  edit(record: LoanRecord): Promise<void>;
  deleteById(id: string): Promise<void>;
  clearDemoRecords(): Promise<number>;
}