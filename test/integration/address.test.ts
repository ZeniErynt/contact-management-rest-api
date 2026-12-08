import supertest, { Response } from "supertest";
import { Address, Contact } from "@prisma/client";
import { app, prismaClient } from "../../src/server";
import { TestUtil } from "./test-util";

let contact: Contact;

beforeEach(async (): Promise<void> => {
     await TestUtil.createUser();
     contact = await TestUtil.createContact();
});

afterEach(async (): Promise<void> => {
     await TestUtil.deleteUser();
     await TestUtil.deleteUser("otherr");
});

async function createOtherUserContact(): Promise<Contact> {
     await TestUtil.createUser("otherr");
     return TestUtil.createContact("otherr");
}

describe("POST /api/v1/contacts/:contactId/addresses", (): void => {

     it("should create an address", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post(`/api/v1/contacts/${contact.id}/addresses`)
               .set("Cookie", await TestUtil.login())
               .send({
                    country: "Indonesia", city: "Makasar", province: "Jawa Barat",
                    street: "Jl. Sindang sana 7777", postal_code: "52156"
               });

          expect(response.statusCode).toBe(201);
          expect(response.body.data).toEqual({
               id: expect.any(Number), country: "Indonesia", city: "Makasar", province: "Jawa Barat",
               street: "Jl. Sindang sana 7777", postal_code: "52156"
          });
     });

     it("should save the address under the contact from the URL", async (): Promise<void> => {
          const secondContact: Contact = await TestUtil.createContact();

          const response: Response = await supertest(app)
               .post(`/api/v1/contacts/${contact.id}/addresses`)
               .set("Cookie", await TestUtil.login())
               .send({ country: "Indonesia", id: 999999, contact_id: secondContact.id, foo: "bar" });

          expect(response.statusCode).toBe(201);
          expect(response.body.data.id).not.toBe(999999);

          const address = await prismaClient.address.findUnique({ where: { id: response.body.data.id } });
          expect(address!.contact_id).toBe(contact.id);
     });

     it("should reject if data is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post(`/api/v1/contacts/${contact.id}/addresses`)
               .set("Cookie", await TestUtil.login())
               .send({ country: "", postal_code: "12345678901" });

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toBe("Country, city, province, street, or postal code is invalid");
     });

     it("should reject if contact is owned by another user", async (): Promise<void> => {
          const otherContact: Contact = await createOtherUserContact();

          const response: Response = await supertest(app)
               .post(`/api/v1/contacts/${otherContact.id}/addresses`)
               .set("Cookie", await TestUtil.login())
               .send({ country: "Indonesia" });

          expect(response.statusCode).toBe(404);
          expect(response.body.message).toBe("Contact not found");
          expect(await prismaClient.address.count({ where: { contact_id: otherContact.id } })).toBe(0);
     });

     it("should reject if token is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post(`/api/v1/contacts/${contact.id}/addresses`)
               .set("Cookie", "login=salah")
               .send({ country: "Indonesia" });

          expect(response.statusCode).toBe(401);
          expect(response.body).toEqual({ success: false, message: "Missing or invalid login token", data: {} });
     });

});

