import { Address } from "@prisma/client";
import { AddressRules, toAddressResponse } from "../../../src/model/address";

describe("AddressRules", (): void => {

     it("should strip ids and relations from the create schema", (): void => {
          const request = AddressRules.create.parse({
               country: "Indonesia", id: 99, contact_id: 2, contact: { connect: { id: 2 } }
          });

          expect(request).toEqual({ country: "Indonesia" });
     });

     it("should strip ids and relations from the update schema", (): void => {
          const request = AddressRules.update.parse({
               country: "Indonesia", street: "Jl. Sindang", id: 99, contact_id: 2
          });

          expect(request).toEqual({ country: "Indonesia", street: "Jl. Sindang" });
     });

     it("should require street on update but not on create", (): void => {
          expect(AddressRules.create.safeParse({ country: "Indonesia" }).success).toBe(true);
          expect(AddressRules.update.safeParse({ country: "Indonesia" }).success).toBe(false);
     });

     it("should reject a missing country", (): void => {
          expect(AddressRules.create.safeParse({ city: "Semarang" }).success).toBe(false);
     });

});

describe("toAddressResponse", (): void => {

     it("should drop null fields and the contact id", (): void => {
          const address: Address = {
               id: 10, country: "Indonesia", city: "Semarang", province: null, street: null, postal_code: null, contact_id: 1
          };

          expect(toAddressResponse(address)).toEqual({ id: 10, country: "Indonesia", city: "Semarang" });
     });

});
