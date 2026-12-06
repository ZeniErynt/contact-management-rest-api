import { NextFunction, Request, Response } from "express";
import { UserService } from "../service/user-service";
import { AuthenticatedRequest } from "../middleware/auth-middleware";
import { json } from "../util/http-response";
import { TokenUtil } from "../util/tokenUtil";
import { validate } from "../util/validation";
import {
     UserLoginRequest,
     UserRegisterRequest,
     UserResponse,
     UserUpdateRequest,
     UserRules
} from "../model/user";

export class UserController {

     public static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: UserRegisterRequest = validate(UserRules.register, req.body);

               const user: UserResponse = await UserService.register(request);

               json(res, 200, "Register successfully", user, {});
          } catch (error) {
               next(error);
          }
     }

     public static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: UserLoginRequest = validate(UserRules.login, req.body);

               const user: UserResponse = await UserService.login(request);

               const token: string = await TokenUtil.sign(
                    { ...user }, process.env.EXPIRES_IN!
               );
               res.cookie("login", token, { httpOnly: true, secure: true, sameSite: "strict" });

               json(res, 200, "User logged in successfully", user, {});
          } catch (error) {
               next(error);
          }
     }

     public static async getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const user: UserResponse = await UserService.getProfile(req.user!);

               json(res, 200, "User data retrieved successfully", user, {});
          } catch (error) {
               next(error);
          }
     }

     public static async updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: UserUpdateRequest = validate(UserRules.update, req.body);

               const user: UserResponse = await UserService.updateProfile(req.user!.username, request);

               json(res, 200, "User data updated successfully", user, {});
          } catch (error) {
               next(error);
          }
     }

     public static async logout(req: AuthenticatedRequest, res: Response): Promise<void> {
          res.clearCookie("login");

          json(res, 200, "User logged out successfully", "OK", {});
     }

}
