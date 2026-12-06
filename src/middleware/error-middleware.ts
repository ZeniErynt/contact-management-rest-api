import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ResponseError } from "../model/response-error";
import { json } from "../util/http-response";

export function errorMiddleware(err: Error, req: Request, res: Response, next: NextFunction): void {
     if (err instanceof ZodError) {
          const handleIssueZod = err.issues.map(issue => (
               { path: issue.path.join("."), message: issue.message }
          ));

          json(res, 400, "Validation failed. Please check your input.", {}, handleIssueZod);
          return;
     }

     if (err instanceof ResponseError) {
          json(res, err.status, err.message, {}, err.errors);
          return;
     }

     json(res, 500, "Internal server error", {}, "Internal server error");
}