describe("GET /api/v1/contacts/:contactId/addresses/:addressId", (): void => {

     it("should get an address", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${contact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toEqual({
               id: address.id, country: "Indonesia", city: "Semarang", province: "Jawa Barat",
               street: "Jl. Sindang sana 7777", postal_code: "52156"
          });
     });

     it("should reject if address is not found", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${contact.id}/addresses/${address.id + 1}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(404);
          expect(response.body.message).toBe("Address not found");
     });

     it("should reject if address belongs to another contact", async (): Promise<void> => {
          const secondContact: Contact = await TestUtil.createContact();
          const address: Address = await TestUtil.createAddress(secondContact.id);

          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${contact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(404);
          expect(response.body.message).toBe("Address not found");
     });

     it("should reject if contact is owned by another user", async (): Promise<void> => {
          const otherContact: Contact = await createOtherUserContact();
          const address: Address = await TestUtil.createAddress(otherContact.id);

          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${otherContact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(404);
          expect(response.body.message).toBe("Contact not found");
     });

});

describe("PUT /api/v1/contacts/:contactId/addresses/:addressId", (): void => {

     it("should update an address", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login())
               .send({ country: "Malaysia", city: "Kuala Lumpur", street: "Jalan Ampang" });

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toEqual({
               id: address.id, country: "Malaysia", city: "Kuala Lumpur", province: "Jawa Barat",
               street: "Jalan Ampang", postal_code: "52156"
          });
     });

     it("should update the address from the URL, not ids in the body", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);
          const secondContact: Contact = await TestUtil.createContact();
          const secondAddress: Address = await TestUtil.createAddress(secondContact.id);

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login())
               .send({ country: "Malaysia", street: "Jalan Ampang", id: secondAddress.id, contact_id: secondContact.id });

          expect(response.statusCode).toBe(200);
          expect(response.body.data.id).toBe(address.id);

          const unchanged = await prismaClient.address.findUnique({ where: { id: secondAddress.id } });
          expect(unchanged!.country).toBe("Indonesia");
          const updated = await prismaClient.address.findUnique({ where: { id: address.id } });
          expect(updated!.contact_id).toBe(contact.id);
     });

     it("should ignore relation fields instead of failing", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);
          const otherContact: Contact = await createOtherUserContact();

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login())
               .send({ country: "Malaysia", street: "Jalan Ampang", contact: { connect: { id: otherContact.id } } });

          expect(response.statusCode).toBe(200);
          const updated = await prismaClient.address.findUnique({ where: { id: address.id } });
          expect(updated!.contact_id).toBe(contact.id);
     });

     it("should reject if data is invalid", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login())
               .send({ country: "" });

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toBe("Country, city, province, street, or postal code is invalid");
     });

     it("should update without a street", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login())
               .send({ country: "Peru", city: "Lima" });

          expect(response.statusCode).toBe(200);
          expect(response.body.data.country).toBe("Peru");
          expect(response.body.data.city).toBe("Lima");
     });

     it("should reject if address is not found", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .put(`/api/v1/contacts/${contact.id}/addresses/${address.id + 1}`)
               .set("Cookie", await TestUtil.login())
               .send({ country: "Malaysia", street: "Jalan Ampang" });

          expect(response.statusCode).toBe(404);
          expect(response.body.message).toBe("Address not found");
     });

});

describe("DELETE /api/v1/contacts/:contactId/addresses/:addressId", (): void => {

     it("should delete an address", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .delete(`/api/v1/contacts/${contact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body).toEqual({
               success: true,
               message: "Address deleted",
               data: {
                    id: address.id, country: "Indonesia", city: "Semarang", province: "Jawa Barat",
                    street: "Jl. Sindang sana 7777", postal_code: "52156"
               }
          });
          expect(await prismaClient.address.findUnique({ where: { id: address.id } })).toBeNull();
     });

     it("should not delete an address of another user's contact", async (): Promise<void> => {
          const otherContact: Contact = await createOtherUserContact();
          const address: Address = await TestUtil.createAddress(otherContact.id);

          const response: Response = await supertest(app)
               .delete(`/api/v1/contacts/${otherContact.id}/addresses/${address.id}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(404);
          expect(await prismaClient.address.findUnique({ where: { id: address.id } })).not.toBeNull();
     });

     it("should reject if address is not found", async (): Promise<void> => {
          const address: Address = await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .delete(`/api/v1/contacts/${contact.id}/addresses/${address.id + 1}`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(404);
          expect(response.body.message).toBe("Address not found");
     });

});

describe("GET /api/v1/contacts/:contactId/addresses", (): void => {

     it("should list the addresses of a contact", async (): Promise<void> => {
          await TestUtil.createAddress(contact.id);
          await TestUtil.createAddress(contact.id);

          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${contact.id}/addresses`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toHaveLength(2);
     });

     it("should return an empty list if the contact has no address", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${contact.id}/addresses`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toEqual([]);
     });

     it("should reject if contact is owned by another user", async (): Promise<void> => {
          const otherContact: Contact = await createOtherUserContact();
          await TestUtil.createAddress(otherContact.id);

          const response: Response = await supertest(app)
               .get(`/api/v1/contacts/${otherContact.id}/addresses`)
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(404);
          expect(response.body.message).toBe("Contact not found");
     });

});
