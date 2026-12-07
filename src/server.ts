import express, { Application, Router } from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import { PrismaClient } from "@prisma/client";
import { UserRepository } from "./repository/user-repository";
import { ContactRepository } from "./repository/contact-repository";
import { AddressRepository } from "./repository/address-repository";
import { UserService } from "./service/user-service";
import { ContactService } from "./service/contact-service";
import { AddressService } from "./service/address-service";
import { UserController } from "./controller/user-controller";
import { ContactController } from "./controller/contact-controller";
import { AddressController } from "./controller/address-controller";
import { authMiddleware } from "./middleware/auth-middleware";
import { errorMiddleware } from "./middleware/error-middleware";

dotenv.config();

export const prismaClient: PrismaClient = new PrismaClient({
     errorFormat: "pretty", log: [ "info", "query", "error", "warn" ]
});

export const app: Application = express();
app.use(express.json());
app.use(cookieParser());

const userRepository: UserRepository = new UserRepository(prismaClient);
const userService: UserService = new UserService(userRepository);
const userController: UserController = new UserController(userService);

const userRouter: Router = Router();
app.use("/api/v1/users", userRouter);
userRouter.post("/register", userController.register.bind(userController));
userRouter.post("/login", userController.login.bind(userController));
userRouter.get("/me", authMiddleware, userController.getProfile.bind(userController));
userRouter.patch("/update", authMiddleware, userController.updateProfile.bind(userController));
userRouter.delete("/logout", authMiddleware, userController.logout.bind(userController));

const contactRepository: ContactRepository = new ContactRepository(prismaClient);
const contactService: ContactService = new ContactService(contactRepository);
const contactController: ContactController = new ContactController(contactService);

const contactRouter: Router = Router();
app.use("/api/v1/contacts", contactRouter);
contactRouter.use(authMiddleware);
contactRouter.post("/", contactController.createContact.bind(contactController));
contactRouter.get("/search", contactController.searchContacts.bind(contactController));
contactRouter.get("/:contactId(\\d+)", contactController.getContactById.bind(contactController));
contactRouter.put("/:contactId(\\d+)", contactController.updateContact.bind(contactController));
contactRouter.delete("/:contactId(\\d+)", contactController.deleteContact.bind(contactController));

const addressRepository: AddressRepository = new AddressRepository(prismaClient);
const addressService: AddressService = new AddressService(addressRepository, contactRepository);
const addressController: AddressController = new AddressController(addressService);

// Mounted before the contact router; mergeParams exposes :contactId from the mount path
const addressRouter: Router = Router({ mergeParams: true });
app.use("/api/v1/contacts/:contactId(\\d+)/addresses", addressRouter);
addressRouter.use(authMiddleware);
addressRouter.post("/", addressController.createAddress.bind(addressController));
addressRouter.get("/", addressController.listAddresses.bind(addressController));
addressRouter.get("/:addressId(\\d+)", addressController.getAddressById.bind(addressController));
addressRouter.put("/:addressId(\\d+)", addressController.updateAddress.bind(addressController));
addressRouter.delete("/:addressId(\\d+)", addressController.deleteAddress.bind(addressController));

app.use(errorMiddleware);

// Only listen when run directly (node dist/server.js), not when imported by tests
if (require.main === module) {
     app.listen(3000, (): void => {
          console.info("Server running on port 3000");
     });
}
