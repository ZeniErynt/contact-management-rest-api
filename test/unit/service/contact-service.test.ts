import { Contact } from "@prisma/client";
import { ContactRepository } from "../../../src/repository/contact-repository";
import { UserRepository } from "../../../src/repository/user-repository";
import { ErrUserNotFound } from "../../../src/model/user";
import { ContactService } from "../../../src/service/contact-service";
import { ErrContactNotFound } from "../../../src/model/contact";

function mockContactRepository(): jest.Mocked<ContactRepository> {
     return {
          create: jest.fn(),
          findByIdAndOwner: jest.fn(),
          update: jest.fn(),
          deleteWithAddresses: jest.fn(),
          search: jest.fn(),
          countSearch: jest.fn()
     } as unknown as jest.Mocked<ContactRepository>;
}

function mockUserRepository(): jest.Mocked<UserRepository> {
     return {
          countByUsername: jest.fn()
     } as unknown as jest.Mocked<UserRepository>;
}

const contact: Contact = {
     id: 1, first_name: "testt", last_name: null, email: "test@gmail.com", phone: null, username: "testt"
};

describe("ContactService", (): void => {

     let contactRepository: jest.Mocked<ContactRepository>;
     let userRepository: jest.Mocked<UserRepository>;
     let contactService: ContactService;

     beforeEach((): void => {
          contactRepository = mockContactRepository();
          userRepository = mockUserRepository();
          contactService = new ContactService(contactRepository, userRepository);
     });

     describe("createContact", (): void => {

          it("should create the contact for the given user", async (): Promise<void> => {
               userRepository.countByUsername.mockResolvedValue(1);
               contactRepository.create.mockResolvedValue(contact);

               const response = await contactService.createContact("testt", { first_name: "testt" });

               expect(contactRepository.create).toHaveBeenCalledWith("testt", { first_name: "testt" });
               expect(response).toEqual({ id: 1, first_name: "testt", email: "test@gmail.com" });
          });

          it("should reject when the user in the token no longer exists", async (): Promise<void> => {
               userRepository.countByUsername.mockResolvedValue(0);

               await expect(contactService.createContact("testt", { first_name: "testt" }))
                    .rejects.toBeInstanceOf(ErrUserNotFound);
               expect(contactRepository.create).not.toHaveBeenCalled();
          });

     });

     describe("getContactById", (): void => {

          it("should look up the contact by id and owner", async (): Promise<void> => {
               contactRepository.findByIdAndOwner.mockResolvedValue(contact);

               await contactService.getContactById("testt", 1);

               expect(contactRepository.findByIdAndOwner).toHaveBeenCalledWith(1, "testt");
          });

          it("should reject when the contact is not found or owned by someone else", async (): Promise<void> => {
               contactRepository.findByIdAndOwner.mockResolvedValue(null);

               await expect(contactService.getContactById("other", 1)).rejects.toBeInstanceOf(ErrContactNotFound);
          });

     });

     describe("updateContact", (): void => {

          it("should update the existing contact", async (): Promise<void> => {
               contactRepository.findByIdAndOwner.mockResolvedValue(contact);
               contactRepository.update.mockResolvedValue({ ...contact, first_name: "testlagi" });

               const response = await contactService.updateContact("testt", 1, { first_name: "testlagi" });

               expect(contactRepository.update).toHaveBeenCalledWith(1, "testt", { first_name: "testlagi" });
               expect(response.first_name).toBe("testlagi");
          });

          it("should not update when the contact is not owned by the user", async (): Promise<void> => {
               contactRepository.findByIdAndOwner.mockResolvedValue(null);

               await expect(contactService.updateContact("other", 1, { first_name: "testlagi" }))
                    .rejects.toBeInstanceOf(ErrContactNotFound);
               expect(contactRepository.update).not.toHaveBeenCalled();
          });

     });

     describe("deleteContact", (): void => {

          it("should delete the contact together with its addresses", async (): Promise<void> => {
               contactRepository.findByIdAndOwner.mockResolvedValue(contact);
               contactRepository.deleteWithAddresses.mockResolvedValue(contact);

               await contactService.deleteContact("testt", 1);

               expect(contactRepository.deleteWithAddresses).toHaveBeenCalledWith(1, "testt");
          });

          it("should not delete when the contact is not found", async (): Promise<void> => {
               contactRepository.findByIdAndOwner.mockResolvedValue(null);

               await expect(contactService.deleteContact("testt", 1)).rejects.toBeInstanceOf(ErrContactNotFound);
               expect(contactRepository.deleteWithAddresses).not.toHaveBeenCalled();
          });

     });

     describe("searchContacts", (): void => {

          it("should compute paging from the requested page and the total", async (): Promise<void> => {
               contactRepository.search.mockResolvedValue([contact]);
               contactRepository.countSearch.mockResolvedValue(5);

               const response = await contactService.searchContacts("testt", { name: "te", page: 3, size: 2 });

               expect(contactRepository.search).toHaveBeenCalledWith("testt", { name: "te", page: 3, size: 2 });
               expect(response.data).toHaveLength(1);
               expect(response.paging).toEqual({ size: 2, total_page: 3, current_page: 3 });
          });

     });

});
