import { OAUTH_REDIRECT_URI } from "@features/auth/lib/oauth";
import { isOAuthRedirect } from "@features/auth/lib/redirect";

// Keep the existing incoming-link bound and reject malformed escapes before decoding route parameters.
const MAX_PATH_LENGTH = 2048;

// The native auth browser session owns OAuth callbacks; they must never create an application route.
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (
    path.length > MAX_PATH_LENGTH ||
    /%(?![0-9a-f]{2})/i.test(path) ||
    isOAuthRedirect(path) ||
    path.startsWith(`${OAUTH_REDIRECT_URI}#`)
  ) {
    return initial ? "/" : null;
  }
  return path;
}
