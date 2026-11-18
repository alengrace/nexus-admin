import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvoiceItem, InvoiceStatus } from '../../core/models';
import { CustomerService } from '../../core/services/customer.service';
import { InvoiceInput, InvoiceService } from '../../core/services/invoice.service';
import { NotifyService } from '../../core/services/notify.service';
import { invoiceSubtotal, invoiceTax, toIsoDate } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  selector: 'app-invoice-form',
  imports: [
    ReactiveFormsModule, CurrencyPipe, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDatepickerModule, MatButtonModule, MatIconModule, MatDividerModule, MatTooltipModule, PageHeaderComponent,
  ],
  templateUrl: './invoice-form.component.html',
})
export class InvoiceFormComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);
  private readonly invoices = inject(InvoiceService);
  protected readonly customers = inject(CustomerService);

  /** Route param (edit mode). */
  readonly id = input<string>();
  /** `?customer=` pre-selects a customer for new invoices. */
  readonly customer = input<string>();

  protected readonly existing = computed(() => this.invoices.find(this.id()));
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly saving = signal(false);
  protected readonly sortedCustomers = computed(() =>
    [...this.customers.items()].sort((a, b) => a.company.localeCompare(b.company)),
  );

  protected readonly form = this.fb.group({
    customerId: ['', Validators.required],
    issueDate: [new Date(), Validators.required],
    dueDate: [this.addDays(new Date(), 30), Validators.required],
    status: ['draft' as InvoiceStatus],
    taxRate: [10, [Validators.min(0), Validators.max(100)]],
    notes: [''],
    items: this.fb.array([this.itemGroup()]),
  });

  private readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  protected readonly summary = computed(() => {
    const v = this.formValue();
    const inv = { items: (v.items ?? []) as InvoiceItem[], taxRate: v.taxRate ?? 0 };
    const subtotal = invoiceSubtotal(inv);
    const tax = invoiceTax(inv);
    return { subtotal, tax, total: subtotal + tax };
  });

  get items(): FormArray {
    return this.form.controls.items;
  }

  constructor() {
    effect(() => {
      const inv = this.existing();
      const preselect = this.customer();
      untracked(() => {
        if (inv) {
          this.items.clear();
          inv.items.forEach((i) => this.items.push(this.itemGroup(i)));
          this.form.patchValue({
            customerId: inv.customerId,
            issueDate: new Date(inv.issueDate),
            dueDate: new Date(inv.dueDate),
            status: inv.status,
            taxRate: inv.taxRate,
            notes: inv.notes ?? '',
          });
        } else if (preselect) {
          this.form.patchValue({ customerId: preselect });
        }
      });
    });
  }

  protected lineTotal(index: number): number {
    const v = this.items.at(index).value as InvoiceItem;
    return (Number(v.quantity) || 0) * (Number(v.unitPrice) || 0);
  }

  protected addItem(): void {
    this.items.push(this.itemGroup());
  }

  protected removeItem(index: number): void {
    if (this.items.length > 1) this.items.removeAt(index);
  }

  protected async save(statusOverride?: InvoiceStatus): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notify.error('Please fix the highlighted fields.');
      return;
    }
    const v = this.form.getRawValue();
    const payload: InvoiceInput = {
      customerId: v.customerId,
      issueDate: toIsoDate(new Date(v.issueDate)),
      dueDate: toIsoDate(new Date(v.dueDate)),
      status: statusOverride ?? v.status,
      taxRate: Number(v.taxRate) || 0,
      notes: v.notes,
      items: v.items.map((i) => ({ description: i.description, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice) })),
    };
    const id = this.id();
    this.saving.set(true);
    const saved = id ? await this.invoices.update(id, payload) : await this.invoices.create(payload);
    this.saving.set(false);
    if (!saved) return;
    this.notify.success(id ? 'Invoice saved' : `${saved.number} created`);
    this.router.navigate(['/invoices', saved.id]);
  }

  private itemGroup(item?: InvoiceItem) {
    return this.fb.group({
      description: [item?.description ?? '', Validators.required],
      quantity: [item?.quantity ?? 1, [Validators.required, Validators.min(1)]],
      unitPrice: [item?.unitPrice ?? 0, [Validators.required, Validators.min(0)]],
    });
  }

  private addDays(d: Date, n: number): Date {
    const copy = new Date(d);
    copy.setDate(copy.getDate() + n);
    return copy;
  }
}
