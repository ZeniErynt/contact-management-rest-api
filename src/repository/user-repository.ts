import { Prisma, PrismaClient, User } from "@prisma/client";

export class UserRepository {

     public constructor(private readonly prismaClient: PrismaClient) {}

     public countByUsername(username: string): Promise<number> {
          return this.prismaClient.user.count({ where: { username } });
     }

     public findByUsername(username: string): Promise<User | null> {
          return this.prismaClient.user.findUnique({ where: { username } });
     }

     public create(data: Prisma.UserCreateInput): Promise<User> {
          return this.prismaClient.user.create({ data });
     }

     public update(username: string, data: Prisma.UserUpdateInput): Promise<User> {
          return this.prismaClient.user.update({ where: { username }, data });
     }

}
