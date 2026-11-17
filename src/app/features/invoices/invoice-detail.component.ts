import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Router, RouterLink } from '@angular/router';
import { InvoiceStatus } from '../../core/models';
import { CustomerService } from '../../core/services/customer.service';
import { InvoiceService } from '../../core/services/invoice.service';
import { NotifyService } from '../../core/services/notify.service';
import { invoiceSubtotal, invoiceTax, invoiceTotal } from '../../core/utils';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-invoice-detail',
  imports: [
    CurrencyPipe, DatePipe, RouterLink, MatCardModule, MatButtonModule, MatIconModule, MatMenuModule,
    PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent,
  ],
  template: `
    @if (invoice(); as inv) {
      <app-page-header [title]="inv.number" [crumbs]="[{ label: 'Invoices', link: '/invoices' }, { label: inv.number }]">
        <button mat-stroked-button (click)="print()"><mat-icon>print</mat-icon> Print</button>
        <a mat-stroked-button [routerLink]="['/invoices', inv.id, 'edit']"><mat-icon>edit</mat-icon> Edit</a>
        @if (inv.status !== 'paid') {
          <button mat-flat-button (click)="setStatus('paid')"><mat-icon>payments</mat-icon> Mark as paid</button>
        }
        <button mat-icon-button [matMenuTriggerFor]="more" aria-label="More actions"><mat-icon>more_vert</mat-icon></button>
        <mat-menu #more="matMenu" xPosition="before">
          @if (inv.status === 'draft') {
            <button mat-menu-item (click)="setStatus('sent')"><mat-icon>send</mat-icon>Mark as sent</button>
          }
          @if (inv.status === 'paid') {
            <button mat-menu-item (click)="setStatus('sent')"><mat-icon>undo</mat-icon>Mark as unpaid</button>
          }
          <button mat-menu-item (click)="remove()"><mat-icon class="!tw-text-error">delete</mat-icon><span class="tw-text-error">Delete</span></button>
        </mat-menu>
      </app-page-header>

      @if (inv.status === 'overdue') {
        <div class="alert alert-danger d-flex align-items-center gap-2 no-print" role="alert">
          <mat-icon>error</mat-icon> This invoice was due on {{ inv.dueDate | date: 'longDate' }} and is overdue.
        </div>
      }

      <mat-card class="app-card tw-max-w-4xl mx-auto">
        <mat-card-content class="!tw-p-6 md:!tw-p-10">
          <div class="d-flex flex-column flex-md-row justify-content-between gap-4 mb-5">
            <div>
              <div class="d-flex align-items-center gap-2 mb-3">
                <span class="tw-flex tw-h-10 tw-w-10 tw-items-center tw-justify-center tw-rounded-xl tw-bg-gradient-to-br tw-from-violet-600 tw-to-cyan-500 tw-text-white">
                  <mat-icon class="icon-filled">hub</mat-icon>
                </span>
                <span class="tw-text-xl tw-font-semibold">Nexus Inc.</span>
              </div>
              <address class="tw-text-sm tw-text-on-surface-variant mb-0">
                221 Market Street, Suite 400<br />San Francisco, CA 94105<br />billing&#64;nexus.dev
              </address>
            </div>
            <div class="text-md-end">
              <p class="tw-text-3xl tw-font-semibold tw-tracking-tight mb-1">INVOICE</p>
              <p class="tw-text-sm tw-text-on-surface-variant mb-2">{{ inv.number }}</p>
              <app-status-badge [status]="inv.status" />
            </div>
          </div>

          <div class="row g-4 mb-5 tw-text-sm">
            <div class="col-12 col-md-6">
              <p class="tw-text-xs tw-uppercase tw-tracking-wider tw-text-on-surface-variant mb-1">Bill to</p>
              @if (customer(); as c) {
                <a [routerLink]="['/customers', c.id]" class="no-underline tw-text-on-surface tw-font-semibold d-block">{{ c.company }}</a>
                <span class="d-block">{{ c.name }}</span>
                <span class="d-block tw-text-on-surface-variant">{{ c.email }}</span>
                <span class="d-block tw-text-on-surface-variant">{{ c.country }}</span>
              } @else {
                <span class="tw-text-on-surface-variant">Unknown customer</span>
              }
            </div>
            <div class="col-6 col-md-3">
              <p class="tw-text-xs tw-uppercase tw-tracking-wider tw-text-on-surface-variant mb-1">Issued</p>
              <p class="mb-0 tw-font-medium">{{ inv.issueDate | date: 'mediumDate' }}</p>
            </div>
            <div class="col-6 col-md-3">
              <p class="tw-text-xs tw-uppercase tw-tracking-wider tw-text-on-surface-variant mb-1">Due</p>
              <p class="mb-0 tw-font-medium">{{ inv.dueDate | date: 'mediumDate' }}</p>
            </div>
          </div>

          <!-- Bootstrap table for the printable document -->
          <div class="table-responsive">
            <table class="table align-middle tw-text-sm">
              <thead>
                <tr class="tw-text-on-surface-variant">
                  <th class="tw-font-medium">Description</th>
                  <th class="tw-font-medium text-end">Qty</th>
                  <th class="tw-font-medium text-end">Unit price</th>
                  <th class="tw-font-medium text-end">Amount</th>
                </tr>
              </thead>
              <tbody>
                @for (item of inv.items; track $index) {
                  <tr>
                    <td>{{ item.description }}</td>
                    <td class="text-end tw-tabular-nums">{{ item.quantity }}</td>
                    <td class="text-end tw-tabular-nums">{{ item.unitPrice | currency: 'USD' }}</td>
                    <td class="text-end tw-tabular-nums">{{ item.quantity * item.unitPrice | currency: 'USD' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="d-flex justify-content-end">
            <dl class="tw-w-full sm:tw-w-72 tw-text-sm mb-0">
              <div class="d-flex justify-content-between py-1"><dt class="tw-font-normal tw-text-on-surface-variant">Subtotal</dt><dd class="mb-0 tw-tabular-nums">{{ subtotal() | currency: 'USD' }}</dd></div>
              <div class="d-flex justify-content-between py-1"><dt class="tw-font-normal tw-text-on-surface-variant">Tax ({{ inv.taxRate }}%)</dt><dd class="mb-0 tw-tabular-nums">{{ tax() | currency: 'USD' }}</dd></div>
              <div class="d-flex justify-content-between pt-2 mt-2 tw-border-0 tw-border-t tw-border-solid tw-border-outline-variant">
                <dt class="tw-font-semibold">Total due</dt><dd class="mb-0 tw-text-lg tw-font-semibold tw-tabular-nums">{{ total() | currency: 'USD' }}</dd>
              </div>
            </dl>
          </div>

          @if (inv.notes) {
            <div class="mt-5 tw-rounded-xl tw-bg-surface-container-low tw-p-4 tw-text-sm">
              <p class="tw-text-xs tw-uppercase tw-tracking-wider tw-text-on-surface-variant mb-1">Notes</p>
              <p class="mb-0">{{ inv.notes }}</p>
            </div>
          }
        </mat-card-content>
      </mat-card>
    } @else {
      <app-empty-state icon="receipt_long" title="Invoice not found" message="It may have been deleted.">
        <a mat-stroked-button routerLink="/invoices">Back to invoices</a>
      </app-empty-state>
    }
  `,
})
export class InvoiceDetailComponent {
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);
  private readonly invoices = inject(InvoiceService);
  private readonly customers = inject(CustomerService);

  readonly id = input.required<string>();

  protected readonly invoice = computed(() => this.invoices.items().find((i) => i.id === this.id()));
  protected readonly customer = computed(() => this.customers.find(this.invoice()?.customerId));
  protected readonly subtotal = computed(() => (this.invoice() ? invoiceSubtotal(this.invoice()!) : 0));
  protected readonly tax = computed(() => (this.invoice() ? invoiceTax(this.invoice()!) : 0));
  protected readonly total = computed(() => (this.invoice() ? invoiceTotal(this.invoice()!) : 0));

  protected setStatus(status: InvoiceStatus): void {
    this.invoices.setStatus(this.id(), status);
    this.notify.success(`Marked as ${status}`);
  }

  protected print(): void {
    window.print();
  }

  protected remove(): void {
    const inv = this.invoice();
    if (!inv) return;
    this.notify
      .confirm({ title: 'Delete invoice?', message: `${inv.number} will be permanently removed.`, confirmText: 'Delete', destructive: true })
      .subscribe((ok) => {
        if (!ok) return;
        this.invoices.remove(inv.id);
        this.notify.success('Invoice deleted');
        this.router.navigate(['/invoices']);
      });
  }
}
