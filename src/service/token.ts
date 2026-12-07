import { randomUUID } from "crypto";
import { JWTPayload, SignJWT, decodeJwt, jwtVerify } from "jose";

export class TokenUtil {

     // jti -> exp of logged out tokens. Kept in memory, so it resets on restart and is not shared
     // between instances; a revoked token is only remembered until it would expire anyway
     private static readonly revokedTokens: Map<string, number> = new Map();

     private static getSecretKey(): Uint8Array {
          return new TextEncoder().encode(process.env.TOKEN_SECRET_KEY!);
     }

     public static async sign(payload: JWTPayload, expiresIn: string): Promise<string> {
          // jose requires a time unit, so a plain number (e.g. "3600") is treated as seconds
          const expirationTime: string = /^\d+$/.test(expiresIn) ? `${expiresIn}s` : expiresIn;

          return new SignJWT(payload)
               .setProtectedHeader({ alg: "HS256" })
               .setJti(randomUUID())
               .setIssuedAt()
               .setExpirationTime(expirationTime)
               .sign(TokenUtil.getSecretKey());
     }

     public static async verify(token: string): Promise<JWTPayload> {
          const { payload } = await jwtVerify(token, TokenUtil.getSecretKey());
          if (!payload.jti || TokenUtil.revokedTokens.has(payload.jti)) {
               throw new Error("Token has been revoked");
          }
          return payload;
     }

     // Expects a token that was already verified, e.g. by authMiddleware
     public static revoke(token: string): void {
          const { jti, exp } = decodeJwt(token);
          if (!jti || !exp) {
               return;
          }

          const now: number = Math.floor(Date.now() / 1000);
          for (const [revokedJti, revokedExp] of TokenUtil.revokedTokens) {
               if (revokedExp <= now) {
                    TokenUtil.revokedTokens.delete(revokedJti);
               }
          }
          TokenUtil.revokedTokens.set(jti, exp);
     }

}
