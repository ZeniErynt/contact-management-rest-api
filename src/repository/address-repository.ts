import { Address, PrismaClient } from "@prisma/client";
import { AddressCreateRequest, AddressUpdateRequest } from "../model/address";

export class AddressRepository {

     public constructor(private readonly prismaClient: PrismaClient) {}

     public create(contactId: number, data: AddressCreateRequest): Promise<Address> {
          return this.prismaClient.address.create({ data: { ...data, contact_id: contactId } });
     }

     public findByContactAndId(contactId: number, addressId: number): Promise<Address | null> {
          return this.prismaClient.address.findFirst({ where: { id: addressId, contact_id: contactId } });
     }

     public findAllByContact(contactId: number): Promise<Address[]> {
          return this.prismaClient.address.findMany({ where: { contact_id: contactId } });
     }

     public update(contactId: number, addressId: number, data: AddressUpdateRequest): Promise<Address> {
          return this.prismaClient.address.update({ where: { id: addressId, contact_id: contactId }, data });
     }

     public delete(contactId: number, addressId: number): Promise<Address> {
          return this.prismaClient.address.delete({ where: { id: addressId, contact_id: contactId } });
     }

}
