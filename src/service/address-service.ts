import { Address, Contact } from "@prisma/client";
import { prismaClient } from "../model/database";
import { ContactNotFoundError } from "../model/contact";
import {
     AddressCreateRequest,
     AddressResponse,
     AddressUpdateRequest,
     toAddressResponse,
     AddressNotFoundError
} from "../model/address";

export class AddressService {

     public static async createAddress(username: string, contactId: number, req: AddressCreateRequest): Promise<AddressResponse> {
          const contact: Contact = await AddressService.findContactOrThrow(username, contactId);

          const address: Address = await prismaClient.address.create({
               data: { ...req, contact_id: contact.id }
          });
          return toAddressResponse(address);
     }

     public static async getAddressById(username: string, contactId: number, addressId: number): Promise<AddressResponse> {
          const contact: Contact = await AddressService.findContactOrThrow(username, contactId);
          const address: Address = await AddressService.findAddressOrThrow(contact.id, addressId);

          return toAddressResponse(address);
     }

     public static async updateAddress(username: string, contactId: number, addressId: number, req: AddressUpdateRequest): Promise<AddressResponse> {
          const contact: Contact = await AddressService.findContactOrThrow(username, contactId);
          const existingAddress: Address = await AddressService.findAddressOrThrow(contact.id, addressId);

          const address: Address = await prismaClient.address.update({
               where: { id: existingAddress.id },
               data: req
          });
          return toAddressResponse(address);
     }

     public static async deleteAddress(username: string, contactId: number, addressId: number): Promise<AddressResponse> {
          const contact: Contact = await AddressService.findContactOrThrow(username, contactId);
          const existingAddress: Address = await AddressService.findAddressOrThrow(contact.id, addressId);

          const address: Address = await prismaClient.address.delete({
               where: { id: existingAddress.id }
          });
          return toAddressResponse(address);
     }

     public static async listAddresses(username: string, contactId: number): Promise<AddressResponse[]> {
          const contact: Contact = await AddressService.findContactOrThrow(username, contactId);

          const addresses: Address[] = await prismaClient.address.findMany({
               where: { contact_id: contact.id }
          });
          return addresses.map(toAddressResponse);
     }

     private static async findContactOrThrow(username: string, contactId: number): Promise<Contact> {
          const contact: Contact | null = await prismaClient.contact.findFirst({
               where: { id: contactId, username: username }
          });
          if (!contact) {
               throw new ContactNotFoundError(404, "Rejected to find a contact", "Contact not found");
          }
          return contact;
     }

     private static async findAddressOrThrow(contactId: number, addressId: number): Promise<Address> {
          const address: Address | null = await prismaClient.address.findFirst({
               where: { id: addressId, contact_id: contactId }
          });
          if (!address) {
               throw new AddressNotFoundError(404, "Rejected to find an address", "Address not found");
          }
          return address;
     }

}
