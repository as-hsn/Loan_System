import { ArrowRight, GitBranch, Layers3, Network, Workflow } from 'lucide-react'

const actors = [
  { actor: 'Applicant', actions: ['Create an account and sign in', 'Submit a loan application', 'Add co-applicant or collateral details', 'View personal application history', 'Edit profile and change password'] },
  { actor: 'Loan officer', actions: ['Evaluate an application', 'Run the three repeatable demo cases', 'Review shared application history'] },
  { actor: 'Underwriter', actions: ['Inspect referred applications and rule evidence', 'Approve or decline a referral with an audit note'] },
  { actor: 'Credit bureau', actions: ['Provide an external credit score (entered manually in this demonstration)'] },
]

const rubric = [
  { heading: 'OOP pillars', rows: [
    ['Encapsulation', 'LoanApplication.ts — validated input is copied into a frozen value; DecisionResult.ts exposes readonly result/audit types.'],
    ['Inheritance', 'LoanProcessor.ts — abstract base with PersonalLoanProcessor, AutoLoanProcessor, and HomeLoanProcessor subclasses.'],
    ['Polymorphism', 'LoanProcessor.ts — subclasses provide product-specific eligibility rules and annual rate calculations.'],
    ['Abstraction', 'Specification.ts — Specification<T> contract; LoanProcessor.ts — abstract processing policy.'],
  ] },
  { heading: 'Design patterns', rows: [
    ['Specification', 'specifications/Specification.ts — isSatisfiedBy() plus AndSpecification, OrSpecification, and NotSpecification combinators.'],
    ['Chain of Responsibility', 'chain/EvaluationHandler.ts — ordered handlers append pass, fail, or refer evidence to the audit.'],
    ['Builder', 'builder/LoanApplicationBuilder.ts — build() validates required values and optional collateral/co-applicant fields.'],
    ['Template Method', 'processors/LoanProcessor.ts — process() validates product, prices EMI, evaluates the handler chain, then freezes the decision and audit.'],
  ] },
  { heading: 'Application boundaries', rows: [
    ['Use case service', 'engine/LoanOriginationService.ts — builds applications, selects processors, persists decisions.'],
    ['Persistence contract', 'db/LoanApplicationRepository.ts — repository abstraction; MongoLoanApplicationRepository.ts and JsonLoanApplicationRepository.ts are adapters.'],
    ['HTTP boundary', 'app/api/applications/route.ts — authenticated reads and role-authorized create, demo, delete, and referral operations.'],
  ] },
]

export function ArchitectureView() {
  return <section className="architecture" aria-labelledby="architecture-title">
    <div className="section-heading"><div><span className="eyebrow">SYSTEM REFERENCE</span><h2 id="architecture-title">Architecture & rubric guide</h2><p>Use this map to walk through the design patterns, code locations, and diagram actors.</p></div></div>
    <div className="arch-card"><span className="arch-icon"><Workflow size={20}/></span><div><h3>Activity diagram summary</h3><p>Application intake → builder validation → product processor selection → instalment/pricing calculation → sequential rule evaluation → decision and immutable audit → repository persistence → history and review.</p><div className="flow">{['Application intake', 'Builder validation', 'Select product processor', 'Calculate pricing & EMI', 'Run rule chain', 'Decision & audit', 'Save to repository'].map((item, index) => <span key={item}>{index > 0 && <ArrowRight size={14}/>}<b>{item}</b></span>)}</div></div></div>
    <div className="arch-card"><span className="arch-icon"><Network size={20}/></span><div><h3>Use case mapping</h3><p>Actors and responsibilities for a use case diagram. The credit bureau is conceptual in this demo; staff enter its score in the application form.</p><div className="actor-grid">{actors.map(item => <div key={item.actor}><strong>{item.actor}</strong><ul>{item.actions.map(action => <li key={action}>{action}</li>)}</ul></div>)}</div></div></div>
    <div className="arch-card"><span className="arch-icon"><Layers3 size={20}/></span><div><h3>Code walkthrough</h3><p>Exact implementation locations for the object-oriented pillars, patterns, and application boundaries.</p><div className="rubric-groups">{rubric.map(group => <section key={group.heading}><h4>{group.heading}</h4><dl>{group.rows.map(([name, description]) => <div key={name}><dt>{name}</dt><dd>{description}</dd></div>)}</dl></section>)}</div></div></div>
    <div className="arch-note"><GitBranch size={17}/> Storage selection is automatic: MongoDB Atlas when reachable, otherwise the local JSON preview store. Authentication uses Better Auth with MongoDB when configured and its in-memory development adapter when no URI is present.</div>
  </section>
}
