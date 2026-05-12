"use client";

import { comms, emailTemplates } from "@/lib/api";
import type { Activity, EmailTemplate } from "@/types";
import { ChevronDown, Mail, Send, X } from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
  contactId: string;
  contactName: string;
  contactEmail: string;
  engagementId: string;
  onSent: (activity: Activity) => void;
  onClose: () => void;
}

export default function EmailComposer({ contactId, contactName, contactEmail, engagementId, onSent, onClose }: Props) {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);

  useEffect(() => {
    emailTemplates.list().then(setTemplates).catch(() => {});
  }, []);

  function applyTemplate(t: EmailTemplate) {
    setSubject(t.subject);
    setBody(t.body);
    setSelectedTemplate(t.id);
    setShowTemplates(false);
  }

  async function send() {
    if (!subject.trim() || !body.trim()) { setError("Subject and body are required"); return; }
    setSending(true); setError("");
    try {
      const activity = await comms.sendEmail({ contact_id: contactId, engagement_id: engagementId, subject, body, template_id: selectedTemplate || undefined });
      onSent(activity);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send");
    } finally { setSending(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              <Mail size={15} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Compose Email</p>
              <p className="text-xs text-slate-400">To: {contactName} &lt;{contactEmail}&gt;</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Template picker */}
          {templates.length > 0 && (
            <div className="relative">
              <button onClick={() => setShowTemplates(!showTemplates)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                <Mail size={14} />
                {selectedTemplate ? templates.find((t) => t.id === selectedTemplate)?.name ?? "Use template" : "Use template"}
                <ChevronDown size={14} className={`transition-transform ${showTemplates ? "rotate-180" : ""}`} />
              </button>
              {showTemplates && (
                <div className="absolute top-full mt-1 left-0 z-10 w-72 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
                  {templates.map((t) => (
                    <button key={t.id} onClick={() => applyTemplate(t)}
                      className="flex w-full flex-col items-start px-4 py-3 text-left hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0">
                      <p className="text-sm font-medium text-slate-900">{t.name}</p>
                      <p className="text-xs text-slate-400 truncate w-full">{t.subject}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Subject */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Subject</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject line"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
          </div>

          {/* Body */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Body</label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8}
              placeholder="Write your email…"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 font-mono" />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Email will be sent via SMTP if configured, and logged to the timeline either way.
            </p>
            <button onClick={send} disabled={sending || !subject.trim() || !body.trim()}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
              <Send size={15} /> {sending ? "Sending…" : "Send"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
