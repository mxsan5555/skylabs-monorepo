import { Routes } from '@angular/router';

/**
 * Static review routes. Inputs bind from route params and `data` (withComponentInputBinding),
 * so one page component serves each of its design states.
 */
const TITLE = ' · MeraDriver';

const authRoutes: Routes = [
  { path: '', title: 'Welcome' + TITLE, loadComponent: () => import('./pages/auth/role-choice').then((m) => m.RoleChoice) },
  { path: 'language', title: 'Pick a language' + TITLE, data: { sheet: true }, loadComponent: () => import('./pages/auth/role-choice').then((m) => m.RoleChoice) },
  { path: 'register/:role', title: 'Register' + TITLE, loadComponent: () => import('./pages/auth/register').then((m) => m.Register) },
  { path: 'register/:role/phone-error', title: 'Register' + TITLE, data: { state: 'phone-error' }, loadComponent: () => import('./pages/auth/register').then((m) => m.Register) },
  { path: 'register/:role/email-error', title: 'Register' + TITLE, data: { state: 'email-error' }, loadComponent: () => import('./pages/auth/register').then((m) => m.Register) },
  { path: 'sign-in', title: 'Sign in' + TITLE, loadComponent: () => import('./pages/auth/sign-in').then((m) => m.SignIn) },
  { path: 'pick-role', title: 'Pick a role' + TITLE, loadComponent: () => import('./pages/auth/pick-role').then((m) => m.PickRole) },
  { path: 'verify', title: 'Enter your code' + TITLE, loadComponent: () => import('./pages/auth/verify').then((m) => m.Verify) },
  { path: 'verify/email', title: 'Enter your code' + TITLE, data: { channel: 'email' }, loadComponent: () => import('./pages/auth/verify').then((m) => m.Verify) },
  { path: 'verify/success', title: 'You are in' + TITLE, data: { state: 'success' }, loadComponent: () => import('./pages/auth/verify').then((m) => m.Verify) },
  { path: 'verify/error', title: 'Wrong code' + TITLE, data: { state: 'error' }, loadComponent: () => import('./pages/auth/verify').then((m) => m.Verify) },
  { path: 'verify/expired', title: 'Code expired' + TITLE, data: { state: 'expired' }, loadComponent: () => import('./pages/auth/verify').then((m) => m.Verify) },
  { path: 'verify/change', title: 'Change phone or email' + TITLE, data: { sheet: true, channel: 'email' }, loadComponent: () => import('./pages/auth/verify').then((m) => m.Verify) },
];

const account = () => import('./pages/driver/account').then((m) => m.Account);
const driverRoutes: Routes = [
  { path: 'welcome', title: 'Welcome driver' + TITLE, loadComponent: () => import('./pages/driver/welcome').then((m) => m.DriverWelcome) },
  { path: 'account', title: 'Account' + TITLE, data: { variant: 'first-time' }, loadComponent: account },
  { path: 'account/draft', title: 'Account' + TITLE, data: { variant: 'draft' }, loadComponent: account },
  { path: 'account/kyc-pending', title: 'Account' + TITLE, data: { variant: 'kyc-pending' }, loadComponent: account },
  { path: 'account/verified', title: 'Account' + TITLE, data: { variant: 'verified' }, loadComponent: account },
  { path: 'account/switch-customer', title: 'Account' + TITLE, data: { variant: 'switch-customer' }, loadComponent: account },
  { path: 'kyc-changes', title: 'Application' + TITLE, loadComponent: () => import('./pages/driver/kyc-changes').then((m) => m.KycChanges) },
];

const payment = () => import('./pages/application/payment').then((m) => m.ApplicationPayment);
const status = () => import('./pages/application/payment-status').then((m) => m.PaymentStatus);
const applicationRoutes: Routes = [
  { path: 'details', title: 'Your details' + TITLE, loadComponent: () => import('./pages/application/details-hub').then((m) => m.DetailsHub) },
  { path: 'details/:section', title: 'Your details' + TITLE, loadComponent: () => import('./pages/application/details-section').then((m) => m.DetailsSectionPage) },
  { path: 'documents', title: 'Documents' + TITLE, loadComponent: () => import('./pages/application/documents-hub').then((m) => m.DocumentsHub) },
  { path: 'documents/:kind', title: 'Documents' + TITLE, loadComponent: () => import('./pages/application/document-form').then((m) => m.DocumentForm) },
  { path: 'preferences', title: 'Job preferences' + TITLE, loadComponent: () => import('./pages/application/preferences').then((m) => m.ApplicationPreferences) },
  { path: 'submit', title: 'Submit application' + TITLE, loadComponent: () => import('./pages/application/submit').then((m) => m.ApplicationSubmit) },
  { path: 'payment', title: 'Pay fee' + TITLE, data: { mode: 'gateway' }, loadComponent: payment },
  { path: 'payment/card', title: 'Card payment' + TITLE, data: { mode: 'card' }, loadComponent: payment },
  { path: 'payment/pending', title: 'Payment pending' + TITLE, data: { status: 'pending' }, loadComponent: status },
  { path: 'payment/failed', title: 'Payment failed' + TITLE, data: { status: 'failed' }, loadComponent: status },
  { path: 'payment/success', title: 'Payment receipt' + TITLE, data: { status: 'success' }, loadComponent: status },
  { path: 'submitted', title: 'Application status' + TITLE, data: { status: 'kyc-waiting' }, loadComponent: status },
];

const accountRoutes: Routes = [
  { path: 'customer', title: 'Account' + TITLE, data: { variant: 'customer' }, loadComponent: account },
  { path: 'language', title: 'Language' + TITLE, data: { audience: 'driver' }, loadComponent: () => import('./pages/account/language').then((m) => m.LanguagePage) },
  { path: 'language/customer', title: 'Pick a language' + TITLE, data: { audience: 'customer' }, loadComponent: () => import('./pages/account/language').then((m) => m.LanguagePage) },
  { path: ':page', title: 'Account' + TITLE, loadComponent: () => import('./pages/account/settings').then((m) => m.AccountSettings) },
];

const appLayout = () => import('./layouts/app-layout').then((m) => m.AppLayout);

export const appRoutes: Routes = [
  { path: 'auth', loadComponent: () => import('./layouts/auth-layout').then((m) => m.AuthLayout), children: authRoutes },
  { path: 'driver', data: { variant: 'driver' }, loadComponent: appLayout, children: driverRoutes },
  { path: 'application', data: { variant: 'driver' }, loadComponent: appLayout, children: applicationRoutes },
  { path: 'account', data: { variant: 'driver' }, loadComponent: appLayout, children: accountRoutes },
  { path: 'screens', title: 'All screens · mera-driver', loadComponent: () => import('./pages/screens/screens-index').then((m) => m.ScreensIndex) },
  { path: 'showcase', title: 'Component showcase · mera-driver', loadComponent: () => import('./pages/showcase/showcase').then((m) => m.Showcase) },
  { path: '', pathMatch: 'full', redirectTo: 'screens' },
  { path: '**', redirectTo: 'screens' },
];
