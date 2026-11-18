import { computed, Injectable } from '@angular/core';
import { Invoice, InvoiceStatus } from '../models';
import { invoiceTotal } from '../utils';
import { EntityStore } from './entity-store';

export type InvoiceInput = Omit<Invoice, 'id' | 'number'>;

@Injectable({ providedIn: 'root' })
export class InvoiceService extends EntityStore<Invoice> {
  readonly totals = computed(() => {
    const sum = (s: InvoiceStatus[]) =>
      this.items()
        .filter((i) => s.includes(i.status))
        .reduce((acc, i) => acc + invoiceTotal(i), 0);
    return {
      paid: sum(['paid']),
      outstanding: sum(['sent', 'overdue']),
      overdue: sum(['overdue']),
      draft: sum(['draft']),
    };
  });

  readonly countsByStatus = computed(() => {
    const counts: Record<InvoiceStatus, number> = { draft: 0, sent: 0, paid: 0, overdue: 0 };
    for (const i of this.items()) counts[i.status]++;
    return counts;
  });

  /** Paid revenue grouped by month for the last 12 months. */
  readonly monthlyRevenue = computed(() => {
    const now = new Date();
    const buckets = Array.from({ length: 12 }, (_, k) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + k, 1);
      return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleString('en', { month: 'short' }), value: 0 };
    });
    const index = new Map(buckets.map((b, i) => [b.key, i]));
    for (const inv of this.items()) {
      if (inv.status !== 'paid') continue;
      const i = index.get(inv.issueDate.slice(0, 7));
      if (i !== undefined) buckets[i]!.value += invoiceTotal(inv);
    }
    return buckets;
  });

  constructor() {
    super('invoices');
  }

  byCustomer(customerId: string): Invoice[] {
    return this.items().filter((i) => i.customerId === customerId);
  }

  /** The invoice number is assigned by the API. */
  create(input: InvoiceInput): Promise<Invoice | null> {
    return this.post(input);
  }

  update(id: string, changes: Partial<InvoiceInput>): Promise<Invoice | null> {
    return this.put(id, changes);
  }

  setStatus(id: string, status: InvoiceStatus): Promise<Invoice | null> {
    return this.patchPath(id, '/status', { status });
  }

  remove(id: string): Promise<boolean> {
    return this.del(id);
  }

  /** Drops a deleted customer's invoices from the local cache (the API cascades the delete). */
  removeByCustomer(customerId: string): void {
    this.state.update((list) => list.filter((i) => i.customerId !== customerId));
  }
}
