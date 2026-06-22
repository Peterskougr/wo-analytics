"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Select, Input, Label } from "@/components/ui";
import { ATTACHMENT_TYPES } from "@/lib/domain";

export function AttachmentUploader({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    setBusy(true);
    const res = await fetch(`/api/jobs/${jobId}/attachments`, {
      method: "POST",
      body: form,
    });
    setBusy(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Upload failed");
      return;
    }
    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
      <div>
        <Label>Type</Label>
        <Select name="type" defaultValue={ATTACHMENT_TYPES[0]}>
          {ATTACHMENT_TYPES.map((t) => (
            <option key={t} value={t}>{t.replaceAll("_", " ")}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label>File (jpg, png, pdf)</Label>
        <Input type="file" name="file" accept=".jpg,.jpeg,.png,.pdf" required />
      </div>
      <Button type="submit" disabled={busy}>{busy ? "Uploading…" : "Upload"}</Button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </form>
  );
}
