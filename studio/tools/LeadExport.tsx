import { useState } from "react";
import { Box, Button, Card, Flex, Select, Stack, Text, TextInput } from "@sanity/ui";
import { useClient } from "sanity";
import { LEAD_STATUSES } from "../schemaTypes/lead";

type LeadRow = { submittedAt?: string; status?: string; form?: string; name?: string; phone?: string; email?: string; nationality?: string; destination?: string; page?: string; notes?: string; submissionId?: string; fields?: { label?: string; value?: string }[] };

const FIXED = ["Submitted at (Dubai)", "Status", "Form", "Name", "Phone", "Email", "Nationality", "Destination", "Page", "Notes", "Reference"];
const SKIP = /^(full name|name|email|phone|nationality|destination|phone country code)$/i;

/** Quotes a CSV cell, and neutralises values a spreadsheet would run as a formula (=, +, -, @). */
function cell(value: unknown) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const dubai = (iso?: string) => iso ? new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

export function toCsv(leads: LeadRow[]) {
  const extra: string[] = [];
  for (const lead of leads) for (const field of lead.fields ?? []) if (field.label && !SKIP.test(field.label) && !extra.includes(field.label)) extra.push(field.label);
  const rows = leads.map((lead) => {
    const answers = new Map((lead.fields ?? []).map((field) => [field.label, field.value]));
    return [dubai(lead.submittedAt), LEAD_STATUSES.find((s) => s.value === lead.status)?.title ?? lead.status, lead.form, lead.name, lead.phone, lead.email, lead.nationality, lead.destination, lead.page, lead.notes, lead.submissionId, ...extra.map((label) => answers.get(label))];
  });
  return "﻿" + [[...FIXED, ...extra], ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

export default function LeadExport() {
  const client = useClient({ apiVersion: "2025-02-19" });
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function download() {
    setBusy(true); setMessage("");
    try {
      const filters = ['_type == "lead"', "!(_id in path('drafts.**'))"];
      if (from) filters.push("submittedAt >= $from");
      if (to) filters.push("submittedAt < $to");
      if (status) filters.push("status == $status");
      const params: Record<string, string> = { status };
      if (from) params.from = new Date(`${from}T00:00:00+04:00`).toISOString();
      if (to) params.to = new Date(new Date(`${to}T00:00:00+04:00`).getTime() + 86_400_000).toISOString();
      const leads = await client.fetch<LeadRow[]>(`*[${filters.join(" && ")}] | order(submittedAt desc) { submittedAt, status, form, name, phone, email, nationality, destination, page, notes, submissionId, fields }`, params);
      if (!leads.length) { setMessage("No leads match these filters."); return; }
      const url = URL.createObjectURL(new Blob([toCsv(leads)], { type: "text/csv;charset=utf-8" }));
      const link = Object.assign(document.createElement("a"), { href: url, download: `pelican-leads-${new Date().toISOString().slice(0, 10)}.csv` });
      link.click();
      URL.revokeObjectURL(url);
      setMessage(`Downloaded ${leads.length} lead${leads.length === 1 ? "" : "s"}.`);
    } catch {
      setMessage("Could not load leads. Check that you have access to the leads dataset.");
    } finally { setBusy(false); }
  }

  return (
    <Box padding={5} style={{ maxWidth: 560 }}>
      <Stack gap={5}>
        <Stack gap={3}>
          <Text as="h1" size={4} weight="semibold">Export leads</Text>
          <Text muted size={2}>Download website leads as a CSV file that opens in Excel or Google Sheets. Dates are in Dubai time. Leave the filters empty to export everything.</Text>
        </Stack>
        <Flex gap={3} wrap="wrap">
          <Stack gap={2} flex={1}><Text size={1} weight="medium">From</Text><TextInput type="date" value={from} onChange={(e) => setFrom(e.currentTarget.value)} /></Stack>
          <Stack gap={2} flex={1}><Text size={1} weight="medium">To</Text><TextInput type="date" value={to} onChange={(e) => setTo(e.currentTarget.value)} /></Stack>
        </Flex>
        <Stack gap={2}>
          <Text size={1} weight="medium">Status</Text>
          <Select value={status} onChange={(e) => setStatus(e.currentTarget.value)}>
            <option value="">All statuses</option>
            {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.title}</option>)}
          </Select>
        </Stack>
        <Button text={busy ? "Preparing…" : "Download CSV"} tone="primary" onClick={download} disabled={busy} />
        {message && <Card padding={3} radius={2} tone="transparent" border><Text size={1}>{message}</Text></Card>}
        <Text muted size={1}>The file contains personal data. Store it securely and delete it when you no longer need it.</Text>
      </Stack>
    </Box>
  );
}
