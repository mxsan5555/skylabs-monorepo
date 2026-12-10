import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { RouteFallback } from '../components/loading-skeleton/page-skeletons';

/**
 * Centered, minimal shell for auth screens (sign-in, otp). No app header/footer
 * — just a narrow column on the themed background. Marks auth routes noindex
 * (React 19 hoists the tag to <head> and removes it when leaving).
 */
export function AuthLayout() {
  return (
    <div className="auth-layout">
      <meta name="robots" content="noindex" />
      <main className="auth-layout__inner">
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
