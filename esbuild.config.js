const esbuild = require("esbuild");

const watch = process.argv.includes("--watch");

const common = {
  entryPoints: ["src/behaviour.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  external: ["vscode"],
  outfile: "dist/behaviour.js",
  sourcemap: true,
  logLevel: "info",
  legalComments: "none",
  minify: false,
  target: ["node22"],
};

(async () => {
  try {
    if (watch) {
      const ctx = await esbuild.context(common);
      await ctx.watch();
      console.log("Watching… (esbuild context API)");
    } else {
      await esbuild.build(common);
      console.log("Built.");
    }
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();