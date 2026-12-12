export type CsvContact = {
  firstName: string;
  lastName: string;
  primaryEmail?: string;
  primaryPhone?: string;
  organization?: string;
  jobTitle?: string;
  category?: string;
};

export type ParsedCsvRow = {
  line: number;
  contact: CsvContact;
  errors: string[];
};

const categoryValues = new Set([
  "Family", "Friends", "Colleagues", "Clients", "Recruiters", "Mentors",
  "Business partners", "Alumni", "Professional connections", "Other"
]);

function parseRecords(source: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (character === '"') {
      if (quoted && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      record.push(field);
      field = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && source[index + 1] === "\n") index += 1;
      record.push(field);
      if (record.some(value => value.trim())) records.push(record);
      record = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error("CSV contains an unclosed quoted field");
  record.push(field);
  if (record.some(value => value.trim())) records.push(record);
  return records;
}

function normalizeHeader(value: string): string {
  const key = value.toLowerCase().replace(/[^a-z]/g, "");
  const aliases: Record<string, keyof CsvContact> = {
    firstname: "firstName", givenname: "firstName", name: "firstName",
    lastname: "lastName", surname: "lastName", familyname: "lastName",
    email: "primaryEmail", primaryemail: "primaryEmail",
    phone: "primaryPhone", primaryphone: "primaryPhone", mobile: "primaryPhone",
    organization: "organization", company: "organization",
    jobtitle: "jobTitle", title: "jobTitle",
    category: "category", relationshipcategory: "category"
  };
  return aliases[key] || "";
}

export function parseContactCsv(source: string): ParsedCsvRow[] {
  const records = parseRecords(source.replace(/^\uFEFF/, ""));
  if (records.length < 2) throw new Error("CSV must include a header row and at least one contact");
  if (records.length > 1001) throw new Error("CSV is limited to 1,000 contact rows per import");

  const headers = records[0].map(normalizeHeader);
  if (!headers.includes("firstName")) throw new Error("CSV needs a First Name column");

  return records.slice(1).map((record, rowIndex) => {
    const raw: Record<string, string> = {};
    headers.forEach((header, index) => {
      if (header) raw[header] = (record[index] || "").trim();
    });
    const contact: CsvContact = {
      firstName: (raw.firstName || "").slice(0, 100),
      lastName: (raw.lastName || "").slice(0, 100),
      primaryEmail: raw.primaryEmail?.toLowerCase().slice(0, 254) || undefined,
      primaryPhone: raw.primaryPhone?.slice(0, 40) || undefined,
      organization: raw.organization?.slice(0, 160) || undefined,
      jobTitle: raw.jobTitle?.slice(0, 120) || undefined,
      category: raw.category || "Professional connections"
    };
    const errors: string[] = [];
    if (!contact.firstName) errors.push("First name is required");
    if (contact.primaryEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.primaryEmail)) errors.push("Email address is invalid");
    if (!categoryValues.has(contact.category || "")) errors.push("Category is not supported");
    return { line: rowIndex + 2, contact, errors };
  });
}
