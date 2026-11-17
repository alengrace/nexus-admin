import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-empty-state',
  imports: [MatIconModule],
  template: `
    <div class="tw-flex tw-flex-col tw-items-center tw-justify-center tw-text-center tw-py-12 tw-px-4">
      <span class="tw-flex tw-h-14 tw-w-14 tw-items-center tw-justify-center tw-rounded-full tw-bg-surface-container-high tw-text-on-surface-variant tw-mb-3">
        <mat-icon>{{ icon() }}</mat-icon>
      </span>
      <p class="tw-font-medium tw-mb-1">{{ title() }}</p>
      @if (message()) {
        <p class="tw-text-sm tw-text-on-surface-variant tw-mb-3 tw-max-w-sm">{{ message() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input('inbox');
  readonly title = input.required<string>();
  readonly message = input<string>();
}
