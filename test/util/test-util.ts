import { Address, Contact } from '@prisma/client';
import supertest, { Response } from 'supertest';
import { webApplication } from './../../src/app/web';
import { prismaClient } from './../../src/app/database';
import bcrypt from 'bcrypt';

export class TestUtil {

     static async createUser(username : string = "testt") : Promise<void> {
          await TestUtil.deleteUser(username);
          await prismaClient.user.create({
               data: { 
                    username: username, name: username, 
                    password: await bcrypt.hash("Testt", 10) 
               }
          });
     };
     
     static async deleteUser(username : string = "testt") : Promise<void> {
          await prismaClient.address.deleteMany({
               where: { contact: { username: username } }
          });
          await prismaClient.contact.deleteMany({
               where: { username: username }
          });
          await prismaClient.user.deleteMany({
               where: { username: username }
          });
     };

     static async login(username : string = "testt", password : string = "Testt") : Promise<string> {
          const response : Response = await supertest(webApplication)
               .post("/api/v1/users/login")
               .send({ username, password });

          expect(response.statusCode).toBe(200);
          return response.headers["set-cookie"][0];
     }

     static async createContact(username : string = "testt") : Promise<Contact> {
          return prismaClient.contact.create({
               data: { 
                    first_name: "testt", last_name: "testt", email: "test@gmail.com", 
                    phone: "0879765476", username: username 
               }
          });
     }

     static async getContact() : Promise<Contact | null> {
          return prismaClient.contact.findFirst({
               where: { username: "testt" }
          });
     }

     static async deleteContact() : Promise<void> {
          await prismaClient.contact.deleteMany({
               where: { first_name : "testt" }
          });
     }

     static async createAddress(contactId : number) : Promise<void> {
          await prismaClient.address.create({
               data: { 
                    country: "Indonesia", city: "Semarang", province: "Jawa Barat", 
                    street: "Jl. Sindang sana 7777", postal_code: "52156", contact_id: contactId
               }
          });
     }

     static async getAddress(contactId : number) : Promise<Address | null> {
          return prismaClient.address.findFirst({
               where: { contact_id: contactId }
          });
     }

     static async deleteAddress() : Promise<void> {
          await prismaClient.address.deleteMany({
               where: { city: "Semarang"}
          });
     }

}