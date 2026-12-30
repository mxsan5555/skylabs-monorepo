import { Component, ElementRef, effect, input, model, viewChild } from '@angular/core';

/** Modal bottom sheet on a native <dialog>: scrim, Escape and focus handling come from the browser. */
@Component({
  selector: 'md-bottom-sheet',
  template: `
    <dialog
      #sheet
      [attr.aria-label]="heading()"
      (close)="open.set(false)"
      (click)="onBackdrop($event)"
      class="m-0 mt-auto w-full max-w-none rounded-b-none rounded-t-[28px] bg-surface-container-low p-0 text-on-surface backdrop:bg-scrim/30 lg:m-auto lg:max-w-[400px] lg:rounded-[28px]"
    >
      <div class="flex flex-col gap-group-gap p-page-margin pb-section-gap">
        <div class="mx-auto h-1 w-8 rounded-full bg-outline-variant" aria-hidden="true"></div>
        <div class="flex flex-col gap-1">
          <h2 class="text-title-lg">{{ heading() }}</h2>
          @if (description()) {
            <p class="text-body-md text-on-surface-variant">{{ description() }}</p>
          }
        </div>
        <ng-content />
      </div>
    </dialog>
  `,
})
export class BottomSheet {
  readonly heading = input.required<string>();
  readonly description = input('');
  readonly open = model(false);
  private readonly sheet = viewChild.required<ElementRef<HTMLDialogElement>>('sheet');

  constructor() {
    effect(() => {
      const dialog = this.sheet().nativeElement;
      if (this.open() && !dialog.open) dialog.showModal();
      if (!this.open() && dialog.open) dialog.close();
    });
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.sheet().nativeElement) this.open.set(false);
  }
}
