import "server-only";
import type { Collection } from "mongodb";
import { getMongoDb } from "../lib/mongodb";
import type { LoanRecord } from "../domain/models/DecisionResult";
import type { LoanApplicationRepository } from "./LoanApplicationRepository";

export class MongoLoanApplicationRepository implements LoanApplicationRepository {
  private collection(): Collection<LoanRecord> {
    return getMongoDb().collection<LoanRecord>("loan_applications");
  }

  async list() {
    return this.collection()
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
  }

  async saveMany(records: LoanRecord[]) {
    if (records.length) await this.collection().insertMany(records);
  }

  async update(record: LoanRecord) {
    const updated = await this.collection().replaceOne(
      { id: record.id, "result.decision": "Refer to Underwriter" },
      record,
      { upsert: false },
    );
    if (!updated.matchedCount) {
      throw new Error(
        "Referral has already been resolved or was not found.",
      );
    }
  }

  async edit(record: LoanRecord): Promise<void> {
    const updated = await this.collection().replaceOne(
      { id: record.id },
      record,
      { upsert: false },
    );
    if (!updated.matchedCount) {
      throw new Error("Application not found.");
    }
  }

  async deleteById(id: string): Promise<void> {
    await this.collection().deleteOne({ id });
  }

  async clearDemoRecords() {
    const removed = await this.collection().deleteMany({ isDemo: true });
    return removed.deletedCount;
  }
}