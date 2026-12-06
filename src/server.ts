import express, { Application } from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import { errorMiddleware } from "./middleware/error-middleware";
import { userRouter } from "./router/user-router";
import { contactRouter } from "./router/contact-router";
import { addressRouter } from "./router/address-router";

dotenv.config();
export const app: Application = express();

app.use(express.json());
app.use(cookieParser());
app.use("/api/v1/users", userRouter);
app.use("/api/v1/contacts/:contactId(\\d+)/addresses", addressRouter);
app.use("/api/v1/contacts", contactRouter);
app.use(errorMiddleware);

// Only listen when run directly (node dist/server.js), not when imported by tests
if (require.main === module) {
     app.listen(3000, (): void => {
          console.info("Server running on port 3000");
     });
}
