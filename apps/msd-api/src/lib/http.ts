import type { Response } from 'express';
import type { ApiEnvelope } from '@skylabs-monorepo/shared-types';

export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'SERVICE_UNAVAILABLE'
  | 'CONFLICT'
  | 'BAD_REQUEST'
  | 'PAYLOAD_TOO_LARGE'
  | 'MEMBER_SUSPENDED'
  | 'MEMBER_INACTIVE_READ_ONLY'
  | 'MEMBER_NOT_SUSPENDED'
  | 'DOCUMENT_NUMBER_IN_USE'
  | 'DEAL_NOT_READY'
  | 'LAST_PACKAGE'
  | 'DEAL_LIMIT_REACHED'
  | 'DEAL_SOLD_OUT'
  | 'ROLE_MANAGEMENT_LOCKED'
  | 'UPSTREAM_ERROR';

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  MEMBER_SUSPENDED: 403,
  MEMBER_INACTIVE_READ_ONLY: 403,
  ROLE_MANAGEMENT_LOCKED: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  MEMBER_NOT_SUSPENDED: 409,
  DOCUMENT_NUMBER_IN_USE: 409,
  LAST_PACKAGE: 409,
  DEAL_LIMIT_REACHED: 409,
  DEAL_SOLD_OUT: 409,
  DEAL_NOT_READY: 422,
  VALIDATION_ERROR: 422,
  RATE_LIMITED: 429,
  SERVER_ERROR: 500,
  UPSTREAM_ERROR: 502,
  SERVICE_UNAVAILABLE: 503,
};

/** Thrown from services/routes; caught by middleware/errorHandler.ts and translated to the envelope. */
export class ApiError extends Error {
  code: ErrorCode;
  details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

export function sendData<T>(
  res: Response,
  data: T,
  opts: { status?: number; meta?: ApiEnvelope<T>['meta'] } = {},
): void {
  const body: ApiEnvelope<T> = { data, error: null, ...(opts.meta ? { meta: opts.meta } : {}) };
  res.status(opts.status ?? 200).json(body);
}
  
export function sendError(res: Response, code: ErrorCode, message: string, details?: unknown): void {
  const body: ApiEnvelope<null> = { data: null, error: { code, message, details } };
  res.status(STATUS_BY_CODE[code]).json(body);
}
