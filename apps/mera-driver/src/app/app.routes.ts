import { Routes } from '@angular/router';

export const appRoutes: Routes = [
  {
    path: 'showcase',
    title: 'Component showcase · mera-driver',
    loadComponent: () => import('./pages/showcase/showcase').then((m) => m.Showcase),
  },
  { path: '', pathMatch: 'full', redirectTo: 'showcase' },
  { path: '**', redirectTo: 'showcase' },
];
