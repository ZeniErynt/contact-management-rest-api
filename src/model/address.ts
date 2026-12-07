import { Address } from "@prisma/client";
import { ZodType, z } from "zod";

// Domain DTO
export type AddressCreateRequest = {
     readonly country: string;
     readonly city?: string;
     readonly province?: string;
     readonly street?: string;
     readonly postal_code?: string;
}

export type AddressUpdateRequest = {
     readonly country: string;
     readonly city?: string;
     readonly province?: string;
     readonly street?: string;
     readonly postal_code?: string;
}

export type AddressResponse = {
     readonly id: number;
     readonly country: string;
     readonly city?: string;
     readonly province?: string;
     readonly street?: string;
     readonly postal_code?: string;
}

export function toAddressResponse(address: Address): AddressResponse {
     return {
          id: address.id,
          country: address.country,
          city: address.city || undefined,
          province: address.province || undefined,
          street: address.street || undefined,
          postal_code: address.postal_code || undefined
     };
}

// Domain Rules
export class AddressRules {

     public static readonly create: ZodType<AddressCreateRequest> = z.object({
          country: z.string().min(1).max(100),
          city: z.string().min(1).max(100).optional(),
          province: z.string().min(1).max(100).optional(),
          street: z.string().min(1).max(200).optional(),
          postal_code: z.string().min(1).max(10).optional()
     });

     public static readonly update: ZodType<AddressUpdateRequest> = z.object({
          country: z.string().min(1).max(100),
          city: z.string().min(1).max(100).optional(),
          province: z.string().min(1).max(100).optional(),
          street: z.string().min(1).max(200).optional(),
          postal_code: z.string().min(1).max(10).optional()
     });

}

// Domain Error
export class ErrAddress extends Error {

     public constructor(public message: string, public errors: string) {
          super(message);
     }

}

export class ErrAddressNotFound extends ErrAddress {}
