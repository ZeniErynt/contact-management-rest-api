import { Contact, Prisma, PrismaClient } from "@prisma/client";
import { ContactCreateRequest, ContactSearchRequest, ContactUpdateRequest } from "../model/contact";

export class ContactRepository {

     public constructor(private readonly prismaClient: PrismaClient) {}

     public create(username: string, data: ContactCreateRequest): Promise<Contact> {
          return this.prismaClient.contact.create({ data: { ...data, username } });
     }

     public findByOwnerAndId(username: string, contactId: number): Promise<Contact | null> {
          return this.prismaClient.contact.findFirst({ where: { id: contactId, username } });
     }

     public update(username: string, contactId: number, data: ContactUpdateRequest): Promise<Contact> {
          return this.prismaClient.contact.update({ where: { id: contactId, username }, data });
     }

     // Addresses have no cascade delete in the schema, so remove them in the same transaction
     public async deleteWithAddresses(username: string, contactId: number): Promise<Contact> {
          const [, contact] = await this.prismaClient.$transaction([
               this.prismaClient.address.deleteMany({ where: { contact_id: contactId } }),
               this.prismaClient.contact.delete({ where: { id: contactId, username } })
          ]);
          return contact;
     }

     public search(username: string, req: ContactSearchRequest): Promise<Contact[]> {
          return this.prismaClient.contact.findMany({
               where: this.searchFilter(username, req),
               // A stable order, otherwise MySQL may return a contact on two pages or on none
               orderBy: { id: "asc" },
               skip: (req.page - 1) * req.size,
               take: req.size
          });
     }

     public countSearch(username: string, req: ContactSearchRequest): Promise<number> {
          return this.prismaClient.contact.count({ where: this.searchFilter(username, req) });
     }

     private searchFilter(username: string, req: ContactSearchRequest): Prisma.ContactWhereInput {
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

          return { username, AND: filters };
     }

}
