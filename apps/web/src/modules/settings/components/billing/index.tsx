"use client";

import { CheckIcon, CreditCardIcon, ReceiptBillIcon } from "@kyomi/ui/icons/blode";
import { Badge } from "@kyomi/ui/components/badge";
import { Button } from "@kyomi/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@kyomi/ui/components/empty";
import { Frame, FramePanel } from "@kyomi/ui/components/frame";
import { Skeleton } from "@kyomi/ui/components/skeleton";
import { SidebarMenuButton, SidebarMenuItem } from "@kyomi/ui/components/sidebar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@kyomi/ui/components/table";
import { usePreferredLocale } from "@lib/locale";
import { useBillingPanel } from "../../hooks/use-billing-panel";
import type { BillingEntitlements, BillingInvoice } from "../../lib/billing/api";
import { SettingHeading, SettingSubHeading } from "../appearance/headings";

const billingSection = {
  description: "Review your plan, payment method, and invoices.",
  icon: ReceiptBillIcon,
  name: "Billing",
} as const;

/**
 * What every account gets today. Keep this list to what the app does: no quotas, and no prices,
 * which Polar shows at checkout.
 */
const freePlanFeatures = [
  "Follow any RSS feed",
  "Organize feeds into folders",
  "Read articles in the reader",
  "Save articles to read later",
] as const;

type BillingPageNavProps = {
  isActive: boolean;
  onSelect: () => void;
};

export function BillingPageNav({ isActive, onSelect }: BillingPageNavProps) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={isActive} onClick={onSelect}>
        <ReceiptBillIcon />
        <span>{billingSection.name}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

type BillingPanel = ReturnType<typeof useBillingPanel>;

const invoiceStatusLabels: Record<BillingInvoice["status"], string> = {
  draft: "Draft",
  pending: "Pending",
  paid: "Paid",
  refunded: "Refunded",
  partially_refunded: "Partly refunded",
  void: "Void",
};

const invoiceStatusVariants: Record<BillingInvoice["status"], "success" | "warning" | "secondary"> =
  {
    draft: "secondary",
    pending: "warning",
    paid: "success",
    refunded: "secondary",
    partially_refunded: "secondary",
    void: "secondary",
  };

function formatDate(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }
  return new Intl.DateTimeFormat([locale, "en"], { dateStyle: "medium" }).format(date);
}

