import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

export const VoucherCodeParamSchema = z.object({ code: z.string().min(1).max(64) });

/** The Orders page's Service Scanned / Product Delivered tiles open these histories. */
export const VoucherHistoryQuerySchema = z.object({
  type: z.enum(['services', 'products']),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(200).optional(),
});

export const VoucherVerifySchema = z
  .object({ code: z.string().trim().min(1).max(64) })
  .strict()
  .openapi('VoucherVerify');

export const VoucherShipSchema = z
  .object({
    carrier: z.string().trim().min(1).max(200),
    trackingNumber: z.string().trim().min(1).max(200),
  })
  .strict()
  .openapi('VoucherShip');

export const VoucherDeliveryEvidenceSchema = z
  .object({ note: z.string().max(1000).optional() })
  .openapi('VoucherDeliveryEvidence');
