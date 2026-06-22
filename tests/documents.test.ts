import { describe, it, expect } from "vitest";
import { renderDocument } from "@/lib/documents/generator";
import { validJob } from "./fixtures";

describe("Document generation service", () => {
  it("produces a non-empty PDF for each document type", async () => {
    for (const type of ["UDE_DECLARATION", "DELIVERY_REPORT", "INSPECTION_PROTOCOL", "COVER_PAGE"] as const) {
      const doc = await renderDocument(type, validJob(), new Date("2026-06-22T10:00:00Z"));
      expect(doc.type).toBe(type);
      expect(doc.bytes.length).toBeGreaterThan(0);
      // PDF magic header "%PDF"
      expect(Buffer.from(doc.bytes.slice(0, 4)).toString()).toBe("%PDF");
    }
  });

  it("includes the job reference and date in the file name", async () => {
    const doc = await renderDocument("UDE_DECLARATION", validJob(), new Date("2026-06-22T10:00:00Z"));
    expect(doc.fileName).toContain("ude_declaration");
    expect(doc.fileName).toContain("UDE-2026-0001");
    expect(doc.fileName).toContain("2026-06-22");
    expect(doc.fileName.endsWith(".pdf")).toBe(true);
  });
});
