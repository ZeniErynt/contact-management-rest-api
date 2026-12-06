import { Contact } from "@prisma/client";
import { prismaClient } from "../../src/model/database";
import { ContactService } from "../../src/service/contact-service";
import { ContactRules, toContactResponse, ContactNotFoundError } from "../../src/model/contact";

jest.mock("../../src/model/database", () => ({
     prismaClient: {
          contact: {
               create: jest.fn(),
               findFirst: jest.fn(),
               findMany: jest.fn(),
               count: jest.fn(),
               update: jest.fn(),
               delete: jest.fn()
          },
          address: {
               deleteMany: jest.fn()
          },
          $transaction: jest.fn()
     }
}));

const contactMock = prismaClient.contact as unknown as Record<string, jest.Mock>;
const addressMock = prismaClient.address as unknown as Record<string, jest.Mock>;
const transactionMock = prismaClient.$transaction as unknown as jest.Mock;

const contact: Contact = {
     id: 1, first_name: "testt", last_name: null, email: "test@gmail.com", phone: null, username: "testt"
};

afterEach((): void => {
     jest.resetAllMocks();
});

describe("ContactRules", (): void => {

     it("should strip fields that are not in the create schema", (): void => {
          const request = ContactRules.create.parse({
               first_name: "testt", username: "other", addresses: { connect: { id: 1 } }
          });

          expect(request).toEqual({ first_name: "testt" });
     });

     it("should strip id and relations from the update schema", (): void => {
          const request = ContactRules.update.parse({
               id: 99, first_name: "testt", username: "other", addresses: { connect: { id: 1 } }
          });

          expect(request).toEqual({ first_name: "testt" });
     });

     it("should reject an update without first_name", (): void => {
          expect(ContactRules.update.safeParse({ email: "test@gmail.com" }).success).toBe(false);
     });

     it("should default page and size when they are missing", (): void => {
          expect(ContactRules.search.parse({})).toEqual({ page: 1, size: 1 });
     });

     it("should coerce page and size from query strings", (): void => {
          expect(ContactRules.search.parse({ name: "te", page: "2", size: "10" }))
               .toEqual({ name: "te", page: 2, size: 10 });
     });

     it("should reject size above 100 and non numeric page", (): void => {
          expect(ContactRules.search.safeParse({ size: "101" }).success).toBe(false);
          expect(ContactRules.search.safeParse({ page: "abc" }).success).toBe(false);
     });

});

describe("toContactResponse", (): void => {

     it("should drop null fields and the owner", (): void => {
          expect(toContactResponse(contact)).toEqual({ id: 1, first_name: "testt", email: "test@gmail.com" });
     });

});

describe("ContactService.createContact", (): void => {

     it("should save the contact under the given username", async (): Promise<void> => {
          contactMock.create.mockResolvedValue(contact);

          await ContactService.createContact("testt", { first_name: "testt" });

          expect(contactMock.create).toHaveBeenCalledWith({ data: { first_name: "testt", username: "testt" } });
     });

});

describe("ContactService.getContactById", (): void => {

     it("should look up the contact by id and owner", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);

          const response = await ContactService.getContactById("testt", 1);

          expect(contactMock.findFirst).toHaveBeenCalledWith({ where: { id: 1, username: "testt" } });
          expect(response.id).toBe(1);
     });

     it("should reject if the contact is not found", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(null);

          await expect(ContactService.getContactById("testt", 1)).rejects.toBeInstanceOf(ContactNotFoundError);
     });

});

describe("ContactService.updateContact", (): void => {

     it("should update only the validated fields of the existing contact", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);
          contactMock.update.mockResolvedValue({ ...contact, first_name: "testlagi" });

          const response = await ContactService.updateContact("testt", 1, { first_name: "testlagi" });

          expect(contactMock.update).toHaveBeenCalledWith({ where: { id: 1 }, data: { first_name: "testlagi" } });
          expect(response.first_name).toBe("testlagi");
     });

     it("should not update if the contact is not owned by the user", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(null);

          await expect(ContactService.updateContact("testt", 1, { first_name: "testlagi" }))
               .rejects.toBeInstanceOf(ContactNotFoundError);
          expect(contactMock.update).not.toHaveBeenCalled();
     });

});

describe("ContactService.deleteContact", (): void => {

     it("should delete the addresses and the contact in one transaction", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);
          transactionMock.mockResolvedValue([{ count: 2 }, contact]);

          await ContactService.deleteContact("testt", 1);

          expect(addressMock.deleteMany).toHaveBeenCalledWith({ where: { contact_id: 1 } });
          expect(contactMock.delete).toHaveBeenCalledWith({ where: { id: 1 } });
          expect(transactionMock).toHaveBeenCalledTimes(1);
     });

     it("should not delete if the contact is not found", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(null);

          await expect(ContactService.deleteContact("testt", 1)).rejects.toBeInstanceOf(ContactNotFoundError);
          expect(transactionMock).not.toHaveBeenCalled();
     });

});

describe("ContactService.searchContacts", (): void => {

     it("should build filters and paging from the request", async (): Promise<void> => {
          contactMock.findMany.mockResolvedValue([contact]);
          contactMock.count.mockResolvedValue(3);

          const response = await ContactService.searchContacts("testt", { name: "te", email: "gmail", page: 2, size: 2 });

          expect(contactMock.findMany).toHaveBeenCalledWith({
               where: {
                    username: "testt",
                    AND: [
                         { OR: [{ first_name: { contains: "te" } }, { last_name: { contains: "te" } }] },
                         { email: { contains: "gmail" } }
                    ]
               },
               skip: 2,
               take: 2
          });
          expect(response.paging).toEqual({ size: 2, total_page: 2, current_page: 2 });
     });

});
