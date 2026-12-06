import { Router } from "express";
import { AddressController } from "../controller/address-controller";
import { authenticationMiddleware } from "../middleware/auth-middleware";

// mergeParams exposes :contactId from the mount path in server.ts
export const addressRouter: Router = Router({ mergeParams: true });

// Private
addressRouter.use(authenticationMiddleware);

addressRouter.post("/", AddressController.createAddress);
addressRouter.get("/", AddressController.listAddresses);
addressRouter.get("/:addressId(\\d+)", AddressController.getAddressById);
addressRouter.put("/:addressId(\\d+)", AddressController.updateAddress);
addressRouter.delete("/:addressId(\\d+)", AddressController.deleteAddress);
