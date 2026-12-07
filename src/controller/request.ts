import { ZodType, ZodTypeDef } from "zod";

export function validate <T> (schema: ZodType<T, ZodTypeDef, unknown>, data: unknown): T {
     return schema.parse(data);
}