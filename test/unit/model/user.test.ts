import { User } from "@prisma/client";
import { ZodError } from "zod";
import { UserRules, toUserResponse } from "../../../src/model/user";

describe("UserRules", (): void => {

     it("should strip fields that are not in the register schema", (): void => {
          const request = UserRules.register.parse({
               username: "testt", name: "testt", password: "Testt",
               contacts: { create: { first_name: "injected" } }
          });

          expect(request).toEqual({ username: "testt", name: "testt", password: "Testt" });
     });

     it("should reject an invalid register request", (): void => {
          const result = UserRules.register.safeParse({ username: "", name: "", password: "" });

          expect(result.success).toBe(false);
          expect((result as { error: ZodError }).error.issues).toHaveLength(4);
     });

     it("should reject a password that does not start with a letter", (): void => {
          expect(() => UserRules.login.parse({ username: "testt", password: "12345" })).toThrow(ZodError);
     });

     it("should allow an empty update and strip unknown fields", (): void => {
          expect(UserRules.update.parse({ username: "other", contacts: { connect: { id: 1 } } })).toEqual({});
     });

     it("should require the old password when changing the password", (): void => {
          const result = UserRules.update.safeParse({ password: "Newpass" });

          expect(result.success).toBe(false);
          expect((result as { error: ZodError }).error.issues[0].path).toEqual(["old_password"]);
          expect(UserRules.update.safeParse({ password: "Newpass", old_password: "Testt" }).success).toBe(true);
     });

});

describe("toUserResponse", (): void => {

     it("should not expose the password", (): void => {
          const user: User = { username: "testt", name: "testt", password: "hash" };

          expect(toUserResponse(user)).toEqual({ username: "testt", name: "testt" });
     });

});
