import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { errorMiddleware, notFoundMiddleware } from "../../../src/middleware/error-middleware";
import { ErrUserAlreadyExists, ErrUserInvalidCredentials, ErrUserNotFound, ErrUserWrongPassword } from "../../../src/model/user";
import { ErrContactNotFound } from "../../../src/model/contact";
import { ErrAddressNotFound } from "../../../src/model/address";

function mockResponse(): Response {
     const res = { status: jest.fn(), json: jest.fn() };
     res.status.mockReturnValue(res);
     return res as unknown as Response;
}

describe("errorMiddleware", (): void => {

     const req = {} as Request;
     const next: NextFunction = jest.fn();

     it("should respond 400 with the field issues for a ZodError", (): void => {
          const res: Response = mockResponse();
          const zodError = (z.object({ first_name: z.string() }).safeParse({}) as z.SafeParseError<unknown>).error;

          errorMiddleware(zodError, req, res, next);

          expect(res.status).toHaveBeenCalledWith(400);
          expect(res.json).toHaveBeenCalledTimes(1);
          expect(jest.mocked(res.json).mock.calls[0][0].errors).toEqual([{ path: "first_name", message: "Required" }]);
     });

     it("should respond 404 for not found errors of every domain", (): void => {
          for (const err of [
               new ErrUserNotFound("Rejected to get a user", "User not found"),
               new ErrContactNotFound("Rejected to find a contact", "Contact not found"),
               new ErrAddressNotFound("Rejected to find an address", "Address not found")
          ]) {
               const res: Response = mockResponse();

               errorMiddleware(err, req, res, next);

               expect(res.status).toHaveBeenCalledWith(404);
               expect(jest.mocked(res.json).mock.calls[0][0].errors).toBe(err.errors);
          }
     });

     it("should map the other user errors to their own status", (): void => {
          for (const [err, status] of [
               [new ErrUserAlreadyExists("Rejected to register a user", "User already exists"), 409],
               [new ErrUserWrongPassword("Rejected to update a user", "Old password is wrong"), 400],
               [new ErrUserInvalidCredentials("Rejected to login a user", "Username or password is wrong"), 401]
          ] as const) {
               const res: Response = mockResponse();

               errorMiddleware(err, req, res, next);

               expect(res.status).toHaveBeenCalledWith(status);
               expect(jest.mocked(res.json).mock.calls[0][0].message).toBe(err.message);
          }
     });

     it("should respond 400 for a malformed json body", (): void => {
          const res: Response = mockResponse();

          errorMiddleware(new SyntaxError("Unexpected end of JSON input"), req, res, next);

          expect(res.status).toHaveBeenCalledWith(400);
          expect(jest.mocked(res.json).mock.calls[0][0]).toMatchObject({
               message: "Invalid request body", errors: "Unexpected end of JSON input"
          });
     });

     it("should respond 500 and log an unknown error", (): void => {
          const res: Response = mockResponse();
          const error: Error = new Error("boom");
          const consoleError = jest.spyOn(console, "error").mockImplementation((): void => {});

          errorMiddleware(error, req, res, next);

          expect(res.status).toHaveBeenCalledWith(500);
          expect(res.json).toHaveBeenCalledTimes(1);
          expect(consoleError).toHaveBeenCalledWith(error);
          consoleError.mockRestore();
     });

});

describe("notFoundMiddleware", (): void => {

     it("should respond 404 in the usual json format", (): void => {
          const res: Response = mockResponse();

          notFoundMiddleware({ method: "GET", path: "/api/v1/nope" } as Request, res);

          expect(res.status).toHaveBeenCalledWith(404);
          expect(jest.mocked(res.json).mock.calls[0][0]).toEqual({
               success: false, message: "Route not found", errors: "Cannot GET /api/v1/nope", data: {}
          });
     });

});
