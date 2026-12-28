import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// Register all Material 3 web components once; the blue theme CSS loads via project.json `styles`.
import '@skylabs-monorepo/shared-ui';
import { applyTheme } from '@skylabs-monorepo/shared-ui';

applyTheme('light');

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
