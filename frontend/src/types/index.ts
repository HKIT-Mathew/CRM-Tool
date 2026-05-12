export interface Lead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  source: string | null;
  status: string;
  notes: string | null;
  assigned_to: string | null;
  custom_values: Record<string, string>;
  converted_org_id: string | null;
  converted_contact_id: string | null;
  converted_engagement_id: string | null;
  created_at: string;
}

export interface CustomModuleField {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "date" | "select" | "checkbox";
  required: boolean;
  options?: string[];
}

export interface CustomModule {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description: string | null;
  fields: CustomModuleField[];
}

export interface CustomModuleRecord {
  id: string;
  module_id: string;
  title: string;
  data: Record<string, unknown>;
  organization_id: string | null;
  contact_id: string | null;
  created_at: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  category: string | null;
}

export interface WorkflowRule {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  trigger_entity: string;
  trigger_field: string;
  trigger_value: string;
  action_type: string;
  action_params: Record<string, string | number>;
  run_count: number;
  created_at: string;
}

export interface CadenceStep {
  id: string;
  cadence_id: string;
  day_offset: number;
  action_type: string;
  subject: string;
  body: string | null;
  created_at: string;
}

export interface Cadence {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  steps: CadenceStep[];
  created_at: string;
}

export interface CadenceEnrollment {
  id: string;
  cadence_id: string;
  contact_id: string | null;
  lead_id: string | null;
  started_at: string;
  steps_completed: number;
  status: string;
  created_at: string;
}

export interface TimelineItem {
  id: string;
  item_type: "activity" | "task";
  activity_type: string;
  title: string;
  body: string | null;
  date: string;
  sub: string;
  done: boolean;
  priority?: string;
}

export interface OrgStats {
  total_contacts: number;
  total_engagements: number;
  active_engagements: number;
  pipeline_value: number;
}

export interface Task {
  id: string;
  title: string;
  notes: string | null;
  priority: string;
  due_date: string | null;
  done: boolean;
  contact_id: string | null;
  engagement_id: string | null;
  created_at: string;
}

export interface FollowUpContact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string | null;
  follow_up_date: string | null;
  organization_id: string;
  org_name: string;
}

export interface SearchResult {
  id: string;
  name: string;
  sub: string;
}

export interface SearchResults {
  orgs: SearchResult[];
  contacts: SearchResult[];
  leads: SearchResult[];
  engagements: SearchResult[];
}

export interface PipelineCard {
  id: string;
  organization_id: string;
  org_name: string;
  title: string;
  status: string;
  value: number | null;
  renewal_date: string | null;
  created_at: string;
}

export interface LeadConvertResult {
  org_id: string;
  contact_id: string;
  engagement_id: string;
}

export interface Organization {
  id: string;
  name: string;
  industry: string | null;
  website: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  custom_values: Record<string, string>;
  created_at: string;
}

export interface Attachment {
  id: string;
  entity_type: string;
  entity_id: string;
  original_filename: string;
  mime_type: string | null;
  size_bytes: number | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface Contact {
  id: string;
  organization_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string | null;
  follow_up_date: string | null;
  notes: string | null;
  assigned_to: string | null;
  last_contacted_at: string | null;
  custom_values: Record<string, string>;
  created_at: string;
}

export interface Engagement {
  id: string;
  organization_id: string;
  title: string;
  description: string | null;
  status: string;
  value: number | null;
  start_date: string | null;
  renewal_date: string | null;
  assigned_to: string | null;
  custom_values: Record<string, string>;
  created_at: string;
}

export interface Activity {
  id: string;
  engagement_id: string;
  activity_type: string;
  subject: string;
  body: string | null;
  occurred_at: string | null;
  duration_minutes: number | null;
  recipient_email: string | null;
  created_at: string;
}

export interface DashboardSummary {
  active_engagements: number;
  overdue_followups: number;
  renewals_next_30_days: number;
  stale_engagements_60d: number;
  as_of: string;
}
