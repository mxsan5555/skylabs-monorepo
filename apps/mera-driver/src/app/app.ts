import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Root shell. Renders the routed page via <router-outlet>; providers live in app.config.ts. */
@Component({
  imports: [RouterOutlet],
  selector: 'md-root',
  template: '<router-outlet></router-outlet>',
})
export class App {}
