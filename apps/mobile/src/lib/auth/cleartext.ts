/**
 * Hosts the app may reach over plain `http://`, which mirror `NSAppTransportSecurity` in
 * `ios/Pages/Info.plist`: local-network names and addresses, and Tailscale MagicDNS names.
 * A Tailscale address such as 100.110.45.117 is not local, so iOS blocks it; use the host's
 * `*.ts.net` name instead.
 */
const PRIVATE_V4 = [/^10\./, /^127\./, /^169\.254\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./];
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

export function isCleartextAllowed(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host === "::1" || !host.includes(".")) return true;
  if (host.endsWith(".local") || host === "ts.net" || host.endsWith(".ts.net")) return true;
  return IPV4.test(host) && PRIVATE_V4.some((range) => range.test(host));
}

/** Why iOS would refuse this `http://` origin, or null when it is fine to use. */
export function cleartextAdvice(origin: string): string | null {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" || isCleartextAllowed(url.hostname)) return null;
  return `${url.origin} is plain http to a host that iOS App Transport Security blocks. Use an https origin, or the host's *.ts.net name or a local-network address.`;
}
