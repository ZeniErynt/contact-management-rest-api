import { Response } from "express";

export type JsonResponse<T> = {
     success: boolean;
     message: string;
     data: T | {};
     errors: T | {} | string;
}

export function json <T> (response: Response, status: number, message: string, data: T | {}, errors: T | string | {}): void {
     let sendJsonResponse: JsonResponse<T>

     if (status >= 200 && status <= 299) {
          sendJsonResponse = {
               success: true,
               message: message,
               data: data,
               errors: errors
          }
     } else {
          sendJsonResponse = {
               success: false,
               message: message,
               errors: errors,
               data: data
          }
     }

     response.status(status).json(sendJsonResponse);
}