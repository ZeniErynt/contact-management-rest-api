import { NextFunction, Request, Response } from "express";
import { UserController } from "../../../src/controller/user-controller";
import { AuthRequest } from "../../../src/middleware/auth-middleware";
import { UserService } from "../../../src/service/user-service";
import { TokenUtil } from "../../../src/service/token";
import { ErrUserIncorrectPassword, ErrUserInvalidRequest, ErrUserNotFound, UserResponse } from "../../../src/model/user";

const user: UserResponse = { username: "example", name: "example" };

function mockUserService(): jest.Mocked<UserService> {
     return {
          register: jest.fn(),
          login: jest.fn(),
          getProfile: jest.fn(),
          updateProfile: jest.fn()
     } as unknown as jest.Mocked<UserService>;
}

function mockRequest(body: unknown = {}, username?: string): AuthRequest {
     return { body, username } as AuthRequest;
}

function mockResponse(): Response {
     const res = { status: jest.fn(), json: jest.fn(), cookie: jest.fn(), clearCookie: jest.fn() };
     res.status.mockReturnValue(res);
     return res as unknown as Response;
}

function sentBody(res: Response) {
     return jest.mocked(res.json).mock.calls[0][0];
}

describe("UserController", (): void => {

     let userService: jest.Mocked<UserService>;
     let userController: UserController;
     let next: NextFunction;

     beforeEach((): void => {
          process.env.TOKEN_SECRET_KEY = "unit-test-secret";
          process.env.EXPIRES_IN = "1h";
          userService = mockUserService();
          userController = new UserController(userService);
          next = jest.fn();
     });

     describe("register", (): void => {

          it("should pass the body to the service and answer 201", async (): Promise<void> => {
               const res: Response = mockResponse();
               const body = { username: "example", name: "example", password: "Password123" };
               userService.register.mockResolvedValue(user);

               await userController.register(mockRequest(body) as Request, res, next);

               expect(userService.register).toHaveBeenCalledWith(body);
               expect(res.status).toHaveBeenCalledWith(201);
               expect(sentBody(res).data).toEqual(user);
          });

          it("should forward a validation error from the service", async (): Promise<void> => {
               const error = new ErrUserInvalidRequest("Username, name, or password is invalid");
               userService.register.mockRejectedValue(error);

               await userController.register(mockRequest({ username: "a" }) as Request, mockResponse(), next);

               expect(next).toHaveBeenCalledWith(error);
          });

     });

     describe("login", (): void => {

          it("should set an httpOnly login cookie holding only the username", async (): Promise<void> => {
               const res: Response = mockResponse();
               userService.login.mockResolvedValue(user);

               await userController.login(mockRequest({ username: "example", password: "Password123" }) as Request, res, next);

               const [name, token, options] = (res.cookie as jest.Mock).mock.calls[0];
               const payload = await TokenUtil.verify(token);
               expect(name).toBe("login");
               expect(payload.username).toBe("example");
               expect(payload.name).toBeUndefined();
               expect(options).toMatchObject({ httpOnly: true, secure: true, sameSite: "strict" });
               expect(sentBody(res).data).toEqual(user);
          });

          it("should expire the cookie together with the token", async (): Promise<void> => {
               const res: Response = mockResponse();
               userService.login.mockResolvedValue(user);

               await userController.login(mockRequest({ username: "example", password: "Password123" }) as Request, res, next);

               const [, token, options] = (res.cookie as jest.Mock).mock.calls[0];
               expect(options.expires.getTime()).toBe((await TokenUtil.verify(token)).exp! * 1000);
               expect(options.expires.getTime() - Date.now()).toBeGreaterThan(59 * 60 * 1000);
          });

          it("should not set a cookie when the service rejects", async (): Promise<void> => {
               const res: Response = mockResponse();
               const error: Error = new Error("Username or password is wrong");
               userService.login.mockRejectedValue(error);

               await userController.login(mockRequest({ username: "example", password: "Password123" }) as Request, res, next);

               expect(res.cookie).not.toHaveBeenCalled();
               expect(next).toHaveBeenCalledWith(error);
          });

     });

     describe("logout", (): void => {

          it("should clear the login cookie with the same options it was set with", (): void => {
               const res: Response = mockResponse();

               userController.logout(mockRequest(), res);

               expect(res.clearCookie).toHaveBeenCalledWith("login", { httpOnly: true, secure: true, sameSite: "strict" });
               expect(res.status).toHaveBeenCalledWith(200);
          });

     });

     describe("getProfile", (): void => {

          it("should get the profile of the authenticated user", async (): Promise<void> => {
               const res: Response = mockResponse();
               userService.getProfile.mockResolvedValue(user);

               await userController.getProfile(mockRequest({}, "example"), res, next);

               expect(userService.getProfile).toHaveBeenCalledWith("example");
               expect(sentBody(res).data).toEqual(user);
          });

          it("should forward a service error", async (): Promise<void> => {
               const error: ErrUserNotFound = new ErrUserNotFound("User not found");
               userService.getProfile.mockRejectedValue(error);

               await userController.getProfile(mockRequest({}, "example"), mockResponse(), next);

               expect(next).toHaveBeenCalledWith(error);
          });

     });

     describe("updateProfile", (): void => {

          it("should update the authenticated user with the body", async (): Promise<void> => {
               const res: Response = mockResponse();
               userService.updateProfile.mockResolvedValue({ ...user, name: "newname" });

               await userController.updateProfile(mockRequest({ name: "newname" }, "example"), res, next);

               expect(userService.updateProfile).toHaveBeenCalledWith("example", { name: "newname" });
               expect(sentBody(res).data.name).toBe("newname");
          });

          it("should forward a service error", async (): Promise<void> => {
               const error: ErrUserIncorrectPassword = new ErrUserIncorrectPassword("Old password is incorrect");
               userService.updateProfile.mockRejectedValue(error);

               await userController.updateProfile(mockRequest({ password: "NewPass123", old_password: "x" }, "example"), mockResponse(), next);

               expect(next).toHaveBeenCalledWith(error);
          });

     });

});
