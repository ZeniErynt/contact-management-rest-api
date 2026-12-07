import { User } from "@prisma/client";
import bcrypt from "bcrypt";
import { UserRepository } from "../../../src/repository/user-repository";
import { UserService } from "../../../src/service/user-service";
import { ErrUserAlreadyExists, ErrUserInvalidCredentials, ErrUserNotFound, ErrUserWrongPassword } from "../../../src/model/user";

function mockUserRepository(): jest.Mocked<UserRepository> {
     return {
          countByUsername: jest.fn(),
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
          user = { username: "testt", name: "testt", password: await bcrypt.hash("Testt", 4) };
     });

     beforeEach((): void => {
          userRepository = mockUserRepository();
          userService = new UserService(userRepository);
     });

     describe("register", (): void => {

          it("should reject when the username is already taken", async (): Promise<void> => {
               userRepository.countByUsername.mockResolvedValue(1);

               await expect(userService.register({ username: "testt", name: "testt", password: "Testt" }))
                    .rejects.toBeInstanceOf(ErrUserAlreadyExists);
               expect(userRepository.create).not.toHaveBeenCalled();
          });

          it("should store a hashed password and return the user without it", async (): Promise<void> => {
               userRepository.countByUsername.mockResolvedValue(0);
               userRepository.create.mockImplementation(async (data) => data as User);

               const response = await userService.register({ username: "testt", name: "testt", password: "Testt" });

               const storedPassword = userRepository.create.mock.calls[0][0].password;
               expect(storedPassword).not.toBe("Testt");
               expect(await bcrypt.compare("Testt", storedPassword)).toBe(true);
               expect(response).toEqual({ username: "testt", name: "testt" });
          });

     });

     describe("login", (): void => {

          it("should reject when the username is not registered", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(null);

               await expect(userService.login({ username: "nobody", password: "Testt" }))
                    .rejects.toBeInstanceOf(ErrUserInvalidCredentials);
          });

          it("should reject when the password is wrong", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);

               await expect(userService.login({ username: "testt", password: "Wrongpass" }))
                    .rejects.toBeInstanceOf(ErrUserInvalidCredentials);
          });

          it("should return the user when credentials are valid", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);

               expect(await userService.login({ username: "testt", password: "Testt" }))
                    .toEqual({ username: "testt", name: "testt" });
          });

     });

     describe("getProfile", (): void => {

          it("should reject when the user no longer exists", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(null);

               await expect(userService.getProfile("testt")).rejects.toBeInstanceOf(ErrUserNotFound);
          });

          it("should return the user from the repository", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);

               expect(await userService.getProfile("testt")).toEqual({ username: "testt", name: "testt" });
          });

     });

     describe("updateProfile", (): void => {

          it("should reject when the user no longer exists", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(null);

               await expect(userService.updateProfile("testt", { name: "testlagi" })).rejects.toBeInstanceOf(ErrUserNotFound);
               expect(userRepository.update).not.toHaveBeenCalled();
          });

          it("should hash the new password before saving", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);
               userRepository.update.mockResolvedValue(user);

               await userService.updateProfile("testt", { password: "Newpass", old_password: "Testt" });

               const [username, data] = userRepository.update.mock.calls[0];
               expect(username).toBe("testt");
               expect(data.password).not.toBe("Newpass");
               expect(await bcrypt.compare("Newpass", data.password as string)).toBe(true);
          });

          it("should reject a password change when the old password is wrong", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);

               await expect(userService.updateProfile("testt", { password: "Newpass", old_password: "Wrongpass" }))
                    .rejects.toBeInstanceOf(ErrUserWrongPassword);
               await expect(userService.updateProfile("testt", { password: "Newpass" }))
                    .rejects.toBeInstanceOf(ErrUserWrongPassword);
               expect(userRepository.update).not.toHaveBeenCalled();
          });

          it("should not touch the password when only the name changes", async (): Promise<void> => {
               userRepository.findByUsername.mockResolvedValue(user);
               userRepository.update.mockResolvedValue({ ...user, name: "testlagi" });

               const response = await userService.updateProfile("testt", { name: "testlagi" });

               expect(userRepository.update).toHaveBeenCalledWith("testt", { name: "testlagi", password: undefined });
               expect(response).toEqual({ username: "testt", name: "testlagi" });
          });

     });

});
