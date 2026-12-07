import { NextFunction, Response } from "express";
import { AddressService } from "../service/address-service";
import { AuthRequest } from "../middleware/auth-middleware";
import { json } from "./response";
import { validate } from "./request";
import {
     AddressCreateRequest,
     AddressResponse,
     AddressUpdateRequest,
     AddressRules
} from "../model/address";

export class AddressController {

     public constructor(private readonly addressService: AddressService) {}

     public async createAddress(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: AddressCreateRequest = validate(AddressRules.create, req.body);

               const address: AddressResponse = await this.addressService.createAddress(
                    req.username!, Number(req.params.contactId), request
               );

               json(res, 200, "Address created successfully", address, {});
          } catch (err) {
               next(err);
          }
     }

     public async getAddressById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const address: AddressResponse = await this.addressService.getAddressById(
                    req.username!, Number(req.params.contactId), Number(req.params.addressId)
               );

               json(res, 200, "Address retrieved successfully", address, {});
          } catch (err) {
               next(err);
          }
     }

     public async updateAddress(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: AddressUpdateRequest = validate(AddressRules.update, req.body);

               const address: AddressResponse = await this.addressService.updateAddress(
                    req.username!, Number(req.params.contactId), Number(req.params.addressId), request
               );

               json(res, 200, "Address updated successfully", address, {});
          } catch (err) {
               next(err);
          }
     }

     public async deleteAddress(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               await this.addressService.deleteAddress(
                    req.username!, Number(req.params.contactId), Number(req.params.addressId)
               );

               json(res, 200, "Address removed successfully", "OK", {});
          } catch (err) {
               next(err);
          }
     }

     public async listAddresses(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const addresses: AddressResponse[] = await this.addressService.listAddresses(
                    req.username!, Number(req.params.contactId)
               );

               json(res, 200, "Addresses retrieved successfully", addresses, {});
          } catch (err) {
               next(err);
          }
     }

}
