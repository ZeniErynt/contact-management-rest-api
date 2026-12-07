import { Contact } from "@prisma/client";
import { ContactRules, toContactResponse } from "../../../src/model/contact";

describe("ContactRules", (): void => {

     it("should strip fields that are not in the create schema", (): void => {
          const request = ContactRules.create.parse({
               first_name: "testt", username: "other", addresses: { connect: { id: 1 } }
          });

          expect(request).toEqual({ first_name: "testt" });
     });

     it("should strip id and relations from the update schema", (): void => {
          const request = ContactRules.update.parse({
               id: 99, first_name: "testt", username: "other", addresses: { connect: { id: 1 } }
          });

          expect(request).toEqual({ first_name: "testt" });
     });

     it("should accept short names and any valid email domain", (): void => {
          expect(ContactRules.create.safeParse({ first_name: "Budi", last_name: "Lee", email: "budi@ui.ac.id" }).success).toBe(true);
          expect(ContactRules.create.safeParse({ first_name: "Budi", email: "bukan-email" }).success).toBe(false);
     });

     it("should reject an update without first_name", (): void => {
          expect(ContactRules.update.safeParse({ email: "test@gmail.com" }).success).toBe(false);
     });

     it("should default page and size when they are missing", (): void => {
          expect(ContactRules.search.parse({})).toEqual({ page: 1, size: 10 });
     });

     it("should coerce page and size from query strings", (): void => {
          expect(ContactRules.search.parse({ name: "te", page: "2", size: "10" }))
               .toEqual({ name: "te", page: 2, size: 10 });
     });

     it("should reject size above 100 and non numeric page", (): void => {
          expect(ContactRules.search.safeParse({ size: "101" }).success).toBe(false);
          expect(ContactRules.search.safeParse({ page: "abc" }).success).toBe(false);
     });

});

describe("toContactResponse", (): void => {

     it("should drop null fields and the owner", (): void => {
          const contact: Contact = {
               id: 1, first_name: "testt", last_name: null, email: "test@gmail.com", phone: null, username: "testt"
          };

          expect(toContactResponse(contact)).toEqual({ id: 1, first_name: "testt", email: "test@gmail.com" });
     });

});
