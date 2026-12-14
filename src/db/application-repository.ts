import "server-only";
import type { LoanRecord } from "../domain/models/DecisionResult";
import type { LoanApplicationRepository } from "./LoanApplicationRepository";
import { JsonLoanApplicationRepository } from "./JsonLoanApplicationRepository";
import { MongoLoanApplicationRepository } from "./MongoLoanApplicationRepository";

type StorageState = { mode: "mongo" | "local" };
const globalStorage = globalThis as typeof globalThis & {
  loanStorageState?: StorageState;
};
const storageState = (globalStorage.loanStorageState ??= {
  mode: process.env.MONGODB_URI ? "mongo" : "local",
});

export function getApplicationStorageMode(): "mongo" | "local" {
  return storageState.mode;
}

export function createApplicationRepository(): LoanApplicationRepository {
  const local = new JsonLoanApplicationRepository();
  if (!process.env.MONGODB_URI || storageState.mode === "local") return local;

  const mongo = new MongoLoanApplicationRepository();
  async function withFallback<T>(
    operation: (repository: LoanApplicationRepository) => Promise<T>,
  ): Promise<T> {
    try {
      return await operation(mongo);
    } catch {
      storageState.mode = "local";
      return operation(local);
    }
  }

  return {
    list: () => withFallback((repository) => repository.list()),
    saveMany: (records: LoanRecord[]) =>
      withFallback((repository) => repository.saveMany(records)),
    update: (record: LoanRecord) =>
      withFallback((repository) => repository.update(record)),
    edit: (record: LoanRecord) =>
      withFallback((repository) => repository.edit(record)),
    deleteById: (id: string) =>
      withFallback((repository) => repository.deleteById(id)),
    clearDemoRecords: () =>
      withFallback((repository) => repository.clearDemoRecords()),
  };
}