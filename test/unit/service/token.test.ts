import { SignJWT, decodeJwt } from "jose";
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

     it("should give every token its own id", async (): Promise<void> => {
          const first = await TokenUtil.verify(await TokenUtil.sign({ id: 1 }, "1h"));
          const second = await TokenUtil.verify(await TokenUtil.sign({ id: 1 }, "1h"));

          expect(first.jti).toBeDefined();
          expect(first.jti).not.toBe(second.jti);
     });

     it("should reject a revoked token but keep other tokens valid", async (): Promise<void> => {
          const revoked: string = await TokenUtil.sign({ id: 1 }, "1h");
          const other: string = await TokenUtil.sign({ id: 1 }, "1h");

          TokenUtil.revoke(revoked);

          await expect(TokenUtil.verify(revoked)).rejects.toThrow("Token has been revoked");
          await expect(TokenUtil.verify(other)).resolves.toBeDefined();
     });

     it("should ignore a token without an id when revoking", async (): Promise<void> => {
          const token: string = await new SignJWT({ id: 1 })
               .setProtectedHeader({ alg: "HS256" })
               .setExpirationTime("1h")
               .sign(new TextEncoder().encode("unit-test-secret"));
          const revokedCount: number = TokenUtil["revokedTokens"].size;

          expect(() => TokenUtil.revoke(token)).not.toThrow();
          expect(TokenUtil["revokedTokens"].size).toBe(revokedCount);
     });

     it("should forget revoked tokens once they expire but keep the others", async (): Promise<void> => {
          const shortLived: string = await TokenUtil.sign({ id: 1 }, "1h");
          const longLived: string = await TokenUtil.sign({ id: 1 }, "3h");
          const later: string = await TokenUtil.sign({ id: 1 }, "3h");
          TokenUtil.revoke(shortLived);
          TokenUtil.revoke(longLived);

          // Two hours later the short lived token has expired, the next revoke cleans it up
          jest.useFakeTimers({ now: Date.now() + 2 * 60 * 60 * 1000 });
          try {
               TokenUtil.revoke(later);
          } finally {
               jest.useRealTimers();
          }

          const revokedTokens: Map<string, number> = TokenUtil["revokedTokens"];
          expect(revokedTokens.has(decodeJwt(shortLived).jti!)).toBe(false);
          expect(revokedTokens.has(decodeJwt(longLived).jti!)).toBe(true);
          expect(revokedTokens.has(decodeJwt(later).jti!)).toBe(true);
     });

});
