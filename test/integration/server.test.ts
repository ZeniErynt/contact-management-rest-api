import supertest, { Response } from "supertest";
import { app } from "../../src/server";

describe("unknown routes", (): void => {

     it("should return 404 in the usual json format", async (): Promise<void> => {
          const response: Response = await supertest(app).get("/api/v1/nope");

          expect(response.statusCode).toBe(404);
          expect(response.headers["content-type"]).toMatch(/application\/json/);
          expect(response.body).toEqual({
               success: false, message: "Route not found", errors: "Cannot GET /api/v1/nope", data: {}
          });
     });

     it("should not reveal the framework in the response headers", async (): Promise<void> => {
          const response: Response = await supertest(app).get("/api/v1/nope");

          expect(response.headers["x-powered-by"]).toBeUndefined();
     });

});
