import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

/**
 * Reusable stat card displaying an icon badge, value, label, and an optional detail line.
 * Renders as a full-card link with a trailing arrow when `to` is provided, or plain text otherwise.
 */
@Component({
  selector: 'md-stat-tile',
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './stat-tile.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class StatTile {
  /** Material Symbols name for the badge. */
  readonly icon = input.required<string>();
  /** The number or state the card is about. */
  readonly value = input.required<string>();
  readonly label = input.required<string>();
  /** Optional second line (e.g. "9 live", a due date, a status reason). */
  readonly detail = input<string>();
  /** The page the whole card opens (path with optional query); without it the card is plain text. */
  readonly to = input<string>();

  private readonly router = inject(Router);
  protected readonly destination = computed(() => {
    const target = this.to();
    return target ? this.router.parseUrl(target) : null;
  });
}
