import { Contact } from "@prisma/client";
import { ZodType, ZodTypeDef, z } from "zod";

// Domain DTO
export type ContactCreateRequest = {
     readonly first_name: string;
     readonly last_name?: string;
     readonly email?: string;
     readonly phone?: string;
}

export type ContactUpdateRequest = {
     readonly first_name: string;
     readonly last_name?: string;
     readonly email?: string;
     readonly phone?: string;
}

export type ContactSearchRequest = {
     readonly name?: string;
     readonly phone?: string;
     readonly email?: string;
     readonly page: number;
     readonly size: number;
}

export type ContactResponse = {
     readonly id: number;
     readonly first_name: string;
     readonly last_name?: string;
     readonly email?: string;
     readonly phone?: string;
}

export type Page = {
     readonly size: number;
     readonly total_page: number;
     readonly current_page: number;
}

export type Paginated<T> = {
     readonly data: T[];
     readonly paging: Page;
}

export function toContactResponse(contact: Contact): ContactResponse {
     return {
          id: contact.id,
          first_name: contact.first_name,
          last_name: contact.last_name || undefined,
          email: contact.email || undefined,
          phone: contact.phone || undefined
     };
}

// Domain Rules
export class ContactRules {

     public static readonly create: ZodType<ContactCreateRequest> = z.object({
          first_name: z.string().min(5).max(100),
          last_name: z.string().min(5).max(100).optional(),
          email: z.string().email().endsWith(".com").optional(),
          phone: z.string().max(20).optional()
     });

     public static readonly update: ZodType<ContactUpdateRequest> = z.object({
          first_name: z.string().min(5).max(100),
          last_name: z.string().min(5).max(100).optional(),
          email: z.string().email().endsWith(".com").optional(),
          phone: z.string().max(20).optional()
     });

     public static readonly search: ZodType<ContactSearchRequest, ZodTypeDef, unknown> = z.object({
          name: z.string().min(1).optional(),
          phone: z.string().min(1).optional(),
          email: z.string().min(1).optional(),
          page: z.coerce.number().int().min(1).default(1),
          size: z.coerce.number().int().min(1).max(100).default(1)
     });

}

// Domain Error
export class ErrContact extends Error {

     public constructor(public message: string, public errors: string) {
          super(message);
     }

}

export class ErrContactNotFound extends ErrContact {}
