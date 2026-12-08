import { Address, Contact } from "@prisma/client";
import { AddressRepository } from "../../../src/repository/address-repository";
import { ContactRepository } from "../../../src/repository/contact-repository";
import { AddressService } from "../../../src/service/address-service";
import { ErrAddressInvalidRequest, ErrAddressNotFound } from "../../../src/model/address";
import { ErrContactNotFound } from "../../../src/model/contact";

function mockAddressRepository(): jest.Mocked<AddressRepository> {
     return {
          create: jest.fn(),
          findByContactAndId: jest.fn(),
          findAllByContact: jest.fn(),
          update: jest.fn(),
          delete: jest.fn()
     } as unknown as jest.Mocked<AddressRepository>;
}

function mockContactRepository(): jest.Mocked<ContactRepository> {
     return {
          findByOwnerAndId: jest.fn()
     } as unknown as jest.Mocked<ContactRepository>;
}

const contact: Contact = {
     id: 1, first_name: "testt", last_name: null, email: null, phone: null, username: "testt"
};

const address: Address = {
     id: 10, country: "Indonesia", city: "Semarang", province: null, street: null, postal_code: null, contact_id: 1
};

describe("AddressService", (): void => {

     let addressRepository: jest.Mocked<AddressRepository>;
     let contactRepository: jest.Mocked<ContactRepository>;
     let addressService: AddressService;

     beforeEach((): void => {
          addressRepository = mockAddressRepository();
          contactRepository = mockContactRepository();
          addressService = new AddressService(addressRepository, contactRepository);
     });

     describe("createAddress", (): void => {

          it("should create the address under the user's contact", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);
               addressRepository.create.mockResolvedValue(address);

               await addressService.createAddress("testt", 1, { country: "Indonesia" });

               expect(contactRepository.findByOwnerAndId).toHaveBeenCalledWith("testt", 1);
               expect(addressRepository.create).toHaveBeenCalledWith(1, { country: "Indonesia" });
          });

          it("should reject when the contact is not owned by the user", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(null);

               await expect(addressService.createAddress("other", 1, { country: "Indonesia" }))
                    .rejects.toBeInstanceOf(ErrContactNotFound);
               expect(addressRepository.create).not.toHaveBeenCalled();
          });

          it("should reject invalid data before touching the repositories", async (): Promise<void> => {
               await expect(addressService.createAddress("testt", 1, { country: "" }))
                    .rejects.toBeInstanceOf(ErrAddressInvalidRequest);
               expect(contactRepository.findByOwnerAndId).not.toHaveBeenCalled();
          });

     });

     describe("getAddressById", (): void => {

          it("should look up the address within the contact", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);
               addressRepository.findByContactAndId.mockResolvedValue(address);

               const response = await addressService.getAddressById("testt", 1, 10);

               expect(addressRepository.findByContactAndId).toHaveBeenCalledWith(1, 10);
               expect(response).toEqual({ id: 10, country: "Indonesia", city: "Semarang" });
          });

          it("should reject when the address is not in the contact", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);
               addressRepository.findByContactAndId.mockResolvedValue(null);

               await expect(addressService.getAddressById("testt", 1, 10)).rejects.toBeInstanceOf(ErrAddressNotFound);
          });

     });

     describe("updateAddress", (): void => {

          it("should update the existing address", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);
               addressRepository.findByContactAndId.mockResolvedValue(address);
               addressRepository.update.mockResolvedValue({ ...address, street: "Jl. Sindang" });

               await addressService.updateAddress("testt", 1, 10, { country: "Indonesia", street: "Jl. Sindang" });

               expect(addressRepository.update).toHaveBeenCalledWith(1, 10, { country: "Indonesia", street: "Jl. Sindang" });
          });

          it("should not update when the address is not found", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);
               addressRepository.findByContactAndId.mockResolvedValue(null);

               await expect(addressService.updateAddress("testt", 1, 10, { country: "Indonesia", street: "Jl. Sindang" }))
                    .rejects.toBeInstanceOf(ErrAddressNotFound);
               expect(addressRepository.update).not.toHaveBeenCalled();
          });

          it("should reject invalid data before touching the repositories", async (): Promise<void> => {
               await expect(addressService.updateAddress("testt", 1, 10, { country: "Indonesia", postal_code: "12345678901" }))
                    .rejects.toBeInstanceOf(ErrAddressInvalidRequest);
               expect(contactRepository.findByOwnerAndId).not.toHaveBeenCalled();
          });

     });

     describe("deleteAddress", (): void => {

          it("should delete the existing address and return it", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);
               addressRepository.findByContactAndId.mockResolvedValue(address);
               addressRepository.delete.mockResolvedValue(address);

               const response = await addressService.deleteAddress("testt", 1, 10);

               expect(addressRepository.delete).toHaveBeenCalledWith(1, 10);
               expect(response).toEqual({ id: 10, country: "Indonesia", city: "Semarang" });
          });

          it("should not delete when the contact is not owned by the user", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(null);

               await expect(addressService.deleteAddress("other", 1, 10)).rejects.toBeInstanceOf(ErrContactNotFound);
               expect(addressRepository.delete).not.toHaveBeenCalled();
          });

     });

     describe("listAddresses", (): void => {

          it("should list the addresses of the contact", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);
               addressRepository.findAllByContact.mockResolvedValue([address]);

               const response = await addressService.listAddresses("testt", 1);

               expect(addressRepository.findAllByContact).toHaveBeenCalledWith(1);
               expect(response).toHaveLength(1);
          });

     });

});
