import { NextFunction, Request, Response } from "express";
import { ErrUser, ErrUserAlreadyExists, ErrUserInvalidCredentials, ErrUserNotFound } from "../model/user";
import { ErrContact, ErrContactNotFound } from "../model/contact";
import { ErrAddress, ErrAddressNotFound } from "../model/address";
import { fail } from "../controller/response";

// Maps each domain error to its HTTP status, so services stay unaware of HTTP
function statusOf(err: ErrUser | ErrContact | ErrAddress): number {
     if (err instanceof ErrUserNotFound || err instanceof ErrContactNotFound || err instanceof ErrAddressNotFound) {
          return 404;
     }

     if (err instanceof ErrUserAlreadyExists) {
          return 409;
     }

     if (err instanceof ErrUserInvalidCredentials) {
          return 401;
     }

     // ErrUserInvalidRequest,
     // ErrUserIncorrectPassword,
     // ErrContactInvalidRequest,
     // ErrAddressInvalidRequest
     return 400;
}

// Express only treats a middleware as an error handler when it declares all 4 parameters, so keep next
export function errorMiddleware(err: Error, req: Request, res: Response, next: NextFunction): void {
     if (err instanceof ErrUser || err instanceof ErrContact || err instanceof ErrAddress) {
          fail(res, statusOf(err), err.message);
          return;
     }

     // Malformed JSON body, thrown by express.json() before the request reaches any domain
     if (err instanceof SyntaxError && "body" in err) {
          fail(res, 400, `Invalid JSON body: ${err.message}`);
          return;
     }

     // Unexpected errors are logged with their stack trace, the client only gets a generic message
     console.error(err);
     fail(res, 500, "Internal server error");
}
