import { Directive, ElementRef, HostListener, inject, input, signal } from '@angular/core';

/**
 * Shared behaviour of the header and footer popover buttons (language menu, app panel):
 * open state, direction, close on outside click, Escape closes and returns focus to the button.
 */
@Directive({ host: { '[class.is-up]': 'direction() === "up"' } })
export abstract class PopoverBase {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly direction = input<'down' | 'up'>('down');
  protected readonly open = signal(false);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }

  @HostListener('keydown.escape')
  protected onEscape(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.host.nativeElement.querySelector('button')?.focus();
  }
}
