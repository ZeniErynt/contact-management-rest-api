import supertest, { Response } from "supertest";
import { Contact } from "@prisma/client";
import { app, prismaClient } from "../../src/server";
import { TestUtil } from "./test-util";

beforeEach(async (): Promise<void> => {
     await TestUtil.createUser();
});

afterEach(async (): Promise<void> => {
     await TestUtil.deleteUser();
     await TestUtil.deleteUser("otherr");
});

describe("POST /api/v1/contacts", (): void => {

     it("should create a contact", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/contacts")
               .set("Cookie", await TestUtil.login())
               .send({ first_name: "testt", last_name: "testt", email: "test@gmail.com", phone: "0897436582" });

          expect(response.statusCode).toBe(201);
          expect(response.body).toEqual({
               success: true,
               message: "Contact created",
               data: { id: expect.any(Number), first_name: "testt", last_name: "testt", email: "test@gmail.com", phone: "0897436582" }
          });
     });

     it("should always save the contact under the logged in user", async (): Promise<void> => {
          await TestUtil.createUser("otherr");

          const response: Response = await supertest(app)
               .post("/api/v1/contacts")
               .set("Cookie", await TestUtil.login())
               .send({ first_name: "testt", username: "otherr" });

          expect(response.statusCode).toBe(201);
          const contact = await prismaClient.contact.findUnique({ where: { id: response.body.data.id } });
          expect(contact!.username).toBe("testt");
     });

     it("should accept short names and non .com emails", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/contacts")
               .set("Cookie", await TestUtil.login())
               .send({ first_name: "Budi", last_name: "Lee", email: "budi@ui.ac.id" });

          expect(response.statusCode).toBe(201);
          expect(response.body.data).toEqual({
               id: expect.any(Number), first_name: "Budi", last_name: "Lee", email: "budi@ui.ac.id"
          });
     });

     it("should reject if data is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/contacts")
               .set("Cookie", await TestUtil.login())
               .send({ first_name: "", email: "salah" });

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toBe("First name, last name, email, or phone is invalid");
     });

     it("should reject if token is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/contacts")
               .set("Cookie", "login=salah")
               .send({ first_name: "testt" });

          expect(response.statusCode).toBe(401);
          expect(response.body).toEqual({ success: false, message: "Missing or invalid login token", data: {} });
     });

});

describe("GET /api/v1/contacts/:contactId", (): void => {

     it("should get a contact", async (): Promise<void> => {
          const contact: Contact = await TestUtil.createContact();

          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toEqual({
               id: contact.id, first_name: "testt", last_name: "testt", email: "test@gmail.com", phone: "0879765476"
          });
     });

     it("should reject if contact is not found", async (): Promise<void> => {
          const contact: Contact = await TestUtil.createContact();

          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${contact.id + 1}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(404);
          expect(response.body.message).toBe("Contact not found");
     });

     it("should not get a contact owned by another user", async (): Promise<void> => {
          await TestUtil.createUser("otherr");
          const contact: Contact = await TestUtil.createContact("otherr");

          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(404);
     });

});

describe("PUT /api/v1/contacts/:contactId", (): void => {

     it("should update a contact", async (): Promise<void> => {
          const contact: Contact = await TestUtil.createContact();

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", await TestUtil.login())
               .send({ first_name: "testLagi", last_name: "testLagi", email: "testlagi@gmail.com", phone: "0879765477" });

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toEqual({
               id: contact.id, first_name: "testLagi", last_name: "testLagi", email: "testlagi@gmail.com", phone: "0879765477"
          });
     });

     it("should ignore id, username, and relation fields in the body", async (): Promise<void> => {
          await TestUtil.createUser("otherr");
          const contact: Contact = await TestUtil.createContact();
          const otherContact: Contact = await TestUtil.createContact("otherr");
          await TestUtil.createAddress(otherContact.id);
          const otherAddress = await TestUtil.getAddress(otherContact.id);

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", await TestUtil.login())
               .send({
                    id: otherContact.id,
                    first_name: "testLagi",
                    username: "otherr",
                    addresses: { connect: { id: otherAddress!.id } }
               });

          expect(response.statusCode).toBe(200);
          expect(response.body.data.id).toBe(contact.id);

          const updated = await prismaClient.contact.findUnique({ where: { id: contact.id } });
          expect(updated!.username).toBe("testt");

          const address = await prismaClient.address.findUnique({ where: { id: otherAddress!.id } });
          expect(address!.contact_id).toBe(otherContact.id);
     });

     it("should not update a contact owned by another user", async (): Promise<void> => {
          await TestUtil.createUser("otherr");
          const contact: Contact = await TestUtil.createContact("otherr");

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", await TestUtil.login())
               .send({ first_name: "testLagi" });

          expect(response.statusCode).toBe(404);
          const unchanged = await prismaClient.contact.findUnique({ where: { id: contact.id } });
          expect(unchanged!.first_name).toBe("testt");
     });

     it("should reject if data is invalid", async (): Promise<void> => {
          const contact: Contact = await TestUtil.createContact();

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", await TestUtil.login())
               .send({ first_name: "", email: "salah" });

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toBe("First name, last name, email, or phone is invalid");
     });

});

