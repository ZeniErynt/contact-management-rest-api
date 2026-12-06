import { Router } from "express";
import { UserController } from "../controller/user-controller";
import { authenticationMiddleware } from "../middleware/auth-middleware";

export const userRouter: Router = Router();

// Public
userRouter.post("/register", UserController.register);
userRouter.post("/login", UserController.login);

// Private
userRouter.get("/me", authenticationMiddleware, UserController.getProfile);
userRouter.patch("/update", authenticationMiddleware, UserController.updateProfile);
userRouter.delete("/logout", authenticationMiddleware, UserController.logout);
