import { Response } from "express";

export type JsonResponse = {
     success: boolean;
     message: string;
     data: unknown;
}

export function success(res: Response, status: number, message: string, data: unknown): void {
     const body: JsonResponse = { success: true, message, data };

     res.status(status).json(body);
}

export function fail(res: Response, status: number, message: string): void {
     const body: JsonResponse = { success: false, message, data: {} };

     res.status(status).json(body);
}
