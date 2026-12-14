import type { LoanApplication } from '../models/LoanApplication'
import type { ProductRules } from '../models/LoanProduct'

// Specification: individual policies compose without changing the combinators.
export interface Specification<T> { isSatisfiedBy(candidate: T): boolean }
export class AndSpecification<T> implements Specification<T> { constructor(private readonly specs: Specification<T>[]) {} isSatisfiedBy(c: T) { return this.specs.every(s => s.isSatisfiedBy(c)) } }
export class OrSpecification<T> implements Specification<T> { constructor(private readonly specs: Specification<T>[]) {} isSatisfiedBy(c: T) { return this.specs.some(s => s.isSatisfiedBy(c)) } }
export class NotSpecification<T> implements Specification<T> { constructor(private readonly spec: Specification<T>) {} isSatisfiedBy(c: T) { return !this.spec.isSatisfiedBy(c) } }
export class AgeSpecification implements Specification<LoanApplication> { constructor(private rules: ProductRules) {} isSatisfiedBy(a: LoanApplication) { return a.input.age >= this.rules.minAge && a.input.age <= this.rules.maxAge } }
export class CreditSpecification implements Specification<LoanApplication> { constructor(private rules: ProductRules) {} isSatisfiedBy(a: LoanApplication) { return a.input.creditScore >= this.rules.minCredit && (!a.input.coApplicant || a.input.coApplicant.creditScore >= this.rules.minCredit) } }
export class IncomeSpecification implements Specification<LoanApplication> { constructor(private rules: ProductRules) {} isSatisfiedBy(a: LoanApplication) { return a.input.monthlyIncome + (a.input.coApplicant?.income ?? 0) >= this.rules.minIncome } }
export class TenureSpecification implements Specification<LoanApplication> { constructor(private rules: ProductRules) {} isSatisfiedBy(a: LoanApplication) { return a.input.tenureMonths >= this.rules.minTenure && a.input.tenureMonths <= this.rules.maxTenure } }
export class DtiSpecification implements Specification<number> { constructor(private max: number) {} isSatisfiedBy(dti: number) { return dti <= this.max } }
export class LtvSpecification implements Specification<number> { constructor(private max: number) {} isSatisfiedBy(ltv: number) { return ltv <= this.max } }
