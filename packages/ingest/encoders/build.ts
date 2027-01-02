import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const directory = dirname(fileURLToPath(import.meta.url));
const artifact = join(directory, "dist/pages_encoders.wasm");
const stamp = join(directory, "dist/inputs.sha256");

/** Hash of every file the WASM is compiled from, including this script's cargo flags. */
async function hashInputs() {
  const sources = (await readdir(join(directory, "src"), { recursive: true }))
    .filter((file) => file.endsWith(".rs"))
    .sort()
    .map((file) => `src/${file}`);
  const hash = createHash("sha256");
  for (const file of ["build.ts", "Cargo.toml", "Cargo.lock", ...sources]) {
    hash.update(`${file}\0`).update(await readFile(join(directory, file)));
  }
  return hash.digest("hex");
}

const readStamp = () => readFile(stamp, "utf8").catch(() => undefined);
const inputs = await hashInputs();

// An artifact restored from CI's cache or left by an earlier build needs neither cargo nor Rust.
if (existsSync(artifact) && (await readStamp()) === inputs) {
  console.log("pages_encoders.wasm is up to date.");
  process.exit(0);
}

const child = spawn(
  "cargo",
  [
    "build",
    "--locked",
    "--release",
    "--target",
    "wasm32-unknown-unknown",
    "--target-dir",
    join(directory, "target"),
  ],
  { cwd: directory, stdio: "inherit" },
);
const status = await new Promise<number>((resolve, reject) => {
  child.once("error", reject);
  child.once("exit", (code) => resolve(code ?? 1));
});
if (status !== 0) {
  process.exit(status);
}
await mkdir(join(directory, "dist"), { recursive: true });
// Without a stamp an interrupted copy is rebuilt instead of trusted.
await rm(stamp, { force: true });
await copyFile(
  join(directory, "target/wasm32-unknown-unknown/release/pages_encoders.wasm"),
  artifact,
);
await writeFile(stamp, inputs);
