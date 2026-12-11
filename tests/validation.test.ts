import { describe, expect, it } from "vitest";
import {
  SAMPLE_CUSTOM_SITES_JSON,
  validateCustomSitesJson
} from "../src/shared/validation.js";

describe("custom sites JSON validation", () => {
  it("accepts empty input and the bundled sample JSON", () => {
    expect(validateCustomSitesJson("")).toEqual({ ok: true, sites: [] });

    const sample = validateCustomSitesJson(SAMPLE_CUSTOM_SITES_JSON);
    expect(sample.ok).toBe(true);
    if (sample.ok) {
      expect(sample.sites).toHaveLength(1);
      expect(sample.sites[0].id).toBe("slack");
      expect(sample.sites[0].builtIn).toBe(false);
    }
  });

  it("rejects malformed JSON and non-array roots", () => {
    const badSyntax = validateCustomSitesJson("{not valid");
    expect(badSyntax.ok).toBe(false);

    const notArray = validateCustomSitesJson('{"id": "x"}');
    expect(notArray.ok).toBe(false);
  });

  it("rejects missing required fields, duplicate IDs, and invalid urlPattern regex", () => {
    const invalid = JSON.stringify([
      {
        id: "dup",
        name: "Site 1",
        hosts: ["a.example.com"],
        rules: [
          {
            id: "r1",
            label: "Action",
            keys: ["Mod+K"],
            selectors: ["button"],
            urlPattern: "[unclosed"
          }
        ]
      },
      {
        id: "dup",
        name: "Site 2",
        hosts: [],
        rules: []
      }
    ]);

    const result = validateCustomSitesJson(invalid);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.includes("urlPattern"))).toBe(true);
      expect(result.errors.some((e) => e.includes("duplicate site id"))).toBe(true);
      expect(result.errors.some((e) => e.includes('"hosts"'))).toBe(true);
    }
  });
});
