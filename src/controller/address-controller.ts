import { NextFunction, Response } from "express";
import { AddressService } from "../service/address-service";
import { AuthRequest } from "../middleware/auth-middleware";
import { success } from "./response";
import {
     AddressCreateRequest,
     AddressResponse,
     AddressUpdateRequest
} from "../model/address";

export class AddressController {

     public constructor(private readonly addressService: AddressService) {}

     public async createAddress(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: AddressCreateRequest = req.body;

               const address: AddressResponse = await this.addressService.createAddress(
                    req.username!, Number(req.params.contactId), request
               );

               success(res, 201, "Address created", address);
          } catch (err) {
               next(err);
          }
     }

     public async getAddressById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const address: AddressResponse = await this.addressService.getAddressById(
                    req.username!, Number(req.params.contactId), Number(req.params.addressId)
               );

               success(res, 200, "Address retrieved", address);
          } catch (err) {
               next(err);
          }
     }

     public async updateAddress(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: AddressUpdateRequest = req.body;

               const address: AddressResponse = await this.addressService.updateAddress(
                    req.username!, Number(req.params.contactId), Number(req.params.addressId), request
               );

               success(res, 200, "Address updated", address);
          } catch (err) {
               next(err);
          }
     }

     public async deleteAddress(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const address: AddressResponse = await this.addressService.deleteAddress(
                    req.username!, Number(req.params.contactId), Number(req.params.addressId)
               );

               success(res, 200, "Address deleted", address);
          } catch (err) {
               next(err);
          }
     }

     public async listAddresses(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const addresses: AddressResponse[] = await this.addressService.listAddresses(
                    req.username!, Number(req.params.contactId)
               );

               success(res, 200, "Addresses retrieved", addresses);
          } catch (err) {
               next(err);
          }
     }

}
