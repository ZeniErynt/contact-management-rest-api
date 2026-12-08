import { User } from "@prisma/client";
import { ZodType, z } from "zod";

// Domain DTO
export type UserRegisterRequest = {
     readonly username: string;
     readonly name: string;
     readonly password: string;
}

export type UserLoginRequest = {
     readonly username: string;
     readonly password: string;
}

export type UserUpdateRequest = {
     readonly name?: string;
     readonly password?: string;
     readonly old_password?: string;
}

export type UserResponse = {
     readonly username: string;
     readonly name: string;
}

export function toUserResponse(user: User): UserResponse {
     return {
          username: user.username,
          name: user.name
     };
}

// Domain Rules
// New passwords: 8 to 72 characters (bcrypt ignores anything after 72 bytes) with a letter and a number.
// Existing passwords are only compared with the stored hash, so they are not checked against that policy.
export class UserRules {

     public static readonly register: ZodType<UserRegisterRequest> = z.object({
          username: z.string().min(5).max(100),
          name: z.string().min(5).max(100),
          password: z.string()
               .min(8)
               .max(72)
               .regex(/[A-Za-z]/, "Password must contain a letter")
               .regex(/[0-9]/, "Password must contain a number")
     });

     public static readonly login: ZodType<UserLoginRequest> = z.object({
          username: z.string().min(1).max(100),
          password: z.string().min(1).max(255)
     });

     // Changing the password needs the old one too
     public static readonly update: ZodType<UserUpdateRequest> = z.object({
          name: z.string().min(5).max(100).optional(),
          password: z.string()
               .min(8)
               .max(72)
               .regex(/[A-Za-z]/, "Password must contain a letter")
               .regex(/[0-9]/, "Password must contain a number")
               .optional(),
          old_password: z.string().min(1).max(255).optional()
     }).refine((req): boolean => !req.password || !!req.old_password);

}

// Domain Error
export class ErrUser extends Error {}

export class ErrUserInvalidRequest extends ErrUser {}

export class ErrUserAlreadyExists extends ErrUser {}

export class ErrUserInvalidCredentials extends ErrUser {}

export class ErrUserIncorrectPassword extends ErrUser {}

export class ErrUserNotFound extends ErrUser {}
