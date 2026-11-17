import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-stat-card',
  imports: [MatCardModule, MatIconModule],
  template: `
    <mat-card class="app-card h-100">
      <mat-card-content class="!tw-p-5">
        <div class="d-flex align-items-start justify-content-between gap-3">
          <div class="tw-min-w-0">
            <p class="tw-text-sm tw-font-medium tw-text-on-surface-variant tw-mb-1">{{ label() }}</p>
            <p class="tw-text-2xl tw-font-semibold tw-tracking-tight tw-mb-0 tw-tabular-nums tw-truncate">{{ value() }}</p>
          </div>
          <span class="tw-flex tw-h-11 tw-w-11 tw-shrink-0 tw-items-center tw-justify-center tw-rounded-xl tw-bg-primary-container tw-text-on-primary-container">
            <mat-icon>{{ icon() }}</mat-icon>
          </span>
        </div>
        @if (hint()) {
          <p class="tw-text-xs tw-mt-3 tw-mb-0" [class]="positive() ? 'tw-text-emerald-600 dark:tw-text-emerald-400' : 'tw-text-on-surface-variant'">
            {{ hint() }}
          </p>
        }
      </mat-card-content>
    </mat-card>
  `,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly icon = input('insights');
  readonly hint = input<string>();
  readonly positive = input(false);
}
