/**
 * UnderwriterOS API Client
 * Connects React UI to FastAPI backend endpoints.
 */

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");

export interface HealthResponse {
  status: string;
  service: string;
  orchestrator: string;
  model_version: string;
  active_cases_count?: number;
}

export interface CaseListItem {
  case_id: string;
  applicant_name: string;
  employment_type: string;
  requested_amount: number;
  status: string;
  policy_route: string | null;
  credit_score: number | null;
  fraud_score: number | null;
}

export interface DemoArchetype {
  id: string;
  name: string;
  description: string;
  employment_type: string;
  risk_tier: string;
}

export interface SeedResponse {
  seeded_cases: Array<{
    case_id: string;
    applicant_name: string;
    status: string;
    policy_route: string;
    credit_score: number | null;
    fraud_score: number | null;
  }>;
  total_seeded: number;
}

export interface UploadResponse {
  filename: string;
  saved_path: string;
  file_url: string;
  document_type?: string;
  account_holder: string;
  opening_balance: number;
  closing_balance: number;
  total_credits: number;
  total_debits: number;
  transaction_count: number;
  extraction_method: string;
  confidence: number;
  transactions_preview: Array<any>;
  extracted_fields?: Array<{
    fieldId: string;
    label: string;
    value: string;
    status: "VERIFIED" | "ANOMALOUS" | "UNRESOLVED";
    bbox?: { x: number; y: number; w: number; h: number };
  }>;
  raw_text?: string;
  policy_check?: any;
}

export async function checkHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
  return res.json();
}

export async function listCases(): Promise<CaseListItem[]> {
  const res = await fetch(`${API_BASE}/api/cases`);
  if (!res.ok) throw new Error(`Failed to list cases: ${res.status}`);
  return res.json();
}

export async function getCaseStatus(caseId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/applications/${caseId}/status`);
  if (!res.ok) throw new Error(`Failed to get case: ${res.status}`);
  return res.json();
}

export async function getCaseEvidence(caseId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/applications/${caseId}/evidence`);
  if (!res.ok) throw new Error(`Failed to get evidence: ${res.status}`);
  return res.json();
}

export async function getCaseReport(caseId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/applications/${caseId}/report`);
  if (!res.ok) throw new Error(`Failed to get report: ${res.status}`);
  return res.json();
}

export async function seedAllDemos(): Promise<SeedResponse> {
  const res = await fetch(`${API_BASE}/api/demo/seed`, { method: "POST" });
  if (!res.ok) throw new Error(`Failed to seed demos: ${res.status}`);
  return res.json();
}

export async function seedArchetype(archetype: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/demo/seed/${archetype}`, { method: "POST" });
  if (!res.ok) throw new Error(`Failed to seed archetype: ${res.status}`);
  return res.json();
}

export async function getArchetypes(): Promise<DemoArchetype[]> {
  const res = await fetch(`${API_BASE}/api/demo/archetypes`);
  if (!res.ok) throw new Error(`Failed to get archetypes: ${res.status}`);
  return res.json();
}

export async function submitReview(
  caseId: string,
  action: "APPROVE_BAND" | "REFER_TO_HUMAN" | "DECLINE_RECOMMENDATION",
  reviewerId: string = "SENIOR-UNDERWRITER-01",
  notes: string = "Manual sign-off via Cockpit"
): Promise<any> {
  const res = await fetch(`${API_BASE}/api/applications/${caseId}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      reviewer_id: reviewerId,
      action: action,
      justification_notes: notes,
      override_tier: false,
    }),
  });
  if (!res.ok) throw new Error(`Failed to submit review: ${res.status}`);
  return res.json();
}

export async function runSimulation(caseId: string, scenario: any): Promise<any> {
  const res = await fetch(`${API_BASE}/api/applications/${caseId}/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(scenario),
  });
  if (!res.ok) throw new Error(`Failed to run simulation: ${res.status}`);
  return res.json();
}

export async function getFairnessCard(attribute: string = "gender"): Promise<any> {
  const res = await fetch(`${API_BASE}/api/fairness/card?sensitive_attribute=${attribute}`);
  if (!res.ok) throw new Error(`Failed to get fairness card: ${res.status}`);
  return res.json();
}

export async function uploadDocument(
  file: File,
  requestedAmount: number = 100000,
  tenureMonths: number = 12,
  declaredMonthlyIncome: number = 50000,
  statementPeriodMonths: number = 1
): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("requested_amount", requestedAmount.toString());
  formData.append("tenure_months", tenureMonths.toString());
  formData.append("declared_monthly_income", declaredMonthlyIncome.toString());
  formData.append("statement_period_months", statementPeriodMonths.toString());
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error(`Failed to upload document: ${res.status}`);
  return res.json();
}

export interface BatchUploadResponse {
  documents_count: number;
  documents: Array<{
    filename: string;
    file_url: string;
    document_type: string;
    account_holder?: string;
    total_credits: number;
    confidence: number;
    fields: Array<any>;
    transaction_count: number;
  }>;
  account_holder: string;
  total_verified_credits: number;
  total_transactions_count: number;
  aggregated_transactions: Array<any>;
  policy_check: {
    status: string;
    is_sufficient: boolean;
    requested_amount: number;
    tenure_months: number;
    estimated_monthly_emi: number;
    min_monthly_inflow_required: number;
    min_total_inflow_required: number;
    verified_inflow_total: number;
    coverage_ratio: number;
    document_count: number;
    reasons: string[];
    suggested_actions: string[];
    plain_english_summary: string;
  };
}

export async function uploadBatchDocuments(
  files: File[],
  requestedAmount: number = 100000,
  tenureMonths: number = 12,
  declaredMonthlyIncome: number = 50000,
  statementPeriodMonths: number = 1
): Promise<BatchUploadResponse> {
  const formData = new FormData();
  files.forEach((f) => formData.append("files", f));
  formData.append("requested_amount", requestedAmount.toString());
  formData.append("tenure_months", tenureMonths.toString());
  formData.append("declared_monthly_income", declaredMonthlyIncome.toString());
  formData.append("statement_period_months", statementPeriodMonths.toString());

  const res = await fetch(`${API_BASE}/api/upload-batch`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error(`Batch upload failed: ${res.status}`);
  return res.json();
}

export async function checkProofPolicy(
  requestedAmount: number,
  tenureMonths: number,
  declaredMonthlyIncome: number,
  verifiedInflow: number,
  documentCount: number = 1,
  documentTypes: string[] = [],
  statementPeriodMonths: number = 1
): Promise<any> {
  const res = await fetch(`${API_BASE}/api/policy/check-proof`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      requested_amount: requestedAmount,
      tenure_months: tenureMonths,
      declared_monthly_income: declaredMonthlyIncome,
      verified_inflow: verifiedInflow,
      document_count: documentCount,
      document_types: documentTypes,
      statement_period_months: statementPeriodMonths,
    }),
  });
  if (!res.ok) throw new Error(`Proof policy check failed: ${res.status}`);
  return res.json();
}
