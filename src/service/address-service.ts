import { Address, Contact } from "@prisma/client";
import { AddressRepository } from "../repository/address-repository";
import { ContactRepository } from "../repository/contact-repository";
import { ErrContactNotFound } from "../model/contact";
import {
     AddressCreateRequest,
     AddressResponse,
     AddressUpdateRequest,
     toAddressResponse,
     ErrAddressNotFound
} from "../model/address";

export class AddressService {

     public constructor(
          private readonly addressRepository: AddressRepository,
          private readonly contactRepository: ContactRepository
     ) {}

     public async createAddress(username: string, contactId: number, req: AddressCreateRequest): Promise<AddressResponse> {
          const contact: Contact = await this.findContactOrThrow(username, contactId);

          const address: Address = await this.addressRepository.create(contact.id, req);

          return toAddressResponse(address);
     }

     public async getAddressById(username: string, contactId: number, addressId: number): Promise<AddressResponse> {
          const contact: Contact = await this.findContactOrThrow(username, contactId);
          const address: Address = await this.findAddressOrThrow(contact.id, addressId);

          return toAddressResponse(address);
     }

     public async updateAddress(username: string, contactId: number, addressId: number, req: AddressUpdateRequest): Promise<AddressResponse> {
          const contact: Contact = await this.findContactOrThrow(username, contactId);
          const existingAddress: Address = await this.findAddressOrThrow(contact.id, addressId);

          const address: Address = await this.addressRepository.update(existingAddress.id, contact.id, req);

          return toAddressResponse(address);
     }

     public async deleteAddress(username: string, contactId: number, addressId: number): Promise<AddressResponse> {
          const contact: Contact = await this.findContactOrThrow(username, contactId);
          const existingAddress: Address = await this.findAddressOrThrow(contact.id, addressId);

          const address: Address = await this.addressRepository.delete(existingAddress.id, contact.id);

          return toAddressResponse(address);
     }

     public async listAddresses(username: string, contactId: number): Promise<AddressResponse[]> {
          const contact: Contact = await this.findContactOrThrow(username, contactId);

          const addresses: Address[] = await this.addressRepository.findAllByContact(contact.id);

          return addresses.map(toAddressResponse);
     }

     private async findContactOrThrow(username: string, contactId: number): Promise<Contact> {
          const contact: Contact | null = await this.contactRepository.findByIdAndOwner(contactId, username);
          if (!contact) {
               throw new ErrContactNotFound("Rejected to find a contact", "Contact not found");
          }
          return contact;
     }

     private async findAddressOrThrow(contactId: number, addressId: number): Promise<Address> {
          const address: Address | null = await this.addressRepository.findByIdAndContact(addressId, contactId);
          if (!address) {
               throw new ErrAddressNotFound("Rejected to find an address", "Address not found");
          }
          return address;
     }

}
