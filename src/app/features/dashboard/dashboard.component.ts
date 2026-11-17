import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import { Invoice } from '../../core/models';
import { ActivityService } from '../../core/services/activity.service';
import { AuthService } from '../../core/services/auth.service';
import { CustomerService } from '../../core/services/customer.service';
import { InvoiceService } from '../../core/services/invoice.service';
import { TaskService } from '../../core/services/task.service';
import { invoiceTotal } from '../../core/utils';
import { AvatarComponent } from '../../shared/avatar.component';
import { BarChartComponent } from '../../shared/charts/bar-chart.component';
import { DonutChartComponent, DonutSegment } from '../../shared/charts/donut-chart.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatCardComponent } from '../../shared/stat-card.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-dashboard',
  imports: [
    CurrencyPipe, DatePipe, RouterLink, MatCardModule, MatButtonModule, MatIconModule, MatTableModule,
    PageHeaderComponent, StatCardComponent, StatusBadgeComponent, AvatarComponent, BarChartComponent, DonutChartComponent,
  ],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  protected readonly customers = inject(CustomerService);
  protected readonly invoices = inject(InvoiceService);
  protected readonly tasks = inject(TaskService);
  protected readonly activity = inject(ActivityService);

  protected readonly total = invoiceTotal;

  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    return `${part}, ${this.auth.currentUser()?.name.split(' ')[0] ?? 'there'}`;
  });

  /** Last complete month vs. the month before it (the current month is still in progress). */
  protected readonly revenueGrowth = computed(() => {
    const m = this.invoices.monthlyRevenue();
    const cur = m.at(-2)?.value ?? 0;
    const prev = m.at(-3)?.value ?? 0;
    return prev ? Math.round(((cur - prev) / prev) * 100) : 0;
  });

  protected readonly yearRevenue = computed(() => this.invoices.monthlyRevenue().reduce((s, m) => s + m.value, 0));

  protected readonly statusSegments = computed<DonutSegment[]>(() => {
    const c = this.invoices.countsByStatus();
    return [
      { label: 'Paid', value: c.paid, color: '#1b8a5a' },
      { label: 'Sent', value: c.sent, color: '#0b74a8' },
      { label: 'Overdue', value: c.overdue, color: '#ba1a1a' },
      { label: 'Draft', value: c.draft, color: '#8e8a99' },
    ];
  });

  protected readonly recentInvoices = computed(() => this.invoices.items().slice(0, 6));

  protected readonly topCustomers = computed(() => {
    const totals = new Map<string, number>();
    for (const inv of this.invoices.items()) {
      if (inv.status === 'paid') totals.set(inv.customerId, (totals.get(inv.customerId) ?? 0) + invoiceTotal(inv));
    }
    const ranked = [...totals.entries()]
      .map(([id, value]) => ({ customer: this.customers.find(id), value }))
      .filter((r) => !!r.customer)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
    const max = ranked[0]?.value ?? 1;
    return ranked.map((r) => ({ ...r, pct: Math.round((r.value / max) * 100) }));
  });

  protected readonly recentActivity = computed(() => this.activity.items().slice(0, 6));

  protected customerName(inv: Invoice): string {
    return this.customers.find(inv.customerId)?.company ?? 'Unknown';
  }

  protected openInvoice(inv: Invoice): void {
    this.router.navigate(['/invoices', inv.id]);
  }
}
