import { describe, expect, it } from "vitest";
import { cleanSiteTexts, parseSiteTexts } from "@/lib/siteTexts";

describe("parseSiteTexts", () => {
  it("gives the defaults when nothing is saved", () => {
    expect(parseSiteTexts(null).faqs.length).toBeGreaterThan(0);
    expect(parseSiteTexts(undefined)).toEqual(parseSiteTexts({}));
  });

  it("keeps what is saved, also an emptied list, and replaces only a damaged part", () => {
    const texts = parseSiteTexts({ tagline: "سلام", faqs: [], steps: "خراب" });
    expect(texts.tagline).toBe("سلام");
    expect(texts.faqs).toEqual([]);
    expect(texts.steps).toEqual(parseSiteTexts(null).steps);
  });
});

describe("cleanSiteTexts", () => {
  const texts = parseSiteTexts(null);

  it("drops empty rows", () => {
    const result = cleanSiteTexts({ ...texts, faqs: [...texts.faqs, { q: " ", a: "" }], steps: ["", "یک"] });
    expect(result).toEqual({ texts: { ...texts, steps: ["یک"] } });
  });

  it("refuses a question without an answer", () => {
    expect(cleanSiteTexts({ ...texts, faqs: [{ q: "چرا؟", a: "" }] })).toEqual({
      error: "هر پرسش باید هم متن پرسش داشته باشه هم پاسخ",
    });
  });
});
