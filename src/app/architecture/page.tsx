import Link from 'next/link';
import {
  ArrowLeft,
  Compass,
  Layers,
  ListChecks,
  Sparkles,
} from 'lucide-react';

const architectureBlocks = [
  {
    name: 'Workspace & Pages (Next.js App Router)',
    summary:
      'Handles navigation, session checks, role-based views, application intake/evaluation, application history, profile settings, and this architecture guide.',
  },
  {
    name: 'API & Access Control',
    summary:
      'Authenticates users, enforces role permissions (Applicant, Loan Officer, Underwriter), and processes application creation, demo runs, referrals, and profile updates.',
  },
  {
    name: 'Loan Evaluation Engine',
    summary:
      'Validates applicant and loan details, applies product-specific rules and pricing (Personal, Auto, Home), calculates instalments/ratios, and records every rule check.',
  },
  {
    name: 'Storage & Auth Adapters',
    summary:
      'Connects to MongoDB Atlas when configured and falls back to a local store when unset, keeping sessions and application records persistent.',
  },
];

const featuresList = [
  {
    title: 'Multi-Product Loan Intake & Evaluation',
    description:
      'Create loan applications for Personal, Auto, or Home loans, optionally include co-applicant or collateral details, and run instant eligibility and pricing checks.',
  },
  {
    title: 'Clear Outcomes & Rule Breakdown',
    description:
      'Every evaluation produces an Approved, Referred, or Declined status along with the specific rule results and audit trail behind the decision.',
  },
  {
    title: 'Role-Based Workflows',
    description:
      'Applicants manage their own submissions and profile; Loan Officers evaluate applications and run repeatable demo cases; Underwriters review and decide on referred loans.',
  },
  {
    title: 'Quick Demo Cases & Guided Help',
    description:
      'Load or trigger ready-made demo scenarios to test outcomes quickly, review past applications in one list, and use the built-in FAQ assistant for quick answers.',
  },
];

const howToUseGuides = [
  {
    role: 'Getting Started & Applicants',
    steps: [
      'Sign up or log in with your account and check your profile details or password if needed.',
      'Open the application form, choose a loan product, fill in applicant and loan details (plus optional co-applicant/collateral info), and submit for evaluation.',
      'Check your decision status and rule breakdown, then track your submitted applications anytime in the Applications list.',
    ],
  },
  {
    role: 'Loan Officers',
    steps: [
      'Enter test or real applicant data to evaluate how different amounts, incomes, or credit scores affect the outcome.',
      'Use the demo cases to quickly demonstrate Approved, Referred, and Declined flows without re-entering data manually.',
      'Review application records and audit details across the workspace.',
    ],
  },
  {
    role: 'Underwriters',
    steps: [
      'Filter or open applications marked as Referred for review.',
      'Inspect the applicant details and which rules triggered the referral.',
      'Approve or decline the referred application and record a clear review note.',
    ],
  },
];

export default function Architecture() {
  return (
    <section
      className="p-6 sm:p-8 space-y-6 max-w-6xl mx-auto"
      aria-labelledby="architecture-title"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <span className="text-xs font-semibold tracking-wider uppercase text-emerald-700">
            System Overview
          </span>
          <h2 id="architecture-title" className="text-2xl font-bold tracking-tight">
            Software Architecture, Features &amp; How to Use
          </h2>
          <p className="text-sm text-slate-600">
            How the Loan Origination System is organized, what features it provides, and how to use it day to day.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-xs hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back to Homepage</span>
        </Link>
      </div>

      <div className="p-5 sm:p-6 rounded-xl border border-slate-200 bg-white space-y-4">
        <div className="flex items-center gap-2.5">
          <Layers size={20} className="text-emerald-700 shrink-0" />
          <div>
            <h3 className="text-lg font-semibold">Software Architecture</h3>
            <p className="text-sm text-slate-600">
              High-level parts of the system and how responsibilities are separated.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {architectureBlocks.map((block) => (
            <div
              key={block.name}
              className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-4 space-y-1.5"
            >
              <h4 className="text-sm font-semibold text-slate-900">{block.name}</h4>
              <p className="text-sm text-slate-600 leading-relaxed">{block.summary}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="p-5 sm:p-6 rounded-xl border border-slate-200 bg-white space-y-4">
        <div className="flex items-center gap-2.5">
          <Sparkles size={20} className="text-emerald-700 shrink-0" />
          <div>
            <h3 className="text-lg font-semibold">Key Features</h3>
            <p className="text-sm text-slate-600">
              Main capabilities available across the platform.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {featuresList.map((feature) => (
            <div
              key={feature.title}
              className="rounded-lg border border-slate-200/80 p-4 space-y-1.5"
            >
              <h4 className="text-sm font-semibold text-slate-900">{feature.title}</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="p-5 sm:p-6 rounded-xl border border-slate-200 bg-white space-y-4">
        <div className="flex items-center gap-2.5">
          <ListChecks size={20} className="text-emerald-700 shrink-0" />
          <div>
            <h3 className="text-lg font-semibold">How to Use the System</h3>
            <p className="text-sm text-slate-600">
              Step-by-step usage based on what you are trying to do.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {howToUseGuides.map((guide) => (
            <div
              key={guide.role}
              className="rounded-lg border border-slate-200/80 p-4 space-y-2.5"
            >
              <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Compass size={15} className="text-emerald-700 shrink-0" />
                <span>{guide.role}</span>
              </h4>
              <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-600">
                {guide.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}