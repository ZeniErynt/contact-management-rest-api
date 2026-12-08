import { Address, Contact } from "@prisma/client";
import { AddressRepository } from "../repository/address-repository";
import { ContactRepository } from "../repository/contact-repository";
import { ErrContactNotFound } from "../model/contact";
import {
     AddressCreateRequest,
     AddressResponse,
     AddressUpdateRequest,
     AddressRules,
     toAddressResponse,
     ErrAddressInvalidRequest,
     ErrAddressNotFound
} from "../model/address";

export class AddressService {

     public constructor(
          private readonly addressRepository: AddressRepository,
          private readonly contactRepository: ContactRepository
     ) {}

     public async createAddress(username: string, contactId: number, req: AddressCreateRequest): Promise<AddressResponse> {
          const result = AddressRules.create.safeParse(req);
          if (!result.success) {
               throw new ErrAddressInvalidRequest("Country, city, province, street, or postal code is invalid");
          }

          await this.checkContactOwner(username, contactId);

          const address: Address = await this.addressRepository.create(contactId, result.data);
          return toAddressResponse(address);
     }

     public async getAddressById(username: string, contactId: number, addressId: number): Promise<AddressResponse> {
          await this.checkContactOwner(username, contactId);

          const address: Address = await this.findAddressOrThrow(contactId, addressId);
          return toAddressResponse(address);
     }

     public async updateAddress(username: string, contactId: number, addressId: number, req: AddressUpdateRequest): Promise<AddressResponse> {
          const result = AddressRules.update.safeParse(req);
          if (!result.success) {
               throw new ErrAddressInvalidRequest("Country, city, province, street, or postal code is invalid");
          }

          await this.checkContactOwner(username, contactId);
          await this.findAddressOrThrow(contactId, addressId);

          const address: Address = await this.addressRepository.update(contactId, addressId, result.data);
          return toAddressResponse(address);
     }

     public async deleteAddress(username: string, contactId: number, addressId: number): Promise<AddressResponse> {
          await this.checkContactOwner(username, contactId);
          await this.findAddressOrThrow(contactId, addressId);

          const address: Address = await this.addressRepository.delete(contactId, addressId);
          return toAddressResponse(address);
     }

     public async listAddresses(username: string, contactId: number): Promise<AddressResponse[]> {
          await this.checkContactOwner(username, contactId);

          const addresses: Address[] = await this.addressRepository.findAllByContact(contactId);
          return addresses.map(toAddressResponse);
     }

     // Every address endpoint goes through the contact, so only its owner can reach the addresses
     private async checkContactOwner(username: string, contactId: number): Promise<void> {
          const contact: Contact | null = await this.contactRepository.findByOwnerAndId(username, contactId);
          if (!contact) {
               throw new ErrContactNotFound("Contact not found");
          }
     }

     private async findAddressOrThrow(contactId: number, addressId: number): Promise<Address> {
          const address: Address | null = await this.addressRepository.findByContactAndId(contactId, addressId);
          if (!address) {
               throw new ErrAddressNotFound("Address not found");
          }
          return address;
     }

}
