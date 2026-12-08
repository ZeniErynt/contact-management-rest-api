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
          await contactRepository.findByOwnerAndId("testt", 1);
          await contactRepository.update("testt", 1, { first_name: "testlagi" });

          expect(prismaContact.findFirst).toHaveBeenCalledWith({ where: { id: 1, username: "testt" } });
          expect(prismaContact.update).toHaveBeenCalledWith({
               where: { id: 1, username: "testt" }, data: { first_name: "testlagi" }
          });
     });

     it("should delete the addresses and the contact in one transaction and return the contact", async (): Promise<void> => {
          transaction.mockResolvedValue([{ count: 2 }, { id: 1 }]);

          await expect(contactRepository.deleteWithAddresses("testt", 1)).resolves.toEqual({ id: 1 });

          expect(prismaAddress.deleteMany).toHaveBeenCalledWith({ where: { contact_id: 1 } });
          expect(prismaContact.delete).toHaveBeenCalledWith({ where: { id: 1, username: "testt" } });
          expect(transaction).toHaveBeenCalledTimes(1);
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
