import { LoanApplicationBuilder } from "../builder/LoanApplicationBuilder";
import type { ApplicationInput } from "../models/LoanApplication";
import type { LoanRecord } from "../models/DecisionResult";
import type { LoanApplicationRepository } from "../../db/LoanApplicationRepository";
import {
  AutoLoanProcessor,
  HomeLoanProcessor,
  PersonalLoanProcessor,
} from "../processors/LoanProcessor";

export class LoanOriginationService {
  constructor(private readonly repository: LoanApplicationRepository) {}

  async list() {
    return this.repository.list();
  }

  evaluateInputs(
    inputs: ApplicationInput[],
    isDemo = false,
    ownerId?: string,
  ): LoanRecord[] {
    return inputs.map((input) => {
      const application = LoanApplicationBuilder.from(input);
      const processor =
        application.input.product === "auto"
          ? new AutoLoanProcessor()
          : application.input.product === "home"
            ? new HomeLoanProcessor()
            : new PersonalLoanProcessor();
      return {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        application: { ...application.input },
        result: processor.process(application),
        ...(isDemo ? { isDemo: true } : {}),
        ...(ownerId ? { ownerId } : {}),
      };
    });
  }

  async submit(
    inputs: ApplicationInput[],
    isDemo = false,
    ownerId?: string,
  ): Promise<LoanRecord[]> {
    const records = this.evaluateInputs(inputs, isDemo, ownerId);
    await this.repository.saveMany(records);
    return records;
  }
}