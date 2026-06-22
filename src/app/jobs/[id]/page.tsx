import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getJobWithRelations, toSnapshot } from "@/lib/services/job-service";
import { evaluateJob } from "@/lib/qc/engine";
import { availableActions } from "@/lib/workflow";
import { StatusBadge } from "@/components/status-badge";
import { QcPanel } from "@/components/qc-panel";
import { AttachmentUploader } from "@/components/attachment-uploader";
import {
  Card, CardContent, CardHeader, CardTitle, Button, Select, Label, Input, Textarea,
} from "@/components/ui";
import {
  saveMeasurement, runWorkflowAction, generateDocumentAction,
  deleteAttachmentAction, updateJob,
} from "@/app/actions";
import { CONTINUITY_RESULTS, DOCUMENT_TYPES } from "@/lib/domain";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TABS = [
  "overview", "customer", "property", "supply",
  "measurements", "attachments", "documents", "qc", "audit",
] as const;

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-border py-2 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">{value ?? "—"}</span>
    </div>
  );
}

export default async function JobDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { tab?: string };
}) {
  const job = await getJobWithRelations(params.id);
  if (!job) notFound();

  const tab = (TABS.includes(searchParams.tab as any) ? searchParams.tab : "overview") as
    (typeof TABS)[number];

  const snapshot = toSnapshot(job);
  const liveQc = evaluateJob(snapshot);
  const actions = availableActions(job.status);

  const [customers, properties, supplies, electricians, auditLogs] = await Promise.all([
    prisma.customer.findMany({ orderBy: { name: "asc" } }),
    prisma.property.findMany({ orderBy: { address: "asc" } }),
    prisma.supply.findMany({ orderBy: { supplyNumber: "asc" } }),
    prisma.electrician.findMany({ orderBy: { name: "asc" } }),
    prisma.auditLog.findMany({
      where: { jobId: params.id },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const m = job.measurement;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/jobs" className="text-xs text-slate-400 hover:text-slate-700">← Jobs</Link>
          <h1 className="flex items-center gap-3 text-xl font-semibold">
            {job.reference} <StatusBadge status={job.status} />
          </h1>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          {/* Tab nav */}
          <div className="mb-4 flex flex-wrap gap-1 border-b border-border">
            {TABS.map((t) => (
              <Link
                key={t}
                href={`/jobs/${params.id}?tab=${t}`}
                className={cn(
                  "rounded-t-md px-3 py-2 text-sm font-medium capitalize",
                  tab === t ? "border-b-2 border-blue-600 text-blue-700" : "text-slate-500 hover:text-slate-800",
                )}
              >
                {t === "qc" ? "QC Checks" : t}
              </Link>
            ))}
          </div>

          {tab === "overview" && (
            <Card><CardContent className="pt-5">
              <Row label="Reference" value={job.reference} />
              <Row label="Status" value={<StatusBadge status={job.status} />} />
              <Row label="Customer" value={job.customer?.name} />
              <Row label="Property" value={job.property?.address} />
              <Row label="Supply" value={job.supply?.supplyNumber} />
              <Row label="Electrician" value={job.electrician?.name} />
              <Row label="Owner" value={job.owner?.name} />
              <Row label="Created" value={job.createdAt.toLocaleString()} />
              <Row label="Notes" value={job.notes} />
            </CardContent></Card>
          )}

          {tab === "customer" && (
            <LinkCard
              title="Customer" jobId={params.id} field="customerId"
              currentId={job.customerId} options={customers.map((c) => ({ id: c.id, label: c.name }))}
            >
              {job.customer && (<>
                <Row label="Name" value={job.customer.name} />
                <Row label="AFM" value={job.customer.afm} />
                <Row label="Phone" value={job.customer.phone} />
                <Row label="Email" value={job.customer.email} />
              </>)}
            </LinkCard>
          )}

          {tab === "property" && (
            <LinkCard
              title="Property" jobId={params.id} field="propertyId"
              currentId={job.propertyId} options={properties.map((p) => ({ id: p.id, label: p.address }))}
            >
              {job.property && (<>
                <Row label="Address" value={job.property.address} />
                <Row label="City" value={job.property.city} />
                <Row label="Postal code" value={job.property.postalCode} />
                <Row label="Floor" value={job.property.floor} />
                <Row label="Usage type" value={job.property.usageType} />
              </>)}
            </LinkCard>
          )}

          {tab === "supply" && (
            <LinkCard
              title="Supply" jobId={params.id} field="supplyId"
              currentId={job.supplyId} options={supplies.map((s) => ({ id: s.id, label: s.supplyNumber }))}
            >
              {job.supply && (<>
                <Row label="Supply number" value={job.supply.supplyNumber} />
                <Row label="Phase type" value={job.supply.phaseType} />
                <Row label="Power (kVA)" value={job.supply.powerKva} />
                <Row label="Meter number" value={job.supply.meterNumber} />
              </>)}
            </LinkCard>
          )}

          {tab === "measurements" && (
            <Card>
              <CardHeader><CardTitle>Measurements</CardTitle></CardHeader>
              <CardContent>
                <form action={saveMeasurement.bind(null, params.id)} className="grid grid-cols-2 gap-3">
                  <div><Label>Ground resistance (Ω)</Label><Input name="groundResistanceOhm" type="number" step="0.01" defaultValue={m?.groundResistanceOhm ?? ""} /></div>
                  <div><Label>Insulation resistance (MΩ)</Label><Input name="insulationResistanceMohm" type="number" step="0.01" defaultValue={m?.insulationResistanceMohm ?? ""} /></div>
                  <div><Label>Loop impedance (Ω)</Label><Input name="loopImpedanceOhm" type="number" step="0.01" defaultValue={m?.loopImpedanceOhm ?? ""} /></div>
                  <div><Label>RCD trip time (ms)</Label><Input name="rcdTripTimeMs" type="number" step="0.1" defaultValue={m?.rcdTripTimeMs ?? ""} /></div>
                  <div><Label>RCD trip current (mA)</Label><Input name="rcdTripCurrentMa" type="number" step="0.1" defaultValue={m?.rcdTripCurrentMa ?? ""} /></div>
                  <div>
                    <Label>Continuity result</Label>
                    <Select name="continuityResult" defaultValue={m?.continuityResult ?? ""}>
                      <option value="">—</option>
                      {CONTINUITY_RESULTS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </Select>
                  </div>
                  <div className="col-span-2"><Label>Notes</Label><Textarea name="measurementNotes" defaultValue={m?.measurementNotes ?? ""} /></div>
                  <div className="col-span-2"><Button type="submit">Save measurements</Button></div>
                </form>
              </CardContent>
            </Card>
          )}

          {tab === "attachments" && (
            <Card>
              <CardHeader><CardTitle>Attachments</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <AttachmentUploader jobId={params.id} />
                <table className="w-full text-sm">
                  <thead className="border-b border-border text-left text-xs text-slate-500">
                    <tr><th className="py-2">Type</th><th className="py-2">File</th><th className="py-2">Size</th><th className="py-2"></th></tr>
                  </thead>
                  <tbody>
                    {job.attachments.map((a) => (
                      <tr key={a.id} className="border-b border-border last:border-0">
                        <td className="py-2">{a.type.replaceAll("_", " ")}</td>
                        <td className="py-2">
                          <a href={`/api/attachments/${a.id}`} target="_blank" className="text-blue-600 hover:underline">{a.fileName}</a>
                        </td>
                        <td className="py-2 text-slate-500">{Math.round(a.size / 1024)} KB</td>
                        <td className="py-2 text-right">
                          <form action={deleteAttachmentAction.bind(null, params.id, a.id)}>
                            <Button variant="ghost" size="sm" className="text-red-600">Delete</Button>
                          </form>
                        </td>
                      </tr>
                    ))}
                    {job.attachments.length === 0 && (
                      <tr><td className="py-3 text-slate-400" colSpan={4}>No attachments.</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {tab === "documents" && (
            <Card>
              <CardHeader><CardTitle>Documents</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <form action={generateDocumentAction.bind(null, params.id)} className="flex items-end gap-3">
                  <div>
                    <Label>Document type</Label>
                    <Select name="type" defaultValue={DOCUMENT_TYPES[0]}>
                      {DOCUMENT_TYPES.map((d) => <option key={d} value={d}>{d.replaceAll("_", " ")}</option>)}
                    </Select>
                  </div>
                  <Button type="submit">Generate PDF</Button>
                </form>
                <table className="w-full text-sm">
                  <thead className="border-b border-border text-left text-xs text-slate-500">
                    <tr><th className="py-2">Type</th><th className="py-2">File</th><th className="py-2">Generated</th></tr>
                  </thead>
                  <tbody>
                    {job.documents.map((d) => (
                      <tr key={d.id} className="border-b border-border last:border-0">
                        <td className="py-2">{d.type.replaceAll("_", " ")}</td>
                        <td className="py-2">
                          <a href={`/api/documents/${d.id}`} target="_blank" className="text-blue-600 hover:underline">{d.fileName}</a>
                        </td>
                        <td className="py-2 text-slate-500">{d.generatedAt.toLocaleString()}</td>
                      </tr>
                    ))}
                    {job.documents.length === 0 && (
                      <tr><td className="py-3 text-slate-400" colSpan={3}>No documents generated.</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {tab === "qc" && (
            <Card>
              <CardHeader><CardTitle>QC checks (live)</CardTitle></CardHeader>
              <CardContent>
                <QcPanel qc={liveQc} />
                <p className="mt-4 text-xs text-slate-400">
                  Evaluated deterministically against all rules. Action-gated rules
                  (e.g. continuity must PASS) are enforced at the relevant workflow step.
                </p>
              </CardContent>
            </Card>
          )}

          {tab === "audit" && (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead className="border-b border-border text-left text-xs text-slate-500">
                    <tr><th className="p-3">When</th><th className="p-3">User</th><th className="p-3">Action</th><th className="p-3">Entity</th></tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((l) => (
                      <tr key={l.id} className="border-b border-border last:border-0">
                        <td className="p-3 whitespace-nowrap text-slate-500">{l.createdAt.toLocaleString()}</td>
                        <td className="p-3">{l.user?.name ?? "system"}</td>
                        <td className="p-3 font-medium">{l.action}</td>
                        <td className="p-3">{l.entityType}</td>
                      </tr>
                    ))}
                    {auditLogs.length === 0 && (
                      <tr><td className="p-3 text-slate-400" colSpan={4}>No audit entries.</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Reviewer / workflow action panel */}
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Workflow actions</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {actions.length === 0 && <p className="text-sm text-slate-400">No actions available.</p>}
              {actions.map((a) => (
                <form key={a.action} action={runWorkflowAction.bind(null, params.id)}>
                  <input type="hidden" name="action" value={a.action} />
                  <Button
                    type="submit"
                    variant={a.action === "REQUEST_CORRECTIONS" ? "destructive" : "default"}
                    className="w-full justify-start"
                  >
                    {a.label}
                  </Button>
                </form>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>QC status</CardTitle></CardHeader>
            <CardContent><QcPanel qc={liveQc} /></CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Card that shows a linked reference entity and lets the user re-link it.
function LinkCard({
  title, jobId, field, currentId, options, children,
}: {
  title: string;
  jobId: string;
  field: "customerId" | "propertyId" | "supplyId";
  currentId: string | null;
  options: { id: string; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <form action={updateJob.bind(null, jobId)} className="flex items-end gap-3">
          <div className="flex-1">
            <Label>Linked {title.toLowerCase()}</Label>
            <Select name={field} defaultValue={currentId ?? ""}>
              <option value="">— None —</option>
              {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </Select>
          </div>
          <Button type="submit" variant="outline">Update link</Button>
        </form>
        <div>{children}</div>
      </CardContent>
    </Card>
  );
}
