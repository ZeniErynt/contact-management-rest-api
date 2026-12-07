import { Contact } from "@prisma/client";
import { ContactRepository } from "../repository/contact-repository";
import { UserRepository } from "../repository/user-repository";
import { ErrUserNotFound } from "../model/user";
import {
     ContactCreateRequest,
     ContactResponse,
     ContactSearchRequest,
     ContactUpdateRequest,
     Paginated,
     toContactResponse,
     ErrContactNotFound
} from "../model/contact";

export class ContactService {

     public constructor(
          private readonly contactRepository: ContactRepository,
          private readonly userRepository: UserRepository
     ) {}

     public async createContact(username: string, req: ContactCreateRequest): Promise<ContactResponse> {
          // The token can outlive its user, so check before the insert hits the foreign key
          const userCount: number = await this.userRepository.countByUsername(username);
          if (userCount == 0) {
               throw new ErrUserNotFound("Rejected to create a contact", "User not found");
          }

          const contact: Contact = await this.contactRepository.create(username, req);

          return toContactResponse(contact);
     }

     public async getContactById(username: string, contactId: number): Promise<ContactResponse> {
          const contact: Contact = await this.findContactOrThrow(username, contactId);

          return toContactResponse(contact);
     }

     public async updateContact(username: string, contactId: number, req: ContactUpdateRequest): Promise<ContactResponse> {
          const existingContact: Contact = await this.findContactOrThrow(username, contactId);

          const contact: Contact = await this.contactRepository.update(existingContact.id, username, req);

          return toContactResponse(contact);
     }

     public async deleteContact(username: string, contactId: number): Promise<ContactResponse> {
          const existingContact: Contact = await this.findContactOrThrow(username, contactId);

          const contact: Contact = await this.contactRepository.deleteWithAddresses(existingContact.id, username);

          return toContactResponse(contact);
     }

     public async searchContacts(username: string, req: ContactSearchRequest): Promise<Paginated<ContactResponse>> {
          const contacts: Contact[] = await this.contactRepository.search(username, req);
          const total: number = await this.contactRepository.countSearch(username, req);

          return {
               data: contacts.map(toContactResponse),
               paging: {
                    size: req.size,
                    total_page: Math.ceil(total / req.size),
                    current_page: req.page
               }
          };
     }

     private async findContactOrThrow(username: string, contactId: number): Promise<Contact> {
          const contact: Contact | null = await this.contactRepository.findByIdAndOwner(contactId, username);
          if (!contact) {
               throw new ErrContactNotFound("Rejected to find a contact", "Contact not found");
          }
          return contact;
     }

}
