import type { CaseData } from "../data/sampleCases";

interface Props {
  caseData: CaseData;
}

const employmentLabel: Record<string, string> = {
  SALARIED: "Salaried",
  GIG_WORKER: "Gig Worker",
  MICRO_VENDOR: "Micro Vendor",
  SELF_EMPLOYED: "Self-Employed",
  AGRICULTURALIST: "Agriculturalist",
};

export default function ApplicantProfile({ caseData }: Props) {
  const { applicant, loanAmount, currency } = caseData;

  return (
    <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-4 space-y-3 shadow-sm">
      {/* Name, ID, and Tier badge */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-cockpit-text text-base font-bold leading-tight font-display">
            {applicant.name}
          </h2>
          <p className="text-cockpit-mut text-[11px] font-mono mt-0.5">
            {applicant.applicationId} &middot; {employmentLabel[applicant.employmentType] ?? applicant.employmentType}
          </p>
        </div>

        {applicant.creditTier && (
          <span
            className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-mono font-bold border ${
              applicant.creditTier === "TIER_1_PRIME"
                ? "border-status-approved/30 text-status-approved bg-status-approved/10"
                : applicant.creditTier === "TIER_4_SUBPRIME"
                ? "border-status-declined/30 text-status-declined bg-status-declined/10"
                : "border-status-referred/30 text-status-referred bg-status-referred/10"
            }`}
          >
            {applicant.creditTier.replace(/_/g, " ")}
          </span>
        )}
      </div>

      {/* Key metrics grid */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-lg bg-cockpit-bg border border-cockpit-line p-2.5">
          <span className="text-[10px] uppercase font-mono text-cockpit-mut block">
            Declared Inflow
          </span>
          <span className="font-mono font-semibold text-cockpit-text">
            {currency} {applicant.monthlyIncome.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="rounded-lg bg-cockpit-bg border border-cockpit-line p-2.5">
          <span className="text-[10px] uppercase font-mono text-cockpit-mut block">
            Requested Loan
          </span>
          <span className="font-mono font-semibold text-cockpit-text">
            {currency} {loanAmount.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="rounded-lg bg-cockpit-bg border border-cockpit-line p-2.5">
          <span className="text-[10px] uppercase font-mono text-cockpit-mut block">
            Tenure
          </span>
          <span className="font-mono font-semibold text-cockpit-text">
            {caseData.loanTenorMonths} Months
          </span>
        </div>
      </div>
    </div>
  );
}
