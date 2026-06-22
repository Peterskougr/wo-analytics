import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { DocumentType, JobSnapshot } from "@/lib/domain";

// pdf-lib's StandardFonts (Helvetica) only support WinAnsi (Latin-1) encoding,
// which cannot represent Greek letters or some symbols. For the MVP "clean PDF
// mock" we transliterate known terms and strip any remaining non-Latin-1
// characters so generation never throws. Embedding a Unicode TTF for proper
// Greek output is a documented next step.
const TRANSLITERATIONS: Record<string, string> = {
  "Ω": "ohm",
  "—": "-",
  "–": "-",
};

function winAnsiSafe(input: string): string {
  let s = input;
  for (const [from, to] of Object.entries(TRANSLITERATIONS)) {
    s = s.split(from).join(to);
  }
  // Drop anything outside the Latin-1 range.
  return s.replace(/[^\x00-\xFF]/g, "?");
}

const DOCUMENT_TITLES: Record<DocumentType, string> = {
  UDE_DECLARATION: "YDE - Installer's Declaration (Ypefthyni Dilosi Egkatastati)",
  DELIVERY_REPORT: "Delivery Report",
  INSPECTION_PROTOCOL: "Inspection Protocol",
  COVER_PAGE: "Cover Page",
};

export interface RenderedDocument {
  type: DocumentType;
  fileName: string;
  bytes: Uint8Array;
}

function fmt(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  return String(value);
}

interface Section {
  heading: string;
  rows: [string, string][];
}

function buildSections(job: JobSnapshot): Section[] {
  return [
    {
      heading: "Customer",
      rows: [
        ["Name", fmt(job.customer?.name)],
        ["AFM", fmt(job.customer?.afm)],
        ["Phone", fmt(job.customer?.phone)],
        ["Email", fmt(job.customer?.email)],
      ],
    },
    {
      heading: "Property",
      rows: [
        ["Address", fmt(job.property?.address)],
        ["City", fmt(job.property?.city)],
        ["Postal code", fmt(job.property?.postalCode)],
        ["Floor", fmt(job.property?.floor)],
        ["Usage type", fmt(job.property?.usageType)],
      ],
    },
    {
      heading: "Supply",
      rows: [
        ["Supply number", fmt(job.supply?.supplyNumber)],
        ["Phase type", fmt(job.supply?.phaseType)],
        ["Power (kVA)", fmt(job.supply?.powerKva)],
        ["Meter number", fmt(job.supply?.meterNumber)],
      ],
    },
    {
      heading: "Electrician",
      rows: [
        ["Name", fmt(job.electrician?.name)],
        ["License number", fmt(job.electrician?.licenseNumber)],
        ["Phone", fmt(job.electrician?.phone)],
        ["Email", fmt(job.electrician?.email)],
      ],
    },
    {
      heading: "Measurements",
      rows: [
        ["Ground resistance (ohm)", fmt(job.measurement?.groundResistanceOhm)],
        ["Insulation resistance (Mohm)", fmt(job.measurement?.insulationResistanceMohm)],
        ["Loop impedance (ohm)", fmt(job.measurement?.loopImpedanceOhm)],
        ["RCD trip time (ms)", fmt(job.measurement?.rcdTripTimeMs)],
        ["RCD trip current (mA)", fmt(job.measurement?.rcdTripCurrentMa)],
        ["Continuity result", fmt(job.measurement?.continuityResult)],
        ["Notes", fmt(job.measurement?.measurementNotes)],
      ],
    },
  ];
}

/**
 * Deterministically render a template-based PDF document for a job. Pure: the
 * only non-deterministic input is `generatedAt`, supplied by the caller so the
 * function itself stays testable.
 */
export async function renderDocument(
  type: DocumentType,
  job: JobSnapshot,
  generatedAt: Date = new Date(),
): Promise<RenderedDocument> {
  const pdf = await PDFDocument.create();
  let page = pdf.addPage([595, 842]); // A4 portrait, points
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const margin = 50;
  const width = page.getWidth();
  let y = page.getHeight() - margin;

  const ink = rgb(0.1, 0.12, 0.16);
  const grey = rgb(0.45, 0.48, 0.52);

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      page = pdf.addPage([595, 842]);
      y = page.getHeight() - margin;
    }
  };

  // All text routed through this helper so nothing un-encodable reaches pdf-lib.
  const draw = (
    text: string,
    opts: { x: number; size: number; font: typeof font; color: typeof ink },
  ) => {
    page.drawText(winAnsiSafe(text), { x: opts.x, y, size: opts.size, font: opts.font, color: opts.color });
  };

  // Title block
  draw("UDEFlow", { x: margin, size: 10, font: bold, color: grey });
  y -= 22;
  draw(DOCUMENT_TITLES[type], { x: margin, size: 15, font: bold, color: ink });
  y -= 18;
  draw(`Document type: ${type}`, { x: margin, size: 9, font, color: grey });
  y -= 12;
  draw(`Job reference: ${job.reference}  (id: ${job.id})`, { x: margin, size: 9, font, color: grey });
  y -= 12;
  draw(`Status: ${job.status}`, { x: margin, size: 9, font, color: grey });
  y -= 12;
  draw(`Generated: ${generatedAt.toISOString()}`, { x: margin, size: 9, font, color: grey });
  y -= 10;
  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 1,
    color: rgb(0.85, 0.87, 0.9),
  });
  y -= 24;

  for (const section of buildSections(job)) {
    ensureSpace(28);
    draw(section.heading, { x: margin, size: 12, font: bold, color: ink });
    y -= 18;
    for (const [label, value] of section.rows) {
      ensureSpace(16);
      draw(label, { x: margin + 8, size: 9, font: bold, color: grey });
      draw(value, { x: margin + 180, size: 9, font, color: ink });
      y -= 14;
    }
    y -= 10;
  }

  ensureSpace(40);
  draw("This document was produced by UDEFlow for workflow purposes. It is not a", {
    x: margin, size: 8, font, color: grey,
  });
  y -= 11;
  draw("submission to gov.gr or DEDDIE. Validation is deterministic and auditable.", {
    x: margin, size: 8, font, color: grey,
  });

  const bytes = await pdf.save();
  const fileName = `${type.toLowerCase()}_${job.reference}_${generatedAt
    .toISOString()
    .slice(0, 10)}.pdf`;

  return { type, fileName, bytes };
}
