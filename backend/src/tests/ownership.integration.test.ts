import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "../app.js";
import User from "../models/User.js";
import Contact from "../models/Contact.js";
import Interaction from "../models/Interaction.js";
import Reminder from "../models/Reminder.js";
import Group from "../models/Group.js";
import Tag from "../models/Tag.js";

const ownerIds: string[] = [];

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_TEST_URI || "mongodb://127.0.0.1:27017/connectiq_test");
});

afterAll(async () => {
  const ownerId = { $in: ownerIds };
  await Promise.all([
    Contact.deleteMany({ ownerId }),
    Interaction.deleteMany({ ownerId }),
    Reminder.deleteMany({ ownerId }),
    Group.deleteMany({ ownerId }),
    Tag.deleteMany({ ownerId }),
    User.deleteMany({ _id: ownerId })
  ]);
  await mongoose.disconnect();
});

describe("owner-level contact isolation", () => {
  it("prevents a second user from listing, reading, or mutating another user's contact", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const register = async (label: string) => {
      const response = await request(app).post("/api/v1/auth/register").send({
        name: `Isolation ${label}`,
        email: `isolation-${label}-${suffix}@example.com`,
        password: "IsolationPass123!"
      });
      expect(response.status).toBe(200);
      ownerIds.push(response.body.data.user.id);
      return response.body.data.accessToken as string;
    };

    const [ownerToken, otherToken] = await Promise.all([register("owner"), register("other")]);
    const created = await request(app).post("/api/v1/contacts")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ firstName: "Private", lastName: "Contact", primaryEmail: `private-${suffix}@example.com` });
    expect(created.status).toBe(200);
    const contactId = created.body.data._id as string;

    const list = await request(app).get("/api/v1/contacts").set("Authorization", `Bearer ${otherToken}`);
    expect(list.status).toBe(200);
    expect(list.body.meta.total).toBe(0);

    const read = await request(app).get(`/api/v1/contacts/${contactId}`).set("Authorization", `Bearer ${otherToken}`);
    expect(read.status).toBe(404);
    const update = await request(app).patch(`/api/v1/contacts/${contactId}`)
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ firstName: "Changed" });
    expect(update.status).toBe(404);

    const ownerRead = await request(app).get(`/api/v1/contacts/${contactId}`).set("Authorization", `Bearer ${ownerToken}`);
    expect(ownerRead.status).toBe(200);
    expect(ownerRead.body.data.contact.firstName).toBe("Private");
  });
});
