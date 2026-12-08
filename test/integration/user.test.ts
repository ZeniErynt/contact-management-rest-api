import supertest, { Response } from "supertest";
import bcrypt from "bcrypt";
import { SignJWT } from "jose";
import { app, prismaClient } from "../../src/server";
import { TEST_PASSWORD, TestUtil } from "./test-util";

const INVALID_COOKIE: string = "login=invalid-token";

afterEach(async (): Promise<void> => {
     await TestUtil.deleteUser();
     await TestUtil.deleteUser("otherr");
});

describe("POST /api/v1/users/register", (): void => {

     it("should register a new user", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .send({ username: "testt", name: "testt", password: TEST_PASSWORD });

          expect(response.statusCode).toBe(201);
          expect(response.body).toEqual({
               success: true,
               message: "User registered",
               data: { username: "testt", name: "testt" }
          });
     });

     it("should reject a malformed JSON body with 400", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .set("Content-Type", "application/json")
               .send('{"username":');

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toMatch(/^Invalid JSON body: /);
     });

     it("should ignore fields that are not part of the request", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .send({
                    username: "testt", name: "testt", password: TEST_PASSWORD,
                    contacts: { create: { first_name: "injected" } }
               });

          expect(response.statusCode).toBe(201);
          expect(await prismaClient.contact.count({ where: { username: "testt" } })).toBe(0);
     });

     it("should reject invalid data", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .send({ username: "", name: "", password: "" });

          expect(response.statusCode).toBe(400);
          expect(response.body).toEqual({ success: false, message: "Username, name, or password is invalid", data: {} });
     });

     it("should reject a password without a number", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .send({ username: "testt", name: "testt", password: "Password" });

          expect(response.statusCode).toBe(400);
     });

     it("should reject a username that is already used", async (): Promise<void> => {
          await TestUtil.createUser();

          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .send({ username: "testt", name: "testt", password: TEST_PASSWORD });

          expect(response.statusCode).toBe(409);
          expect(response.body.message).toBe("Username is already taken");
     });

     it("should answer 409, not 500, to the losers of simultaneous registrations", async (): Promise<void> => {
          const responses: Response[] = await Promise.all([1, 2, 3].map(() => supertest(app)
               .post("/api/v1/users/register")
               .send({ username: "testt", name: "testt", password: TEST_PASSWORD })
          ));

          expect(responses.map((response) => response.statusCode).sort()).toEqual([201, 409, 409]);
     });

});

describe("POST /api/v1/users/login", (): void => {

     beforeEach(async (): Promise<void> => {
          await TestUtil.createUser();
     });

     it("should log in and set an httpOnly login cookie that expires", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "testt", password: TEST_PASSWORD });

          expect(response.statusCode).toBe(200);
          expect(response.body).toEqual({ success: true, message: "Logged in", data: { username: "testt", name: "testt" } });
          expect(response.headers["set-cookie"][0]).toMatch(/^login=.+; Path=\/; Expires=.+; HttpOnly; Secure; SameSite=Strict$/);
     });

     it("should reject invalid data", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "", password: "" });

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toBe("Username or password is invalid");
     });

     it("should reject a wrong password without telling which field is wrong", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "testt", password: "WrongPassword1" });

          expect(response.statusCode).toBe(401);
          expect(response.body.message).toBe("Username or password is wrong");
          expect(response.headers["set-cookie"]).toBeUndefined();
     });

     it("should reject an unknown username the same way", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "nobody", password: TEST_PASSWORD });

          expect(response.statusCode).toBe(401);
          expect(response.body.message).toBe("Username or password is wrong");
     });

});

