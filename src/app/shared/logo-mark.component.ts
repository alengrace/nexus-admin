import { Component, input } from '@angular/core';

/**
 * The Nexus mark: an "N" drawn as four linked nodes. Renders in `currentColor`,
 * so it sits inside the brand tile (white on gradient) or anywhere else.
 * Keep in sync with public/favicon.svg.
 */
@Component({
  selector: 'app-logo-mark',
  host: { class: 'tw-inline-flex', 'aria-hidden': 'true' },
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M6 18V6l12 12V6" />
      <g fill="currentColor" stroke="none">
        <circle cx="6" cy="6" r="2.4" />
        <circle cx="6" cy="18" r="2.4" />
        <circle cx="18" cy="6" r="2.4" />
        <circle cx="18" cy="18" r="2.4" />
      </g>
    </svg>
  `,
})
export class LogoMarkComponent {
  /** Rendered size in px. */
  readonly size = input(22);
}
