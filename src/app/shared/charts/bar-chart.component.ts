import { Component, computed, input } from '@angular/core';

export interface ChartPoint {
  label: string;
  value: number;
}

/** Dependency-free responsive SVG bar chart themed by Material tokens. */
@Component({
  selector: 'app-bar-chart',
  template: `
    <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" class="tw-w-full tw-h-auto" role="img" [attr.aria-label]="ariaLabel()">
      @for (t of ticks(); track t.y) {
        <line [attr.x1]="PAD_L" [attr.x2]="W - 8" [attr.y1]="t.y" [attr.y2]="t.y" class="grid" />
        <text [attr.x]="PAD_L - 8" [attr.y]="t.y + 4" text-anchor="end" class="axis">{{ t.label }}</text>
      }
      @for (b of bars(); track b.label; let i = $index) {
        <g class="bar">
          <title>{{ b.label }}: {{ format(b.value) }}</title>
          <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="4"
                [class.latest]="i === bars().length - 1" />
          <text [attr.x]="b.x + b.w / 2" [attr.y]="H - 8" text-anchor="middle" class="axis">{{ b.label }}</text>
        </g>
      }
    </svg>
  `,
  styles: `
    .grid { stroke: var(--mat-sys-outline-variant); stroke-width: 1; stroke-dasharray: 3 4; }
    .axis { fill: var(--mat-sys-on-surface-variant); font-size: 11px; font-family: inherit; }
    rect { fill: var(--mat-sys-primary-container); transition: fill .15s ease; }
    rect.latest { fill: var(--mat-sys-primary); }
    .bar:hover rect { fill: var(--mat-sys-primary); }
  `,
})
export class BarChartComponent {
  readonly data = input.required<ChartPoint[]>();
  readonly ariaLabel = input('Bar chart');

  protected readonly W = 640;
  protected readonly H = 260;
  protected readonly PAD_L = 48;
  private readonly PAD_T = 12;
  private readonly PAD_B = 28;

  private readonly max = computed(() => {
    const m = Math.max(1, ...this.data().map((d) => d.value));
    const step = Math.pow(10, Math.floor(Math.log10(m)));
    return Math.ceil(m / step) * step;
  });

  protected readonly ticks = computed(() => {
    const plotH = this.H - this.PAD_T - this.PAD_B;
    return [0, 0.25, 0.5, 0.75, 1].map((f) => ({
      y: this.PAD_T + plotH * (1 - f),
      label: this.short(this.max() * f),
    }));
  });

  protected readonly bars = computed(() => {
    const d = this.data();
    const plotW = this.W - this.PAD_L - 8;
    const plotH = this.H - this.PAD_T - this.PAD_B;
    const slot = plotW / Math.max(1, d.length);
    const w = Math.min(36, slot * 0.6);
    return d.map((p, i) => {
      const h = Math.max(2, (p.value / this.max()) * plotH);
      return { ...p, w, h, x: this.PAD_L + i * slot + (slot - w) / 2, y: this.PAD_T + plotH - h };
    });
  });

  protected format(v: number): string {
    return v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  }

  private short(v: number): string {
    return v >= 1000 ? `$${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : `$${Math.round(v)}`;
  }
}
