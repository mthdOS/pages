import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { resolveAuthOrigin } from "./origin";
import { nativeAuthClient, cookieHeader } from "./client";
import { createCredentialStorage } from "./storage";
import { installAuthLifecycle } from "./lifecycle";
import { protectedCredentials } from "../platform";
export { resolveAuthOrigin };
installAuthLifecycle();
export const authClient = createAuthClient({
  baseURL: resolveAuthOrigin(),
  plugins: [emailOTPClient(), nativeAuthClient(protectedCredentials)],
});
export function getAuthCookie(): string {
  return cookieHeader(createCredentialStorage(protectedCredentials).getItem("better-auth_cookie"));
}
