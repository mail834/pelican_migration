/**
 * Saves each website lead to a private Sanity dataset (default "leads"), kept apart from the public content dataset.
 * Server-only: SANITY_LEADS_WRITE_TOKEN must never reach the browser. Saving is best-effort and never blocks the lead email.
 */
import { formType, humanLabel, splitFields, type LeadField } from "./enquiry-email";

export type StoredLead = { id: string; kind: unknown; name: string; email: string; page: string; fields: LeadField[] };
export type SaveResult = "saved" | "skipped" | "failed";

const API_VERSION = "v2025-02-19";
const SAVE_TIMEOUT = 5000;

export function leadStoreConfig() {
  const project = process.env.SANITY_PROJECT_ID?.trim();
  const dataset = process.env.SANITY_LEADS_DATASET?.trim() || "leads";
  const token = process.env.SANITY_LEADS_WRITE_TOKEN?.trim();
  if (!project || !token || !/^[a-z0-9]+$/.test(project) || !/^[a-z0-9_-]+$/.test(dataset)) return null;
  // Refuse to write personal data into the public website dataset by mistake.
  if (dataset === (process.env.SANITY_DATASET?.trim() || "production")) return null;
  return { project, dataset, token };
}

/** The Sanity document for one lead. The ID comes from the submission ID, so a retried submission can't create a duplicate. */
export function leadDocument(lead: StoredLead, submittedAt = new Date()) {
  const { contact } = splitFields(lead.fields);
  const phone = [contact.dial, contact.phone].filter(Boolean).join(" ");
  return {
    _id: `lead-${lead.id}`,
    _type: "lead",
    submissionId: lead.id,
    submittedAt: submittedAt.toISOString(),
    status: "new",
    form: formType(lead.kind, lead.page),
    name: lead.name,
    email: lead.email,
    phone: phone || undefined,
    nationality: contact.nationality || undefined,
    destination: contact.destination || undefined,
    page: lead.page,
    fields: lead.fields.filter((field) => field.value.trim()).map((field, index) => ({ _key: `f${index}`, _type: "leadField", label: humanLabel(field.label), value: field.value })),
  };
}

export async function saveLead(lead: StoredLead, transport: typeof fetch = fetch): Promise<SaveResult> {
  const config = leadStoreConfig();
  if (!config) return "skipped";
  try {
    const response = await transport(`https://${config.project}.api.sanity.io/${API_VERSION}/data/mutate/${config.dataset}?returnIds=true`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ mutations: [{ createIfNotExists: leadDocument(lead) }] }),
      signal: AbortSignal.timeout(SAVE_TIMEOUT),
    });
    if (!response.ok) throw Object.assign(new Error("mutation rejected"), { status: response.status });
    return "saved";
  } catch (problem) {
    // Never log names, emails or field values.
    const status = (problem as { status?: unknown } | null)?.status;
    console.error(JSON.stringify({ event: "lead_store_failed", provider: "sanity", status: typeof status === "number" ? status : undefined, reason: problem instanceof Error && problem.name === "TimeoutError" ? "timeout" : undefined }));
    return "failed";
  }
}
