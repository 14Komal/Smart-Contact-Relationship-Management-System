import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../app.js";

describe("ConnectIQ API", () => {
  it("reports service health", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  it("rejects protected contact access without authentication", async () => {
    const response = await request(app).get("/api/v1/contacts");
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("returns explicit unavailable email reset behavior", async () => {
    const response = await request(app).post("/api/v1/auth/forgot-password");
    expect(response.status).toBe(501);
    expect(response.body.error.message).toContain("SMTP");
  });
});
