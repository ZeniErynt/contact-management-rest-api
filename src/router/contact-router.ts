import { Router } from "express";
import { ContactController } from "../controller/contact-controller";
import { authenticationMiddleware } from "../middleware/auth-middleware";

export const contactRouter: Router = Router();

// Private
contactRouter.use(authenticationMiddleware);

contactRouter.post("/", ContactController.createContact);
contactRouter.get("/search", ContactController.searchContacts);
contactRouter.get("/:contactId(\\d+)", ContactController.getContactById);
contactRouter.put("/:contactId(\\d+)", ContactController.updateContact);
contactRouter.delete("/:contactId(\\d+)", ContactController.deleteContact);
