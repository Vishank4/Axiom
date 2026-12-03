import { useState, useEffect } from "react";
import type { CaseData } from "../data/sampleCases";
import { HelpCircle, ChevronDown, ChevronRight, Scale, ShieldCheck, TrendingUp, DollarSign, Calculator } from "lucide-react";

interface Props {
  caseData: CaseData;
  decodeMode?: boolean;
}

export default function ExplainabilityGuide({ caseData, decodeMode = false }: Props) {
  const [isOpen, setIsOpen] = useState(decodeMode);
  const [selectedTopic, setSelectedTopic] = useState<string>("score");

  useEffect(() => {
    setIsOpen(decodeMode);
  }, [decodeMode]);

  const proof = caseData.proofPolicy;
  const isSufficient = proof ? proof.is_sufficient : true;

  const topics = [
    {
      id: "score",
      title: "Credit Score & Default Risk",
      icon: TrendingUp,
      headline: `Score ${caseData.creditScore} · Tier: ${caseData.applicant.creditTier || "PRIME"}`,
      why: "Traditional AI often produces arbitrary numbers. We calculate a calibrated 300–900 credit score equivalent tied directly to real-world default probability with 21 monotonic business constraints (e.g. higher savings must strictly improve the score).",
      meaning:
        caseData.creditScore >= 750
          ? `With a score of ${caseData.creditScore}, the applicant demonstrates strong liquidity and low risk of missed payments. They qualify for automated approval at competitive interest rates.`
          : caseData.creditScore >= 620
          ? `With a score of ${caseData.creditScore}, the applicant has moderate income volatility. A senior credit officer reviews capacity before extending credit.`
          : `Score of ${caseData.creditScore} indicates elevated payment strain or document inconsistencies, exceeding automated underwriting risk tolerance.`,
    },
    {
      id: "shap",
      title: "SHAP Factor Attribution",
      icon: Scale,
      headline: "Why Positive & Negative Bars Exist",
      why: "Banking regulations (including RBI guidelines and Fair Lending laws) strictly prohibit black-box AI decisions. SHAP explains the exact mathematical push and pull of each financial factor on the borrower's score.",
      meaning:
        "Green bars represent positive habits (like maintaining a healthy bank balance or steady salary credits) that improve creditworthiness. Red bars represent risk factors (such as existing loan EMIs, irregular gig payouts, or low balance days) that reduce capacity.",
    },
    {
      id: "proof_volume",
      title: "Proof Volume & Turnover Sizing",
      icon: Calculator,
      headline: proof
        ? `Coverage: ${(proof.coverage_ratio * 100).toFixed(0)}% · ${proof.status.replace(/_/g, " ")}`
        : "Minimum Financial Turnover Requirement",
      why: "A single small transaction receipt (e.g. ₹2,000) does not prove continuous repayment capacity for a multi-lakh loan. Lenders require verified inflow evidence proportional to the monthly installment (EMI).",
      meaning: proof
        ? proof.plain_english_summary
        : `For a requested loan of INR ${caseData.loanAmount.toLocaleString("en-IN")}, underwriters verify that monthly inflows are at least 2.5x the estimated EMI to prevent borrower distress.`,
    },
    {
      id: "dti",
      title: "Debt-to-Income (DTI) Obligation",
      icon: DollarSign,
      headline: "40% Prudent Lending Threshold",
      why: "Lenders measure the share of monthly income already committed to rent, utilities, and previous EMIs to ensure the borrower is not over-leveraged.",
      meaning:
        "Borrowers should ideally spend less than 40% of their monthly income on debt payments. This preserves at least 60% of their cash for groceries, healthcare, and emergencies so they can pay installments on time.",
    },
    {
      id: "forensics",
      title: "Document Forensics & Arithmetic Gate",
      icon: ShieldCheck,
      headline: "Integrity Gate Before Machine Learning",
      why: "Fraudsters often edit bank statements or screenshots with Canva or Photoshop, or manufacture fake round-trip transfers with friends to create artificial turnover.",
      meaning:
        "Every file is inspected for PDF metadata signatures, pixel compression artifacts, duplicate hashes across past borrowers, and mathematical balance continuity (Opening + Credits - Debits == Closing). If mathematics fails, the case is stopped immediately before ML scoring.",
    },
  ];

  const currentTopic = topics.find((t) => t.id === selectedTopic) || topics[0];
  const CurrentIcon = currentTopic.icon;

  return (
    <div className="rounded-xl border border-cockpit-line bg-cockpit-card shadow-sm overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-cockpit-bg/50 hover:bg-cockpit-bg/80 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          <HelpCircle size={15} className="text-vermilion" />
          <div>
            <h3 className="text-xs font-semibold text-cockpit-text flex items-center gap-2">
              Why We Calculate This
              <span className="text-[10px] font-normal text-cockpit-mut font-mono">
                Plain English Justifications
              </span>
            </h3>
            <p className="text-[11px] text-cockpit-mut mt-0.5">
              Transparent, non-technical explanations for every score and underwriting rule
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isSufficient && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800/60 text-amber-300">
              Proof Alert
            </span>
          )}
          {isOpen ? <ChevronDown size={14} className="text-cockpit-mut" /> : <ChevronRight size={14} className="text-cockpit-mut" />}
        </div>
      </button>

      {isOpen && (
        <div className="p-4 space-y-4 border-t border-cockpit-line">
          {/* Topic Selector Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto dark-scroll pb-1">
            {topics.map((t) => {
              const Icon = t.icon;
              const isSelected = selectedTopic === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTopic(t.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-all ${
                    isSelected
                      ? "bg-vermilion text-white font-semibold shadow-xs"
                      : "bg-cockpit-bg text-cockpit-mut hover:text-cockpit-text border border-cockpit-line"
                  }`}
                >
                  <Icon size={12} />
                  <span>{t.title}</span>
                </button>
              );
            })}
          </div>

          {/* Active Topic Explainer Card */}
          <div className="rounded-lg bg-cockpit-bg p-3.5 border border-cockpit-line space-y-3">
            <div className="flex items-start justify-between gap-2 border-b border-cockpit-line/60 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-vermilion/10 text-vermilion flex items-center justify-center shrink-0">
                  <CurrentIcon size={13} />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-cockpit-text">{currentTopic.title}</h4>
                  <p className="text-[11px] font-mono text-cockpit-mut">{currentTopic.headline}</p>
                </div>
              </div>
            </div>

            {/* Why it is calculated */}
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-cockpit-mut font-semibold flex items-center gap-1">
                <span>1. Why is this calculated?</span>
              </span>
              <p className="text-xs text-cockpit-text/90 leading-relaxed pl-2 border-l-2 border-cockpit-line">
                {currentTopic.why}
              </p>
            </div>

            {/* What it means in this case */}
            <div className="space-y-1 pt-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-vermilion font-semibold flex items-center gap-1">
                <span>2. What it means for this applicant:</span>
              </span>
              <p className="text-xs text-cockpit-text leading-relaxed pl-2 border-l-2 border-vermilion/60 bg-cockpit-card/40 p-2 rounded-r">
                {currentTopic.meaning}
              </p>
            </div>

            {/* Additional suggestions if insufficient proof is selected */}
            {currentTopic.id === "proof_volume" && proof && !proof.is_sufficient && (
              <div className="p-2.5 rounded bg-amber-950/40 border border-amber-800/60 space-y-1.5 text-xs">
                <span className="font-semibold text-amber-200 text-[11px] block">
                  Action Required for Loan Approval:
                </span>
                <ul className="list-disc list-inside space-y-1 text-amber-300/90 text-[11px]">
                  {proof.suggested_actions.map((act, i) => (
                    <li key={i}>{act}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
