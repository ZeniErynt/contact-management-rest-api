import { Response } from "express";
import { json } from "../../../src/controller/response";

function mockResponse(): Response {
     const res = { status: jest.fn(), json: jest.fn() };
     res.status.mockReturnValue(res);
     return res as unknown as Response;
}

describe("json", (): void => {

     it("should send success true for 2xx status", (): void => {
          const res: Response = mockResponse();

          json(res, 200, "OK", { id: 1 }, {});

          expect(res.status).toHaveBeenCalledWith(200);
          expect(res.json).toHaveBeenCalledWith({ success: true, message: "OK", data: { id: 1 }, errors: {} });
     });

     it("should send success false for non-2xx status", (): void => {
          const res: Response = mockResponse();

          json(res, 404, "Not found", {}, "Contact not found");

          expect(res.status).toHaveBeenCalledWith(404);
          expect(res.json).toHaveBeenCalledWith({ success: false, message: "Not found", data: {}, errors: "Contact not found" });
     });

});
