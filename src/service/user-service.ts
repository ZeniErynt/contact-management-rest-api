import { User } from "@prisma/client";
import bcrypt from "bcrypt";
import { UserRepository } from "../repository/user-repository";
import {
     UserLoginRequest,
     UserRegisterRequest,
     UserResponse,
     UserUpdateRequest,
     UserRules,
     toUserResponse,
     ErrUserAlreadyExists,
     ErrUserInvalidRequest,
     ErrUserInvalidCredentials,
     ErrUserIncorrectPassword,
     ErrUserNotFound
} from "../model/user";

export class UserService {

     public constructor(private readonly userRepository: UserRepository) {}

     public async register(req: UserRegisterRequest): Promise<UserResponse> {
          const result = UserRules.register.safeParse(req);
          if (!result.success) {
               throw new ErrUserInvalidRequest("Username, name, or password is invalid");
          }

          const user: User | null = await this.userRepository.create({
               ...result.data, password: await bcrypt.hash(result.data.password, 10)
          });
          if (!user) {
               throw new ErrUserAlreadyExists("Username is already taken");
          }

          return toUserResponse(user);
     }

     public async login(req: UserLoginRequest): Promise<UserResponse> {
          const result = UserRules.login.safeParse(req);
          if (!result.success) {
               throw new ErrUserInvalidRequest("Username or password is invalid");
          }

          const user: User | null = await this.userRepository.findByUsername(result.data.username);
          if (!user) {
               throw new ErrUserInvalidCredentials("Username or password is wrong");
          }

          const isPasswordValid: boolean = await bcrypt.compare(result.data.password, user.password);
          if (!isPasswordValid) {
               throw new ErrUserInvalidCredentials("Username or password is wrong");
          }

          return toUserResponse(user);
     }

     public async getProfile(username: string): Promise<UserResponse> {
          const user: User | null = await this.userRepository.findByUsername(username);
          if (!user) {
               throw new ErrUserNotFound("User not found");
          }

          return toUserResponse(user);
     }

     public async updateProfile(username: string, req: UserUpdateRequest): Promise<UserResponse> {
          const result = UserRules.update.safeParse(req);
          if (!result.success) {
               throw new ErrUserInvalidRequest("Name, password, or old password is invalid");
          }

          const user: User | null = await this.userRepository.findByUsername(username);
          if (!user) {
               throw new ErrUserNotFound("User not found");
          }

          if (result.data.password) {
               const isOldPasswordValid: boolean = await bcrypt.compare(result.data.old_password!, user.password);
               if (!isOldPasswordValid) {
                    throw new ErrUserIncorrectPassword("Old password is incorrect");
               }
          }

          const updatedUser: User = await this.userRepository.update(username, {
               name: result.data.name,
               password: result.data.password ? await bcrypt.hash(result.data.password, 10) : undefined
          });
          return toUserResponse(updatedUser);
     }

}
