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

const tierColor: Record<string, string> = {
  TIER_1_PRIME: "text-emerald-clean border-emerald-clean",
  TIER_2_NEAR_PRIME: "text-amber-warm border-amber-warm",
  TIER_3_BORDERLINE: "text-amber-warm border-amber-warm",
  TIER_4_SUBPRIME: "text-crimson-warn border-crimson-warn",
};

export default function ApplicantProfile({ caseData }: Props) {
  const { applicant, loanAmount, currency } = caseData;

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5 space-y-4">
      {/* Name & ID row */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-warm-bone text-lg font-semibold leading-tight">
            {applicant.name}
          </h2>
          <p className="text-muted-foreground text-xs font-mono mt-0.5">
            {applicant.applicationId}
          </p>
        </div>

        {/* Employment badge */}
        <span className="shrink-0 rounded-md border border-border-subtle bg-surface-elevated px-2.5 py-1 text-xs font-medium text-warm-bone/70">
          {employmentLabel[applicant.employmentType] ?? applicant.employmentType}
        </span>
      </div>

      {/* Key metrics row */}
      <div className="grid grid-cols-3 gap-3">
        <Metric
          label="Monthly Income"
          value={`${currency} ${applicant.monthlyIncome.toLocaleString("en-IN")}`}
          mono
        />
        <Metric
          label="Loan Requested"
          value={`${currency} ${loanAmount.toLocaleString("en-IN")}`}
          mono
        />
        <Metric
          label="Loan Tenor"
          value={`${caseData.loanTenorMonths} mo`}
          mono
        />
      </div>

      {/* Demographic flags — shown only for fairness audit visibility */}
      <div className="flex flex-wrap gap-2 pt-1">
        {applicant.gender && (
          <Tag label={applicant.gender} />
        )}
        {applicant.ageGroup && (
          <Tag label={applicant.ageGroup} />
        )}
        {applicant.geography && (
          <Tag label={applicant.geography} />
        )}
        {applicant.creditTier && (
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
              tierColor[applicant.creditTier] ?? "text-warm-bone/50 border-border-subtle"
            }`}
          >
            {applicant.creditTier.replace(/_/g, " ")}
          </span>
        )}
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg bg-surface-elevated border border-border-subtle p-3">
      <p className="text-[10px] uppercase tracking-widest text-warm-bone/40 mb-1">
        {label}
      </p>
      <p
        className={`text-sm text-warm-bone ${mono ? "font-mono" : "font-medium"}`}
      >
        {value}
      </p>
    </div>
  );
}

function Tag({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-surface-elevated border border-border-subtle px-2.5 py-0.5 text-[11px] text-warm-bone/50">
      {label}
    </span>
  );
}

