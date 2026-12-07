import { NextFunction, Request, Response } from "express";
import { JWTPayload } from "jose";
import { json } from "../controller/response";
import { TokenUtil } from "../service/token";

export interface AuthRequest extends Request {
     username?: string;
}

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
     const accessToken: string | undefined = req.cookies["login"];

     if (!accessToken) {
          json(res, 401, "Access denied", {}, "Missing or invalid token");
          return;
     }

     try {
          const decodeToken: JWTPayload = await TokenUtil.verify(accessToken);

          if (typeof decodeToken.username !== "string" || decodeToken.username.length < 1) {
               json(res, 401, "Access denied", {}, "Missing or invalid token");
               return;
          }

          req.username = decodeToken.username;
     } catch (error) {
          json(res, 401, "Access denied", {}, "Missing or invalid token");
          return;
     }

     next();
}
