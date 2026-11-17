import { Component, computed, input } from '@angular/core';
import { TitleCasePipe } from '@angular/common';

// Full class strings kept literal so Tailwind's content scanner picks them up.
const TONES: Record<string, string> = {
  paid: 'tw-bg-emerald-100 tw-text-emerald-800 dark:tw-bg-emerald-900/40 dark:tw-text-emerald-300',
  active: 'tw-bg-emerald-100 tw-text-emerald-800 dark:tw-bg-emerald-900/40 dark:tw-text-emerald-300',
  done: 'tw-bg-emerald-100 tw-text-emerald-800 dark:tw-bg-emerald-900/40 dark:tw-text-emerald-300',
  sent: 'tw-bg-sky-100 tw-text-sky-800 dark:tw-bg-sky-900/40 dark:tw-text-sky-300',
  lead: 'tw-bg-sky-100 tw-text-sky-800 dark:tw-bg-sky-900/40 dark:tw-text-sky-300',
  'in-progress': 'tw-bg-sky-100 tw-text-sky-800 dark:tw-bg-sky-900/40 dark:tw-text-sky-300',
  overdue: 'tw-bg-rose-100 tw-text-rose-800 dark:tw-bg-rose-900/40 dark:tw-text-rose-300',
  high: 'tw-bg-rose-100 tw-text-rose-800 dark:tw-bg-rose-900/40 dark:tw-text-rose-300',
  review: 'tw-bg-violet-100 tw-text-violet-800 dark:tw-bg-violet-900/40 dark:tw-text-violet-300',
  medium: 'tw-bg-amber-100 tw-text-amber-800 dark:tw-bg-amber-900/40 dark:tw-text-amber-300',
  draft: 'tw-bg-slate-100 tw-text-slate-700 dark:tw-bg-slate-700/50 dark:tw-text-slate-300',
  inactive: 'tw-bg-slate-100 tw-text-slate-700 dark:tw-bg-slate-700/50 dark:tw-text-slate-300',
  todo: 'tw-bg-slate-100 tw-text-slate-700 dark:tw-bg-slate-700/50 dark:tw-text-slate-300',
  low: 'tw-bg-slate-100 tw-text-slate-700 dark:tw-bg-slate-700/50 dark:tw-text-slate-300',
};

@Component({
  selector: 'app-status-badge',
  imports: [TitleCasePipe],
  template: `<span
    class="tw-inline-flex tw-items-center tw-gap-1.5 tw-rounded-full tw-px-2.5 tw-py-0.5 tw-text-xs tw-font-medium tw-whitespace-nowrap"
    [class]="tone()"
    ><span class="tw-h-1.5 tw-w-1.5 tw-rounded-full tw-bg-current"></span>{{ label() | titlecase }}</span
  >`,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly tone = computed(() => TONES[this.status()] ?? TONES['draft']);
  readonly label = computed(() => this.status().replace('-', ' '));
}
