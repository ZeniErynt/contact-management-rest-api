import { NextFunction, Response } from "express";
import { AddressService } from "../service/address-service";
import { AuthenticatedRequest } from "../middleware/auth-middleware";
import { json } from "../util/http-response";
import { validate } from "../util/validation";
import {
     AddressCreateRequest,
     AddressResponse,
     AddressUpdateRequest,
     AddressRules
} from "../model/address";

export class AddressController {

     public static async createAddress(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: AddressCreateRequest = validate(AddressRules.create, req.body);

               const address: AddressResponse = await AddressService.createAddress(
                    req.user!.username, Number(req.params.contactId), request
               );

               json(res, 200, "Address created successfully", address, {});
          } catch (error) {
               next(error);
          }
     }

     public static async getAddressById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const address: AddressResponse = await AddressService.getAddressById(
                    req.user!.username, Number(req.params.contactId), Number(req.params.addressId)
               );

               json(res, 200, "Address retrieved successfully", address, {});
          } catch (error) {
               next(error);
          }
     }

     public static async updateAddress(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: AddressUpdateRequest = validate(AddressRules.update, req.body);

               const address: AddressResponse = await AddressService.updateAddress(
                    req.user!.username, Number(req.params.contactId), Number(req.params.addressId), request
               );

               json(res, 200, "Address updated successfully", address, {});
          } catch (error) {
               next(error);
          }
     }

     public static async deleteAddress(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               await AddressService.deleteAddress(
                    req.user!.username, Number(req.params.contactId), Number(req.params.addressId)
               );

               json(res, 200, "Address removed successfully", "OK", {});
          } catch (error) {
               next(error);
          }
     }

     public static async listAddresses(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const addresses: AddressResponse[] = await AddressService.listAddresses(
                    req.user!.username, Number(req.params.contactId)
               );

               json(res, 200, "Addresses retrieved successfully", addresses, {});
          } catch (error) {
               next(error);
          }
     }

}
