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
export class UserRules {

     public static readonly register: ZodType<UserRegisterRequest> = z.object({
          username: z.string().min(5).max(100),
          name: z.string().min(5).max(100),
          password: z.string().min(5).max(100).regex(/^[A-Za-z].*$/)
     });

     public static readonly login: ZodType<UserLoginRequest> = z.object({
          username: z.string().min(5).max(100),
          password: z.string().min(5).max(100).regex(/^[A-Za-z].*$/)
     });

     public static readonly update: ZodType<UserUpdateRequest> = z.object({
          name: z.string().min(5).max(100).optional(),
          password: z.string().min(5).max(100).regex(/^[A-Za-z].*$/).optional(),
          old_password: z.string().min(1).max(100).optional()
     }).refine(req => !req.password || !!req.old_password, {
          message: "Old password is required to change the password", path: ["old_password"]
     });

}

// Domain Error
export class ErrUser extends Error {

     public constructor(public message: string, public errors: string) {
          super(message);
     }

}

export class ErrUserAlreadyExists extends ErrUser {}

export class ErrUserInvalidCredentials extends ErrUser {}

export class ErrUserNotFound extends ErrUser {}

export class ErrUserWrongPassword extends ErrUser {}
