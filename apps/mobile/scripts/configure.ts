// Only these explicitly public settings crosses from dotenv into the native JavaScript bundle.
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";
const directory = new URL("../.nitro/", import.meta.url);
await mkdir(directory, { recursive: true });
/** The host the development server runs on; a phone reaches the local API at the same host. */
function developmentHost(url: string | undefined): string | undefined {
  try {
    return url ? new URL(url).hostname : undefined;
  } catch {
    return undefined;
  }
}
const publicSettings = {
  AUTH_ORIGIN: process.env.EXPO_PUBLIC_AUTH_ORIGIN,
  NATIVE_READER: process.env.EXPO_PUBLIC_PAGES_NATIVE_READER,
  READER_FIXTURE: process.env.EXPO_PUBLIC_PAGES_READER_FIXTURE,
  READER_METRICS: process.env.EXPO_PUBLIC_PAGES_READER_METRICS,
  DEV_HOST: developmentHost(process.env.NITRO_DEV_SERVER_URL),
};
await writeFile(
  new URL("public-config.ts", directory),
  "// Generated public build configuration.\n" +
    Object.entries(publicSettings)
      .map(
        ([key, value]) =>
          `export const ${key}: string | undefined = ${JSON.stringify(value) ?? "undefined"};`,
      )
      .join("\n") +
    "\n",
);
