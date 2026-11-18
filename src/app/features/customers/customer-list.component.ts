import { CurrencyPipe, DatePipe } from '@angular/common';
import { AfterViewInit, Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { Customer, CustomerStatus } from '../../core/models';
import { CustomerInput, CustomerService } from '../../core/services/customer.service';
import { InvoiceService } from '../../core/services/invoice.service';
import { NotifyService } from '../../core/services/notify.service';
import { downloadFile, invoiceTotal, toCsv } from '../../core/utils';
import { AvatarComponent } from '../../shared/avatar.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { CustomerDialogComponent } from './customer-dialog.component';

type Row = Customer & { revenue: number; invoiceCount: number };

@Component({
  selector: 'app-customer-list',
  imports: [
    FormsModule, CurrencyPipe, DatePipe, MatCardModule, MatTableModule, MatSortModule, MatPaginatorModule,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatButtonToggleModule, MatIconModule, MatMenuModule,
    MatTooltipModule, PageHeaderComponent, StatusBadgeComponent, AvatarComponent, EmptyStateComponent,
  ],
  templateUrl: './customer-list.component.html',
})
export class CustomerListComponent implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);
  protected readonly customers = inject(CustomerService);
  private readonly invoices = inject(InvoiceService);

  /** `?q=` from the global search box. */
  readonly q = input<string>();

  protected readonly query = signal('');
  protected readonly status = signal<CustomerStatus | 'all'>('all');
  protected readonly columns = ['name', 'company', 'country', 'status', 'invoiceCount', 'revenue', 'createdAt', 'actions'];

  private readonly sort = viewChild.required(MatSort);
  private readonly paginator = viewChild.required(MatPaginator);

  protected readonly dataSource = new MatTableDataSource<Row>([]);

  private readonly rows = computed<Row[]>(() => {
    const stats = new Map<string, { revenue: number; count: number }>();
    for (const inv of this.invoices.items()) {
      const s = stats.get(inv.customerId) ?? { revenue: 0, count: 0 };
      s.count++;
      if (inv.status === 'paid') s.revenue += invoiceTotal(inv);
      stats.set(inv.customerId, s);
    }
    return this.customers.items().map((c) => ({
      ...c,
      revenue: stats.get(c.id)?.revenue ?? 0,
      invoiceCount: stats.get(c.id)?.count ?? 0,
    }));
  });

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const st = this.status();
    return this.rows().filter(
      (r) =>
        (st === 'all' || r.status === st) &&
        (!q || [r.name, r.company, r.email, r.country].some((v) => v.toLowerCase().includes(q))),
    );
  });

  protected readonly counts = computed(() => {
    const all = this.customers.items();
    return {
      all: all.length,
      active: all.filter((c) => c.status === 'active').length,
      lead: all.filter((c) => c.status === 'lead').length,
      inactive: all.filter((c) => c.status === 'inactive').length,
    };
  });

  constructor() {
    effect(() => this.query.set(this.q() ?? ''));
    effect(() => {
      this.dataSource.data = this.filtered();
      this.dataSource.paginator?.firstPage();
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort();
    this.dataSource.paginator = this.paginator();
  }

  protected open(row: Customer): void {
    this.router.navigate(['/customers', row.id]);
  }

  protected add(): void {
    this.dialog
      .open<CustomerDialogComponent, null, CustomerInput>(CustomerDialogComponent, { width: '640px', data: null })
      .afterClosed()
      .subscribe(async (value) => {
        if (!value) return;
        const c = await this.customers.create(value);
        if (c) this.notify.success(`${c.name} added`);
      });
  }

  protected edit(row: Customer): void {
    this.dialog
      .open<CustomerDialogComponent, Customer, CustomerInput>(CustomerDialogComponent, { width: '640px', data: row })
      .afterClosed()
      .subscribe(async (value) => {
        if (!value) return;
        if (await this.customers.update(row.id, value)) this.notify.success('Customer updated');
      });
  }

  protected remove(row: Row): void {
    this.notify
      .confirm({
        title: 'Delete customer?',
        message: `${row.name} and ${row.invoiceCount} related invoice(s) will be permanently removed.`,
        confirmText: 'Delete',
        destructive: true,
      })
      .subscribe(async (ok) => {
        if (!ok || !(await this.customers.remove(row.id))) return;
        this.invoices.removeByCustomer(row.id);
        this.notify.success('Customer deleted');
      });
  }

  protected exportCsv(): void {
    const rows = this.filtered().map(({ name, company, email, phone, country, status, createdAt, invoiceCount, revenue }) => ({
      name, company, email, phone, country, status, createdAt, invoiceCount, revenue: revenue.toFixed(2),
    }));
    downloadFile('customers.csv', toCsv(rows), 'text/csv');
  }
}
