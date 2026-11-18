import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { firstValueFrom } from 'rxjs';
import { API_URL, apiErrorMessage } from '../../core/api';
import { ActivityService } from '../../core/services/activity.service';
import { AuthService } from '../../core/services/auth.service';
import { CustomerService } from '../../core/services/customer.service';
import { InvoiceService } from '../../core/services/invoice.service';
import { NotifyService } from '../../core/services/notify.service';
import { Preferences, PreferencesService, ThemeMode } from '../../core/services/preferences.service';
import { TaskService } from '../../core/services/task.service';
import { downloadFile } from '../../core/utils';
import { AvatarComponent } from '../../shared/avatar.component';
import { PageHeaderComponent } from '../../shared/page-header.component';

const TABS = ['profile', 'appearance', 'notifications', 'data'] as const;

@Component({
  selector: 'app-settings',
  imports: [
    ReactiveFormsModule, MatTabsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule,
    MatButtonToggleModule, MatSlideToggleModule, MatIconModule, MatDividerModule, PageHeaderComponent, AvatarComponent,
  ],
  templateUrl: './settings.component.html',
})
export class SettingsComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly notify = inject(NotifyService);
  protected readonly auth = inject(AuthService);
  protected readonly prefs = inject(PreferencesService);
  private readonly customers = inject(CustomerService);
  private readonly invoices = inject(InvoiceService);
  private readonly tasks = inject(TaskService);
  private readonly activity = inject(ActivityService);
  private readonly http = inject(HttpClient);

  /** `?tab=` deep-link. */
  readonly tab = input<string>();
  protected readonly tabIndex = computed(() => Math.max(0, TABS.indexOf((this.tab() ?? 'profile') as (typeof TABS)[number])));

  protected readonly themes: { value: ThemeMode; label: string; icon: string }[] = [
    { value: 'light', label: 'Light', icon: 'light_mode' },
    { value: 'dark', label: 'Dark', icon: 'dark_mode' },
    { value: 'system', label: 'System', icon: 'computer' },
  ];

  protected readonly notificationOptions: { key: keyof Preferences; title: string; description: string }[] = [
    { key: 'emailNotifications', title: 'Email notifications', description: 'Get an email when customers or invoices change.' },
    { key: 'paymentAlerts', title: 'Payment alerts', description: 'Notify me immediately when an invoice is paid or overdue.' },
    { key: 'weeklyDigest', title: 'Weekly digest', description: 'A Monday summary of revenue, tasks and pipeline.' },
  ];

  protected readonly profile = this.fb.group({
    name: [this.auth.currentUser()?.name ?? '', Validators.required],
    email: [this.auth.currentUser()?.email ?? '', [Validators.required, Validators.email]],
    // Role is assigned by an administrator on the server, not self-service.
    role: [{ value: this.auth.currentUser()?.role ?? 'Administrator', disabled: true }],
  });

  protected readonly dataStats = computed(() => [
    { label: 'Customers', value: this.customers.items().length, icon: 'group' },
    { label: 'Invoices', value: this.invoices.items().length, icon: 'receipt_long' },
    { label: 'Tasks', value: this.tasks.items().length, icon: 'view_kanban' },
  ]);

  protected async saveProfile(): Promise<void> {
    if (this.profile.invalid) {
      this.profile.markAllAsTouched();
      return;
    }
    const { name, email } = this.profile.getRawValue();
    try {
      await this.auth.updateProfile({ name, email });
      this.profile.markAsPristine();
      this.notify.success('Profile updated');
    } catch (e) {
      this.notify.error((e as Error).message);
    }
  }

  protected toggle(key: keyof Preferences, value: boolean): void {
    this.prefs.set(key, value as never);
  }

  protected exportData(): void {
    const payload = {
      exportedAt: new Date().toISOString(),
      customers: this.customers.items(),
      invoices: this.invoices.items(),
      tasks: this.tasks.items(),
    };
    downloadFile('nexus-export.json', JSON.stringify(payload, null, 2), 'application/json');
  }

  protected resetData(): void {
    this.notify
      .confirm({
        title: 'Reset demo data?',
        message: 'All customers, invoices, tasks and activity will be restored to the original sample data.',
        confirmText: 'Reset',
        destructive: true,
      })
      .subscribe(async (ok) => {
        if (!ok) return;
        try {
          await firstValueFrom(this.http.post(`${API_URL}/demo/reset`, null));
        } catch (e) {
          this.notify.error(apiErrorMessage(e));
          return;
        }
        this.customers.load();
        this.invoices.load();
        this.tasks.load();
        this.activity.refresh();
        this.notify.success('Demo data restored');
      });
  }
}
