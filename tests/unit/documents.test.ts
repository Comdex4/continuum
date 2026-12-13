import { describe, expect, it } from "vitest";
import { chunkPages, rankChunks, reflowPdfText } from "@/lib/documents/text";

const PAGE = [
  "Boundary Layers: A Short Primer",
  "1. Why a thin layer matters",
  "Ludwig Prandtl's insight in 1904 was that, at high Reynolds number, the effects of viscosity are",
  "confined to a thin region next to a solid surface. Outside this boundary layer the flow behaves almost",
  "as if it were inviscid. The boundary layer is where skin-",
  "friction drag is generated, and where flow separation begins.",
  "This split explains a long-standing puzzle. Inviscid theory predicts lift well but predicts zero drag on a",
  "body in steady flow.",
  "2. Thickness and the Reynolds number",
  "For a flat plate in laminar flow, the thickness grows with distance.",
].join("\n");

describe("PDF reflow", () => {
  const out = reflowPdfText(PAGE);
  const paras = out.split("\n\n");

  it("joins wrapped lines into sentences", () => {
    expect(out).toContain("effects of viscosity are confined to a thin region");
    expect(out).toContain("predicts zero drag on a body in steady flow.");
  });

  it("repairs hyphenated line breaks", () => {
    expect(out).toContain("skin-friction drag");
  });

  it("keeps headings and paragraphs separate", () => {
    expect(paras[0]).toBe("Boundary Layers: A Short Primer");
    expect(paras[1]).toBe("1. Why a thin layer matters");
    expect(paras).toContain("2. Thickness and the Reynolds number");
    expect(paras.some((p) => p.startsWith("This split explains"))).toBe(true);
  });
});

describe("chunking and search", () => {
  it("finds the paragraph that answers a query, with its page", () => {
    const chunks = chunkPages([reflowPdfText(PAGE), "Separation happens under an adverse pressure gradient."]);
    const [top] = rankChunks(chunks, "adverse pressure gradient separation");
    expect(top.page).toBe(2);
  });
});

describe("document titles", () => {
  it("prefers a Markdown heading, then a title-like first line, then the file name", async () => {
    const { guessTitle } = await import("@/lib/documents/text");
    expect(guessTitle("notes.md", "# Lift and circulation\n\nText")).toBe("Lift and circulation");
    expect(guessTitle("bl.pdf", "Boundary Layers: A Short Primer\n\nLudwig Prandtl's insight...")).toBe("Boundary Layers: A Short Primer");
    expect(guessTitle("my_paper-v2.pdf", "This first line is a sentence that ends with a full stop.")).toBe("my paper v2");
  });
});
