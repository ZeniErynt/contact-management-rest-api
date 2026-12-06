import express, { Application } from 'express';
import { userRouter } from '../router/user-router';
import { contactRouter } from '../router/contact-router';
import { addressRouter } from '../router/address-router';
import { errorMiddleware } from '../middleware/error-middleware';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

dotenv.config();
export const webApplication: Application = express();

webApplication.use(express.json());
webApplication.use(cookieParser());
webApplication.use("/api/v1/users", userRouter);
webApplication.use("/api/v1/contacts/:contactId(\\d+)/addresses", addressRouter);
webApplication.use("/api/v1/contacts", contactRouter);
webApplication.use(errorMiddleware);