import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

export interface Crumb {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-page-header',
  imports: [RouterLink, MatIconModule],
  template: `
    <header class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-4">
      <div class="tw-min-w-0">
        @if (crumbs().length) {
          <nav aria-label="Breadcrumb" class="tw-flex tw-items-center tw-gap-1 tw-text-xs tw-text-on-surface-variant tw-mb-1">
            @for (c of crumbs(); track c.label; let last = $last) {
              @if (c.link) {
                <a [routerLink]="c.link" class="no-underline tw-text-on-surface-variant hover:tw-text-primary">{{ c.label }}</a>
              } @else {
                <span>{{ c.label }}</span>
              }
              @if (!last) {
                <mat-icon class="!tw-text-sm !tw-w-4 !tw-h-4">chevron_right</mat-icon>
              }
            }
          </nav>
        }
        <h1 class="tw-text-2xl tw-font-semibold tw-tracking-tight tw-m-0 tw-text-on-surface tw-truncate">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="tw-text-sm tw-text-on-surface-variant tw-mt-1 tw-mb-0">{{ subtitle() }}</p>
        }
      </div>
      <div class="d-flex flex-wrap gap-2 no-print">
        <ng-content />
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly crumbs = input<Crumb[]>([]);
}
