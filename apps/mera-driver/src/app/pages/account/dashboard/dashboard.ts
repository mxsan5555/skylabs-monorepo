import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '@skylabs-monorepo/shared-auth/angular';
import { AdminPage } from '../../../admin/admin-page/admin-page';
import { StatTile } from '../../../components/stat-tile/stat-tile';
import { environment } from '../../../../environments/environment';
import { httpErrorMessage } from '../../../core/http-error';
interface Link {label:string;path:string}
const GENERIC_HINT='Within your permitted scope';
interface Summary {userName:string;role:string;cards:{key:string;title:string;value:number;money?:boolean;hint:string;path:string}[];actions:Link[];attention:Link[];records:{label:string;detail:string;path:string}[];gaps:string[]}
const CARD_ICONS: Record<string, string> = {
  drivers: 'group',
  review: 'fact_check',
  incomplete: 'pending_actions',
  missing: 'upload_file',
  assigned: 'assignment_ind',
  pending: 'schedule',
  issues: 'report_problem',
  completed: 'task_alt',
  bookings: 'directions_car',
  today: 'today',
  unassigned: 'person_search',
  confirmed: 'event_available',
  cancelled: 'event_busy',
  unpaid: 'receipt_long',
  upcoming: 'upcoming',
  ongoing: 'commute',
  outstanding: 'account_balance_wallet',
  collections: 'payments',
  commission: 'percent',
  customers: 'groups',
};
@Component({selector:'md-account-dashboard',imports:[AdminPage,RouterLink,StatTile],templateUrl:'./dashboard.html',schemas:[CUSTOM_ELEMENTS_SCHEMA]})
export class Dashboard {
  private readonly auth=inject(AuthService);private readonly http=inject(HttpClient);private readonly router=inject(Router);
  protected readonly summary=signal<Summary|null>(null);protected readonly loading=signal(true);protected readonly error=signal('');
  protected readonly userName=computed(()=>this.auth.bootstrap()?.user.name??'');
  private sequence=0;
  constructor(){effect(()=>{const userId=this.auth.bootstrap()?.user.id;this.sequence++;this.summary.set(null);if(userId)this.refresh();});}
  protected refresh(){const sequence=++this.sequence;this.loading.set(true);this.error.set('');this.summary.set(null);
    this.http.get<{data:Summary}>(`${environment.apiUrl}/dashboard`).subscribe({next:r=>{if(sequence!==this.sequence)return;this.summary.set(r.data);this.loading.set(false);},error:async e=>{const message=await httpErrorMessage(e);if(sequence!==this.sequence)return;this.error.set(message);this.loading.set(false);}});
  }
  protected value(card:Summary['cards'][number]){return card.money?new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(card.value/100):card.value.toLocaleString('en-IN');}
  protected icon(key:string){return CARD_ICONS[key]??'dashboard';}
  protected detail(hint:string){return hint===GENERIC_HINT?'':hint;}
  protected destination(path:string){return this.router.parseUrl(path);}
}
