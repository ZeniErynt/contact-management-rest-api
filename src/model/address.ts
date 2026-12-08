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

     // A PUT replaces the whole address, so country is required here too
     public static readonly update: ZodType<AddressUpdateRequest> = z.object({
          country: z.string().min(1).max(100),
          city: z.string().min(1).max(100).optional(),
          province: z.string().min(1).max(100).optional(),
          street: z.string().min(1).max(200).optional(),
          postal_code: z.string().min(1).max(10).optional()
     });

}

// Domain Error
export class ErrAddress extends Error {}

export class ErrAddressInvalidRequest extends ErrAddress {}

export class ErrAddressNotFound extends ErrAddress {}
