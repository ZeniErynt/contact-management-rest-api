import { User } from "@prisma/client";
import { prismaClient } from "../model/database";
import bcrypt from "bcrypt";
import {
     UserLoginRequest,
     UserRegisterRequest,
     UserResponse,
     UserUpdateRequest,
     toUserResponse,
     UserAlreadyExistsError,
     UserInvalidCredentialsError
} from "../model/user";

export class UserService {

     public static async register(req: UserRegisterRequest): Promise<UserResponse> {
          const existingUserCount: number = await prismaClient.user.count({
               where: { username: req.username }
          });
          if (existingUserCount != 0) {
               throw new UserAlreadyExistsError(401, "Rejected to register a user", "User already exists");
          }

          const user: User = await prismaClient.user.create({
               data: { ...req, password: await bcrypt.hash(req.password, 10) }
          });
          return toUserResponse(user);
     }

     public static async login(req: UserLoginRequest): Promise<UserResponse> {
          const user: User | null = await prismaClient.user.findUnique({
               where: { username: req.username }
          });
          if (!user) {
               throw new UserInvalidCredentialsError(401, "Rejected to login a user", "Username or password is wrong");
          }

          const isPasswordValid: boolean = await bcrypt.compare(
               req.password, user.password,
          );
          if (!isPasswordValid) {
               throw new UserInvalidCredentialsError(401, "Rejected to login a user", "Username or password is wrong");
          }

          return toUserResponse(user);
     }

     public static async getProfile(user: User): Promise<UserResponse> {
          return toUserResponse(user);
     }

     public static async updateProfile(username: string, req: UserUpdateRequest): Promise<UserResponse> {
          const user: User = await prismaClient.user.update({
               where: { username: username },
               data: {
                    ...req,
                    password: req.password ? await bcrypt.hash(req.password, 10) : undefined
               }
          });
          return toUserResponse(user);
     }

}
