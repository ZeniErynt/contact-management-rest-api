import { NextFunction, Request, Response } from "express";
import { UserService } from "../service/user-service";
import { TokenUtil } from "../service/token";
import { AuthRequest } from "../middleware/auth-middleware";
import { json } from "./response";
import { validate } from "./request";
import {
     UserLoginRequest,
     UserRegisterRequest,
     UserResponse,
     UserUpdateRequest,
     UserRules
} from "../model/user";

export class UserController {

     public constructor(private readonly userService: UserService) {}

     public async register(req: Request, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: UserRegisterRequest = validate(UserRules.register, req.body);

               const user: UserResponse = await this.userService.register(request);

               json(res, 200, "Register successfully", user, {});
          } catch (err) {
               next(err);
          }
     }

     public async login(req: Request, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: UserLoginRequest = validate(UserRules.login, req.body);

               const user: UserResponse = await this.userService.login(request);

               const token: string = await TokenUtil.sign({ ...user }, process.env.EXPIRES_IN!);

               res.cookie("login", token, { httpOnly: true, secure: true, sameSite: "strict" });

               json(res, 200, "User logged in successfully", user, {});
          } catch (err) {
               next(err);
          }
     }

     public async getProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const user: UserResponse = await this.userService.getProfile(req.username!);

               json(res, 200, "User data retrieved successfully", user, {});
          } catch (err) {
               next(err);
          }
     }

     public async updateProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: UserUpdateRequest = validate(UserRules.update, req.body);

               const user: UserResponse = await this.userService.updateProfile(req.username!, request);

               json(res, 200, "User data updated successfully", user, {});
          } catch (err) {
               next(err);
          }
     }

     public async logout(req: AuthRequest, res: Response): Promise<void> {
          TokenUtil.revoke(req.cookies["login"]);
          res.clearCookie("login");

          json(res, 200, "User logged out successfully", "OK", {});
     }

}
