import { NextFunction, Request, Response } from "express";
import { User } from "@prisma/client";
import { JWTPayload } from "jose";
import { prismaClient } from "../model/database";
import { json } from "../util/http-response";
import { TokenUtil } from "../util/tokenUtil";

export interface AuthenticatedRequest extends Request {
     user?: User;
}

export async function authenticationMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
     const accessToken: string | undefined = req.cookies["login"];

     if (accessToken) {
          try {
               const decodeToken: JWTPayload = await TokenUtil.verify(accessToken);

               const user: User | null = await prismaClient.user.findUnique({
                    where: { username: String(decodeToken.username) }
               });

               if (!user) {
                    json(res, 400, "Access denied", {}, "Missing or invalid token");
                    return;
               }

               req.user = user;
               next();
          } catch (error) {
               json(res, 400, "Access denied", {}, "Missing or invalid token");
          }
     } else {
          json(res, 400, "Access denied", {}, "Missing or invalid token");
     }
}
