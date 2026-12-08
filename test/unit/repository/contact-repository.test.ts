import { PrismaClient } from "@prisma/client";
import { ContactRepository } from "../../../src/repository/contact-repository";

describe("ContactRepository", (): void => {

     let prismaContact: Record<"create" | "findFirst" | "findMany" | "count" | "update" | "delete", jest.Mock>;
     let prismaAddress: Record<"deleteMany", jest.Mock>;
     let transaction: jest.Mock;
     let contactRepository: ContactRepository;

     beforeEach((): void => {
          prismaContact = {
               create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), count: jest.fn(), update: jest.fn(), delete: jest.fn()
          };
          prismaAddress = { deleteMany: jest.fn() };
          transaction = jest.fn();
          contactRepository = new ContactRepository(
               { contact: prismaContact, address: prismaAddress, $transaction: transaction } as unknown as PrismaClient
          );
     });

     it("should create the contact under the given username", async (): Promise<void> => {
          await contactRepository.create("testt", { first_name: "testt" });

          expect(prismaContact.create).toHaveBeenCalledWith({ data: { first_name: "testt", username: "testt" } });
     });

     it("should scope find and update to the owner", async (): Promise<void> => {
          await contactRepository.findByIdAndOwner(1, "testt");
          await contactRepository.update(1, "testt", { first_name: "testlagi" });

          expect(prismaContact.findFirst).toHaveBeenCalledWith({ where: { id: 1, username: "testt" } });
          expect(prismaContact.update).toHaveBeenCalledWith({
               where: { id: 1, username: "testt" }, data: { first_name: "testlagi" }
          });
     });

     it("should delete the addresses and the contact in one transaction", async (): Promise<void> => {
          const contact = { id: 1 };
          transaction.mockResolvedValue([{ count: 2 }, contact]);

          const response = await contactRepository.deleteWithAddresses(1, "testt");

          expect(prismaAddress.deleteMany).toHaveBeenCalledWith({ where: { contact_id: 1 } });
          expect(prismaContact.delete).toHaveBeenCalledWith({ where: { id: 1, username: "testt" } });
          expect(transaction).toHaveBeenCalledTimes(1);
          expect(response).toBe(contact);
     });

     it("should build the search filter and paging from the request", async (): Promise<void> => {
          await contactRepository.search("testt", { name: "te", email: "gmail", page: 2, size: 2 });
          await contactRepository.countSearch("testt", { name: "te", email: "gmail", page: 2, size: 2 });

          const where = {
               username: "testt",
               AND: [
                    { OR: [{ first_name: { contains: "te" } }, { last_name: { contains: "te" } }] },
                    { email: { contains: "gmail" } }
               ]
          };
          expect(prismaContact.findMany).toHaveBeenCalledWith({ where, orderBy: { id: "asc" }, skip: 2, take: 2 });
          expect(prismaContact.count).toHaveBeenCalledWith({ where });
     });

     it("should only filter by owner when no search field is given", async (): Promise<void> => {
          await contactRepository.search("testt", { page: 1, size: 10 });

          expect(prismaContact.findMany).toHaveBeenCalledWith({ where: { username: "testt", AND: [] }, orderBy: { id: "asc" }, skip: 0, take: 10 });
     });

});
