import { Router } from "express";
import { authMiddleware } from "../middleware/auth-middleware";
import { AddressController } from "../controller/address-controller";

export const privateRouter : Router = Router();

privateRouter.use(authMiddleware);

// Addresses API
privateRouter.post("/api/v1/contacts/:contactId(\\d+)/addresses", AddressController.createAddress);
privateRouter.get("/api/v1/contacts/:contactId(\\d+)/addresses/:addressId(\\d+)", AddressController.getAddress);
privateRouter.put("/api/v1/contacts/:contactId(\\d+)/addresses/:addressId(\\d+)", AddressController.updateAddress);
privateRouter.delete("/api/v1/contacts/:contactId(\\d+)/addresses/:addressId(\\d+)", AddressController.removeAddress);
privateRouter.get("/api/v1/contacts/:contactId(\\d+)/addresses", AddressController.getAddressesByContact);