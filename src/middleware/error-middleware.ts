import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ErrUser, ErrUserAlreadyExists, ErrUserNotFound, ErrUserWrongPassword } from "../model/user";
import { ErrContact, ErrContactNotFound } from "../model/contact";
import { ErrAddress, ErrAddressNotFound } from "../model/address";
import { json } from "../controller/response";

// Maps each domain error to its HTTP status, so services stay unaware of HTTP
function statusOf(err: ErrUser | ErrContact | ErrAddress): number {
     if (err instanceof ErrUserNotFound || err instanceof ErrContactNotFound || err instanceof ErrAddressNotFound) {
          return 404;
     }

     if (err instanceof ErrUserAlreadyExists) {
          return 409;
     }

     if (err instanceof ErrUserWrongPassword) {
          return 400;
     }

     // ErrUserInvalidCredentials
     return 401;
}

export function errorMiddleware(err: Error, req: Request, res: Response, next: NextFunction): void {
     if (err instanceof ZodError) {
          const handleIssueZod = err.issues.map(issue => (
               { path: issue.path.join("."), message: issue.message }
          ));

          json(res, 400, "Validation failed. Please check your input.", {}, handleIssueZod);
          return;
     }

     if (err instanceof ErrUser || err instanceof ErrContact || err instanceof ErrAddress) {
          json(res, statusOf(err), err.message, {}, err.errors);
          return;
     }

     json(res, 500, "Internal server error", {}, "Internal server error");
}
