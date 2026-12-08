import { NextFunction, Response } from "express";
import { ContactService } from "../service/contact-service";
import { AuthRequest } from "../middleware/auth-middleware";
import { success } from "./response";
import {
     ContactCreateRequest,
     ContactResponse,
     ContactSearchRequest,
     ContactUpdateRequest,
     Paginated
} from "../model/contact";

export class ContactController {

     public constructor(private readonly contactService: ContactService) {}

     public async createContact(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: ContactCreateRequest = req.body;

               const contact: ContactResponse = await this.contactService.createContact(req.username!, request);

               success(res, 201, "Contact created", contact);
          } catch (err) {
               next(err);
          }
     }

     public async getContactById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const contact: ContactResponse = await this.contactService.getContactById(req.username!, Number(req.params.contactId));

               success(res, 200, "Contact retrieved", contact);
          } catch (err) {
               next(err);
          }
     }

     public async updateContact(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: ContactUpdateRequest = req.body;

               const contact: ContactResponse = await this.contactService.updateContact(req.username!, Number(req.params.contactId), request);

               success(res, 200, "Contact updated", contact);
          } catch (err) {
               next(err);
          }
     }

     public async deleteContact(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const contact: ContactResponse = await this.contactService.deleteContact(req.username!, Number(req.params.contactId));

               success(res, 200, "Contact deleted", contact);
          } catch (err) {
               next(err);
          }
     }

     public async searchContacts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
          try {
               const request: ContactSearchRequest = req.query as unknown as ContactSearchRequest;

               const contacts: Paginated<ContactResponse> = await this.contactService.searchContacts(req.username!, request);

               success(res, 200, "Contacts retrieved", contacts);
          } catch (err) {
               next(err);
          }
     }

}
