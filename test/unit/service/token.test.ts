import { TokenUtil } from "../../../src/service/token";

describe("TokenUtil", (): void => {

     beforeEach((): void => {
          process.env.TOKEN_SECRET_KEY = "unit-test-secret";
     });

     it("should sign a token that can be verified with the same payload", async (): Promise<void> => {
          const token: string = await TokenUtil.sign({ id: 1, username: "example" }, "1h");

          const payload = await TokenUtil.verify(token);

          expect(payload.id).toBe(1);
          expect(payload.username).toBe("example");
     });

     it("should treat a plain number as seconds", async (): Promise<void> => {
          const token: string = await TokenUtil.sign({ id: 1 }, "3600");

          const payload = await TokenUtil.verify(token);

          expect(payload.exp! - payload.iat!).toBe(3600);
     });

     it("should reject a token signed with a different secret", async (): Promise<void> => {
          const token: string = await TokenUtil.sign({ id: 1 }, "1h");
          process.env.TOKEN_SECRET_KEY = "another-secret";

          await expect(TokenUtil.verify(token)).rejects.toThrow();
     });

     it("should reject a malformed token", async (): Promise<void> => {
          await expect(TokenUtil.verify("not-a-jwt")).rejects.toThrow();
     });

});
