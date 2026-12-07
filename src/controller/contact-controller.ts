import { NextFunction, Response } from "express";
import { ContactService } from "../service/contact-service";
import { AuthRequest } from "../middleware/auth-middleware";
import { json } from "./response";
import { validate } from "./request";
import {
     ContactCreateRequest,
     ContactResponse,
     ContactSearchRequest,
     ContactUpdateRequest,
     Paginated,
     ContactRules
} from "../model/contact";

export class ContactController {

     public constructor(private readonly contactService: ContactService) {}

     public async createContact(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: ContactCreateRequest = validate(ContactRules.create, req.body);

               const contact: ContactResponse = await this.contactService.createContact(req.username!, request);

               json(res, 200, "Contact created successfully", contact, {});
          } catch (err) {
               next(err);
          }
     }

     public async getContactById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const contact: ContactResponse =
                    await this.contactService.getContactById(req.username!, Number(req.params.contactId));

               json(res, 200, "Contact retrieved successfully", contact, {});
          } catch (err) {
               next(err);
          }
     }

     public async updateContact(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: ContactUpdateRequest = validate(ContactRules.update, req.body);

               const contact: ContactResponse =
                    await this.contactService.updateContact(req.username!, Number(req.params.contactId), request);

               json(res, 200, "Contact updated successfully", contact, {});
          } catch (err) {
               next(err);
          }
     }

     public async deleteContact(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               await this.contactService.deleteContact(req.username!, Number(req.params.contactId));

               json(res, 200, "Contact removed successfully", {}, {});
          } catch (err) {
               next(err);
          }
     }

     public async searchContacts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: ContactSearchRequest = validate(ContactRules.search, req.query);

               const contacts: Paginated<ContactResponse> = await this.contactService.searchContacts(req.username!, request);

               json(res, 200, "Contacts retrieved successfully", contacts, {});
          } catch (err) {
               next(err);
          }
     }

}
