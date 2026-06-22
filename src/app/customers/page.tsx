import { prisma } from "@/lib/prisma";
import { createCustomer } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const customers = await prisma.customer.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Customers</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>New customer</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createCustomer} className="space-y-3">
              <div><Label>Name *</Label><Input name="name" required /></div>
              <div><Label>AFM</Label><Input name="afm" /></div>
              <div><Label>Phone</Label><Input name="phone" /></div>
              <div><Label>Email</Label><Input name="email" type="email" /></div>
              <Button type="submit" className="w-full">Create</Button>
            </form>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-slate-500">
                <tr><th className="p-3">Name</th><th className="p-3">AFM</th><th className="p-3">Phone</th><th className="p-3">Email</th></tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0">
                    <td className="p-3 font-medium">{c.name}</td>
                    <td className="p-3">{c.afm ?? "—"}</td>
                    <td className="p-3">{c.phone ?? "—"}</td>
                    <td className="p-3">{c.email ?? "—"}</td>
                  </tr>
                ))}
                {customers.length === 0 && (
                  <tr><td className="p-3 text-slate-400" colSpan={4}>No customers yet.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
