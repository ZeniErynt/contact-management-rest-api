import { NextFunction, Response } from "express";
import { ContactService } from "../service/contact-service";
import { AuthenticatedRequest } from "../middleware/auth-middleware";
import { json } from "../util/http-response";
import { validate } from "../util/validation";
import {
     ContactCreateRequest,
     ContactResponse,
     ContactSearchRequest,
     ContactUpdateRequest,
     Paginated,
     ContactRules
} from "../model/contact";

export class ContactController {

     public static async createContact(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: ContactCreateRequest = validate(ContactRules.create, req.body);

               const contact: ContactResponse = await ContactService.createContact(req.user!.username, request);

               json(res, 200, "Contact created successfully", contact, {});
          } catch (error) {
               next(error);
          }
     }

     public static async getContactById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const contact: ContactResponse =
                    await ContactService.getContactById(req.user!.username, Number(req.params.contactId));

               json(res, 200, "Contact retrieved successfully", contact, {});
          } catch (error) {
               next(error);
          }
     }

     public static async updateContact(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: ContactUpdateRequest = validate(ContactRules.update, req.body);

               const contact: ContactResponse =
                    await ContactService.updateContact(req.user!.username, Number(req.params.contactId), request);

               json(res, 200, "Contact updated successfully", contact, {});
          } catch (error) {
               next(error);
          }
     }

     public static async deleteContact(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               await ContactService.deleteContact(req.user!.username, Number(req.params.contactId));

               json(res, 200, "Contact removed successfully", {}, {});
          } catch (error) {
               next(error);
          }
     }

     public static async searchContacts(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: ContactSearchRequest = validate(ContactRules.search, req.query);

               const contacts: Paginated<ContactResponse> = await ContactService.searchContacts(req.user!.username, request);

               json(res, 200, "Contacts retrieved successfully", contacts, {});
          } catch (error) {
               next(error);
          }
     }

}
