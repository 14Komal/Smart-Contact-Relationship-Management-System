import { describe, expect, it } from "vitest";
import { parseContactCsv } from "../services/contactCsv.js";

describe("contact CSV validation", () => {
  it("parses quoted cells, normalizes headers, and reports invalid rows", () => {
    const rows = parseContactCsv(
      'First Name,Last Name,Email,Organization,Category\r\n' +
      '"Taylor, Jr.",Example,taylor@example.com,"Example, Inc.",Clients\r\n' +
      ',Missing,bad-email,Company,Unknown'
    );

    expect(rows).toHaveLength(2);
    expect(rows[0].contact.firstName).toBe("Taylor, Jr.");
    expect(rows[0].contact.organization).toBe("Example, Inc.");
    expect(rows[0].errors).toEqual([]);
    expect(rows[1].errors).toContain("First name is required");
    expect(rows[1].errors).toContain("Email address is invalid");
    expect(rows[1].errors).toContain("Category is not supported");
  });

  it("rejects CSV without the required first-name header or with unclosed quotes", () => {
    expect(() => parseContactCsv("Email,Last Name\na@example.com,Example")).toThrow("First Name");
    expect(() => parseContactCsv('First Name,Email\n"Taylor,taylor@example.com')).toThrow("unclosed quoted");
  });
});
