import type { Activity, Attachment, Cadence, CadenceEnrollment, Contact, CustomModule, CustomModuleRecord, DashboardSummary, EmailTemplate, Engagement, FollowUpContact, Lead, LeadConvertResult, OrgStats, Organization, PipelineCard, SearchResults, Task, TimelineItem, WorkflowRule } from "@/types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("crm_token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // Token expired or invalid — clear it and redirect to login automatically
  if (res.status === 401 || res.status === 403) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("crm_token");
      window.location.href = "/login";
    }
    throw new Error("Session expired");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Auth
export const auth = {
  login: (email: string, password: string) =>
    request<{ access_token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string) =>
    request<{ id: string; email: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
};

// Pipeline
export const pipeline = {
  board: () => request<PipelineCard[]>("/pipeline/board"),
};

// Tasks
export const tasks = {
  list: (done?: boolean) => request<Task[]>(done !== undefined ? `/tasks?done=${done}` : "/tasks"),
  overdueCount: () => request<{ count: number }>("/tasks/overdue-count"),
  create: (data: Partial<Task>) => request<Task>("/tasks", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Task>) =>
    request<Task>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/tasks/${id}`, { method: "DELETE" }),
};

// Search
export const search = (q: string) => request<SearchResults>(`/search?q=${encodeURIComponent(q)}`);

// Follow-ups
export const followUps = {
  overdue: () => request<FollowUpContact[]>("/dashboard/follow-ups"),
  upcoming: (days = 14) => request<FollowUpContact[]>(`/dashboard/follow-ups/upcoming?days=${days}`),
};

// Leads
export const leads = {
  list: (status?: string) =>
    request<Lead[]>(status ? `/leads?status=${status}` : "/leads"),
  get: (id: string) => request<Lead>(`/leads/${id}`),
  create: (data: Partial<Lead>) =>
    request<Lead>("/leads", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Lead>) =>
    request<Lead>(`/leads/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/leads/${id}`, { method: "DELETE" }),
  convert: (
    id: string,
    data: { org_name: string; engagement_title: string; engagement_value?: number; contact_role?: string }
  ) =>
    request<LeadConvertResult>(`/leads/${id}/convert`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

// Attachments (file upload uses FormData, not JSON)
export const attachmentsApi = {
  list: (entityType: string, entityId: string) =>
    request<Attachment[]>(`/attachments/${entityType}/${entityId}`),
  upload: async (entityType: string, entityId: string, file: File): Promise<Attachment> => {
    const token = typeof window !== "undefined" ? localStorage.getItem("crm_token") : null;
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${BASE}/attachments/${entityType}/${entityId}`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (res.status === 401 || res.status === 403) {
      if (typeof window !== "undefined") { localStorage.removeItem("crm_token"); window.location.href = "/login"; }
      throw new Error("Session expired");
    }
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.detail ?? "Upload failed"); }
    return res.json();
  },
  downloadUrl: (attachmentId: string) => `${BASE}/attachments/download/${attachmentId}`,
  delete: (attachmentId: string) => request<void>(`/attachments/${attachmentId}`, { method: "DELETE" }),
};

