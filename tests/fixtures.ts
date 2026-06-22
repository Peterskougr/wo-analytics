import type { JobSnapshot } from "@/lib/domain";

// A fully-valid job snapshot. Tests clone and mutate this to exercise rules.
export function validJob(): JobSnapshot {
  return {
    id: "job_1",
    reference: "UDE-2026-0001",
    status: "WAITING_REVIEW",
    customer: { name: "Test Customer", afm: "123456789", phone: "210", email: "a@b.gr" },
    property: { address: "Test St 1", city: "Athens", postalCode: "11111", floor: "1", usageType: "residential" },
    supply: { supplyNumber: "SUP-1", phaseType: "SINGLE_PHASE", powerKva: 8, meterNumber: "M-1" },
    electrician: { name: "Elec", licenseNumber: "EL-1", phone: "210", email: "e@b.gr" },
    measurement: {
      groundResistanceOhm: 1.2,
      insulationResistanceMohm: 250,
      loopImpedanceOhm: 0.8,
      rcdTripTimeMs: 28,
      rcdTripCurrentMa: 30,
      continuityResult: "PASS",
      measurementNotes: "ok",
    },
    attachments: [{ type: "BOARD_PHOTO" }],
    documents: [{ type: "UDE_DECLARATION" }],
  };
}
