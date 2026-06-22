import { prisma } from "@/lib/prisma";
import { createSupply } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Select } from "@/components/ui";
import { PHASE_TYPES } from "@/lib/domain";

export const dynamic = "force-dynamic";

export default async function SuppliesPage() {
  const supplies = await prisma.supply.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Supplies</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle>New supply</CardTitle></CardHeader>
          <CardContent>
            <form action={createSupply} className="space-y-3">
              <div><Label>Supply number *</Label><Input name="supplyNumber" required /></div>
              <div>
                <Label>Phase type</Label>
                <Select name="phaseType" defaultValue="">
                  <option value="">—</option>
                  {PHASE_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
                </Select>
              </div>
              <div><Label>Power (kVA)</Label><Input name="powerKva" type="number" step="0.1" /></div>
              <div><Label>Meter number</Label><Input name="meterNumber" /></div>
              <Button type="submit" className="w-full">Create</Button>
            </form>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-slate-500">
                <tr><th className="p-3">Supply #</th><th className="p-3">Phase</th><th className="p-3">kVA</th><th className="p-3">Meter</th></tr>
              </thead>
              <tbody>
                {supplies.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className="p-3 font-medium">{s.supplyNumber}</td>
                    <td className="p-3">{s.phaseType ?? "—"}</td>
                    <td className="p-3">{s.powerKva ?? "—"}</td>
                    <td className="p-3">{s.meterNumber ?? "—"}</td>
                  </tr>
                ))}
                {supplies.length === 0 && (
                  <tr><td className="p-3 text-slate-400" colSpan={4}>No supplies yet.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
