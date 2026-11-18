import { CurrencyPipe, DatePipe } from '@angular/common';
import { AfterViewInit, Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { Router, RouterLink } from '@angular/router';
import { Invoice, InvoiceStatus } from '../../core/models';
import { CustomerService } from '../../core/services/customer.service';
import { InvoiceService } from '../../core/services/invoice.service';
import { NotifyService } from '../../core/services/notify.service';
import { downloadFile, invoiceTotal, toCsv } from '../../core/utils';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatCardComponent } from '../../shared/stat-card.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

type Row = Invoice & { customerName: string; amount: number };

@Component({
  selector: 'app-invoice-list',
  imports: [
    FormsModule, CurrencyPipe, DatePipe, RouterLink, MatCardModule, MatTabsModule, MatTableModule, MatSortModule,
    MatPaginatorModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatMenuModule,
    PageHeaderComponent, StatCardComponent, StatusBadgeComponent, EmptyStateComponent,
  ],
  templateUrl: './invoice-list.component.html',
})
export class InvoiceListComponent implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);
  protected readonly invoices = inject(InvoiceService);
  private readonly customers = inject(CustomerService);

  protected readonly tabs: { value: InvoiceStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'draft', label: 'Draft' },
    { value: 'sent', label: 'Sent' },
    { value: 'paid', label: 'Paid' },
    { value: 'overdue', label: 'Overdue' },
  ];
  protected readonly tabIndex = signal(0);
  protected readonly query = signal('');
  protected readonly columns = ['number', 'customerName', 'issueDate', 'dueDate', 'amount', 'status', 'actions'];

  private readonly sort = viewChild.required(MatSort);
  private readonly paginator = viewChild.required(MatPaginator);
  protected readonly dataSource = new MatTableDataSource<Row>([]);

  private readonly rows = computed<Row[]>(() =>
    this.invoices.items().map((i) => ({
      ...i,
      customerName: this.customers.find(i.customerId)?.company ?? 'Unknown',
      amount: invoiceTotal(i),
    })),
  );

  protected readonly filtered = computed(() => {
    const status = this.tabs[this.tabIndex()]!.value;
    const q = this.query().trim().toLowerCase();
    return this.rows().filter(
      (r) => (status === 'all' || r.status === status) && (!q || r.number.toLowerCase().includes(q) || r.customerName.toLowerCase().includes(q)),
    );
  });

  protected count(value: InvoiceStatus | 'all'): number {
    return value === 'all' ? this.invoices.items().length : this.invoices.countsByStatus()[value];
  }

  constructor() {
    effect(() => {
      this.dataSource.data = this.filtered();
      this.dataSource.paginator?.firstPage();
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort();
    this.dataSource.paginator = this.paginator();
  }

  protected open(row: Invoice): void {
    this.router.navigate(['/invoices', row.id]);
  }

  protected async markPaid(row: Invoice): Promise<void> {
    if (await this.invoices.setStatus(row.id, 'paid')) this.notify.success(`${row.number} marked as paid`);
  }

  protected async send(row: Invoice): Promise<void> {
    if (await this.invoices.setStatus(row.id, 'sent')) this.notify.success(`${row.number} sent`);
  }

  protected remove(row: Invoice): void {
    this.notify
      .confirm({ title: 'Delete invoice?', message: `${row.number} will be permanently removed.`, confirmText: 'Delete', destructive: true })
      .subscribe(async (ok) => {
        if (!ok || !(await this.invoices.remove(row.id))) return;
        this.notify.success('Invoice deleted');
      });
  }

  protected exportCsv(): void {
    const rows = this.filtered().map((r) => ({
      number: r.number, customer: r.customerName, issueDate: r.issueDate, dueDate: r.dueDate, status: r.status, amount: r.amount.toFixed(2),
    }));
    downloadFile('invoices.csv', toCsv(rows), 'text/csv');
  }
}