describe("DELETE /api/v1/contacts/:contactId", (): void => {

     it("should delete a contact", async (): Promise<void> => {
          const contact: Contact = await TestUtil.createContact();

          const response: Response = await supertest(app)
               .delete(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body).toEqual({
               success: true,
               message: "Contact deleted",
               data: { id: contact.id, first_name: "testt", last_name: "testt", email: "test@gmail.com", phone: "0879765476" }
          });
          expect(await prismaClient.contact.findUnique({ where: { id: contact.id } })).toBeNull();
     });

     it("should delete a contact together with its addresses", async (): Promise<void> => {
          const contact: Contact = await TestUtil.createContact();
          await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .delete(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(await prismaClient.address.count({ where: { contact_id: contact.id } })).toBe(0);
     });

     it("should not delete a contact owned by another user", async (): Promise<void> => {
          await TestUtil.createUser("otherr");
          const contact: Contact = await TestUtil.createContact("otherr");

          const response: Response = await supertest(app)
               .delete(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(404);
          expect(await prismaClient.contact.findUnique({ where: { id: contact.id } })).not.toBeNull();
     });

     it("should reject if token is invalid", async (): Promise<void> => {
          const contact: Contact = await TestUtil.createContact();

          const response: Response = await supertest(app)
               .delete(`/api/v1/contacts/${contact.id}`)
               .set("Cookie", "login=salah");

          expect(response.statusCode).toBe(401);
          expect(response.body).toEqual({ success: false, message: "Missing or invalid login token", data: {} });
     });

});

describe("GET /api/v1/contacts/search", (): void => {

     beforeEach(async (): Promise<void> => {
          await TestUtil.createContact();
     });

     it("should return ten contacts per page by default", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .get("/api/v1/contacts/search")
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body.data.data).toHaveLength(1);
          expect(response.body.data.paging).toEqual({ size: 10, total_page: 1, current_page: 1 });
     });

     it("should search by name, email, and phone", async (): Promise<void> => {
          const cookie: string = await TestUtil.login();

          for (const query of [{ name: "es" }, { email: "gmail" }, { phone: "5" }]) {
               const response: Response = await supertest(app)
                    .get("/api/v1/contacts/search")
                    .set("Cookie", cookie)
                    .query(query);

               expect(response.statusCode).toBe(200);
               expect(response.body.data.data).toHaveLength(1);
          }
     });

     it("should return the requested page", async (): Promise<void> => {
          await TestUtil.createContact();
          await TestUtil.createContact();

          const response: Response = await supertest(app)
               .get("/api/v1/contacts/search")
               .set("Cookie", await TestUtil.login())
               .query({ page: 2, size: 1 });

          expect(response.statusCode).toBe(200);
          expect(response.body.data.data).toHaveLength(1);
          expect(response.body.data.paging).toEqual({ size: 1, total_page: 3, current_page: 2 });
     });

     it("should page through the contacts in id order without repeats", async (): Promise<void> => {
          await TestUtil.createContact();
          await TestUtil.createContact();
          const cookie: string = await TestUtil.login();

          const ids: number[] = [];
          for (const page of [1, 2, 3]) {
               const response: Response = await supertest(app)
                    .get("/api/v1/contacts/search")
                    .set("Cookie", cookie)
                    .query({ page, size: 1 });
               ids.push(response.body.data.data[0].id);
          }

          expect(ids).toEqual([...ids].sort((a, b) => a - b));
          expect(new Set(ids).size).toBe(3);
     });

     it("should return an empty list if nothing matches", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .get("/api/v1/contacts/search")
               .set("Cookie", await TestUtil.login())
               .query({ name: "blank" });

          expect(response.statusCode).toBe(200);
          expect(response.body.data.data).toHaveLength(0);
          expect(response.body.data.paging).toEqual({ size: 10, total_page: 0, current_page: 1 });
     });

     it("should not return contacts owned by another user", async (): Promise<void> => {
          await TestUtil.createUser("otherr");
          await TestUtil.createContact("otherr");

          const response: Response = await supertest(app)
               .get("/api/v1/contacts/search")
               .set("Cookie", await TestUtil.login())
               .query({ size: 10 });

          expect(response.body.data.data).toHaveLength(1);
     });

     it("should reject if size is too large", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .get("/api/v1/contacts/search")
               .set("Cookie", await TestUtil.login())
               .query({ size: 101 });

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toBe("Name, email, phone, page, or size is invalid");
     });

});
