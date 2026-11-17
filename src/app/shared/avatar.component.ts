import { Component, computed, input } from '@angular/core';
import { initials } from '../core/utils';

@Component({
  selector: 'app-avatar',
  template: `<span
    class="tw-inline-flex tw-items-center tw-justify-center tw-rounded-full tw-font-semibold tw-text-white tw-shrink-0 tw-select-none"
    [style.background]="color()"
    [style.width.px]="size()"
    [style.height.px]="size()"
    [style.font-size.px]="size() * 0.38"
    [attr.aria-label]="name()"
    >{{ letters() }}</span
  >`,
})
export class AvatarComponent {
  readonly name = input.required<string>();
  readonly color = input('#6750a4');
  readonly size = input(36);
  readonly letters = computed(() => initials(this.name()));
}
