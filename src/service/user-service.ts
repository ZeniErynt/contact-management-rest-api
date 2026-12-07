import { User } from "@prisma/client";
import bcrypt from "bcrypt";
import { UserRepository } from "../repository/user-repository";
import {
     UserLoginRequest,
     UserRegisterRequest,
     UserResponse,
     UserUpdateRequest,
     toUserResponse,
     ErrUserAlreadyExists,
     ErrUserInvalidCredentials,
     ErrUserNotFound,
     ErrUserWrongPassword
} from "../model/user";

export class UserService {

     public constructor(private readonly userRepository: UserRepository) {}

     public async register(req: UserRegisterRequest): Promise<UserResponse> {
          const existingUserCount: number = await this.userRepository.countByUsername(req.username);
          if (existingUserCount != 0) {
               throw new ErrUserAlreadyExists("Rejected to register a user", "User already exists");
          }

          const user: User = await this.userRepository.create({
               ...req, password: await bcrypt.hash(req.password, 10)
          });
          return toUserResponse(user);
     }

     public async login(req: UserLoginRequest): Promise<UserResponse> {
          const user: User | null = await this.userRepository.findByUsername(req.username);
          if (!user) {
               throw new ErrUserInvalidCredentials("Rejected to login a user", "Username or password is wrong");
          }

          const isPasswordValid: boolean = await bcrypt.compare(
               req.password, user.password,
          );
          if (!isPasswordValid) {
               throw new ErrUserInvalidCredentials("Rejected to login a user", "Username or password is wrong");
          }

          return toUserResponse(user);
     }

     public async getProfile(username: string): Promise<UserResponse> {
          const user: User | null = await this.userRepository.findByUsername(username);
          if (!user) {
               throw new ErrUserNotFound("Rejected to get a user", "User not found");
          }

          return toUserResponse(user);
     }

     public async updateProfile(username: string, req: UserUpdateRequest): Promise<UserResponse> {
          const user: User | null = await this.userRepository.findByUsername(username);
          if (!user) {
               throw new ErrUserNotFound("Rejected to update a user", "User not found");
          }

          if (req.password) {
               const isOldPasswordValid: boolean = await bcrypt.compare(req.old_password ?? "", user.password);
               if (!isOldPasswordValid) {
                    throw new ErrUserWrongPassword("Rejected to update a user", "Old password is wrong");
               }
          }

          const updatedUser: User = await this.userRepository.update(username, {
               name: req.name,
               password: req.password ? await bcrypt.hash(req.password, 10) : undefined
          });
          return toUserResponse(updatedUser);
     }

}
