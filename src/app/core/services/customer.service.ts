import { computed, Injectable } from '@angular/core';
import { Customer } from '../models';
import { EntityStore } from './entity-store';

export type CustomerInput = Omit<Customer, 'id' | 'createdAt' | 'avatarColor'>;

@Injectable({ providedIn: 'root' })
export class CustomerService extends EntityStore<Customer> {
  readonly activeCount = computed(() => this.items().filter((c) => c.status === 'active').length);
  readonly leadCount = computed(() => this.items().filter((c) => c.status === 'lead').length);

  constructor() {
    super('customers');
  }

  create(input: CustomerInput): Promise<Customer | null> {
    return this.post(input);
  }

  update(id: string, changes: Partial<CustomerInput>): Promise<Customer | null> {
    return this.put(id, changes);
  }

  /** Deletes the customer; the API also deletes their invoices. */
  remove(id: string): Promise<boolean> {
    return this.del(id);
  }
}
