import { PrismaClient } from "@prisma/client";
import { UserRepository } from "../../../src/repository/user-repository";

describe("UserRepository", (): void => {

     let prismaUser: Record<"count" | "findUnique" | "create" | "update", jest.Mock>;
     let userRepository: UserRepository;

     beforeEach((): void => {
          prismaUser = { count: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() };
          userRepository = new UserRepository({ user: prismaUser } as unknown as PrismaClient);
     });

     it("should count users by username", async (): Promise<void> => {
          await userRepository.countByUsername("testt");

          expect(prismaUser.count).toHaveBeenCalledWith({ where: { username: "testt" } });
     });

     it("should find a user by username", async (): Promise<void> => {
          await userRepository.findByUsername("testt");

          expect(prismaUser.findUnique).toHaveBeenCalledWith({ where: { username: "testt" } });
     });

     it("should create a user with the given data", async (): Promise<void> => {
          await userRepository.create({ username: "testt", name: "testt", password: "hash" });

          expect(prismaUser.create).toHaveBeenCalledWith({ data: { username: "testt", name: "testt", password: "hash" } });
     });

     it("should update the user with the given username only", async (): Promise<void> => {
          await userRepository.update("testt", { name: "testlagi" });

          expect(prismaUser.update).toHaveBeenCalledWith({ where: { username: "testt" }, data: { name: "testlagi" } });
     });

});
