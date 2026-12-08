import { User } from "@prisma/client";
import { ZodError } from "zod";
import { UserRules, toUserResponse } from "../../../src/model/user";

describe("UserRules", (): void => {

     it("should strip fields that are not in the register schema", (): void => {
          const request = UserRules.register.parse({
               username: "example", name: "example", password: "Password123",
               contacts: { create: { first_name: "injected" } }
          });

          expect(request).toEqual({ username: "example", name: "example", password: "Password123" });
     });

     it("should reject a register request with invalid fields", (): void => {
          expect(() => UserRules.register.parse({ username: "", name: "", password: "" })).toThrow(ZodError);
     });

     it("should require new passwords to have 8 characters, a letter, and a number", (): void => {
          const register = (password: string) => UserRules.register.parse({ username: "example", name: "example", password });

          expect(() => register("Pass123")).toThrow(ZodError);
          expect(() => register("Password")).toThrow(ZodError);
          expect(() => register("12345678")).toThrow(ZodError);
          expect(register("123Password").password).toBe("123Password");
     });

     it("should reject new passwords longer than 72 characters", (): void => {
          expect(() => UserRules.update.parse({ password: "a1" + "b".repeat(71), old_password: "x" })).toThrow(ZodError);
     });

     it("should not apply the password policy when logging in", (): void => {
          expect(UserRules.login.parse({ username: "example", password: "old" }).password).toBe("old");
          expect(() => UserRules.login.parse({ username: "example", password: "" })).toThrow(ZodError);
     });

     it("should allow an empty update and strip unknown fields", (): void => {
          expect(UserRules.update.parse({ username: "other", contacts: { connect: { id: 1 } } })).toEqual({});
     });

     it("should require the old password when changing the password", (): void => {
          expect(UserRules.update.safeParse({ password: "NewPass123" }).success).toBe(false);
          expect(UserRules.update.safeParse({ password: "NewPass123", old_password: "Password123" }).success).toBe(true);
     });

});

describe("toUserResponse", (): void => {

     it("should not expose the password", (): void => {
          const user: User = { username: "example", name: "example", password: "hash" };

          expect(toUserResponse(user)).toEqual({ username: "example", name: "example" });
     });

});
