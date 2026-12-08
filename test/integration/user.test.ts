import supertest, { Response } from "supertest";
import bcrypt from "bcrypt";
import { app, prismaClient } from "../../src/server";
import { TestUtil } from "./test-util";

describe("POST /api/v1/users/register", (): void => {

     afterEach(async (): Promise<void> => {
          await TestUtil.deleteUser();
     });

     it("should register a new user", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .send({ username: "testt", name: "testt", password: "Testt" });

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toEqual({ username: "testt", name: "testt" });
     });

     it("should reject a malformed json body with 400", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .set("Content-Type", "application/json")
               .send('{"username":');

          expect(response.statusCode).toBe(400);
          expect(response.body.message).toBe("Invalid request body");
     });

     it("should ignore fields that are not part of the request", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .send({
                    username: "testt", name: "testt", password: "Testt",
                    contacts: { create: { first_name: "injected" } }
               });

          expect(response.statusCode).toBe(200);
          expect(await prismaClient.contact.count({ where: { username: "testt" } })).toBe(0);
     });

     it("should reject if data is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .send({ username: "", name: "", password: "" });

          expect(response.statusCode).toBe(400);
          expect(response.body.errors).toHaveLength(4);
          expect(response.body.data).toEqual({});
     });

     it("should reject if username already exists", async (): Promise<void> => {
          await TestUtil.createUser();

          const response: Response = await supertest(app)
               .post("/api/v1/users/register")
               .send({ username: "testt", name: "testt", password: "Testt" });

          expect(response.statusCode).toBe(409);
          expect(response.body.errors).toBe("User already exists");
     });

});

describe("POST /api/v1/users/login", (): void => {

     beforeEach(async (): Promise<void> => {
          await TestUtil.createUser();
     });

     afterEach(async (): Promise<void> => {
          await TestUtil.deleteUser();
     });

     it("should login and set the auth cookie", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "testt", password: "Testt" });

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toEqual({ username: "testt", name: "testt" });
          expect(response.headers["set-cookie"][0]).toMatch(/^login=.+HttpOnly/);
     });

     it("should reject if data is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "", password: "" });

          expect(response.statusCode).toBe(400);
          expect(response.body.errors).toHaveLength(3);
     });

     it("should reject if password is wrong", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "testt", password: "Wrongpass" });

          expect(response.statusCode).toBe(401);
          expect(response.body.errors).toBe("Username or password is wrong");
     });

     it("should reject if user does not exist", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "nobody", password: "Testt" });

          expect(response.statusCode).toBe(401);
          expect(response.body.errors).toBe("Username or password is wrong");
     });

});

describe("GET /api/v1/users/me", (): void => {

     beforeEach(async (): Promise<void> => {
          await TestUtil.createUser();
     });

     afterEach(async (): Promise<void> => {
          await TestUtil.deleteUser();
     });

     it("should get the current user", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .get("/api/v1/users/me")
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toEqual({ username: "testt", name: "testt" });
     });

     it("should reject if token is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .get("/api/v1/users/me")
               .set("Cookie", "login=salah");

          expect(response.statusCode).toBe(401);
          expect(response.body.errors).toBe("Missing or invalid token");
     });

     it("should return 404 if the user in the token no longer exists", async (): Promise<void> => {
          const cookie: string = await TestUtil.login();
          await TestUtil.deleteUser();

          const response: Response = await supertest(app)
               .get("/api/v1/users/me")
               .set("Cookie", cookie);

          expect(response.statusCode).toBe(404);
          expect(response.body.errors).toBe("User not found");
     });

     it("should reject if cookie is missing", async (): Promise<void> => {
          const response: Response = await supertest(app).get("/api/v1/users/me");

          expect(response.statusCode).toBe(401);
          expect(response.body.errors).toBe("Missing or invalid token");
     });

});

describe("PATCH /api/v1/users/update", (): void => {

     beforeEach(async (): Promise<void> => {
          await TestUtil.createUser();
     });

     afterEach(async (): Promise<void> => {
          await TestUtil.deleteUser();
          await TestUtil.deleteUser("otherr");
     });

     it("should update the name", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ name: "testlagi" });

          expect(response.statusCode).toBe(200);
          expect(response.body.data).toEqual({ username: "testt", name: "testlagi" });
     });

     it("should hash the new password so the user can login with it", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ password: "TestLagi", old_password: "Testt" });

          expect(response.statusCode).toBe(200);

          const user = await prismaClient.user.findUnique({ where: { username: "testt" } });
          expect(await bcrypt.compare("TestLagi", user!.password)).toBe(true);

          await TestUtil.login("testt", "TestLagi");
          const oldLogin: Response = await supertest(app)
               .post("/api/v1/users/login")
               .send({ username: "testt", password: "Testt" });
          expect(oldLogin.statusCode).toBe(401);
     });

     it("should reject a password change without the old password", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ password: "TestLagi" });

          expect(response.statusCode).toBe(400);
          expect(response.body.errors).toEqual([
               { path: "old_password", message: "Old password is required to change the password" }
          ]);
     });

     it("should reject a password change if the old password is wrong", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ password: "TestLagi", old_password: "Wrongpass" });

          expect(response.statusCode).toBe(400);
          expect(response.body.errors).toBe("Old password is wrong");

          const user = await prismaClient.user.findUnique({ where: { username: "testt" } });
          expect(await bcrypt.compare("Testt", user!.password)).toBe(true);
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

     it("should reject if data is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", await TestUtil.login())
               .send({ name: "", password: "" });

          expect(response.statusCode).toBe(400);
          expect(response.body.errors).toBeDefined();
     });

     it("should reject if token is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .patch("/api/v1/users/update")
               .set("Cookie", "login=salah")
               .send({ name: "testlagi" });

          expect(response.statusCode).toBe(401);
          expect(response.body.errors).toBe("Missing or invalid token");
     });

});

describe("DELETE /api/v1/users/logout", (): void => {

     beforeEach(async (): Promise<void> => {
          await TestUtil.createUser();
     });

     afterEach(async (): Promise<void> => {
          await TestUtil.deleteUser();
     });

     it("should logout and clear the auth cookie", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .delete("/api/v1/users/logout")
               .set("Cookie", await TestUtil.login());

          expect(response.statusCode).toBe(200);
          expect(response.headers["set-cookie"][0]).toMatch(/^login=;/);
          expect(response.body.data).toBe("OK");
     });

     it("should not accept the token again after logout", async (): Promise<void> => {
          const cookie: string = await TestUtil.login();
          await supertest(app).delete("/api/v1/users/logout").set("Cookie", cookie);

          const response: Response = await supertest(app)
               .get("/api/v1/users/me")
               .set("Cookie", cookie);

          expect(response.statusCode).toBe(401);
          expect(response.body.errors).toBe("Missing or invalid token");

          const newLogin: Response = await supertest(app)
               .get("/api/v1/users/me")
               .set("Cookie", await TestUtil.login());
          expect(newLogin.statusCode).toBe(200);
     });

     it("should reject if token is invalid", async (): Promise<void> => {
          const response: Response = await supertest(app)
               .delete("/api/v1/users/logout")
               .set("Cookie", "login=salah");

          expect(response.statusCode).toBe(401);
          expect(response.headers["set-cookie"]).toBeUndefined();
          expect(response.body.errors).toBe("Missing or invalid token");
     });

});
