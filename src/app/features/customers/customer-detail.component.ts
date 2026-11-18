import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import { Customer, Invoice } from '../../core/models';
import { CustomerInput, CustomerService } from '../../core/services/customer.service';
import { InvoiceService } from '../../core/services/invoice.service';
import { NotifyService } from '../../core/services/notify.service';
import { invoiceTotal } from '../../core/utils';
import { AvatarComponent } from '../../shared/avatar.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatCardComponent } from '../../shared/stat-card.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { CustomerDialogComponent } from './customer-dialog.component';

@Component({
  selector: 'app-customer-detail',
  imports: [
    MatProgressSpinnerModule,
    CurrencyPipe, DatePipe, RouterLink, MatCardModule, MatButtonModule, MatIconModule, MatTableModule, MatDividerModule,
    PageHeaderComponent, AvatarComponent, StatusBadgeComponent, StatCardComponent, EmptyStateComponent,
  ],
  template: `
    @if (customer(); as c) {
      <app-page-header [title]="c.name" [subtitle]="c.company" [crumbs]="[{ label: 'Customers', link: '/customers' }, { label: c.name }]">
        <button mat-stroked-button (click)="edit(c)"><mat-icon>edit</mat-icon> Edit</button>
        <a mat-flat-button routerLink="/invoices/new" [queryParams]="{ customer: c.id }"><mat-icon>add</mat-icon> New invoice</a>
      </app-page-header>

      <div class="row g-3">
        <div class="col-12 col-lg-4">
          <mat-card class="app-card">
            <mat-card-content class="!tw-p-6">
              <div class="d-flex flex-column align-items-center text-center mb-4">
                <app-avatar [name]="c.name" [color]="c.avatarColor" [size]="72" />
                <h2 class="tw-text-lg tw-font-semibold mt-3 mb-1">{{ c.name }}</h2>
                <p class="tw-text-sm tw-text-on-surface-variant mb-2">{{ c.company }}</p>
                <app-status-badge [status]="c.status" />
              </div>
              <mat-divider />
              <dl class="mt-3 mb-0 tw-text-sm">
                @for (f of fields(c); track f.label) {
                  <div class="d-flex align-items-center gap-3 py-2">
                    <mat-icon class="tw-text-on-surface-variant">{{ f.icon }}</mat-icon>
                    <div class="tw-min-w-0">
                      <dt class="tw-text-xs tw-font-normal tw-text-on-surface-variant">{{ f.label }}</dt>
                      <dd class="mb-0 tw-truncate">{{ f.value }}</dd>
                    </div>
                  </div>
                }
              </dl>
            </mat-card-content>
          </mat-card>
        </div>

        <div class="col-12 col-lg-8">
          <div class="row g-3 mb-3">
            <div class="col-12 col-sm-4">
              <app-stat-card label="Total billed" [value]="(stats().billed | currency: 'USD' : 'symbol' : '1.0-0')!" icon="receipt_long" />
            </div>
            <div class="col-12 col-sm-4">
              <app-stat-card label="Paid" [value]="(stats().paid | currency: 'USD' : 'symbol' : '1.0-0')!" icon="payments" />
            </div>
            <div class="col-12 col-sm-4">
              <app-stat-card label="Outstanding" [value]="(stats().outstanding | currency: 'USD' : 'symbol' : '1.0-0')!" icon="hourglass_top" />
            </div>
          </div>

          <mat-card class="app-card">
            <mat-card-header class="!tw-pb-2">
              <mat-card-title class="!tw-text-base !tw-font-semibold">Invoices</mat-card-title>
              <mat-card-subtitle>{{ customerInvoices().length }} total</mat-card-subtitle>
            </mat-card-header>
            @if (customerInvoices().length) {
              <div class="table-responsive">
                <table mat-table [dataSource]="customerInvoices()" class="w-100">
                  <ng-container matColumnDef="number">
                    <th mat-header-cell *matHeaderCellDef>Invoice</th>
                    <td mat-cell *matCellDef="let i" class="tw-font-medium">{{ i.number }}</td>
                  </ng-container>
                  <ng-container matColumnDef="issueDate">
                    <th mat-header-cell *matHeaderCellDef>Issued</th>
                    <td mat-cell *matCellDef="let i">{{ i.issueDate | date: 'mediumDate' }}</td>
                  </ng-container>
                  <ng-container matColumnDef="dueDate">
                    <th mat-header-cell *matHeaderCellDef>Due</th>
                    <td mat-cell *matCellDef="let i">{{ i.dueDate | date: 'mediumDate' }}</td>
                  </ng-container>
                  <ng-container matColumnDef="amount">
                    <th mat-header-cell *matHeaderCellDef class="text-end">Amount</th>
                    <td mat-cell *matCellDef="let i" class="text-end tw-tabular-nums">{{ total(i) | currency: 'USD' }}</td>
                  </ng-container>
                  <ng-container matColumnDef="status">
                    <th mat-header-cell *matHeaderCellDef>Status</th>
                    <td mat-cell *matCellDef="let i"><app-status-badge [status]="i.status" /></td>
                  </ng-container>
                  <tr mat-header-row *matHeaderRowDef="cols"></tr>
                  <tr mat-row *matRowDef="let row; columns: cols" class="clickable" (click)="openInvoice(row)"></tr>
                </table>
              </div>
            } @else {
              <app-empty-state icon="receipt_long" title="No invoices yet" message="Create the first invoice for this customer.">
                <a mat-stroked-button routerLink="/invoices/new" [queryParams]="{ customer: c.id }">Create invoice</a>
              </app-empty-state>
            }
          </mat-card>
        </div>
      </div>
    } @else if (!customers.loaded()) {
      <div class="d-flex justify-content-center py-5"><mat-spinner diameter="40" aria-label="Loading" /></div>
    } @else {
      <app-empty-state icon="person_off" title="Customer not found" message="It may have been deleted.">
        <a mat-stroked-button routerLink="/customers">Back to customers</a>
      </app-empty-state>
    }
  `,
})
export class CustomerDetailComponent {
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);
  protected readonly customers = inject(CustomerService);
  private readonly invoices = inject(InvoiceService);

  readonly id = input.required<string>();

  protected readonly total = invoiceTotal;
  protected readonly cols = ['number', 'issueDate', 'dueDate', 'amount', 'status'];

  protected readonly customer = computed(() => this.customers.items().find((c) => c.id === this.id()));
  protected readonly customerInvoices = computed(() => this.invoices.items().filter((i) => i.customerId === this.id()));

  protected readonly stats = computed(() => {
    let billed = 0, paid = 0, outstanding = 0;
    for (const i of this.customerInvoices()) {
      const t = invoiceTotal(i);
      if (i.status !== 'draft') billed += t;
      if (i.status === 'paid') paid += t;
      if (i.status === 'sent' || i.status === 'overdue') outstanding += t;
    }
    return { billed, paid, outstanding };
  });

  protected fields(c: Customer) {
    return [
      { icon: 'mail', label: 'Email', value: c.email },
      { icon: 'call', label: 'Phone', value: c.phone || '—' },
      { icon: 'public', label: 'Country', value: c.country },
      { icon: 'event', label: 'Customer since', value: new Date(c.createdAt).toLocaleDateString('en', { dateStyle: 'medium' }) },
    ];
  }

  protected edit(c: Customer): void {
    this.dialog
      .open<CustomerDialogComponent, Customer, CustomerInput>(CustomerDialogComponent, { width: '640px', data: c })
      .afterClosed()
      .subscribe(async (v) => {
        if (!v) return;
        if (await this.customers.update(c.id, v)) this.notify.success('Customer updated');
      });
  }

  protected openInvoice(i: Invoice): void {
    this.router.navigate(['/invoices', i.id]);
  }
}
