import { prisma } from "@/lib/prisma";
import { createJob } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, Button, Select, Label, Textarea } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function NewJobPage() {
  const [customers, properties, supplies, electricians] = await Promise.all([
    prisma.customer.findMany({ orderBy: { name: "asc" } }),
    prisma.property.findMany({ orderBy: { address: "asc" } }),
    prisma.supply.findMany({ orderBy: { supplyNumber: "asc" } }),
    prisma.electrician.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold">New ΥΔΕ job</h1>
      <Card>
        <CardHeader><CardTitle>Link entities</CardTitle></CardHeader>
        <CardContent>
          <form action={createJob} className="space-y-4">
            <div>
              <Label>Customer</Label>
              <Select name="customerId" defaultValue="">
                <option value="">— Select —</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Property</Label>
              <Select name="propertyId" defaultValue="">
                <option value="">— Select —</option>
                {properties.map((p) => <option key={p.id} value={p.id}>{p.address}</option>)}
              </Select>
            </div>
            <div>
              <Label>Supply</Label>
              <Select name="supplyId" defaultValue="">
                <option value="">— Select —</option>
                {supplies.map((s) => <option key={s.id} value={s.id}>{s.supplyNumber}</option>)}
              </Select>
            </div>
            <div>
              <Label>Electrician</Label>
              <Select name="electricianId" defaultValue="">
                <option value="">— Select —</option>
                {electricians.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea name="notes" />
            </div>
            <Button type="submit">Create job</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
