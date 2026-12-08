import { NextFunction, Response } from "express";
import { AddressController } from "../../../src/controller/address-controller";
import { AuthRequest } from "../../../src/middleware/auth-middleware";
import { AddressService } from "../../../src/service/address-service";
import { AddressResponse, ErrAddressNotFound } from "../../../src/model/address";

const address: AddressResponse = { id: 10, country: "Indonesia" };

function mockAddressService(): jest.Mocked<AddressService> {
     return {
          createAddress: jest.fn(),
          getAddressById: jest.fn(),
          updateAddress: jest.fn(),
          deleteAddress: jest.fn(),
          listAddresses: jest.fn()
     } as unknown as jest.Mocked<AddressService>;
}

function mockRequest(body: unknown = {}): AuthRequest {
     return { body, params: { contactId: "1", addressId: "10" }, username: "example" } as unknown as AuthRequest;
}

function mockResponse(): Response {
     const res = { status: jest.fn(), json: jest.fn() };
     res.status.mockReturnValue(res);
     return res as unknown as Response;
}

function sentBody(res: Response) {
     return jest.mocked(res.json).mock.calls[0][0];
}

describe("AddressController", (): void => {

     let addressService: jest.Mocked<AddressService>;
     let addressController: AddressController;
     let next: NextFunction;

     beforeEach((): void => {
          addressService = mockAddressService();
          addressController = new AddressController(addressService);
          next = jest.fn();
     });

     it("should create an address under the contact in the path and answer 201", async (): Promise<void> => {
          const res: Response = mockResponse();
          addressService.createAddress.mockResolvedValue(address);

          await addressController.createAddress(mockRequest({ country: "Indonesia" }), res, next);

          expect(addressService.createAddress).toHaveBeenCalledWith("example", 1, { country: "Indonesia" });
          expect(res.status).toHaveBeenCalledWith(201);
          expect(sentBody(res).data).toEqual(address);
     });

     it("should get an address by the ids in the path", async (): Promise<void> => {
          const res: Response = mockResponse();
          addressService.getAddressById.mockResolvedValue(address);

          await addressController.getAddressById(mockRequest(), res, next);

          expect(addressService.getAddressById).toHaveBeenCalledWith("example", 1, 10);
          expect(res.status).toHaveBeenCalledWith(200);
     });

     it("should update an address with the body", async (): Promise<void> => {
          const res: Response = mockResponse();
          addressService.updateAddress.mockResolvedValue({ ...address, city: "Semarang" });

          await addressController.updateAddress(mockRequest({ country: "Indonesia", city: "Semarang" }), res, next);

          expect(addressService.updateAddress).toHaveBeenCalledWith("example", 1, 10, { country: "Indonesia", city: "Semarang" });
          expect(sentBody(res).data.city).toBe("Semarang");
     });

     it("should answer with the deleted address", async (): Promise<void> => {
          const res: Response = mockResponse();
          addressService.deleteAddress.mockResolvedValue(address);

          await addressController.deleteAddress(mockRequest(), res, next);

          expect(addressService.deleteAddress).toHaveBeenCalledWith("example", 1, 10);
          expect(sentBody(res)).toEqual({ success: true, message: "Address deleted", data: address });
     });

     it("should list the addresses of the contact", async (): Promise<void> => {
          const res: Response = mockResponse();
          addressService.listAddresses.mockResolvedValue([address]);

          await addressController.listAddresses(mockRequest(), res, next);

          expect(addressService.listAddresses).toHaveBeenCalledWith("example", 1);
          expect(sentBody(res).data).toEqual([address]);
     });

     it("should forward service errors from every handler", async (): Promise<void> => {
          const error: ErrAddressNotFound = new ErrAddressNotFound("Address not found");
          addressService.createAddress.mockRejectedValue(error);
          addressService.getAddressById.mockRejectedValue(error);
          addressService.updateAddress.mockRejectedValue(error);
          addressService.deleteAddress.mockRejectedValue(error);
          addressService.listAddresses.mockRejectedValue(error);

          await addressController.createAddress(mockRequest(), mockResponse(), next);
          await addressController.getAddressById(mockRequest(), mockResponse(), next);
          await addressController.updateAddress(mockRequest(), mockResponse(), next);
          await addressController.deleteAddress(mockRequest(), mockResponse(), next);
          await addressController.listAddresses(mockRequest(), mockResponse(), next);

          expect(next).toHaveBeenCalledTimes(5);
          expect(next).toHaveBeenCalledWith(error);
     });

});
