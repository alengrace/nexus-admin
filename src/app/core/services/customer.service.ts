import { computed, inject, Injectable } from '@angular/core';
import { AVATAR_COLORS, seedCustomers } from '../mock-data';
import { Customer } from '../models';
import { uid, toIsoDate } from '../utils';
import { ActivityService } from './activity.service';
import { EntityStore } from './entity-store';

export type CustomerInput = Omit<Customer, 'id' | 'createdAt' | 'avatarColor'>;

@Injectable({ providedIn: 'root' })
export class CustomerService extends EntityStore<Customer> {
  private readonly activity = inject(ActivityService);

  readonly activeCount = computed(() => this.items().filter((c) => c.status === 'active').length);
  readonly leadCount = computed(() => this.items().filter((c) => c.status === 'lead').length);

  constructor() {
    super('customers', seedCustomers);
  }

  create(input: CustomerInput): Customer {
    const customer = this.insert({
      ...input,
      id: uid(),
      createdAt: toIsoDate(new Date()),
      avatarColor: AVATAR_COLORS[this.items().length % AVATAR_COLORS.length]!,
    });
    this.activity.log('person_add', `Customer “${customer.name}” added`);
    return customer;
  }

  update(id: string, changes: Partial<CustomerInput>): Customer | undefined {
    const updated = this.patch(id, changes);
    if (updated) this.activity.log('edit', `Customer “${updated.name}” updated`);
    return updated;
  }

  remove(id: string): void {
    const c = this.find(id);
    this.delete(id);
    if (c) this.activity.log('person_remove', `Customer “${c.name}” deleted`);
  }
}
