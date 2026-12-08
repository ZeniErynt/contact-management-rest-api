import { PrismaClient } from "@prisma/client";
import { AddressRepository } from "../../../src/repository/address-repository";

describe("AddressRepository", (): void => {

     let prismaAddress: Record<"create" | "findFirst" | "findMany" | "update" | "delete", jest.Mock>;
     let addressRepository: AddressRepository;

     beforeEach((): void => {
          prismaAddress = { create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn(), delete: jest.fn() };
          addressRepository = new AddressRepository({ address: prismaAddress } as unknown as PrismaClient);
     });

     it("should create the address under the given contact", async (): Promise<void> => {
          await addressRepository.create(1, { country: "Indonesia" });

          expect(prismaAddress.create).toHaveBeenCalledWith({ data: { country: "Indonesia", contact_id: 1 } });
     });

     it("should scope find and list to the contact", async (): Promise<void> => {
          await addressRepository.findByContactAndId(1, 10);
          await addressRepository.findAllByContact(1);

          expect(prismaAddress.findFirst).toHaveBeenCalledWith({ where: { id: 10, contact_id: 1 } });
          expect(prismaAddress.findMany).toHaveBeenCalledWith({ where: { contact_id: 1 } });
     });

     it("should scope update and delete to the contact", async (): Promise<void> => {
          await addressRepository.update(1, 10, { country: "Indonesia", street: "Jl. Sindang" });
          prismaAddress.delete.mockResolvedValue({ id: 10 });
          await expect(addressRepository.delete(1, 10)).resolves.toEqual({ id: 10 });

          expect(prismaAddress.update).toHaveBeenCalledWith({
               where: { id: 10, contact_id: 1 }, data: { country: "Indonesia", street: "Jl. Sindang" }
          });
          expect(prismaAddress.delete).toHaveBeenCalledWith({ where: { id: 10, contact_id: 1 } });
     });

});
