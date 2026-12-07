import { Response } from "express";

export type JsonResponse<T> = {
     success: boolean;
     message: string;
     data: T | {};
     errors: T | {} | string;
}

export function json <T> (res: Response, status: number, message: string, data: T | {}, err: T | string | {}): void {
     let jsonResponse: JsonResponse<T>

     if (status >= 200 && status <= 299) {
          jsonResponse = {
               success: true,
               message: message,
               data: data,
               errors: err
          }
     } else {
          jsonResponse = {
               success: false,
               message: message,
               errors: err,
               data: data
          }
     }

     res.status(status).json(jsonResponse);
}