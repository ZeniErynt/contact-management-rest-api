import { Router } from "express";
import { UserController } from "../controller/user-controller";
import { authMiddleware } from "../middleware/auth-middleware";

export const userRouter: Router = Router();

// Public
userRouter.post("/register", UserController.register);
userRouter.post("/login", UserController.login);

// Private
userRouter.get("/me", authMiddleware, UserController.getProfile);
userRouter.patch("/update", authMiddleware, UserController.updateProfile);
userRouter.delete("/logout", authMiddleware, UserController.logout);
