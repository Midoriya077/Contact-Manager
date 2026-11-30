process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret";

const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const Contact = require("../models/Contact");
const Interaction = require("../models/Interaction");
const User = require("../models/User");
const List = require("../models/List");

let mongod;
let token;

const auth = (req, t = token) => req.set("Authorization", "Bearer " + t);
const register = (email, name = "Test User") =>
  request(app).post("/api/auth/register").send({ name, email, password: "Passw0rdX" });
const addContact = (data) => auth(request(app).post("/api/contacts")).send(data);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Promise.all([Contact.init(), Interaction.init(), User.init(), List.init()]); // make sure indexes exist
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
  token = (await register("owner@example.com")).body.token;
});

describe("authentication", () => {
  test("protected routes reject requests without a token", async () => {
    const res = await request(app).get("/api/contacts");
    expect(res.status).toBe(401);
  });

  test("login works with the right password and fails with a wrong one", async () => {
    const ok = await request(app).post("/api/auth/login").send({ email: "owner@example.com", password: "Passw0rdX" });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();

    const bad = await request(app).post("/api/auth/login").send({ email: "owner@example.com", password: "wrong-pass1" });
    expect(bad.status).toBe(401);
  });

  test("registering the same email twice returns 409", async () => {
    const res = await register("owner@example.com");
    expect(res.status).toBe(409);
  });

  test("weak passwords are rejected", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "A", email: "a@example.com", password: "short" });
    expect(res.status).toBe(400);
  });
});

describe("contacts", () => {
  test("create, validate and detect duplicates", async () => {
    const created = await addContact({ firstName: "Asha", email: "asha@example.com" });
    expect(created.status).toBe(201);

    const missingName = await addContact({ email: "x@example.com" });
    expect(missingName.status).toBe(400);

    const duplicate = await addContact({ firstName: "Asha Two", email: "asha@example.com" });
    expect(duplicate.status).toBe(409);
  });

  test("pagination and sorting run in the database query", async () => {
    for (let i = 1; i <= 25; i++) {
      await addContact({ firstName: "C" + String(i).padStart(2, "0"), email: "c" + i + "@example.com" });
    }
    const page2 = await auth(request(app).get("/api/contacts?page=2&limit=10&sort=firstName"));
    expect(page2.status).toBe(200);
    expect(page2.body.total).toBe(25);
    expect(page2.body.pages).toBe(3);
    expect(page2.body.data).toHaveLength(10);
    expect(page2.body.data[0].firstName).toBe("C11");
  });

  test("search filters the list", async () => {
    await addContact({ firstName: "Meera", company: "Swiggy" });
    await addContact({ firstName: "Rohan", company: "Zomato" });
    const res = await auth(request(app).get("/api/contacts?search=swiggy"));
    expect(res.body.total).toBe(1);
    expect(res.body.data[0].firstName).toBe("Meera");
  });

  test("a user never sees another user's contacts", async () => {
    const created = await addContact({ firstName: "Private", email: "private@example.com" });
    const otherToken = (await register("other@example.com", "Other")).body.token;

    const list = await auth(request(app).get("/api/contacts"), otherToken);
    expect(list.body.total).toBe(0);

    const single = await auth(request(app).get("/api/contacts/" + created.body._id), otherToken);
    expect(single.status).toBe(404);
  });

  test("soft delete moves a contact to trash and restore brings it back", async () => {
    const created = await addContact({ firstName: "Temp" });
    const id = created.body._id;

    await auth(request(app).delete("/api/contacts/" + id));
    expect((await auth(request(app).get("/api/contacts"))).body.total).toBe(0);
    expect((await auth(request(app).get("/api/contacts?trash=true"))).body.total).toBe(1);

    await auth(request(app).patch("/api/contacts/" + id + "/restore"));
    expect((await auth(request(app).get("/api/contacts"))).body.total).toBe(1);
  });

  test("query-string injection is rejected", async () => {
    const res = await auth(request(app).get("/api/contacts?tag[$ne]=x"));
    expect(res.status).toBe(400);
  });
});

describe("CSV import and export", () => {
  const csv = [
    "First name,Last name,Email,Phone,Company",
    "Asha,Rao,asha@example.com,9876543210,Acme",
    "Bad,Email,not-an-email,,Acme",
    "Asha,Dup,asha@example.com,,Acme",
  ].join("\n");

  test("imports valid rows and reports the bad ones", async () => {
    const res = await auth(request(app).post("/api/contacts/import")).attach("file", Buffer.from(csv), { filename: "contacts.csv", contentType: "text/csv" });
    expect(res.status).toBe(201);
    expect(res.body.total).toBe(3);
    expect(res.body.imported).toBe(1);
    expect(res.body.failed).toBe(2);
    expect(res.body.errors.map((e) => e.row)).toEqual([3, 4]);
  });

  test("rejects files that are not CSV", async () => {
    const res = await auth(request(app).post("/api/contacts/import")).attach("file", Buffer.from("hello"), { filename: "notes.txt", contentType: "text/plain" });
    expect(res.status).toBe(400);
  });

  test("exports the filtered contacts as CSV", async () => {
    await addContact({ firstName: "Asha", email: "asha@example.com" });
    const res = await auth(request(app).get("/api/contacts/export"));
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/csv/);
    expect(res.text).toContain("First name");
    expect(res.text).toContain("Asha");
  });
});

describe("lists and follow-ups", () => {
  test("create a list, add a contact, filter by list, delete the list", async () => {
    const contact = (await addContact({ firstName: "Listed" })).body;
    const list = (await auth(request(app).post("/api/lists")).send({ name: "Hot leads" })).body;

    await auth(request(app).patch("/api/lists/" + list._id + "/contacts")).send({ ids: [contact._id], action: "add" });
    const filtered = await auth(request(app).get("/api/contacts?list=" + list._id));
    expect(filtered.body.total).toBe(1);

    const lists = await auth(request(app).get("/api/lists"));
    expect(lists.body[0].count).toBe(1);

    await auth(request(app).delete("/api/lists/" + list._id));
    const after = await auth(request(app).get("/api/contacts?list=" + list._id));
    expect(after.body.total).toBe(0);
  });

  test("a follow-up due today counts on the dashboard until it is marked done", async () => {
    const contact = (await addContact({ firstName: "Follow" })).body;
    const noon = new Date();
    noon.setHours(12, 0, 0, 0);
    const created = await auth(request(app).post("/api/contacts/" + contact._id + "/interactions")).send({
      type: "call", note: "Discuss pricing", followUpDate: noon.toISOString(),
    });
    expect(created.status).toBe(201);

    const before = await auth(request(app).get("/api/dashboard/summary"));
    expect(before.body.followUpsDue).toBe(1);

    await auth(request(app).patch("/api/interactions/" + created.body._id + "/done"));
    const after = await auth(request(app).get("/api/dashboard/summary"));
    expect(after.body.followUpsDue).toBe(0);
  });
});
