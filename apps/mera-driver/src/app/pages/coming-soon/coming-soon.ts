import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { NavLinkDef } from '../../core/navigation/nav.config';

/**
 * Placeholder for a public page that is registered in docs/mera-driver/navigation/routes.md
 * but not built yet, so its links do not land on the 404 page. Driven by route data:
 * `titleKey` (required), `bodyKey` and `actions` (optional), all copy keys.
 * Kept out of search results until the real page replaces it.
 */
@Component({
  selector: 'md-coming-soon',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './coming-soon.html',
  styleUrl: './coming-soon.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ComingSoon {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  private readonly transloco = inject(TranslocoService);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);

  protected readonly titleKey = this.data['titleKey'] as string;
  protected readonly bodyKey = (this.data['bodyKey'] as string | undefined) ?? 'pages.comingSoon.body';
  protected readonly actions = (this.data['actions'] as NavLinkDef[] | undefined) ?? [];

  constructor() {
    this.transloco
      .selectTranslate(this.titleKey)
      .pipe(takeUntilDestroyed())
      .subscribe((text) => this.title.setTitle(`${text} · ${this.transloco.translate('common.brand')}`));
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    inject(DestroyRef).onDestroy(() => this.meta.removeTag("name='robots'"));
  }
}
