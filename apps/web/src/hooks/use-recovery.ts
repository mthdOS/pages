"use client";

import { useLocation, useRouteContext } from "@tanstack/react-router";
import {
  getAuthRecoveryAction,
  getPathRecoveryAction,
  type RouteRecoveryAction,
} from "@lib/recovery";

/**
 * Where an error or not-found page sends the user, read from the router: the action follows the
 * resolved auth state, or the failing area when the session lookup itself failed.
 */
export function useRecoveryContext(): { recoveryAction: RouteRecoveryAction } {
  const pathname = useLocation({ select: (location) => location.pathname });
  // The failing route may not have a context at all (the session lookup that builds it failed).
  const authState = useRouteContext({ strict: false, select: (context) => context?.authState });

  return {
    recoveryAction: getAuthRecoveryAction(authState) ?? getPathRecoveryAction(pathname),
  };
}
