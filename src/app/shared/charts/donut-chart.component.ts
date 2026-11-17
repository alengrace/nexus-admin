import { Component, computed, input } from '@angular/core';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

@Component({
  selector: 'app-donut-chart',
  template: `
    <div class="d-flex flex-column flex-sm-row flex-xl-column align-items-center gap-4">
      <svg viewBox="0 0 120 120" class="tw-w-40 tw-h-40 tw-shrink-0 -tw-rotate-90" role="img" [attr.aria-label]="ariaLabel()">
        <circle cx="60" cy="60" [attr.r]="R" fill="none" class="track" stroke-width="14" />
        @for (s of arcs(); track s.label) {
          <circle cx="60" cy="60" [attr.r]="R" fill="none" stroke-width="14"
                  [attr.stroke]="s.color"
                  [attr.stroke-dasharray]="s.len + ' ' + (C - s.len)"
                  [attr.stroke-dashoffset]="-s.offset">
            <title>{{ s.label }}: {{ s.value }}</title>
          </circle>
        }
        <text x="60" y="58" text-anchor="middle" class="total rotate">{{ total() }}</text>
        <text x="60" y="74" text-anchor="middle" class="caption rotate">{{ centerLabel() }}</text>
      </svg>
      <ul class="list-unstyled mb-0 w-100">
        @for (s of arcs(); track s.label) {
          <li class="d-flex align-items-center justify-content-between py-1 tw-text-sm">
            <span class="d-flex align-items-center gap-2">
              <span class="tw-h-2.5 tw-w-2.5 tw-rounded-full" [style.background]="s.color"></span>{{ s.label }}
            </span>
            <span class="tw-font-medium tw-tabular-nums">{{ s.value }} <span class="tw-text-on-surface-variant tw-font-normal">({{ s.pct }}%)</span></span>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .track { stroke: var(--mat-sys-surface-container-highest); }
    .rotate { transform: rotate(90deg); transform-origin: 60px 60px; }
    .total { fill: var(--mat-sys-on-surface); font-size: 22px; font-weight: 600; }
    .caption { fill: var(--mat-sys-on-surface-variant); font-size: 9px; }
  `,
})
export class DonutChartComponent {
  readonly segments = input.required<DonutSegment[]>();
  readonly centerLabel = input('total');
  readonly ariaLabel = input('Donut chart');

  protected readonly R = 48;
  protected readonly C = 2 * Math.PI * 48;

  protected readonly total = computed(() => this.segments().reduce((s, x) => s + x.value, 0));

  protected readonly arcs = computed(() => {
    const total = this.total() || 1;
    const gap = 2;
    let offset = 0;
    return this.segments().map((s) => {
      const full = (s.value / total) * this.C;
      const arc = { ...s, len: Math.max(0, full - gap), offset, pct: Math.round((s.value / total) * 100) };
      offset += full;
      return arc;
    });
  });
}
