import { NextFunction, Response } from "express";
import { ContactController } from "../../../src/controller/contact-controller";
import { AuthRequest } from "../../../src/middleware/auth-middleware";
import { ContactService } from "../../../src/service/contact-service";
import { ContactResponse, ErrContactNotFound } from "../../../src/model/contact";

const contact: ContactResponse = { id: 1, first_name: "John" };

function mockContactService(): jest.Mocked<ContactService> {
     return {
          createContact: jest.fn(),
          getContactById: jest.fn(),
          updateContact: jest.fn(),
          deleteContact: jest.fn(),
          searchContacts: jest.fn()
     } as unknown as jest.Mocked<ContactService>;
}

function mockRequest(parts: Partial<AuthRequest> = {}): AuthRequest {
     return { body: {}, params: {}, query: {}, username: "example", ...parts } as AuthRequest;
}

function mockResponse(): Response {
     const res = { status: jest.fn(), json: jest.fn() };
     res.status.mockReturnValue(res);
     return res as unknown as Response;
}

function sentBody(res: Response) {
     return jest.mocked(res.json).mock.calls[0][0];
}

describe("ContactController", (): void => {

     let contactService: jest.Mocked<ContactService>;
     let contactController: ContactController;
     let next: NextFunction;

     beforeEach((): void => {
          contactService = mockContactService();
          contactController = new ContactController(contactService);
          next = jest.fn();
     });

     it("should create a contact for the authenticated user and answer 201", async (): Promise<void> => {
          const res: Response = mockResponse();
          contactService.createContact.mockResolvedValue(contact);

          await contactController.createContact(mockRequest({ body: { first_name: "John" } }), res, next);

          expect(contactService.createContact).toHaveBeenCalledWith("example", { first_name: "John" });
          expect(res.status).toHaveBeenCalledWith(201);
          expect(sentBody(res).data).toEqual(contact);
     });

     it("should get a contact by the id in the path", async (): Promise<void> => {
          const res: Response = mockResponse();
          contactService.getContactById.mockResolvedValue(contact);

          await contactController.getContactById(mockRequest({ params: { contactId: "1" } }), res, next);

          expect(contactService.getContactById).toHaveBeenCalledWith("example", 1);
          expect(res.status).toHaveBeenCalledWith(200);
     });

     it("should update a contact with the body", async (): Promise<void> => {
          const res: Response = mockResponse();
          contactService.updateContact.mockResolvedValue({ ...contact, first_name: "Jane" });

          await contactController.updateContact(mockRequest({ params: { contactId: "1" }, body: { first_name: "Jane" } }), res, next);

          expect(contactService.updateContact).toHaveBeenCalledWith("example", 1, { first_name: "Jane" });
          expect(sentBody(res).data.first_name).toBe("Jane");
     });

     it("should answer with the deleted contact", async (): Promise<void> => {
          const res: Response = mockResponse();
          contactService.deleteContact.mockResolvedValue(contact);

          await contactController.deleteContact(mockRequest({ params: { contactId: "1" } }), res, next);

          expect(contactService.deleteContact).toHaveBeenCalledWith("example", 1);
          expect(sentBody(res)).toEqual({ success: true, message: "Contact deleted", data: contact });
     });

     it("should pass the query string to the search", async (): Promise<void> => {
          const res: Response = mockResponse();
          const page = { data: [contact], paging: { size: 10, total_page: 1, current_page: 1 } };
          contactService.searchContacts.mockResolvedValue(page);

          await contactController.searchContacts(mockRequest({ query: { name: "jo" } }), res, next);

          expect(contactService.searchContacts).toHaveBeenCalledWith("example", { name: "jo" });
          expect(sentBody(res).data).toEqual(page);
     });

     it("should forward service errors from every handler", async (): Promise<void> => {
          const error: ErrContactNotFound = new ErrContactNotFound("Contact not found");
          contactService.createContact.mockRejectedValue(error);
          contactService.getContactById.mockRejectedValue(error);
          contactService.updateContact.mockRejectedValue(error);
          contactService.deleteContact.mockRejectedValue(error);
          contactService.searchContacts.mockRejectedValue(error);

          await contactController.createContact(mockRequest(), mockResponse(), next);
          await contactController.getContactById(mockRequest(), mockResponse(), next);
          await contactController.updateContact(mockRequest(), mockResponse(), next);
          await contactController.deleteContact(mockRequest(), mockResponse(), next);
          await contactController.searchContacts(mockRequest(), mockResponse(), next);

          expect(next).toHaveBeenCalledTimes(5);
          expect(next).toHaveBeenCalledWith(error);
     });

});
