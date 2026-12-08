import { User } from "@prisma/client";
import bcrypt from "bcrypt";
import { UserRepository } from "../../../src/repository/user-repository";
import { UserService } from "../../../src/service/user-service";
import {
     UserRegisterRequest,
     ErrUserAlreadyExists,
     ErrUserIncorrectPassword,
     ErrUserInvalidCredentials,
     ErrUserInvalidRequest,
     ErrUserNotFound
} from "../../../src/model/user";

function mockUserRepository(): jest.Mocked<UserRepository> {
     return {
          findByUsername: jest.fn(),
          create: jest.fn(),
          update: jest.fn()
     } as unknown as jest.Mocked<UserRepository>;
}

describe("UserService", (): void => {

     let user: User;
     let userRepository: jest.Mocked<UserRepository>;
     let userService: UserService;

     beforeAll(async (): Promise<void> => {
          user = { username: "example", name: "example", password: await bcrypt.hash("Password123", 4) };
     });

     beforeEach((): void => {
          userRepository = mockUserRepository();
          userService = new UserService(userRepository);
     });

     describe("register", (): void => {

          it("should store a hashed password and return the user without it", async (): Promise<void> => {
               userRepository.create.mockImplementation(async (data) => data as User);

               const response = await userService.register({ username: "example", name: "example", password: "Password123" });

               const storedPassword = userRepository.create.mock.calls[0][0].password;
               expect(storedPassword).not.toBe("Password123");
               expect(await bcrypt.compare("Password123", storedPassword)).toBe(true);
               expect(response).toEqual({ username: "example", name: "example" });
          });

          it("should drop fields that are not part of the request", async (): Promise<void> => {
               userRepository.create.mockImplementation(async (data) => data as User);
               const body = { username: "example", name: "example", password: "Password123", contacts: {} } as UserRegisterRequest;

               await userService.register(body);

               expect(userRepository.create.mock.calls[0][0]).not.toHaveProperty("contacts");
          });

          it("should reject invalid data before touching the repository", async (): Promise<void> => {
               await expect(userService.register({ username: "a", name: "a", password: "1" })).rejects.toBeInstanceOf(ErrUserInvalidRequest);
               expect(userRepository.create).not.toHaveBeenCalled();
          });

          it("should reject when the username is already taken", async (): Promise<void> => {
               userRepository.create.mockResolvedValue(null);

               await expect(userService.register({ username: "example", name: "example", password: "Password123" }))
                    .rejects.toBeInstanceOf(ErrUserAlreadyExists);
          });

     });

     describe("login", (): void => {

          it("should reject invalid data before touching the repository", async (): Promise<void> => {
               await expect(userService.login({ username: "", password: "" })).rejects.toBeInstanceOf(ErrUserInvalidRequest);
               expect(userRepository.findByUsername).not.toHaveBeenCalled();
          });

          it("should reject when the username is not registered", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(null);

               await expect(userService.login({ username: "nobody", password: "Password123" }))
                    .rejects.toBeInstanceOf(ErrUserInvalidCredentials);
          });

          it("should reject when the password is wrong", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);

               await expect(userService.login({ username: "example", password: "WrongPassword1" }))
                    .rejects.toBeInstanceOf(ErrUserInvalidCredentials);
          });

          it("should return the user when credentials are valid", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);

               expect(await userService.login({ username: "example", password: "Password123" }))
                    .toEqual({ username: "example", name: "example" });
          });

     });

     describe("getProfile", (): void => {

          it("should reject when the user no longer exists", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(null);

               await expect(userService.getProfile("example")).rejects.toBeInstanceOf(ErrUserNotFound);
          });

          it("should return the user from the repository", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);

               expect(await userService.getProfile("example")).toEqual({ username: "example", name: "example" });
          });

     });

     describe("updateProfile", (): void => {

          it("should reject invalid data before touching the repository", async (): Promise<void> => {
               await expect(userService.updateProfile("example", { password: "NewPass123" })).rejects.toBeInstanceOf(ErrUserInvalidRequest);
               expect(userRepository.findByUsername).not.toHaveBeenCalled();
          });

          it("should reject when the user no longer exists", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(null);

               await expect(userService.updateProfile("example", { name: "newname" })).rejects.toBeInstanceOf(ErrUserNotFound);
               expect(userRepository.update).not.toHaveBeenCalled();
          });

          it("should hash the new password before saving", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);
               userRepository.update.mockResolvedValue(user);

               await userService.updateProfile("example", { password: "NewPass123", old_password: "Password123" });

               const [username, data] = userRepository.update.mock.calls[0];
               expect(username).toBe("example");
               expect(data.password).not.toBe("NewPass123");
               expect(await bcrypt.compare("NewPass123", data.password!)).toBe(true);
          });

          it("should reject a password change when the old password is wrong", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);

               await expect(userService.updateProfile("example", { password: "NewPass123", old_password: "WrongPassword1" }))
                    .rejects.toBeInstanceOf(ErrUserIncorrectPassword);
               expect(userRepository.update).not.toHaveBeenCalled();
          });

          it("should not touch the password when only the name changes", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);
               userRepository.update.mockResolvedValue({ ...user, name: "newname" });

               const response = await userService.updateProfile("example", { name: "newname" });

               expect(userRepository.update).toHaveBeenCalledWith("example", { name: "newname", password: undefined });
               expect(response).toEqual({ username: "example", name: "newname" });
          });

     });

});
