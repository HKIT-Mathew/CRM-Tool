"use client";

import { attachmentsApi } from "@/lib/api";
import type { Attachment } from "@/types";
import { Download, File, FileText, Image, Paperclip, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const ICON_FOR_MIME: Record<string, React.ElementType> = {
  "image/": Image,
  "text/":  FileText,
  "application/pdf": FileText,
};

function fileIcon(mime: string | null): React.ElementType {
  if (!mime) return File;
  for (const [prefix, Icon] of Object.entries(ICON_FOR_MIME)) {
    if (mime.startsWith(prefix)) return Icon;
  }
  return File;
}

function formatBytes(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface Props {
  entityType: "contact" | "organization" | "engagement";
  entityId: string;
}

export default function AttachmentsPanel({ entityType, entityId }: Props) {
  const [files, setFiles] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    attachmentsApi.list(entityType, entityId).then(setFiles).catch(() => {});
  }, [entityType, entityId]);

  async function upload(file: File) {
    setUploading(true);
    try {
      const att = await attachmentsApi.upload(entityType, entityId, file);
      setFiles((prev) => [att, ...prev]);
    } finally { setUploading(false); }
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) upload(file);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) upload(file);
  }

  async function deleteFile(id: string) {
    await attachmentsApi.delete(id);
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
        <Paperclip size={15} /> Attachments
        <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{files.length}</span>
      </h3>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`mb-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed py-6 transition-colors ${
          dragOver ? "border-blue-400 bg-blue-50" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
        }`}
      >
        <input ref={inputRef} type="file" className="hidden" onChange={onInputChange} />
        <Upload size={20} className={`mb-1.5 ${dragOver ? "text-blue-500" : "text-slate-300"}`} />
        <p className="text-xs text-slate-400">
          {uploading ? "Uploading…" : "Drop a file or click to upload"}
        </p>
        <p className="text-xs text-slate-300">Max 20 MB</p>
      </div>

      {/* File list */}
      {files.length === 0 ? (
        <p className="text-center text-xs text-slate-300">No attachments yet</p>
      ) : (
        <ul className="space-y-2">
          {files.map((f) => {
            const Icon = fileIcon(f.mime_type);
            return (
              <li key={f.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 group">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm text-slate-400">
                  <Icon size={15} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{f.original_filename}</p>
                  <p className="text-xs text-slate-400">{formatBytes(f.size_bytes)}</p>
                </div>
                <div className="flex shrink-0 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a href={attachmentsApi.downloadUrl(f.id)} download={f.original_filename}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors">
                    <Download size={14} />
                  </a>
                  <button onClick={() => deleteFile(f.id)}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
