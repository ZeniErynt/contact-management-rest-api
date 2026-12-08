import { Response } from "express";
import { fail, success } from "../../../src/controller/response";

function mockResponse(): Response {
     const res = { status: jest.fn(), json: jest.fn() };
     res.status.mockReturnValue(res);
     return res as unknown as Response;
}

describe("success", (): void => {

     it("should send the data", (): void => {
          const res: Response = mockResponse();

          success(res, 201, "Contact created", { id: 1 });

          expect(res.status).toHaveBeenCalledWith(201);
          expect(res.json).toHaveBeenCalledWith({ success: true, message: "Contact created", data: { id: 1 } });
     });

});

describe("fail", (): void => {

     it("should send the message with an empty data object", (): void => {
          const res: Response = mockResponse();

          fail(res, 404, "Contact not found");

          expect(res.status).toHaveBeenCalledWith(404);
          expect(res.json).toHaveBeenCalledWith({ success: false, message: "Contact not found", data: {} });
     });

});
