import { defineArrayMember, defineField, defineType } from "sanity";

/** Website leads, written by the site's enquiry API into the private "leads" dataset. Only status and notes are edited by staff. */
export const LEAD_STATUSES = [
  { title: "New", value: "new" },
  { title: "Contacted", value: "contacted" },
  { title: "Qualified", value: "qualified" },
  { title: "Converted", value: "converted" },
  { title: "Not interested", value: "lost" },
  { title: "Spam", value: "spam" },
];

const submitted = { readOnly: true, group: "submission" } as const;

export const lead = defineType({
  name: "lead",
  title: "Leads",
  type: "document",
  liveEdit: true, // Status and notes save as you type; there's nothing to "publish".
  groups: [{ name: "follow-up", title: "Follow-up", default: true }, { name: "submission", title: "Submission" }],
  fields: [
    defineField({ name: "status", type: "string", options: { list: LEAD_STATUSES, layout: "radio", direction: "horizontal" }, initialValue: "new", group: "follow-up" }),
    defineField({ name: "notes", title: "Internal notes", type: "text", rows: 5, group: "follow-up" }),
    defineField({ name: "name", type: "string", ...submitted, group: ["follow-up", "submission"] }),
    defineField({ name: "phone", type: "string", ...submitted, group: ["follow-up", "submission"] }),
    defineField({ name: "email", type: "string", ...submitted, group: ["follow-up", "submission"] }),
    defineField({ name: "nationality", type: "string", ...submitted }),
    defineField({ name: "destination", type: "string", ...submitted }),
    defineField({ name: "form", type: "string", ...submitted }),
    defineField({ name: "page", title: "Submitted from page", type: "string", ...submitted }),
    defineField({ name: "submittedAt", title: "Submitted at", type: "datetime", ...submitted }),
    defineField({ name: "submissionId", title: "Reference", type: "string", ...submitted }),
    defineField({ name: "fields", title: "All form answers", type: "array", ...submitted, of: [defineArrayMember({
      name: "leadField", type: "object",
      fields: [defineField({ name: "label", type: "string" }), defineField({ name: "value", type: "text", rows: 2 })],
      preview: { select: { title: "label", subtitle: "value" } },
    })] }),
  ],
  orderings: [{ title: "Newest first", name: "newest", by: [{ field: "submittedAt", direction: "desc" }] }],
  preview: {
    select: { name: "name", form: "form", destination: "destination", status: "status", submittedAt: "submittedAt" },
    prepare: ({ name, form, destination, status, submittedAt }) => ({
      title: name || "Unnamed lead",
      subtitle: [LEAD_STATUSES.find((s) => s.value === status)?.title ?? "New", form, destination, submittedAt && new Date(submittedAt).toLocaleString("en-GB", { timeZone: "Asia/Dubai", dateStyle: "medium", timeStyle: "short" })].filter(Boolean).join(" · "),
    }),
  },
});
