import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { icons } from "@sanity/icons";
import pageOptions from "./page-options.json";
import { schemaTypes } from "./schemaTypes";
import { lead, LEAD_STATUSES } from "./schemaTypes/lead";
import LeadExport from "./tools/LeadExport";

const projectId = process.env.SANITY_STUDIO_PROJECT_ID ?? process.env.SANITY_PROJECT_ID;
if (!projectId) throw new Error("Set SANITY_STUDIO_PROJECT_ID in studio/.env before starting Studio.");
const contentDataset = process.env.SANITY_STUDIO_DATASET ?? process.env.SANITY_DATASET ?? "production";
const leadsDataset = process.env.SANITY_STUDIO_LEADS_DATASET ?? "leads";

export default defineConfig([
  {
    name: "pelican", title: "Website Content", basePath: "/content", projectId, dataset: contentDataset,
    plugins: [structureTool({ structure: (S) => S.list().title("Content").items([
      S.listItem().title("Collection Settings").child(S.document().schemaType("siteContent").documentId("siteContent")),
      S.listItem().title("Page Sections (choose a page)").child(S.list().title("Pages").items([
        ...pageOptions.map((page) => S.listItem().title(page.title).child(S.document().schemaType("pageContent").documentId(page.id).initialValueTemplate("pageForPath", { pagePath: page.path }))),
        S.listItem().title("All / additional page settings").child(S.documentTypeList("pageContent")),
      ])),
      ...S.documentTypeListItems().filter((item) => !["siteContent", "pageContent"].includes(item.getId() ?? "")),
    ]) })],
    schema: { types: schemaTypes, templates: (previous) => [...previous, { id: "pageForPath", title: "Page settings", schemaType: "pageContent", parameters: [{ name: "pagePath", type: "string" }], value: ({ pagePath }: { pagePath: string }) => ({ pagePath }) }] },
    document: { newDocumentOptions: (previous) => previous.filter((item) => item.templateId !== "siteContent") },
  },
  {
    // Private dataset: website leads contain personal data and are never readable by the public site.
    name: "leads", title: "Leads", subtitle: "Website enquiries", icon: icons.users, basePath: "/leads", projectId, dataset: leadsDataset,
    plugins: [structureTool({ title: "Leads", structure: (S) => S.list().title("Leads").items([
      S.listItem().title("All leads").icon(icons.users).child(S.documentTypeList("lead").title("All leads").defaultOrdering([{ field: "submittedAt", direction: "desc" }])),
      S.divider(),
      ...LEAD_STATUSES.map((status) => S.listItem().title(status.title).child(
        S.documentList().title(`${status.title} leads`).schemaType("lead").filter('_type == "lead" && coalesce(status, "new") == $status').params({ status: status.value }).defaultOrdering([{ field: "submittedAt", direction: "desc" }]),
      )),
    ]) })],
    tools: (previous) => [...previous, { name: "export-leads", title: "Export CSV", icon: icons.download, component: LeadExport }],
    schema: { types: [lead] },
    // Leads only come from the website: no "create" or "duplicate" here.
    document: {
      newDocumentOptions: () => [],
      actions: (previous) => previous.filter((action) => !["duplicate"].includes(action.action ?? "")),
    },
  },
]);
