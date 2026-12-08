import { Contact } from "@prisma/client";
import { ContactRepository } from "../../../src/repository/contact-repository";
import { ContactService } from "../../../src/service/contact-service";
import { ContactCreateRequest, ContactSearchRequest, ErrContactInvalidRequest, ErrContactNotFound } from "../../../src/model/contact";

function mockContactRepository(): jest.Mocked<ContactRepository> {
     return {
          create: jest.fn(),
          findByOwnerAndId: jest.fn(),
          update: jest.fn(),
          deleteWithAddresses: jest.fn(),
          search: jest.fn(),
          countSearch: jest.fn()
     } as unknown as jest.Mocked<ContactRepository>;
}

const contact: Contact = {
     id: 1, first_name: "John", last_name: null, email: "john@example.com", phone: null, username: "example"
};

describe("ContactService", (): void => {

     let contactRepository: jest.Mocked<ContactRepository>;
     let contactService: ContactService;

     beforeEach((): void => {
          contactRepository = mockContactRepository();
          contactService = new ContactService(contactRepository);
     });

     describe("createContact", (): void => {

          it("should create the contact for the given user", async (): Promise<void> => {
               contactRepository.create.mockResolvedValue(contact);

               const response = await contactService.createContact("example", { first_name: "John" });

               expect(contactRepository.create).toHaveBeenCalledWith("example", { first_name: "John" });
               expect(response).toEqual({ id: 1, first_name: "John", email: "john@example.com" });
          });

          it("should drop fields that are not part of the request", async (): Promise<void> => {
               contactRepository.create.mockResolvedValue(contact);

               await contactService.createContact("example", { first_name: "John", username: "other" } as ContactCreateRequest);

               expect(contactRepository.create).toHaveBeenCalledWith("example", { first_name: "John" });
          });

          it("should reject invalid data before touching the repository", async (): Promise<void> => {
               await expect(contactService.createContact("example", { first_name: "", email: "wrong" }))
                    .rejects.toBeInstanceOf(ErrContactInvalidRequest);
               expect(contactRepository.create).not.toHaveBeenCalled();
          });

     });

     describe("getContactById", (): void => {

          it("should look up the contact by owner and id", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);

               await contactService.getContactById("example", 1);

               expect(contactRepository.findByOwnerAndId).toHaveBeenCalledWith("example", 1);
          });

          it("should reject when the contact is not found or owned by someone else", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(null);

               await expect(contactService.getContactById("other", 1)).rejects.toBeInstanceOf(ErrContactNotFound);
          });

     });

     describe("updateContact", (): void => {

          it("should update the existing contact", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);
               contactRepository.update.mockResolvedValue({ ...contact, first_name: "Jane" });

               const response = await contactService.updateContact("example", 1, { first_name: "Jane" });

               expect(contactRepository.update).toHaveBeenCalledWith("example", 1, { first_name: "Jane" });
               expect(response.first_name).toBe("Jane");
          });

          it("should reject invalid data before touching the repository", async (): Promise<void> => {
               await expect(contactService.updateContact("example", 1, { first_name: "" }))
                    .rejects.toBeInstanceOf(ErrContactInvalidRequest);
               expect(contactRepository.findByOwnerAndId).not.toHaveBeenCalled();
          });

          it("should not update when the contact is not owned by the user", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(null);

               await expect(contactService.updateContact("other", 1, { first_name: "Jane" }))
                    .rejects.toBeInstanceOf(ErrContactNotFound);
               expect(contactRepository.update).not.toHaveBeenCalled();
          });

     });

     describe("deleteContact", (): void => {

          it("should delete the contact together with its addresses and return it", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(contact);
               contactRepository.deleteWithAddresses.mockResolvedValue(contact);

               const response = await contactService.deleteContact("example", 1);

               expect(contactRepository.deleteWithAddresses).toHaveBeenCalledWith("example", 1);
               expect(response).toEqual({ id: 1, first_name: "John", email: "john@example.com" });
          });

          it("should not delete when the contact is not found", async (): Promise<void> => {
               contactRepository.findByOwnerAndId.mockResolvedValue(null);

               await expect(contactService.deleteContact("example", 1)).rejects.toBeInstanceOf(ErrContactNotFound);
               expect(contactRepository.deleteWithAddresses).not.toHaveBeenCalled();
          });

     });

     describe("searchContacts", (): void => {

          it("should compute paging from the requested page and the total", async (): Promise<void> => {
               contactRepository.search.mockResolvedValue([contact]);
               contactRepository.countSearch.mockResolvedValue(5);

               const response = await contactService.searchContacts("example", { name: "jo", page: 3, size: 2 });

               expect(contactRepository.search).toHaveBeenCalledWith("example", { name: "jo", page: 3, size: 2 });
               expect(response.data).toHaveLength(1);
               expect(response.paging).toEqual({ size: 2, total_page: 3, current_page: 3 });
          });

          it("should turn query strings into numbers and fill in the defaults", async (): Promise<void> => {
               contactRepository.search.mockResolvedValue([]);
               contactRepository.countSearch.mockResolvedValue(0);

               const response = await contactService.searchContacts("example", { page: "2" } as unknown as ContactSearchRequest);

               expect(contactRepository.search).toHaveBeenCalledWith("example", { page: 2, size: 10 });
               expect(response.paging).toEqual({ size: 10, total_page: 0, current_page: 2 });
          });

          it("should reject an invalid page or size before touching the repository", async (): Promise<void> => {
               await expect(contactService.searchContacts("example", { page: 0, size: 101 }))
                    .rejects.toBeInstanceOf(ErrContactInvalidRequest);
               expect(contactRepository.search).not.toHaveBeenCalled();
          });

     });

});
