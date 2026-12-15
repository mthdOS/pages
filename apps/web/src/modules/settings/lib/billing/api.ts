import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import { readResponseErrorSummary } from "@kyomi/reader/lib/errors";
import { apiJson, buildForwardHeaders } from "@lib/api";

/** The signed-in user's plan, as `GET /api/v1/me/billing` returns it. */
const billingEntitlementsSchema = z.object({
  billingEnabled: z.boolean(),
  plan: z.enum(["free", "pro"]),
  hasBillingAccount: z.boolean(),
  subscription: z
    .object({
      status: z.enum(["active", "trialing"]),
      currentPeriodEnd: z.string(),
      cancelAtPeriodEnd: z.boolean(),
      trialEnd: z.string().nullable(),
    })
    .nullable(),
});

export type BillingEntitlements = z.infer<typeof billingEntitlementsSchema>;

/** The fields of a Polar customer order the invoice table shows. Amounts are in minor units. */
const billingInvoiceSchema = z.object({
  id: z.string(),
  created_at: z.string(),
  status: z.string(),
  total_amount: z.number(),
  currency: z.string(),
  description: z.string(),
});

const billingInvoiceListSchema = z.object({ items: z.array(billingInvoiceSchema) });

export type BillingInvoice = z.infer<typeof billingInvoiceSchema>;

const redirectSchema = z.object({ url: z.url() });

export function billingQueryKey() {
  return ["billing", "entitlements"] as const;
}

export function billingInvoicesQueryKey() {
  return ["billing", "invoices"] as const;
}

export const getBillingEntitlements = createServerFn({ method: "GET" }).handler(
  async (): Promise<BillingEntitlements> => {
    const headers = buildForwardHeaders(getRequestHeaders());
    const data = await apiJson<unknown>("/api/v1/me/billing", { headers });
    return billingEntitlementsSchema.parse(data);
  },
);

async function authJson(path: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(path, { credentials: "include", ...init });
  if (!response.ok) {
    throw new Error(await readResponseErrorSummary(response));
  }
  return response.json();
}

/** A Polar checkout for Pro. Polar shows the price; nothing here names one. */
export async function createProCheckoutUrl(): Promise<string> {
  const data = await authJson("/api/auth/checkout", {
    body: JSON.stringify({ slug: "pro", redirect: false }),
    headers: { "content-type": "application/json" },
    method: "POST",
  });
  return redirectSchema.parse(data).url;
}

/** Polar's customer portal, where people change their card, cancel, and download invoices. */
export async function createBillingPortalUrl(): Promise<string> {
  const data = await authJson("/api/auth/customer/portal", {
    body: JSON.stringify({ redirect: false }),
    headers: { "content-type": "application/json" },
    method: "POST",
  });
  return redirectSchema.parse(data).url;
}

/** The latest orders. Only call this for users with a billing account: Polar fails otherwise. */
export async function listBillingInvoices(): Promise<BillingInvoice[]> {
  const data = await authJson("/api/auth/customer/orders/list?limit=10", { method: "GET" });
  return billingInvoiceListSchema.parse(data).items;
}
