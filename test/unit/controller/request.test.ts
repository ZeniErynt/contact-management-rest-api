import { z, ZodError } from "zod";
import { validate } from "../../../src/controller/request";

describe("validate", (): void => {

     const schema = z.object({
          name: z.string().min(3),
          age: z.number().optional()
     });

     it("should return the parsed data when input is valid", (): void => {
          expect(validate(schema, { name: "zeni", age: 20 })).toEqual({ name: "zeni", age: 20 });
     });

     it("should strip fields that are not defined in the schema", (): void => {
          expect(validate(schema, { name: "zeni", password: "secret", id: 99 })).toEqual({ name: "zeni" });
     });

     it("should throw ZodError when input is invalid", (): void => {
          expect(() => validate(schema, { name: "ze" })).toThrow(ZodError);
     });

});
