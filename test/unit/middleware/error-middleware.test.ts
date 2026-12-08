import { NextFunction, Request, Response } from "express";
import { errorMiddleware } from "../../../src/middleware/error-middleware";
import {
     ErrUserAlreadyExists,
     ErrUserIncorrectPassword,
     ErrUserInvalidCredentials,
     ErrUserInvalidRequest,
     ErrUserNotFound
} from "../../../src/model/user";
import { ErrContactInvalidRequest, ErrContactNotFound } from "../../../src/model/contact";
import { ErrAddressInvalidRequest, ErrAddressNotFound } from "../../../src/model/address";

function mockResponse(): Response {
     const res = { status: jest.fn(), json: jest.fn() };
     res.status.mockReturnValue(res);
     return res as unknown as Response;
}

describe("errorMiddleware", (): void => {

     const req = {} as Request;
     const next: NextFunction = jest.fn();

     it("should respond 400 with the message of an invalid request", (): void => {
          const res: Response = mockResponse();

          errorMiddleware(new ErrContactInvalidRequest("First name, last name, email, or phone is invalid"), req, res, next);

          expect(res.status).toHaveBeenCalledWith(400);
          expect(res.json).toHaveBeenCalledWith({ success: false, message: "First name, last name, email, or phone is invalid", data: {} });
     });

     it("should respond 400 for invalid requests of every domain", (): void => {
          for (const err of [new ErrUserInvalidRequest("x"), new ErrAddressInvalidRequest("x")]) {
               const res: Response = mockResponse();

               errorMiddleware(err, req, res, next);

               expect(res.status).toHaveBeenCalledWith(400);
          }
     });

     it("should respond 404 for not found errors of every domain", (): void => {
          for (const err of [
               new ErrUserNotFound("User not found"),
               new ErrContactNotFound("Contact not found"),
               new ErrAddressNotFound("Address not found")
          ]) {
               const res: Response = mockResponse();

               errorMiddleware(err, req, res, next);

               expect(res.status).toHaveBeenCalledWith(404);
               expect(jest.mocked(res.json).mock.calls[0][0].message).toBe(err.message);
          }
     });

     it("should map the other user errors to their own status", (): void => {
          for (const [err, status] of [
               [new ErrUserAlreadyExists("Username is already taken"), 409],
               [new ErrUserIncorrectPassword("Old password is incorrect"), 400],
               [new ErrUserInvalidCredentials("Username or password is wrong"), 401]
          ] as const) {
               const res: Response = mockResponse();

               errorMiddleware(err, req, res, next);

               expect(res.status).toHaveBeenCalledWith(status);
               expect(jest.mocked(res.json).mock.calls[0][0].message).toBe(err.message);
          }
     });

     it("should respond 400 for a malformed JSON body", (): void => {
          const res: Response = mockResponse();
          const syntaxError: SyntaxError = Object.assign(new SyntaxError("Unexpected end of JSON input"), { body: "{bad" });

          errorMiddleware(syntaxError, req, res, next);

          expect(res.status).toHaveBeenCalledWith(400);
          expect(jest.mocked(res.json).mock.calls[0][0].message).toBe("Invalid JSON body: Unexpected end of JSON input");
     });

     it("should log an unknown error and respond 500 without leaking it", (): void => {
          const res: Response = mockResponse();
          const error: Error = new Error("boom");
          const consoleError = jest.spyOn(console, "error").mockImplementation((): void => {});

          errorMiddleware(error, req, res, next);

          expect(consoleError).toHaveBeenCalledWith(error);
          consoleError.mockRestore();
          expect(res.status).toHaveBeenCalledWith(500);
          expect(res.json).toHaveBeenCalledWith({ success: false, message: "Internal server error", data: {} });
     });

});
