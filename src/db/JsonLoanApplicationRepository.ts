import "server-only";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import type { LoanRecord } from "../domain/models/DecisionResult";
import type { LoanApplicationRepository } from "./LoanApplicationRepository";

const file = path.join(process.cwd(), "data", "loans.json");
let writes: Promise<void> = Promise.resolve();

export class JsonLoanApplicationRepository implements LoanApplicationRepository {
  async list(): Promise<LoanRecord[]> {
    try {
      const value: unknown = JSON.parse(await readFile(file, "utf8"));
      if (!Array.isArray(value)) throw new Error("Invalid loan store");
      return value as LoanRecord[];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }
  }

  async saveMany(records: LoanRecord[]): Promise<void> {
    const operation = writes.then(async () => {
      await mkdir(path.dirname(file), { recursive: true });
      const current = await this.list();
      await this.write([...records, ...current]);
    });
    writes = operation.catch(() => {});
    return operation;
  }

  async update(record: LoanRecord): Promise<void> {
    const operation = writes.then(async () => {
      const current = await this.list();
      const index = current.findIndex((item) => item.id === record.id);
      if (
        index < 0 ||
        current[index].result.decision !== "Refer to Underwriter"
      ) {
        throw new Error(
          "Referral has already been resolved or was not found.",
        );
      }
      current[index] = record;
      await this.write(current);
    });
    writes = operation.catch(() => {});
    return operation;
  }

  async edit(record: LoanRecord): Promise<void> {
    const operation = writes.then(async () => {
      const current = await this.list();
      const index = current.findIndex((item) => item.id === record.id);
      if (index < 0) {
        throw new Error("Application not found.");
      }
      current[index] = record;
      await this.write(current);
    });
    writes = operation.catch(() => {});
    return operation;
  }

  async deleteById(id: string): Promise<void> {
    const operation = writes.then(async () => {
      const current = await this.list();
      await this.write(current.filter((record) => record.id !== id));
    });
    writes = operation.catch(() => {});
    return operation;
  }

  async clearDemoRecords(): Promise<number> {
    let removed = 0;
    const operation = writes.then(async () => {
      const current = await this.list();
      const remaining = current.filter((record) => !record.isDemo);
      removed = current.length - remaining.length;
      await this.write(remaining);
    });
    writes = operation.catch(() => {});
    await operation;
    return removed;
  }

  private async write(records: LoanRecord[]) {
    await mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${crypto.randomUUID()}.tmp`;
    await writeFile(tmp, JSON.stringify(records, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
    await rename(tmp, file);
  }
}