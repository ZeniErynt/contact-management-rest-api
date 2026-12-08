import { JWTPayload, SignJWT, decodeJwt, jwtVerify } from "jose";

export class TokenUtil {

     private static getSecretKey(): Uint8Array {
          const secret: string | undefined = process.env.TOKEN_SECRET_KEY;

          // jose accepts an empty key, which would let anyone forge a token
          if (!secret) {
               throw new Error("TOKEN_SECRET_KEY is not set");
          }

          return new TextEncoder().encode(secret);
     }

     public static async sign(payload: JWTPayload, expiresIn: string): Promise<string> {
          // jose requires a time unit, so a plain number (e.g. "3600") is treated as seconds
          const expirationTime: string = /^\d+$/.test(expiresIn) ? `${expiresIn}s` : expiresIn;

          return new SignJWT(payload)
               .setProtectedHeader({ alg: "HS256" })
               .setIssuedAt()
               .setExpirationTime(expirationTime)
               .sign(TokenUtil.getSecretKey());
     }

     public static async verify(token: string): Promise<JWTPayload> {
          const { payload } = await jwtVerify(token, TokenUtil.getSecretKey());
          return payload;
     }

     // Reads the expiry of a token this app just signed, without verifying it again
     public static expiresAt(token: string): Date {
          return new Date(decodeJwt(token).exp! * 1000);
     }

}
