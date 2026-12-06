import { Address, Contact } from "@prisma/client";
import { prismaClient } from "../../src/model/database";
import { AddressService } from "../../src/service/address-service";
import { AddressRules, toAddressResponse, AddressNotFoundError } from "../../src/model/address";
import { ContactNotFoundError } from "../../src/model/contact";

jest.mock("../../src/model/database", () => ({
     prismaClient: {
          contact: {
               findFirst: jest.fn()
          },
          address: {
               create: jest.fn(),
               findFirst: jest.fn(),
               findMany: jest.fn(),
               update: jest.fn(),
               delete: jest.fn()
          }
     }
}));

const contactMock = prismaClient.contact as unknown as Record<string, jest.Mock>;
const addressMock = prismaClient.address as unknown as Record<string, jest.Mock>;

const contact: Contact = {
     id: 1, first_name: "testt", last_name: null, email: null, phone: null, username: "testt"
};

const address: Address = {
     id: 10, country: "Indonesia", city: "Semarang", province: null, street: null, postal_code: null, contact_id: 1
};

afterEach((): void => {
     jest.resetAllMocks();
});

describe("AddressRules", (): void => {

     it("should strip ids and relations from the create schema", (): void => {
          const request = AddressRules.create.parse({
               country: "Indonesia", id: 99, contact_id: 2, contact: { connect: { id: 2 } }
          });

          expect(request).toEqual({ country: "Indonesia" });
     });

     it("should strip ids and relations from the update schema", (): void => {
          const request = AddressRules.update.parse({
               country: "Indonesia", street: "Jl. Sindang", id: 99, contact_id: 2
          });

          expect(request).toEqual({ country: "Indonesia", street: "Jl. Sindang" });
     });

     it("should require street on update but not on create", (): void => {
          expect(AddressRules.create.safeParse({ country: "Indonesia" }).success).toBe(true);
          expect(AddressRules.update.safeParse({ country: "Indonesia" }).success).toBe(false);
     });

     it("should reject a missing country", (): void => {
          expect(AddressRules.create.safeParse({ city: "Semarang" }).success).toBe(false);
     });

});

describe("toAddressResponse", (): void => {

     it("should drop null fields and the contact id", (): void => {
          expect(toAddressResponse(address)).toEqual({ id: 10, country: "Indonesia", city: "Semarang" });
     });

});

describe("AddressService.createAddress", (): void => {

     it("should save the address under the contact from the URL", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);
          addressMock.create.mockResolvedValue(address);

          await AddressService.createAddress("testt", 1, { country: "Indonesia" });

          expect(contactMock.findFirst).toHaveBeenCalledWith({ where: { id: 1, username: "testt" } });
          expect(addressMock.create).toHaveBeenCalledWith({ data: { country: "Indonesia", contact_id: 1 } });
     });

     it("should reject if the contact is not owned by the user", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(null);

          await expect(AddressService.createAddress("testt", 1, { country: "Indonesia" }))
               .rejects.toBeInstanceOf(ContactNotFoundError);
          expect(addressMock.create).not.toHaveBeenCalled();
     });

});

describe("AddressService.getAddressById", (): void => {

     it("should look up the address within the contact", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);
          addressMock.findFirst.mockResolvedValue(address);

          const response = await AddressService.getAddressById("testt", 1, 10);

          expect(addressMock.findFirst).toHaveBeenCalledWith({ where: { id: 10, contact_id: 1 } });
          expect(response.id).toBe(10);
     });

     it("should reject if the address is not found", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);
          addressMock.findFirst.mockResolvedValue(null);

          await expect(AddressService.getAddressById("testt", 1, 10)).rejects.toBeInstanceOf(AddressNotFoundError);
     });

});

describe("AddressService.updateAddress", (): void => {

     it("should update only the validated fields of the existing address", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);
          addressMock.findFirst.mockResolvedValue(address);
          addressMock.update.mockResolvedValue({ ...address, street: "Jl. Sindang" });

          await AddressService.updateAddress("testt", 1, 10, { country: "Indonesia", street: "Jl. Sindang" });

          expect(addressMock.update).toHaveBeenCalledWith({
               where: { id: 10 }, data: { country: "Indonesia", street: "Jl. Sindang" }
          });
     });

     it("should not update if the address is not in the contact", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);
          addressMock.findFirst.mockResolvedValue(null);

          await expect(AddressService.updateAddress("testt", 1, 10, { country: "Indonesia", street: "Jl. Sindang" }))
               .rejects.toBeInstanceOf(AddressNotFoundError);
          expect(addressMock.update).not.toHaveBeenCalled();
     });

});

describe("AddressService.deleteAddress", (): void => {

     it("should delete the existing address", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);
          addressMock.findFirst.mockResolvedValue(address);
          addressMock.delete.mockResolvedValue(address);

          await AddressService.deleteAddress("testt", 1, 10);

          expect(addressMock.delete).toHaveBeenCalledWith({ where: { id: 10 } });
     });

     it("should not delete if the contact is not owned by the user", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(null);

          await expect(AddressService.deleteAddress("testt", 1, 10)).rejects.toBeInstanceOf(ContactNotFoundError);
          expect(addressMock.delete).not.toHaveBeenCalled();
     });

});

describe("AddressService.listAddresses", (): void => {

     it("should list the addresses of the contact", async (): Promise<void> => {
          contactMock.findFirst.mockResolvedValue(contact);
          addressMock.findMany.mockResolvedValue([address]);

          const response = await AddressService.listAddresses("testt", 1);

          expect(addressMock.findMany).toHaveBeenCalledWith({ where: { contact_id: 1 } });
          expect(response).toHaveLength(1);
     });

});
