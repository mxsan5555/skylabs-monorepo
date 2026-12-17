import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

export const OtpPurposeSchema = z.enum(['login', 'signup', 'change_phone', 'change_email']).openapi('OtpPurpose');
export type OtpPurpose = z.infer<typeof OtpPurposeSchema>;

export const OtpRequestSchema = z
  .object({
    identifier: z.string().min(3).max(255).openapi({ example: 'user@example.com' }),
    purpose: OtpPurposeSchema.default('login'),
  })
  .strict()
  .openapi('OtpRequest');

export const OtpVerifySchema = z
  .object({
    identifier: z.string().min(3).max(255),
    otp: z.string().length(6).regex(/^\d{6}$/, 'OTP must be 6 digits'),
  })
  .strict()
  .openapi('OtpVerify');

export const AuthUserSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    email: z.string().email().nullable(),
    phone: z.string().nullable(),
    roles: z.array(z.string()),
  })
  .openapi('AuthUser');

export const AuthTokensResponseSchema = z
  .object({
    accessToken: z.string(),
    user: AuthUserSchema,
  })
  .openapi('AuthTokensResponse');

export const GoogleMobileLoginSchema = z
  .object({ idToken: z.string().min(20).max(4096) })
  .strict()
  .openapi('GoogleMobileLogin');

/** Optional body for native clients, which have no cookies: the refresh token travels here. */
export const RefreshTokenBodySchema = z
  .object({ refreshToken: z.string().min(1).max(512) })
  .strict()
  .openapi('RefreshTokenBody');

export const MobileAuthTokensResponseSchema = z
  .object({
    accessToken: z.string(),
    refreshToken: z.string(),
    user: AuthUserSchema,
  })
  .openapi('MobileAuthTokensResponse');

export const CsrfTokenResponseSchema = z
  .object({ csrfToken: z.string() })
  .openapi('CsrfTokenResponse');
