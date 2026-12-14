// One command for developing on a physical iPhone over Tailscale: start (or reuse) the dev server,
// check that the address the phone will use reaches it, then launch the app on the phone.
// JavaScript changes then hot-reload. Pass --build after a native change (Swift, Kotlin, Info.plist,
// the asset catalog or a Nitro spec) to rebuild and install first.
import process from "node:process";
import { parseArgs } from "node:util";
import { cleartextAdvice } from "../src/lib/auth/cleartext";

const { values } = parseArgs({
  args: process.argv.slice(2),
  options: { device: { type: "string" }, build: { type: "boolean" } },
});
const PORT = 8081;

async function output(command: string[]): Promise<string> {
  const child = Bun.spawn(command, { stdout: "pipe", stderr: "pipe" });
  const [text, status] = await Promise.all([new Response(child.stdout).text(), child.exited]);
  if (status !== 0) throw new Error(`${command.join(" ")} failed`);
  return text;
}

/** The address the phone reaches this Mac at: the Tailscale MagicDNS name, over http. */
async function serverUrl(): Promise<string> {
  const configured = process.env.NITRO_DEV_SERVER_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  try {
    const status = JSON.parse(await output(["tailscale", "status", "--json"])) as {
      Self?: { DNSName?: string };
    };
    const name = status.Self?.DNSName?.replace(/\.$/, "");
    if (name) return `http://${name}:${PORT}`;
  } catch {
    // Handled below.
  }
  throw new Error(
    "Set NITRO_DEV_SERVER_URL to http://<this Mac's *.ts.net name>:8081, or start Tailscale so the name can be read.",
  );
}

type Device = {
  identifier: string;
  hardwareProperties: { udid?: string; reality?: string };
  deviceProperties: { name?: string };
  connectionProperties: { tunnelState?: string };
};

async function findDevice(requested: string | undefined): Promise<string> {
  const wanted = requested ?? process.env.PAGES_DEVICE;
  const file = `${process.env.TMPDIR ?? "/tmp"}/pages-devices-${process.pid}.json`;
  await output(["xcrun", "devicectl", "list", "devices", "--json-output", file]);
  const listed = (await Bun.file(file).json()) as { result: { devices: Device[] } };
  const phones = listed.result.devices.filter(
    (device) => device.hardwareProperties.reality === "physical",
  );
  const phone = wanted
    ? phones.find((p) => p.identifier === wanted || p.hardwareProperties.udid === wanted)
    : phones.length === 1
      ? phones[0]
      : undefined;
  if (!phone) {
    const names = phones.map((p) => `${p.deviceProperties.name} (${p.hardwareProperties.udid})`);
    throw new Error(
      `${wanted ? `No paired iPhone matches ${wanted}.` : "Pass --device <UDID> (or set PAGES_DEVICE)."} Paired iPhones: ${names.join(", ") || "none"}.`,
    );
  }
  if (phone.connectionProperties.tunnelState === "disconnected") {
    console.warn(
      `${phone.deviceProperties.name} is not connected right now. Unlock it and reconnect it (cable or the same network) if the launch fails.`,
    );
  }
  return phone.hardwareProperties.udid ?? phone.identifier;
}

async function answers(url: string): Promise<boolean> {
  try {
    return (await fetch(`${url}/client.js`, { signal: AbortSignal.timeout(2000) })).ok;
  } catch {
    return false;
  }
}

async function waitFor(url: string, seconds: number): Promise<boolean> {
  for (let waited = 0; waited < seconds; waited += 1) {
    if (await answers(url)) return true;
    await Bun.sleep(1000);
  }
  return false;
}

const url = await serverUrl();
const advice = cleartextAdvice(url);
if (advice) throw new Error(`NITRO_DEV_SERVER_URL: ${advice}`);
const device = await findDevice(values.device);
const environment = { ...process.env, NITRO_DEV_SERVER_URL: url };

const local = `http://localhost:${PORT}`;
const reused = await answers(local);
const server = reused
  ? undefined
  : Bun.spawn(["sh", "./scripts/nitro.sh", "start"], {
      env: environment,
      stdin: "inherit",
      stdout: "inherit",
      stderr: "inherit",
    });
console.log(
  reused ? `Using the dev server already running on :${PORT}.` : "Starting the dev server…",
);
process.on("SIGINT", () => {
  server?.kill();
  process.exit(130);
});

if (!(await waitFor(local, 120))) {
  server?.kill();
  throw new Error(`The dev server did not come up on :${PORT}.`);
}
if (!(await waitFor(url, 5))) {
  server?.kill();
  throw new Error(
    `The dev server runs, but ${url} does not reach it. Check that Tailscale is up and that the name resolves on this Mac; the phone uses the same address.`,
  );
}
console.log(`The phone will load JavaScript from ${url}.`);

const launcher = Bun.spawn(
  [
    process.execPath,
    "scripts/device.ts",
    "--device",
    device,
    ...(values.build ? [] : ["--launch-only"]),
  ],
  { env: environment, stdin: "inherit", stdout: "inherit", stderr: "inherit" },
);
if ((await launcher.exited) !== 0) {
  server?.kill();
  throw new Error(
    values.build
      ? "The build or launch failed."
      : "The launch failed. If the app is not installed on the phone yet, run again with --build.",
  );
}
console.log(
  server
    ? "App launched. Edit JavaScript and it hot-reloads; press q here to stop the server."
    : "App launched.",
);
await server?.exited;
