// ─────────────────────────────────────────────────────────────────────────────
// Type definitions — match exactly what the components consume
// ─────────────────────────────────────────────────────────────────────────────

export interface SHAPEntry {
  feature: string;
  feature_value: number | string | null;
  shap_value: number;
}

export interface WorkflowNode {
  nodeId: string;
  status: "COMPLETED" | "ACTIVE" | "PENDING" | "SKIPPED" | "ERROR";
  durationMs?: number;
  detail?: string;
}

export interface DocumentField {
  fieldId: string;
  label: string;
  value: string;
  status: "VERIFIED" | "ANOMALOUS" | "UNRESOLVED";
  bbox: { x: number; y: number; w: number; h: number };
}

export interface FraudFlag {
  ruleId: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
  evidence?: string;
}

export interface ReportClaim {
  statement: string;
  status: "VERIFIED" | "UNVERIFIED" | "PARTIAL";
  evidence?: string;
  category: "INCOME" | "OBLIGATION" | "BEHAVIOR" | "INTEGRITY";
}

export interface FairnessGroupRow {
  group: string;
  selectionRate: number;
  approvalCount: number;
  totalCount: number;
  fourFifthsPass: boolean;
}

export interface FairnessMetrics {
  demographicParityDiff: number;
  equalizedOdds: number;
  groups: FairnessGroupRow[];
  overallPassFail: "PASS" | "FAIL";
}

export interface DocumentItem {
  documentId: string;
  documentType: string;
  filename?: string;
  tampered: boolean;
  imageUrl?: string;
  rawText?: string;
  totalAmount?: number;
  confidence?: number;
  fields: DocumentField[];
}

export interface ProofPolicyFactor {
  factor_name: string;
  evaluated_value: string;
  status: string;
  justification: string;
  coverage_pct?: number;
}

export interface ProofPolicyCheck {
  status: string;
  is_sufficient: boolean;
  estimated_monthly_emi: number;
  min_monthly_inflow_required: number;
  min_total_inflow_required: number;
  verified_inflow_total: number;
  coverage_ratio: number;
  document_count: number;
  reasons: string[];
  suggested_actions: string[];
  plain_english_summary: string;
  max_eligible_loan?: number;
  requested_amount?: number;
  tenure_months?: number;
  deficit?: number;
  dynamic_credit_score?: number;
  risk_tier?: string;
  statement_period_months?: number;
  effective_monthly_inflow?: number;
  dti_ratio?: number;
  factors_breakdown?: ProofPolicyFactor[];
}

