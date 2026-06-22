import { PrismaClient, type JobStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding UDEFlow…");

  // Clean slate (FK-safe order).
  await prisma.auditLog.deleteMany();
  await prisma.qcCheck.deleteMany();
  await prisma.document.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.measurement.deleteMany();
  await prisma.job.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.property.deleteMany();
  await prisma.supply.deleteMany();
  await prisma.electrician.deleteMany();
  await prisma.user.deleteMany();

  // 3 users (one extra reviewer to cover the 4 roles).
  const [admin, operator, reviewer] = await Promise.all([
    prisma.user.create({ data: { name: "Admin User", email: "admin@udeflow.gr", role: "ADMIN" } }),
    prisma.user.create({ data: { name: "Olga Operator", email: "operator@udeflow.gr", role: "OPERATOR" } }),
    prisma.user.create({ data: { name: "Rena Reviewer", email: "reviewer@udeflow.gr", role: "REVIEWER" } }),
  ]);

  // 3 electricians.
  const electricians = await Promise.all(
    [
      { name: "Giannis Electrician", licenseNumber: "EL-1001", phone: "2101111111", email: "g@elec.gr" },
      { name: "Maria Volts", licenseNumber: "EL-1002", phone: "2102222222", email: "m@elec.gr" },
      { name: "Kostas Ohm", licenseNumber: "EL-1003", phone: "2103333333", email: "k@elec.gr" },
    ].map((d) => prisma.electrician.create({ data: d })),
  );

  // 10 customers.
  const customers = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      prisma.customer.create({
        data: {
          name: `Customer ${i + 1}`,
          afm: `1000000${(10 + i).toString().padStart(2, "0")}`,
          phone: `69${(10000000 + i).toString()}`,
          email: `customer${i + 1}@example.gr`,
        },
      }),
    ),
  );

  // 10 properties + 10 supplies (one per job).
  const cities = ["Athens", "Thessaloniki", "Patras", "Larisa", "Heraklion"];
  const properties = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      prisma.property.create({
        data: {
          address: `Odos Paradeigmatos ${i + 1}`,
          city: cities[i % cities.length],
          postalCode: `1${(1000 + i * 7).toString()}`,
          floor: `${(i % 5) + 1}`,
          usageType: i % 2 === 0 ? "residential" : "commercial",
        },
      }),
    ),
  );
  const supplies = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      prisma.supply.create({
        data: {
          supplyNumber: `SUP-${(20000 + i).toString()}`,
          phaseType: i % 3 === 0 ? "THREE_PHASE" : "SINGLE_PHASE",
          powerKva: [4, 8, 12, 25][i % 4],
          meterNumber: `MTR-${(50000 + i).toString()}`,
        },
      }),
    ),
  );

  // 10 jobs spread across the workflow statuses.
  const statuses: JobStatus[] = [
    "DRAFT",
    "WAITING_MEASUREMENTS",
    "WAITING_REVIEW",
    "CORRECTIONS_REQUIRED",
    "APPROVED",
    "SIGNED",
    "SUBMITTED",
    "COMPLETED",
    "ARCHIVED",
    "WAITING_REVIEW",
  ];
  const year = new Date().getFullYear();

  for (let i = 0; i < 10; i++) {
    const status = statuses[i];
    const needsMeasurement = !["DRAFT", "WAITING_MEASUREMENTS"].includes(status);
    const job = await prisma.job.create({
      data: {
        reference: `UDE-${year}-${String(i + 1).padStart(4, "0")}`,
        status,
        ownerId: operator.id,
        customerId: customers[i].id,
        propertyId: properties[i].id,
        supplyId: supplies[i].id,
        electricianId: electricians[i % electricians.length].id,
        notes: i % 2 === 0 ? "Standard residential connection." : null,
        measurement: needsMeasurement
          ? {
              create: {
                groundResistanceOhm: 1.2 + i * 0.1,
                insulationResistanceMohm: 250 + i,
                loopImpedanceOhm: 0.8,
                rcdTripTimeMs: 28,
                rcdTripCurrentMa: 30,
                continuityResult: status === "CORRECTIONS_REQUIRED" ? "FAIL" : "PASS",
                measurementNotes: "Within expected range.",
              },
            }
          : undefined,
      },
    });

    // A board photo placeholder for jobs that have advanced past review.
    if (["APPROVED", "SIGNED", "SUBMITTED", "COMPLETED", "ARCHIVED"].includes(status)) {
      await prisma.attachment.create({
        data: {
          jobId: job.id,
          type: "BOARD_PHOTO",
          fileName: "board.jpg",
          mimeType: "image/jpeg",
          size: 102400,
          storageKey: `jobs/${job.id}/board_photo/seed-board.jpg`,
        },
      });
    }

    // Audit entries: creation + status placement.
    await prisma.auditLog.create({
      data: {
        userId: operator.id,
        jobId: job.id,
        action: "CREATE",
        entityType: "Job",
        entityId: job.id,
        newValue: { reference: job.reference, status: "DRAFT" },
      },
    });
    if (status !== "DRAFT") {
      await prisma.auditLog.create({
        data: {
          userId: reviewer.id,
          jobId: job.id,
          action: `WORKFLOW_SET_${status}`,
          entityType: "Job",
          entityId: job.id,
          oldValue: { status: "DRAFT" },
          newValue: { status },
        },
      });
    }
    if (status === "CORRECTIONS_REQUIRED") {
      await prisma.auditLog.create({
        data: {
          userId: reviewer.id,
          jobId: job.id,
          action: "WORKFLOW_REQUEST_CORRECTIONS",
          entityType: "Job",
          entityId: job.id,
          oldValue: { status: "WAITING_REVIEW" },
          newValue: { status: "CORRECTIONS_REQUIRED" },
        },
      });
    }
  }

  console.log(`Seeded: 3 users, ${electricians.length} electricians, ${customers.length} customers, 10 jobs.`);
  console.log("Login with admin@udeflow.gr / operator@udeflow.gr / reviewer@udeflow.gr");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