// Dashboard
// Custom Modules
export const customModules = {
  list: () => request<CustomModule[]>("/custom-modules"),
  get: (id: string) => request<CustomModule>(`/custom-modules/${id}`),
  create: (data: Partial<CustomModule>) =>
    request<CustomModule>("/custom-modules", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<CustomModule>) =>
    request<CustomModule>(`/custom-modules/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/custom-modules/${id}`, { method: "DELETE" }),
  records: {
    list: (moduleId: string, orgId?: string) =>
      request<CustomModuleRecord[]>(orgId ? `/custom-modules/${moduleId}/records?org_id=${orgId}` : `/custom-modules/${moduleId}/records`),
    create: (moduleId: string, data: Partial<CustomModuleRecord>) =>
      request<CustomModuleRecord>(`/custom-modules/${moduleId}/records`, { method: "POST", body: JSON.stringify(data) }),
    update: (moduleId: string, recordId: string, data: Partial<CustomModuleRecord>) =>
      request<CustomModuleRecord>(`/custom-modules/${moduleId}/records/${recordId}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (moduleId: string, recordId: string) =>
      request<void>(`/custom-modules/${moduleId}/records/${recordId}`, { method: "DELETE" }),
  },
};

export const dashboard = {
  summary: () => request<DashboardSummary>("/dashboard/summary"),
  followUps: () => request<Contact[]>("/dashboard/follow-ups"),
  renewals: (days = 30) => request<Engagement[]>(`/dashboard/renewals?days=${days}`),
  stale: (days = 60) => request<Engagement[]>(`/dashboard/stale?days=${days}`),
};

// Email Templates + Communications
export const emailTemplates = {
  list: () => request<EmailTemplate[]>("/email-templates"),
  create: (data: Omit<EmailTemplate, "id">) =>
    request<EmailTemplate>("/email-templates", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<EmailTemplate>) =>
    request<EmailTemplate>(`/email-templates/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/email-templates/${id}`, { method: "DELETE" }),
};

export const comms = {
  sendEmail: (data: { contact_id: string; engagement_id: string; subject: string; body: string; template_id?: string }) =>
    request<Activity>("/send-email", { method: "POST", body: JSON.stringify(data) }),
  contactHistory: (contactId: string) => request<Activity[]>(`/contacts/${contactId}/communications`),
};

// Canvas View
export interface CanvasField {
  field: string;
  label: string;
  visible: boolean;
  order: number;
  group: string;
}

export const canvasApi = {
  get: (entity: string) => request<{ entity: string; layout: CanvasField[] }>(`/canvas/${entity}`),
  save: (entity: string, layout: CanvasField[]) =>
    request<{ entity: string; layout: CanvasField[] }>(`/canvas/${entity}`, { method: "PUT", body: JSON.stringify({ layout }) }),
  reset: (entity: string) => request<{ entity: string; layout: CanvasField[] }>(`/canvas/${entity}`, { method: "DELETE" }),
};

// Workflow Rules
export const workflowRules = {
  list: () => request<WorkflowRule[]>("/workflow-rules"),
  create: (data: Partial<WorkflowRule>) =>
    request<WorkflowRule>("/workflow-rules", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<WorkflowRule>) =>
    request<WorkflowRule>(`/workflow-rules/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/workflow-rules/${id}`, { method: "DELETE" }),
};

// Cadences
export const cadences = {
  list: () => request<Cadence[]>("/cadences"),
  get: (id: string) => request<Cadence>(`/cadences/${id}`),
  create: (data: { name: string; description?: string }) =>
    request<Cadence>("/cadences", { method: "POST", body: JSON.stringify(data) }),
  addStep: (cadenceId: string, data: { day_offset: number; action_type: string; subject: string; body?: string }) =>
    request<{ id: string }>(`/cadences/${cadenceId}/steps`, { method: "POST", body: JSON.stringify(data) }),
  deleteStep: (cadenceId: string, stepId: string) =>
    request<void>(`/cadences/${cadenceId}/steps/${stepId}`, { method: "DELETE" }),
  enroll: (cadenceId: string, data: { contact_id?: string; lead_id?: string }) =>
    request<CadenceEnrollment>(`/cadences/${cadenceId}/enroll`, { method: "POST", body: JSON.stringify(data) }),
  enrollments: (cadenceId: string) => request<CadenceEnrollment[]>(`/cadences/${cadenceId}/enrollments`),
  process: () => request<{ executed: number; steps: unknown[] }>("/cadences/process", { method: "POST" }),
};

// Reports
export const reports = {
  pipeline: () => request<{ stage: string; label: string; count: number; value: number }[]>("/reports/pipeline"),
  leadsFunnel: () => request<{ status: string; label: string; count: number }[]>("/reports/leads-funnel"),
  activityVolume: (weeks = 8) => request<Record<string, number | string>[]>(`/reports/activity-volume?weeks=${weeks}`),
  revenueForecast: (months = 6) => request<{ month: string; value: number }[]>(`/reports/revenue-forecast?months=${months}`),
};

// Organizations
export const orgs = {
  list: () => request<Organization[]>("/organizations"),
  get: (id: string) => request<Organization>(`/organizations/${id}`),
  timeline: (id: string) => request<TimelineItem[]>(`/organizations/${id}/timeline`),
  stats: (id: string) => request<OrgStats>(`/organizations/${id}/stats`),
  create: (data: Partial<Organization>) =>
    request<Organization>("/organizations", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Organization>) =>
    request<Organization>(`/organizations/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/organizations/${id}`, { method: "DELETE" }),
};

// Contacts
export const contacts = {
  list: (orgId?: string) =>
    request<Contact[]>(orgId ? `/contacts?org_id=${orgId}` : "/contacts"),
  get: (id: string) => request<Contact>(`/contacts/${id}`),
  timeline: (id: string) => request<TimelineItem[]>(`/contacts/${id}/timeline`),
  create: (data: Partial<Contact>) =>
    request<Contact>("/contacts", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Contact>) =>
    request<Contact>(`/contacts/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/contacts/${id}`, { method: "DELETE" }),
};

// Engagements
export const engagements = {
  list: (orgId?: string) =>
    request<Engagement[]>(orgId ? `/engagements?org_id=${orgId}` : "/engagements"),
  get: (id: string) => request<Engagement>(`/engagements/${id}`),
  create: (data: Partial<Engagement>) =>
    request<Engagement>("/engagements", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Engagement>) =>
    request<Engagement>(`/engagements/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/engagements/${id}`, { method: "DELETE" }),
  activities: {
    list: (engId: string) => request<Activity[]>(`/engagements/${engId}/activities`),
    create: (engId: string, data: Partial<Activity>) =>
      request<Activity>(`/engagements/${engId}/activities`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
};