export interface CaseData {
  caseId: string;
  applicant: {
    applicantId: string;
    applicationId: string;
    name: string;
    employmentType: string;
    monthlyIncome: number;
    gender?: string;
    ageGroup?: string;
    geography?: string;
    creditTier?: string;
  };
  loanAmount: number;
  loanTenorMonths: number;
  currency: string;
  creditScore: number;
  document: DocumentItem;
  documents?: DocumentItem[];
  proofPolicy?: ProofPolicyCheck;
  shapEntries: SHAPEntry[];
  fraud: {
    flags: FraudFlag[];
    overallRisk: string;
  };
  report: {
    summary: string;
    claims: ReportClaim[];
  };
  decision: {
    status: string;
    recommendation: string;
    adverseReasons?: string[];
  };
  workflow: WorkflowNode[];
  fairness: FairnessMetrics;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sample data — 3 representative cases
// ─────────────────────────────────────────────────────────────────────────────

export const SAMPLE_CASES: CaseData[] = [
  // ── Case 1: Sanjay Kumar — SALARIED / TIER_1_PRIME / APPROVED ──────────────
  {
    caseId: "CASE-APP-SANJAY-01",
    applicant: {
      applicantId: "APP-SANJAY-01",
      applicationId: "APP-SANJAY-01",
      name: "Sanjay Kumar",
      employmentType: "SALARIED",
      monthlyIncome: 85000,
      gender: "MALE",
      ageGroup: "30-40",
      geography: "METRO",
      creditTier: "TIER_1_PRIME",
    },
    loanAmount: 250000,
    loanTenorMonths: 18,
    currency: "INR",
    creditScore: 815,
    document: {
      documentId: "DOC-HDFC-SANJAY-01",
      documentType: "BANK_STATEMENT",
      tampered: false,
      fields: [
        { fieldId: "f1", label: "Account Holder", value: "SANJAY KUMAR", status: "VERIFIED", bbox: { x: 48, y: 84, w: 167, h: 24 } },
        { fieldId: "f2", label: "Opening Balance", value: "INR 34,250.00", status: "VERIFIED", bbox: { x: 48, y: 132, w: 132, h: 24 } },
        { fieldId: "f3", label: "Closing Balance", value: "INR 68,140.00", status: "VERIFIED", bbox: { x: 417, y: 132, w: 131, h: 24 } },
        { fieldId: "f4", label: "Salary Credit (May)", value: "INR 84,200.00", status: "VERIFIED", bbox: { x: 268, y: 288, w: 149, h: 24 } },
        { fieldId: "f5", label: "Total Credits", value: "INR 5,10,200.00", status: "VERIFIED", bbox: { x: 48, y: 168, w: 144, h: 24 } },
        { fieldId: "f6", label: "Total Debits", value: "INR 4,76,310.00", status: "VERIFIED", bbox: { x: 239, y: 168, w: 144, h: 24 } },
      ],
    },
    shapEntries: [
      { feature: "avg_monthly_balance", feature_value: 42150, shap_value: 0.382 },
      { feature: "monthly_obligation_ratio", feature_value: 0.141, shap_value: 0.294 },
      { feature: "emi_like_regularity", feature_value: 0, shap_value: 0.210 },
      { feature: "income_stability_index", feature_value: 0.082, shap_value: 0.155 },
      { feature: "balance_volatility", feature_value: 0.041, shap_value: 0.089 },
      { feature: "credit_debit_ratio", feature_value: 1.072, shap_value: 0.062 },
    ],
    fraud: {
      flags: [],
      overallRisk: "CLEAR",
    },
    report: {
      summary:
        "Application evaluated with Credit Score 815 (TIER_1_PRIME) and calibrated default probability of 3.20%. All income, document integrity, and behavioral signals are clean. No adverse flags.",
      claims: [
        {
          statement: "Monthly income of INR 85,000 verified against 6 salary credit cycles.",
          status: "VERIFIED",
          evidence: "Salary credit observed consistently in months 1-6, mean INR 84,533.",
          category: "INCOME",
        },
        {
          statement: "Average Daily Bank Balance of INR 42,150 demonstrates strong liquidity.",
          status: "VERIFIED",
          evidence: "Computed across 180 daily closing balance snapshots.",
          category: "INCOME",
        },
        {
          statement: "Existing obligations of INR 12,000/month represent 14.1% of income.",
          status: "VERIFIED",
          evidence: "Matched against recurring debit patterns in the statement.",
          category: "OBLIGATION",
        },
        {
          statement: "Zero ECS/NACH returns or penalty charges observed over 6 months.",
          status: "VERIFIED",
          category: "BEHAVIOR",
        },
        {
          statement: "Arithmetic ledger reconciliation passed with zero discrepancy.",
          status: "VERIFIED",
          evidence: "Opening 34,250 + Credits 5,10,200 - Debits 4,76,310 = 68,140.",
          category: "INTEGRITY",
        },
        {
          statement: "PDF metadata confirms HDFC Core Banking Document Service origin.",
          status: "VERIFIED",
          category: "INTEGRITY",
        },
      ],
    },
    decision: {
      status: "APPROVED",
      recommendation: "APPROVE",
      adverseReasons: [],
    },
    workflow: [
      { nodeId: "document_intelligence", status: "COMPLETED", durationMs: 122, detail: "Reconciliation PASSED. Zero discrepancy." },
      { nodeId: "feature_builder", status: "COMPLETED", durationMs: 19, detail: "22 features extracted." },
      { nodeId: "risk_scoring", status: "COMPLETED", durationMs: 84, detail: "Score 815, PD 3.2%." },
      { nodeId: "fraud_evaluation", status: "COMPLETED", durationMs: 43, detail: "Risk: CLEAR." },
      { nodeId: "compliance_check", status: "COMPLETED", durationMs: 46, detail: "All claims faithful." },
      { nodeId: "advisory", status: "COMPLETED", durationMs: 12, detail: "No improvement recommendations needed." },
      { nodeId: "policy_router", status: "COMPLETED", durationMs: 6, detail: "Routed: APPROVE." },
      { nodeId: "human_review", status: "ACTIVE", detail: "Awaiting underwriter sign-off." },
    ],
    fairness: {
      demographicParityDiff: 0.042,
      equalizedOdds: 0.038,
      overallPassFail: "PASS",
      groups: [
        { group: "MALE", selectionRate: 0.72, approvalCount: 72, totalCount: 100, fourFifthsPass: true },
        { group: "FEMALE", selectionRate: 0.68, approvalCount: 68, totalCount: 100, fourFifthsPass: true },
        { group: "METRO", selectionRate: 0.74, approvalCount: 74, totalCount: 100, fourFifthsPass: true },
        { group: "RURAL", selectionRate: 0.61, approvalCount: 61, totalCount: 100, fourFifthsPass: true },
        { group: "30-40", selectionRate: 0.76, approvalCount: 76, totalCount: 100, fourFifthsPass: true },
        { group: "20-30", selectionRate: 0.62, approvalCount: 62, totalCount: 100, fourFifthsPass: true },
      ],
    },
  },

  // ── Case 2: Riya Sharma — GIG_WORKER / TIER_3_BORDERLINE / REFERRED ─────────
  {
    caseId: "CASE-APP-RIYA-02",
    applicant: {
      applicantId: "APP-RIYA-02",
      applicationId: "APP-RIYA-02",
      name: "Riya Sharma",
      employmentType: "GIG_WORKER",
      monthlyIncome: 38000,
      gender: "FEMALE",
      ageGroup: "20-30",
      geography: "METRO",
      creditTier: "TIER_3_BORDERLINE",
    },
    loanAmount: 65000,
    loanTenorMonths: 6,
    currency: "INR",
    creditScore: 635,
    document: {
      documentId: "DOC-AXIS-RIYA-02",
      documentType: "BANK_STATEMENT",
      tampered: false,
      fields: [
        { fieldId: "f1", label: "Account Holder", value: "RIYA SHARMA", status: "VERIFIED", bbox: { x: 48, y: 84, w: 154, h: 24 } },
        { fieldId: "f2", label: "Opening Balance", value: "INR 4,120.00", status: "VERIFIED", bbox: { x: 48, y: 132, w: 120, h: 24 } },
        { fieldId: "f3", label: "Closing Balance", value: "INR 8,450.00", status: "VERIFIED", bbox: { x: 417, y: 132, w: 120, h: 24 } },
        { fieldId: "f4", label: "Zomato Payout", value: "INR 6,400.00", status: "VERIFIED", bbox: { x: 268, y: 264, w: 131, h: 24 } },
        { fieldId: "f5", label: "Swiggy Payout", value: "INR 4,850.00", status: "VERIFIED", bbox: { x: 268, y: 348, w: 131, h: 24 } },
        { fieldId: "f6", label: "Balance Avg", value: "INR 6,850.00", status: "UNRESOLVED", bbox: { x: 48, y: 204, w: 120, h: 24 } },
      ],
    },
    shapEntries: [
      { feature: "income_stability_index", feature_value: 0.442, shap_value: -0.285 },
      { feature: "avg_monthly_balance", feature_value: 6850, shap_value: -0.198 },
      { feature: "balance_volatility", feature_value: 0.61, shap_value: -0.142 },
      { feature: "emi_like_regularity", feature_value: 0, shap_value: 0.180 },
      { feature: "credit_debit_ratio", feature_value: 1.019, shap_value: -0.088 },
      { feature: "unusual_hour_txn_count", feature_value: 3, shap_value: -0.045 },
    ],
    fraud: {
      flags: [],
      overallRisk: "LOW",
    },
    report: {
      summary:
        "Credit Score 635 (TIER_3_BORDERLINE). Calibrated PD of 24.5%. High gig income volatility and low average balance warrant human review. No fraud detected.",
      claims: [
        {
          statement: "Monthly income of INR 38,000 declared; observed inflows are irregular across Swiggy, Zomato, and Zepto payouts.",
          status: "PARTIAL",
          evidence: "Mean monthly inflow INR 36,800 over 6 months, CV = 0.44.",
          category: "INCOME",
        },
        {
          statement: "Average Daily Bank Balance of INR 6,850 leaves limited EMI servicing cushion.",
          status: "VERIFIED",
          evidence: "Computed across 180 daily closing balance snapshots.",
          category: "INCOME",
        },
        {
          statement: "Existing obligations of INR 4,500/month observed (11.8% of declared income).",
          status: "VERIFIED",
          category: "OBLIGATION",
        },
        {
          statement: "Account balance depleted below buffer on 8 distinct days during review period.",
          status: "VERIFIED",
          evidence: "Zero-balance days: 8 of 180.",
          category: "BEHAVIOR",
        },
        {
          statement: "Arithmetic ledger reconciliation passed with zero discrepancy.",
          status: "VERIFIED",
          evidence: "Opening 4,120 + Credits 2,28,000 - Debits 2,23,670 = 8,450.",
          category: "INTEGRITY",
        },
      ],
    },
    decision: {
      status: "REFERRED",
      recommendation: "REFER_TO_HUMAN",
      adverseReasons: [
        "RC_INCOME_VOLATILITY: Inflow coefficient of variation (0.44) exceeds threshold for automated approval.",
        "RC_LOW_AVG_BALANCE: Average daily balance (INR 6,850) provides narrow cover for EMI servicing.",
        "RC_FREQUENT_DEPLETED_BALANCE: Account depleted on 8 days during review period.",
      ],
    },
    workflow: [
      { nodeId: "document_intelligence", status: "COMPLETED", durationMs: 110, detail: "Reconciliation PASSED." },
      { nodeId: "feature_builder", status: "COMPLETED", durationMs: 16, detail: "22 features extracted." },
      { nodeId: "risk_scoring", status: "COMPLETED", durationMs: 79, detail: "Score 635, PD 24.5%." },
      { nodeId: "fraud_evaluation", status: "COMPLETED", durationMs: 38, detail: "Risk: LOW." },
      { nodeId: "compliance_check", status: "COMPLETED", durationMs: 42, detail: "3 adverse reason codes raised." },
      { nodeId: "advisory", status: "COMPLETED", durationMs: 14, detail: "Counterfactuals generated." },
      { nodeId: "policy_router", status: "COMPLETED", durationMs: 7, detail: "Routed: REFER_TO_HUMAN." },
      { nodeId: "human_review", status: "ACTIVE", detail: "Awaiting underwriter decision." },
    ],
    fairness: {
      demographicParityDiff: 0.042,
      equalizedOdds: 0.038,
      overallPassFail: "PASS",
      groups: [
        { group: "MALE", selectionRate: 0.72, approvalCount: 72, totalCount: 100, fourFifthsPass: true },
        { group: "FEMALE", selectionRate: 0.68, approvalCount: 68, totalCount: 100, fourFifthsPass: true },
        { group: "METRO", selectionRate: 0.74, approvalCount: 74, totalCount: 100, fourFifthsPass: true },
        { group: "RURAL", selectionRate: 0.61, approvalCount: 61, totalCount: 100, fourFifthsPass: true },
        { group: "30-40", selectionRate: 0.76, approvalCount: 76, totalCount: 100, fourFifthsPass: true },
        { group: "20-30", selectionRate: 0.62, approvalCount: 62, totalCount: 100, fourFifthsPass: true },
      ],
    },
  },

  // ── Case 3: Vikram Patel — MICRO_VENDOR / TIER_4_SUBPRIME / FRAUD BLOCK ─────
  {
    caseId: "CASE-APP-VIKRAM-03",
    applicant: {
      applicantId: "APP-VIKRAM-03",
      applicationId: "APP-VIKRAM-03",
      name: "Vikram Patel",
      employmentType: "MICRO_VENDOR",
      monthlyIncome: 95000,
      gender: "MALE",
      ageGroup: "40-50",
      geography: "SEMI_URBAN",
      creditTier: "TIER_4_SUBPRIME",
    },
    loanAmount: 350000,
    loanTenorMonths: 12,
    currency: "INR",
    creditScore: 420,
    document: {
      documentId: "DOC-TAMPERED-VIKRAM-03",
      documentType: "BANK_STATEMENT",
      tampered: true,
      fields: [
        { fieldId: "f1", label: "Account Holder", value: "VIKRAM PATEL", status: "VERIFIED", bbox: { x: 48, y: 84, w: 154, h: 24 } },
        { fieldId: "f2", label: "Opening Balance", value: "INR 12,000.00", status: "ANOMALOUS", bbox: { x: 48, y: 132, w: 120, h: 24 } },
        { fieldId: "f3", label: "Closing Balance", value: "INR 1,85,000.00", status: "ANOMALOUS", bbox: { x: 417, y: 132, w: 120, h: 24 } },
        { fieldId: "f4", label: "Inflated Credit", value: "INR 1,20,000.00", status: "ANOMALOUS", bbox: { x: 268, y: 372, w: 144, h: 24 } },
        { fieldId: "f5", label: "Calculated Closing", value: "INR 1,35,000.00", status: "ANOMALOUS", bbox: { x: 268, y: 432, w: 144, h: 24 } },
      ],
    },
    shapEntries: [
      { feature: "round_trip_transfer_ratio", feature_value: 0.85, shap_value: -0.490 },
      { feature: "declared_income_discrepancy", feature_value: 0.85, shap_value: -0.380 },
      { feature: "avg_monthly_balance", feature_value: 28400, shap_value: 0.120 },
      { feature: "unusual_hour_txn_count", feature_value: 14, shap_value: -0.095 },
      { feature: "large_debit_spike_ratio", feature_value: 0.62, shap_value: -0.078 },
    ],
    fraud: {
      overallRisk: "HARD_BLOCK",
      flags: [
        {
          ruleId: "ARITHMETIC_MISMATCH",
          severity: "CRITICAL",
          description: "Stated closing balance (1,85,000) differs from cumulative ledger by INR 50,000.",
          evidence: "Opening 12,000 + Credits 2,95,000 - Debits 1,72,000 = 1,35,000 != 1,85,000",
        },
        {
          ruleId: "METADATA_TAMPERED",
          severity: "HIGH",
          description: "Document generated by Canva PDF Export Engine — not an institutional banking system.",
          evidence: "PDF Producer: Canva PDF Export Engine v2.4 (Unregistered)",
        },
        {
          ruleId: "ROUND_TRIP_TRANSFERS",
          severity: "MEDIUM",
          description: "Abnormal volume of same-day credits followed by same-day withdrawals detected.",
          evidence: "Round-trip transfer ratio: 0.85 (threshold: 0.30)",
        },
      ],
    },
    report: {
      summary:
        "CRITICAL POLICY BLOCK — Application failed automated underwriting integrity gates. Arithmetic ledger discrepancy of INR 50,000 and non-institutional PDF authoring software detected. Hard decline issued without ML scoring.",
      claims: [
        {
          statement: "Stated closing balance of INR 1,85,000 does not reconcile with transaction ledger.",
          status: "UNVERIFIED",
          evidence: "Calculated closing = 1,35,000. Discrepancy = 50,000.",
          category: "INTEGRITY",
        },
        {
          statement: "PDF producer metadata indicates document was created using Canva, not a bank system.",
          status: "UNVERIFIED",
          evidence: "Producer: Canva PDF Export Engine v2.4 (Unregistered)",
          category: "INTEGRITY",
        },
        {
          statement: "Declared income of INR 95,000 cannot be verified due to document integrity failure.",
          status: "UNVERIFIED",
          category: "INCOME",
        },
        {
          statement: "Round-trip transfer patterns (ratio 0.85) suggest artificial balance inflation.",
          status: "UNVERIFIED",
          evidence: "Round-trip ratio 0.85 far exceeds policy threshold of 0.30.",
          category: "BEHAVIOR",
        },
      ],
    },
    decision: {
      status: "FRAUD_BLOCK",
      recommendation: "HARD_DECLINE",
      adverseReasons: [
        "RC_DOCUMENT_ARITHMETIC_MISMATCH: Statement ledger discrepancy of INR 50,000 triggers automatic block.",
        "RC_METADATA_TAMPERED: Non-institutional PDF authoring software detected.",
        "RC_ROUND_TRIP_DETECTED: Abnormal round-trip transfer ratio (0.85) exceeds policy threshold.",
      ],
    },
    workflow: [
      { nodeId: "document_intelligence", status: "ERROR", durationMs: 98, detail: "Reconciliation FAILED. Discrepancy INR 50,000." },
      { nodeId: "feature_builder", status: "SKIPPED", detail: "Bypassed — arithmetic failure routing." },
      { nodeId: "risk_scoring", status: "SKIPPED", detail: "Bypassed — arithmetic failure routing." },
      { nodeId: "fraud_evaluation", status: "COMPLETED", durationMs: 22, detail: "HARD_BLOCK triggered." },
      { nodeId: "compliance_check", status: "COMPLETED", durationMs: 38, detail: "Adverse reasons encoded." },
      { nodeId: "advisory", status: "SKIPPED", detail: "Not applicable for hard block." },
      { nodeId: "policy_router", status: "COMPLETED", durationMs: 9, detail: "Routed: HARD_DECLINE." },
      { nodeId: "human_review", status: "ACTIVE", detail: "Underwriter notification dispatched." },
    ],
    fairness: {
      demographicParityDiff: 0.042,
      equalizedOdds: 0.038,
      overallPassFail: "PASS",
      groups: [
        { group: "MALE", selectionRate: 0.72, approvalCount: 72, totalCount: 100, fourFifthsPass: true },
        { group: "FEMALE", selectionRate: 0.68, approvalCount: 68, totalCount: 100, fourFifthsPass: true },
        { group: "METRO", selectionRate: 0.74, approvalCount: 74, totalCount: 100, fourFifthsPass: true },
        { group: "RURAL", selectionRate: 0.61, approvalCount: 61, totalCount: 100, fourFifthsPass: true },
        { group: "30-40", selectionRate: 0.76, approvalCount: 76, totalCount: 100, fourFifthsPass: true },
        { group: "20-30", selectionRate: 0.62, approvalCount: 62, totalCount: 100, fourFifthsPass: true },
      ],
    },
  },
];
