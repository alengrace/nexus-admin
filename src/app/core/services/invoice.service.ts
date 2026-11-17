import { computed, inject, Injectable } from '@angular/core';
import { seedCustomers, seedInvoices } from '../mock-data';
import { Invoice, InvoiceStatus } from '../models';
import { invoiceTotal, uid } from '../utils';
import { ActivityService } from './activity.service';
import { EntityStore } from './entity-store';

export type InvoiceInput = Omit<Invoice, 'id' | 'number'>;

@Injectable({ providedIn: 'root' })
export class InvoiceService extends EntityStore<Invoice> {
  private readonly activity = inject(ActivityService);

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
    // Invoices reference seeded customer ids; seed both from the same generator.
    super('invoices', () => seedInvoices(seedCustomers()));
  }

  byCustomer(customerId: string): Invoice[] {
    return this.items().filter((i) => i.customerId === customerId);
  }

  nextNumber(): string {
    const year = new Date().getFullYear();
    const max = this.items().reduce((m, i) => Math.max(m, Number(i.number.split('-').pop()) || 0), 0);
    return `INV-${year}-${String(max + 1).padStart(4, '0')}`;
  }

  create(input: InvoiceInput): Invoice {
    const inv = this.insert({ ...input, id: uid(), number: this.nextNumber() });
    this.activity.log('receipt_long', `Invoice ${inv.number} created`);
    return inv;
  }

  update(id: string, changes: Partial<InvoiceInput>): Invoice | undefined {
    const inv = this.patch(id, changes);
    if (inv) this.activity.log('edit_document', `Invoice ${inv.number} updated`);
    return inv;
  }

  setStatus(id: string, status: InvoiceStatus): void {
    const inv = this.patch(id, { status });
    if (!inv) return;
    const icon = status === 'paid' ? 'payments' : status === 'sent' ? 'send' : 'receipt_long';
    this.activity.log(icon, `Invoice ${inv.number} marked as ${status}`);
  }

  remove(id: string): void {
    const inv = this.find(id);
    this.delete(id);
    if (inv) this.activity.log('delete', `Invoice ${inv.number} deleted`);
  }

  removeByCustomer(customerId: string): void {
    this.state.update((list) => list.filter((i) => i.customerId !== customerId));
  }
}
