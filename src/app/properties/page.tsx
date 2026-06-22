import { prisma } from "@/lib/prisma";
import { createProperty } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PropertiesPage() {
  const properties = await prisma.property.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Properties</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle>New property</CardTitle></CardHeader>
          <CardContent>
            <form action={createProperty} className="space-y-3">
              <div><Label>Address *</Label><Input name="address" required /></div>
              <div><Label>City</Label><Input name="city" /></div>
              <div><Label>Postal code</Label><Input name="postalCode" /></div>
              <div><Label>Floor</Label><Input name="floor" /></div>
              <div><Label>Usage type</Label><Input name="usageType" placeholder="residential, commercial…" /></div>
              <Button type="submit" className="w-full">Create</Button>
            </form>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-slate-500">
                <tr><th className="p-3">Address</th><th className="p-3">City</th><th className="p-3">Postal</th><th className="p-3">Usage</th></tr>
              </thead>
              <tbody>
                {properties.map((p) => (
                  <tr key={p.id} className="border-b border-border last:border-0">
                    <td className="p-3 font-medium">{p.address}</td>
                    <td className="p-3">{p.city ?? "—"}</td>
                    <td className="p-3">{p.postalCode ?? "—"}</td>
                    <td className="p-3">{p.usageType ?? "—"}</td>
                  </tr>
                ))}
                {properties.length === 0 && (
                  <tr><td className="p-3 text-slate-400" colSpan={4}>No properties yet.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
