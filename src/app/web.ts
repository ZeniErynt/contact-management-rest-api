import express, { Application } from 'express';
import { userRouter } from '../router/user-router';
import { errorMiddleware } from '../middleware/error-middleware';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { privateRouter } from '../router/private-api';

dotenv.config();
export const webApplication: Application = express();

webApplication.use(express.json());
webApplication.use(cookieParser());
webApplication.use("/api/v1/users", userRouter);
webApplication.use(privateRouter);
webApplication.use(errorMiddleware);