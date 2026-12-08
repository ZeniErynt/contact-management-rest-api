import { NextFunction, Request, Response } from "express";
import { JWTPayload } from "jose";
import { fail } from "../controller/response";
import { TokenUtil } from "../service/token";

export interface AuthRequest extends Request {
     username?: string;
}

// Returns the username from a valid login token, or null when the token is missing, invalid, or expired
async function usernameFromToken(token: string | undefined): Promise<string | null> {
     if (!token) {
          return null;
     }

     try {
          const payload: JWTPayload = await TokenUtil.verify(token);

          return typeof payload.username === "string" && payload.username.length > 0 ? payload.username : null;
     } catch (error) {
          return null;
     }
}

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
     const username: string | null = await usernameFromToken(req.cookies["login"]);

     if (username === null) {
          fail(res, 401, "Missing or invalid login token");
          return;
     }

     req.username = username;
     next();
}