describe("GET /api/v1/users/me", (): void => {

     beforeEach(async (): Promise<void> => {
          await TestUtil.createUser();
     });

     it("should return the current user's profile", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .get("/api/v1/users/me")
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body).toEqual({ success: true, message: "User retrieved", data: { username: "testt", name: "testt" } });
     });

     it("should reject an invalid token", async (): Promise<void> => {
          const response: Response = await supertest(app).get("/api/v1/users/me").set("Cookie", INVALID_COOKIE);

          expect(response.statusCode).toBe(401);
          expect(response.body).toEqual({ success: false, message: "Missing or invalid login token", data: {} });
     });

     it("should reject a request without a token", async (): Promise<void> => {
          const response: Response = await supertest(app).get("/api/v1/users/me");

          expect(response.statusCode).toBe(401);
          expect(response.body.message).toBe("Missing or invalid login token");
     });

     it("should reject a token signed with another secret", async (): Promise<void> => {
          const forgedToken: string = await new SignJWT({ username: "testt" })
               .setProtectedHeader({ alg: "HS256" })
               .setExpirationTime("1h")
               .sign(new TextEncoder().encode("not-the-server-secret"));

          const response: Response = await supertest(app).get("/api/v1/users/me").set("Cookie", `login=${forgedToken}`);

          expect(response.statusCode).toBe(401);
     });

     it("should return 404 if the user in the token no longer exists", async (): Promise<void> => {
          const cookie: string = await TestUtil.login();
          await TestUtil.deleteUser();

          const response: Response = await supertest(app).get("/api/v1/users/me").set("Cookie", cookie);

          expect(response.statusCode).toBe(404);
          expect(response.body.message).toBe("User not found");
     });

});

describe("PATCH /api/v1/users/update", (): void => {

     beforeEach(async (): Promise<void> => {
          await TestUtil.createUser();
     });

     it("should update the name", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ name: "newname" });

          expect(response.statusCode).toBe(200);
          expect(response.body).toEqual({ success: true, message: "User updated", data: { username: "testt", name: "newname" } });
     });

     it("should hash the new password so the user can log in with it", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ password: "NewPass123", old_password: TEST_PASSWORD });

          expect(response.statusCode).toBe(200);

          const user = await prismaClient.user.findUnique({ where: { username: "testt" } });
          expect(await bcrypt.compare("NewPass123", user!.password)).toBe(true);

          await TestUtil.login("testt", "NewPass123");
          const oldLogin: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "testt", password: TEST_PASSWORD });
          expect(oldLogin.statusCode).toBe(401);
     });

     it("should reject a password change without the old password", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ password: "NewPass123" });

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toBe("Name, password, or old password is invalid");
     });

     it("should reject a password change if the old password is wrong", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ password: "NewPass123", old_password: "WrongPassword1" });

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toBe("Old password is incorrect");

          const user = await prismaClient.user.findUnique({ where: { username: "testt" } });
          expect(await bcrypt.compare(TEST_PASSWORD, user!.password)).toBe(true);
     });

     it("should not allow taking over another user's contact", async (): Promise<void> => {
          await TestUtil.createUser("otherr");
          const contact = await prismaClient.contact.create({
               data: { first_name: "contactofother", username: "otherr" }
          });

          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ contacts: { connect: { id: contact.id } } });

          expect(response.statusCode).toBe(200);

          const unchanged = await prismaClient.contact.findUnique({ where: { id: contact.id } });
          expect(unchanged!.username).toBe("otherr");
     });

     it("should reject invalid data", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ name: "", password: "" });

          expect(response.statusCode).toBe(400);
     });

     it("should reject an invalid token", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", INVALID_COOKIE)
               .send({ name: "newname" });

          expect(response.statusCode).toBe(401);
     });

});

describe("DELETE /api/v1/users/logout", (): void => {

     beforeEach(async (): Promise<void> => {
          await TestUtil.createUser();
     });

     it("should clear the login cookie", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .delete("/api/v1/users/logout")
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body).toEqual({ success: true, message: "Logged out", data: {} });
          expect(response.headers["set-cookie"][0]).toMatch(/^login=;.*Expires=Thu, 01 Jan 1970.*HttpOnly; Secure; SameSite=Strict$/);
     });

     it("should reject an invalid token", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .delete("/api/v1/users/logout")
               .set("Cookie", INVALID_COOKIE);

          expect(response.statusCode).toBe(401);
          expect(response.headers["set-cookie"]).toBeUndefined();
     });

});
