import { BreakpointObserver } from '@angular/cdk/layout';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ActivityService } from '../core/services/activity.service';
import { AuthService } from '../core/services/auth.service';
import { InvoiceService } from '../core/services/invoice.service';
import { PreferencesService } from '../core/services/preferences.service';
import { TaskService } from '../core/services/task.service';
import { AvatarComponent } from '../shared/avatar.component';
import { LogoMarkComponent } from '../shared/logo-mark.component';

interface NavItem {
  label: string;
  icon: string;
  link: string;
  badge?: () => number;
}

@Component({
  selector: 'app-shell',
  imports: [
    LogoMarkComponent,
    RouterOutlet, RouterLink, RouterLinkActive, DatePipe, FormsModule,
    MatSidenavModule, MatToolbarModule, MatListModule, MatIconModule, MatButtonModule,
    MatMenuModule, MatBadgeModule, MatTooltipModule, MatDividerModule, AvatarComponent,
  ],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly prefs = inject(PreferencesService);
  protected readonly activity = inject(ActivityService);
  private readonly invoices = inject(InvoiceService);
  private readonly tasks = inject(TaskService);

  private readonly sidenav = viewChild.required(MatSidenav);

  protected readonly isHandset = toSignal(
    inject(BreakpointObserver).observe('(max-width: 959.98px)').pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  protected readonly nav: NavItem[] = [
    { label: 'Dashboard', icon: 'space_dashboard', link: '/dashboard' },
    { label: 'Customers', icon: 'group', link: '/customers' },
    { label: 'Invoices', icon: 'receipt_long', link: '/invoices', badge: () => this.invoices.countsByStatus().overdue },
    { label: 'Tasks', icon: 'view_kanban', link: '/tasks', badge: () => this.tasks.progress().open },
  ];

  protected readonly recentActivity = computed(() => this.activity.items().slice(0, 6));
  protected search = '';
  protected readonly year = new Date().getFullYear();

  constructor() {
    // Close the overlay drawer after navigating on small screens.
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      if (this.isHandset()) this.sidenav().close();
    });
  }

  protected runSearch(): void {
    const q = this.search.trim();
    this.router.navigate(['/customers'], { queryParams: q ? { q } : {} });
    this.search = '';
  }
}
