import { Prisma, PrismaClient } from "@prisma/client";
import { UserRepository } from "../../../src/repository/user-repository";

function uniqueViolation(): Prisma.PrismaClientKnownRequestError {
     return new Prisma.PrismaClientKnownRequestError("Unique constraint failed", { code: "P2002", clientVersion: "5" });
}

describe("UserRepository", (): void => {

     let prismaUser: Record<"findUnique" | "create" | "update", jest.Mock>;
     let userRepository: UserRepository;

     beforeEach((): void => {
          prismaUser = { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() };
          userRepository = new UserRepository({ user: prismaUser } as unknown as PrismaClient);
     });

     it("should find a user by username", async (): Promise<void> => {
          await userRepository.findByUsername("example");

          expect(prismaUser.findUnique).toHaveBeenCalledWith({ where: { username: "example" } });
     });

     describe("create", (): void => {

          it("should create a user with the given data", async (): Promise<void> => {
               await userRepository.create({ username: "example", name: "example", password: "hash" });

               expect(prismaUser.create).toHaveBeenCalledWith({ data: { username: "example", name: "example", password: "hash" } });
          });

          it("should return null when the username is already taken", async (): Promise<void> => {
               prismaUser.create.mockRejectedValue(uniqueViolation());

               await expect(userRepository.create({ username: "example", name: "example", password: "hash" })).resolves.toBeNull();
          });

          it("should let any other database error through", async (): Promise<void> => {
               const error: Error = new Error("Database is down");
               prismaUser.create.mockRejectedValue(error);

               await expect(userRepository.create({ username: "example", name: "example", password: "hash" })).rejects.toBe(error);
          });

     });

     it("should update the user with the given username only", async (): Promise<void> => {
          await userRepository.update("example", { name: "newname" });

          expect(prismaUser.update).toHaveBeenCalledWith({ where: { username: "example" }, data: { name: "newname" } });
     });

});
