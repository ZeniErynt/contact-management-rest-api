import { Contact } from "@prisma/client";
import { ContactRepository } from "../repository/contact-repository";
import {
     ContactCreateRequest,
     ContactResponse,
     ContactSearchRequest,
     ContactUpdateRequest,
     Paginated,
     ContactRules,
     toContactResponse,
     ErrContactInvalidRequest,
     ErrContactNotFound
} from "../model/contact";

export class ContactService {

     public constructor(private readonly contactRepository: ContactRepository) {}

     public async createContact(username: string, req: ContactCreateRequest): Promise<ContactResponse> {
          const result = ContactRules.create.safeParse(req);
          if (!result.success) {
               throw new ErrContactInvalidRequest("First name, last name, email, or phone is invalid");
          }

          const contact: Contact = await this.contactRepository.create(username, result.data);
          return toContactResponse(contact);
     }

     public async getContactById(username: string, contactId: number): Promise<ContactResponse> {
          const contact: Contact | null = await this.contactRepository.findByOwnerAndId(username, contactId);
          if (!contact) {
               throw new ErrContactNotFound("Contact not found");
          }
          return toContactResponse(contact);
     }

     public async updateContact(username: string, contactId: number, req: ContactUpdateRequest): Promise<ContactResponse> {
          const result = ContactRules.update.safeParse(req);
          if (!result.success) {
               throw new ErrContactInvalidRequest("First name, last name, email, or phone is invalid");
          }

          const existingContact: Contact | null = await this.contactRepository.findByOwnerAndId(username, contactId);
          if (!existingContact) {
               throw new ErrContactNotFound("Contact not found");
          }

          const contact: Contact = await this.contactRepository.update(username, contactId, result.data);
          return toContactResponse(contact);
     }

     public async deleteContact(username: string, contactId: number): Promise<ContactResponse> {
          const existingContact: Contact | null = await this.contactRepository.findByOwnerAndId(username, contactId);
          if (!existingContact) {
               throw new ErrContactNotFound("Contact not found");
          }

          const contact: Contact = await this.contactRepository.deleteWithAddresses(username, contactId);
          return toContactResponse(contact);
     }

     public async searchContacts(username: string, req: ContactSearchRequest): Promise<Paginated<ContactResponse>> {
          const result = ContactRules.search.safeParse(req);
          if (!result.success) {
               throw new ErrContactInvalidRequest("Name, email, phone, page, or size is invalid");
          }

          const contacts: Contact[] = await this.contactRepository.search(username, result.data);
          const total: number = await this.contactRepository.countSearch(username, result.data);

          return {
               data: contacts.map(toContactResponse),
               paging: {
                    size: result.data.size,
                    total_page: Math.ceil(total / result.data.size),
                    current_page: result.data.page
               }
          };
     }

}
