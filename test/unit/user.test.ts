import bcrypt from "bcrypt";
import { User } from "@prisma/client";
import { ZodError } from "zod";
import { prismaClient } from "../../src/model/database";
import { UserService } from "../../src/service/user-service";
import {
     UserRules,
     toUserResponse,
     UserAlreadyExistsError,
     UserInvalidCredentialsError
} from "../../src/model/user";

jest.mock("../../src/model/database", () => ({
     prismaClient: {
          user: {
               count: jest.fn(),
               create: jest.fn(),
               findUnique: jest.fn(),
               update: jest.fn()
          }
     }
}));

const userMock = prismaClient.user as unknown as Record<"count" | "create" | "findUnique" | "update", jest.Mock>;

const user: User = { username: "testt", name: "testt", password: "" };

beforeAll(async (): Promise<void> => {
     user.password = await bcrypt.hash("Testt", 10);
});

afterEach((): void => {
     jest.resetAllMocks();
});

describe("UserRules", (): void => {

     it("should strip fields that are not in the register schema", (): void => {
          const request = UserRules.register.parse({
               username: "testt", name: "testt", password: "Testt",
               contacts: { create: { first_name: "injected" } }
          });

          expect(request).toEqual({ username: "testt", name: "testt", password: "Testt" });
     });

     it("should reject an invalid register request", (): void => {
          const result = UserRules.register.safeParse({ username: "", name: "", password: "" });

          expect(result.success).toBe(false);
          expect((result as { error: ZodError }).error.issues).toHaveLength(4);
     });

     it("should reject a password that does not start with a letter", (): void => {
          const result = UserRules.login.safeParse({ username: "testt", password: "12345" });

          expect(result.success).toBe(false);
     });

     it("should allow an empty update and strip unknown fields", (): void => {
          const request = UserRules.update.parse({ username: "other", contacts: { connect: { id: 1 } } });

          expect(request).toEqual({});
     });

});

describe("toUserResponse", (): void => {

     it("should not expose the password", (): void => {
          expect(toUserResponse(user)).toEqual({ username: "testt", name: "testt" });
     });

});

describe("UserService.register", (): void => {

     it("should hash the password before saving", async (): Promise<void> => {
          userMock.count.mockResolvedValue(0);
          userMock.create.mockImplementation(async ({ data }) => data);

          const response = await UserService.register({ username: "testt", name: "testt", password: "Testt" });

          const saved = userMock.create.mock.calls[0][0].data;
          expect(saved.password).not.toBe("Testt");
          expect(await bcrypt.compare("Testt", saved.password)).toBe(true);
          expect(response).toEqual({ username: "testt", name: "testt" });
     });

     it("should reject if the username is already taken", async (): Promise<void> => {
          userMock.count.mockResolvedValue(1);

          await expect(UserService.register({ username: "testt", name: "testt", password: "Testt" }))
               .rejects.toBeInstanceOf(UserAlreadyExistsError);
          expect(userMock.create).not.toHaveBeenCalled();
     });

});

describe("UserService.login", (): void => {

     it("should return the user if the password is correct", async (): Promise<void> => {
          userMock.findUnique.mockResolvedValue(user);

          const response = await UserService.login({ username: "testt", password: "Testt" });

          expect(response).toEqual({ username: "testt", name: "testt" });
     });

     it("should reject if the user does not exist", async (): Promise<void> => {
          userMock.findUnique.mockResolvedValue(null);

          await expect(UserService.login({ username: "testt", password: "Testt" }))
               .rejects.toBeInstanceOf(UserInvalidCredentialsError);
     });

     it("should reject if the password is wrong", async (): Promise<void> => {
          userMock.findUnique.mockResolvedValue(user);

          await expect(UserService.login({ username: "testt", password: "Wrongpass" }))
               .rejects.toBeInstanceOf(UserInvalidCredentialsError);
     });

});

describe("UserService.updateProfile", (): void => {

     it("should hash the new password before saving", async (): Promise<void> => {
          userMock.update.mockImplementation(async ({ data }) => ({ ...user, ...data }));

          await UserService.updateProfile("testt", { password: "Newpass" });

          const { where, data } = userMock.update.mock.calls[0][0];
          expect(where).toEqual({ username: "testt" });
          expect(data.password).not.toBe("Newpass");
          expect(await bcrypt.compare("Newpass", data.password)).toBe(true);
     });

     it("should not touch the password when only the name changes", async (): Promise<void> => {
          userMock.update.mockImplementation(async ({ data }) => ({ ...user, ...data }));

          const response = await UserService.updateProfile("testt", { name: "testlagi" });

          expect(userMock.update.mock.calls[0][0].data.password).toBeUndefined();
          expect(response).toEqual({ username: "testt", name: "testlagi" });
     });

});
