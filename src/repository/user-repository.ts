import { Prisma, PrismaClient, User } from "@prisma/client";

// True when a write hit a unique constraint, like a username that is already taken
function isUniqueViolation(err: unknown): boolean {
     return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

export class UserRepository {

     public constructor(private readonly prismaClient: PrismaClient) {}

     public findByUsername(username: string): Promise<User | null> {
          return this.prismaClient.user.findUnique({ where: { username } });
     }

     // Returns null when the username is already taken
     public async create(data: Prisma.UserCreateInput): Promise<User | null> {
          try {
               return await this.prismaClient.user.create({ data });
          } catch (err) {
               if (isUniqueViolation(err)) {
                    return null;
               }
               throw err;
          }
     }

     public update(username: string, data: { name?: string; password?: string }): Promise<User> {
          return this.prismaClient.user.update({ where: { username }, data });
     }

}
