import { Contact, Prisma } from "@prisma/client";
import { prismaClient } from "../model/database";
import {
     ContactCreateRequest,
     ContactResponse,
     ContactSearchRequest,
     ContactUpdateRequest,
     Paginated,
     toContactResponse,
     ContactNotFoundError
} from "../model/contact";

export class ContactService {

     public static async createContact(username: string, req: ContactCreateRequest): Promise<ContactResponse> {
          const contact: Contact = await prismaClient.contact.create({
               data: { ...req, username: username }
          });
          return toContactResponse(contact);
     }

     public static async getContactById(username: string, contactId: number): Promise<ContactResponse> {
          const contact: Contact = await ContactService.findContactOrThrow(username, contactId);
          return toContactResponse(contact);
     }

     public static async updateContact(username: string, contactId: number, req: ContactUpdateRequest): Promise<ContactResponse> {
          const existingContact: Contact = await ContactService.findContactOrThrow(username, contactId);

          const contact: Contact = await prismaClient.contact.update({
               where: { id: existingContact.id },
               data: req
          });
          return toContactResponse(contact);
     }

     public static async deleteContact(username: string, contactId: number): Promise<ContactResponse> {
          const existingContact: Contact = await ContactService.findContactOrThrow(username, contactId);

          // Addresses have no cascade delete in the schema, so remove them first
          const [, contact] = await prismaClient.$transaction([
               prismaClient.address.deleteMany({ where: { contact_id: existingContact.id } }),
               prismaClient.contact.delete({ where: { id: existingContact.id } })
          ]);
          return toContactResponse(contact);
     }

     public static async searchContacts(username: string, req: ContactSearchRequest): Promise<Paginated<ContactResponse>> {
          const filters: Prisma.ContactWhereInput[] = [];

          if (req.name) {
               filters.push({
                    OR: [
                         { first_name: { contains: req.name } },
                         { last_name: { contains: req.name } }
                    ]
               });
          }
          if (req.email) {
               filters.push({ email: { contains: req.email } });
          }
          if (req.phone) {
               filters.push({ phone: { contains: req.phone } });
          }

          const where: Prisma.ContactWhereInput = { username: username, AND: filters };

          const contacts: Contact[] = await prismaClient.contact.findMany({
               where: where,
               skip: (req.page - 1) * req.size,
               take: req.size
          });
          const total: number = await prismaClient.contact.count({ where: where });

          return {
               data: contacts.map(toContactResponse),
               paging: {
                    size: req.size,
                    total_page: Math.ceil(total / req.size),
                    current_page: req.page
               }
          };
     }

     private static async findContactOrThrow(username: string, contactId: number): Promise<Contact> {
          const contact: Contact | null = await prismaClient.contact.findFirst({
               where: { id: contactId, username: username }
          });
          if (!contact) {
               throw new ContactNotFoundError(404, "Rejected to find a contact", "Contact not found");
          }
          return contact;
     }

}
