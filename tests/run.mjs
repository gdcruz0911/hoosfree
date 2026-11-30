import { build } from "esbuild";
import { pathToFileURL } from "node:url";
await build({
  entryPoints: ["tests/schedule.test.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: ".sites-runtime/schedule.test.mjs",
});
await import(
  pathToFileURL(process.cwd() + "/.sites-runtime/schedule.test.mjs").href
);
