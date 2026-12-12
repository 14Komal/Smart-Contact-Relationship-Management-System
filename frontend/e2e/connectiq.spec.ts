import { expect, test } from "@playwright/test";

const apiUrl = "http://127.0.0.1:5051";
const csv = "First Name,Last Name,Email,Organization,Job Title,Category,Phone\nCsv,Preview,csv-preview@example.com,Demo Org,Analyst,Colleagues,+1-555-0100\nCsv,Duplicate,csv-duplicate@example.com,Demo Org,Analyst,Colleagues,+1-555-0100\n";

test("register, manage a contact, interactions, recurring reminders, import CSV, and isolate users", async ({ page, request }) => {
  const suffix = `${Date.now()}`;
  const email = `browser-${suffix}@example.com`;
  const fullName = "Automation E2E";
  const contactName = `Automation${suffix}`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill(fullName);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill("E2EPassword123!");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app$/);

  await page.getByRole("link", { name: "All Contacts", exact: true }).click();
  await page.getByRole("button", { name: "Add contact" }).click();
  await page.getByLabel("First name").fill(contactName);
  await page.getByLabel("Last name").fill("Person");
  await page.getByLabel("Email", { exact: true }).fill(`contact-${suffix}@example.com`);
  await page.getByRole("button", { name: "Save contact" }).click();
  await expect(page.getByRole("link", { name: `${contactName} Person` })).toBeVisible();
  await page.getByRole("link", { name: `${contactName} Person` }).click();
  await expect(page.getByRole("heading", { name: `${contactName} Person` })).toBeVisible();
  const contactId = new URL(page.url()).pathname.split("/").at(-1)!;
  await expect(page.getByRole("heading", { name: "Relationship health" })).toBeVisible();

  await page.getByRole("link", { name: "Log interaction", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Log interaction" })).toBeVisible();
  await page.getByLabel("Subject").fill("E2E catch-up");
  await page.getByLabel("Notes").fill("Browser test interaction");
  await page.getByRole("button", { name: "Save interaction" }).click();
  await expect(page.getByText("E2E catch-up")).toBeVisible();

  await page.getByRole("link", { name: "Follow-ups" }).click();
  await page.getByRole("button", { name: "New reminder" }).click();
  await page.getByLabel("Title").fill("E2E recurring follow-up");
  const due = new Date(Date.now() + 2 * 86400_000);
  const localDue = new Date(due.getTime() - due.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  await page.getByLabel("Due date").fill(localDue);
  await page.getByLabel("Repeat").selectOption("weekly");
  await page.getByRole("button", { name: "Save reminder" }).click();
  await expect(page.getByText("E2E recurring follow-up")).toBeVisible();
  await page.getByRole("button", { name: "Complete E2E recurring follow-up" }).click();
  await page.getByRole("combobox").selectOption("all");
  await expect(page.getByText("E2E recurring follow-up")).toHaveCount(2);

  await page.getByRole("link", { name: "All Contacts", exact: true }).click();
  await page.getByRole("button", { name: "Import CSV" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "contacts.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv
      .replace("csv-preview@example.com", `csv-preview-${suffix}@example.com`)
      .replace("csv-duplicate@example.com", `csv-duplicate-${suffix}@example.com`)
      .replaceAll("+1-555-0100", `+1-555-${suffix.slice(-4)}`))
  });
  await expect(page.getByText("1 valid")).toBeVisible();
  await expect(page.getByText("1 duplicates")).toBeVisible();
  await page.getByRole("button", { name: "Import valid contacts" }).click();
  await expect(page.locator(".import-modal p.success-banner")).toContainText("1 created");

  const accessToken = await page.evaluate(() => localStorage.getItem("connectiq_access"));
  const secondUser = await request.post(`${apiUrl}/api/v1/auth/register`, {
    data: { name: "Other E2E User", email: `other-${suffix}@example.com`, password: "E2EPassword123!" }
  });
  expect(secondUser.ok()).toBeTruthy();
  const secondToken = (await secondUser.json()).data.accessToken as string;
  const crossRead = await request.get(`${apiUrl}/api/v1/contacts/${contactId}`, {
    headers: { Authorization: `Bearer ${secondToken}` }
  });
  expect(crossRead.status()).toBe(404);
  const ownRead = await request.get(`${apiUrl}/api/v1/contacts/${contactId}`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  expect(ownRead.ok()).toBeTruthy();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("heading", { name: "All contacts" })).toBeVisible();
});