function formatAmount(minorUnits: number, currency: string, locale: string) {
  try {
    const format = new Intl.NumberFormat([locale, "en"], {
      currency: currency.toUpperCase(),
      style: "currency",
    });
    const decimals = format.resolvedOptions().maximumFractionDigits ?? 2;
    return format.format(minorUnits / 10 ** decimals);
  } catch {
    return `${(minorUnits / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

function planSummary(entitlements: BillingEntitlements, locale: string) {
  const subscription = entitlements.subscription;
  if (entitlements.plan === "pro" && subscription) {
    if (subscription.status === "trialing" && subscription.trialEnd) {
      return `Your trial ends on ${formatDate(subscription.trialEnd, locale)}.`;
    }
    if (subscription.cancelAtPeriodEnd) {
      return `Canceled. You keep Pro until ${formatDate(subscription.currentPeriodEnd, locale)}.`;
    }
    return `Renews on ${formatDate(subscription.currentPeriodEnd, locale)}.`;
  }
  if (!entitlements.billingEnabled) {
    return "Kyomi doesn’t charge for anything yet, so every account is on the free plan.";
  }
  return "You’re on the free plan.";
}

export function BillingPagePanel() {
  const billing = useBillingPanel();

  return (
    <div className="space-y-8">
      <section className="space-y-1">
        <h2 className="font-semibold text-foreground text-xl leading-8">{billingSection.name}</h2>
        <p className="text-muted-foreground text-sm">{billingSection.description}</p>
      </section>

      <PlanSection billing={billing} />
      <PaymentMethodSection billing={billing} />
      <InvoicesSection billing={billing} />
    </div>
  );
}

function PlanSection({ billing }: { billing: BillingPanel }) {
  const locale = usePreferredLocale();
  const { entitlements } = billing;
  const isPro = entitlements?.plan === "pro";

  return (
    <section className="space-y-3">
      <SettingHeading title="Plan" description="The plan this account is on." />
      <Frame className="w-full">
        <FramePanel className="space-y-5">
          {billing.planStatus === "loading" ? (
            <div aria-busy className="space-y-2" role="status">
              <span className="sr-only">Loading your plan</span>
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </div>
          ) : entitlements ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-base text-foreground">{isPro ? "Pro" : "Free"}</p>
                <Badge className="font-semibold tracking-wider" size="sm" variant="success">
                  {entitlements.subscription?.status === "trialing" ? "Trial" : "Current"}
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm">{planSummary(entitlements, locale)}</p>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3" role="alert">
              <p className="text-muted-foreground text-sm">We couldn’t load your plan.</p>
              <Button
                loading={billing.isRetryingPlan}
                onClick={billing.retryPlan}
                shape="pill"
                size="sm"
                variant="secondary"
              >
                Try again
              </Button>
            </div>
          )}
          <ul
            aria-label={isPro ? "Included in Pro" : "Included in Free"}
            className="grid gap-2 sm:grid-cols-2"
          >
            {freePlanFeatures.map((feature) => (
              <li className="flex min-w-0 items-start gap-2 text-sm" key={feature}>
                <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                <span className="min-w-0 text-foreground">{feature}</span>
              </li>
            ))}
          </ul>
        </FramePanel>

        <PlanActions billing={billing} />
      </Frame>
    </section>
  );
}

function PlanActions({ billing }: { billing: BillingPanel }) {
  const { entitlements } = billing;

  if (billing.planStatus !== "ready") {
    return null;
  }

  if (entitlements?.plan === "pro") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <SettingSubHeading
          title="Manage subscription"
          description="Change your card, cancel, or download invoices with Polar."
        />
        <Button
          loading={billing.isOpeningPortal}
          onClick={billing.openPortal}
          shape="pill"
          size="sm"
          variant="secondary"
        >
          Manage billing
        </Button>
      </div>
    );
  }

  const canUpgrade = Boolean(entitlements?.billingEnabled);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <SettingSubHeading
        title={canUpgrade ? "Kyomi Pro" : "Paid plans"}
        description={
          canUpgrade
            ? "You’ll see the price before you pay. Checkout is handled by Polar."
            : "Not available yet. They’ll appear here when they launch."
        }
      />
      <Button
        disabled={!canUpgrade}
        loading={billing.isStartingCheckout}
        onClick={billing.startCheckout}
        shape="pill"
        size="sm"
        variant={canUpgrade ? "default" : "secondary"}
      >
        Upgrade plan
      </Button>
    </div>
  );
}

function PaymentMethodSection({ billing }: { billing: BillingPanel }) {
  const { entitlements, planStatus } = billing;
  let title = "No payment method";
  let description = entitlements?.billingEnabled
    ? "You’ll add one at checkout when you upgrade."
    : "You won’t need one while Kyomi is free.";
  if (planStatus === "loading") {
    title = "Loading…";
    description = "Checking your billing details.";
  } else if (planStatus === "error") {
    title = "Unavailable";
    description = "This shows once your plan loads.";
  } else if (billing.hasBillingAccount) {
    title = "Managed by Polar";
    description = "Polar keeps your card details. Kyomi never sees them.";
  }

  return (
    <section className="space-y-3">
      <SettingHeading title="Payment method" description="The card used for paid plans." />
      <Frame className="w-full">
        <FramePanel className="p-0">
          <Empty size="sm">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CreditCardIcon />
              </EmptyMedia>
              <EmptyTitle>{title}</EmptyTitle>
              <EmptyDescription>{description}</EmptyDescription>
            </EmptyHeader>
            {billing.hasBillingAccount ? (
              <EmptyContent>
                <Button
                  loading={billing.isOpeningPortal}
                  onClick={billing.openPortal}
                  shape="pill"
                  size="sm"
                  variant="secondary"
                >
                  Update payment method
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
        </FramePanel>
      </Frame>
    </section>
  );
}

function InvoicesSection({ billing }: { billing: BillingPanel }) {
  const locale = usePreferredLocale();
  const invoices = billing.invoices ?? [];

  let emptyMessage: string | null = null;
  if (billing.planStatus === "loading" || billing.isInvoicesLoading) {
    emptyMessage = "Loading invoices…";
  } else if (billing.planStatus === "error") {
    emptyMessage = "Invoices show once your plan loads.";
  } else if (billing.isInvoicesError) {
    emptyMessage = "We couldn’t load your invoices. Try again later.";
  } else if (invoices.length === 0) {
    emptyMessage = "No invoices yet. You haven’t been charged.";
  }

  return (
    <section className="space-y-3">
      <SettingHeading title="Invoices" description="Receipts for past payments." />
      <Frame className="w-full pb-0">
        <Table variant="card">
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {emptyMessage ? (
              <TableRow>
                <TableCell className="text-muted-foreground" colSpan={4}>
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(invoice.created_at, locale)}
                  </TableCell>
                  <TableCell className="min-w-0">{invoice.description}</TableCell>
                  <TableCell>
                    <Badge size="sm" variant={invoiceStatusVariants[invoice.status] ?? "secondary"}>
                      {invoiceStatusLabels[invoice.status] ?? invoice.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatAmount(invoice.total_amount, invoice.currency, locale)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Frame>
    </section>
  );
}
