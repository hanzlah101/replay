// Runs every app in `apps/*` that has a `dev` script, side by side in mprocs.
// New apps are picked up automatically: add a `dev` script and run `bun dev`.
import { Glob } from "bun";

const hasDevScript = (pkg: unknown) =>
  typeof pkg === "object" &&
  pkg !== null &&
  "scripts" in pkg &&
  typeof pkg.scripts === "object" &&
  pkg.scripts !== null &&
  "dev" in pkg.scripts;

const apps: string[] = [];
for await (const path of new Glob("apps/*/package.json").scan()) {
  const pkg: unknown = await Bun.file(path).json();
  if (hasDevScript(pkg)) {
    apps.push(path.replace("/package.json", ""));
  }
}
apps.sort();

if (apps.length === 0) {
  throw new Error("No app in apps/* has a `dev` script.");
}

const proc = Bun.spawn(
  [
    "mprocs",
    "--names",
    apps.map((dir) => dir.replace("apps/", "")).join(","),
    ...apps.map((dir) => `bun run --cwd ${dir} dev`),
  ],
  { stdio: ["inherit", "inherit", "inherit"] }
);
process.exit(await proc.exited);
