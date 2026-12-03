/// <reference types="vitest" />
import { resolve } from "node:path";
import camelCase from "camelcase";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";
import packageJson from "./package.json" with { type: "json" };

const packageName = packageJson.name.split("/").pop() || packageJson.name;

export default defineConfig({
  build: {
    lib: {
      entry: resolve(import.meta.dirname, "src/index.ts"),
      formats: ["es"],
      name: `${camelCase(packageName, { pascalCase: true })}`,
      fileName: (format) => {
        let name: string = "";
        switch (format) {
          case "es":
            name = `${packageName}.esm.js`;
            break;
        }
        return name;
      },
    },
    rolldownOptions: {
      output: { minify: true },
    },
    // minify: "esbuild",
  },
  // Declarations are emitted per module and the package's `types` entry points
  // at dist/index.d.ts; vite-plugin-dts 5 no longer bundles them into a single
  // file (the old `rollupTypes` option is gone), so the entry is not renamed.
  plugins: [dts()],
  test: {
    // scripts/check-age-gate.unit.mjs is the canonical copy of the age gate's
    // test, vendored byte-for-byte and run here so this copy cannot rot.
    include: ["test/**/*.test.ts", "scripts/**/*.unit.mjs"],
    environment: "node",
  },
});
