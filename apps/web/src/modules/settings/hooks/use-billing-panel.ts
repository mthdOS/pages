"use client";

import { useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { logClientError } from "@kyomi/reader/lib/errors";
import { toastManager } from "@kyomi/ui/components/toast";
import { useAuth } from "@integrations/better-auth/provider";
import {
  billingInvoicesQueryKey,
  billingQueryKey,
  createBillingPortalUrl,
  createProCheckoutUrl,
  getBillingEntitlements,
  listBillingInvoices,
} from "../lib/billing/api";

export function useBillingPanel() {
  const { user } = useAuth();

  const entitlementsQuery = useQuery({
    queryKey: billingQueryKey(),
    queryFn: async () => {
      try {
        return await getBillingEntitlements();
      } catch (error) {
        logClientError("settings.billing.entitlements", error);
        throw error;
      }
    },
    enabled: Boolean(user?.id),
    retry: 1,
  });

  const entitlements = entitlementsQuery.data;
  const hasBillingAccount = Boolean(entitlements?.billingEnabled && entitlements.hasBillingAccount);

  const invoicesQuery = useQuery({
    queryKey: billingInvoicesQueryKey(),
    queryFn: async () => {
      try {
        return await listBillingInvoices();
      } catch (error) {
        logClientError("settings.billing.invoices", error);
        throw error;
      }
    },
    enabled: hasBillingAccount,
    retry: 1,
  });

  // Both leave the app for Polar, so the button keeps spinning until the page changes.
  const checkoutMutation = useMutation({
    mutationFn: createProCheckoutUrl,
    onSuccess: (url) => window.location.assign(url),
    onError: (error) => {
      logClientError("settings.billing.checkout", error);
      toastManager.add({ title: "Unable to start checkout", type: "error" });
    },
  });

  const portalMutation = useMutation({
    mutationFn: createBillingPortalUrl,
    onSuccess: (url) => window.location.assign(url),
    onError: (error) => {
      logClientError("settings.billing.portal", error);
      toastManager.add({ title: "Unable to open billing", type: "error" });
    },
  });

  const resetCheckout = checkoutMutation.reset;
  const resetPortal = portalMutation.reset;
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        resetCheckout();
        resetPortal();
      }
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [resetCheckout, resetPortal]);

  return {
    entitlements,
    planStatus: entitlementsQuery.isPending
      ? ("loading" as const)
      : entitlements
        ? ("ready" as const)
        : ("error" as const),
    retryPlan: () => void entitlementsQuery.refetch(),
    isRetryingPlan: entitlementsQuery.isFetching,
    hasBillingAccount,
    invoices: invoicesQuery.data,
    isInvoicesLoading: hasBillingAccount && invoicesQuery.isPending,
    isInvoicesError: invoicesQuery.isError,
    startCheckout: () => checkoutMutation.mutate(),
    isStartingCheckout: checkoutMutation.isPending || checkoutMutation.isSuccess,
    openPortal: () => portalMutation.mutate(),
    isOpeningPortal: portalMutation.isPending || portalMutation.isSuccess,
  };
}
