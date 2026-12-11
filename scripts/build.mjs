import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const isWatch = process.argv.includes("--watch");
const distDir = path.resolve("dist");

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyStaticAssets() {
  fs.mkdirSync(distDir, { recursive: true });

  copyFile("src/manifest.json", path.join(distDir, "manifest.json"));
  copyFile("src/popup/popup.html", path.join(distDir, "popup.html"));
  copyFile("src/popup/popup.css", path.join(distDir, "popup.css"));
  copyFile("src/options/options.html", path.join(distDir, "options.html"));
  copyFile("src/options/options.css", path.join(distDir, "options.css"));

  const iconsDir = path.resolve("src/icons");
  if (fs.existsSync(iconsDir)) {
    for (const file of fs.readdirSync(iconsDir)) {
      if (file.endsWith(".png")) {
        copyFile(path.join(iconsDir, file), path.join(distDir, "icons", file));
      }
    }
  }
}

const commonOptions = {
  bundle: true,
  sourcemap: false,
  target: ["chrome114"],
  logLevel: "info"
};

const builds = [
  {
    ...commonOptions,
    entryPoints: ["src/content/index.ts"],
    outfile: path.join(distDir, "content.js"),
    format: "iife"
  },
  {
    ...commonOptions,
    entryPoints: ["src/background/index.ts"],
    outfile: path.join(distDir, "background.js"),
    format: "esm"
  },
  {
    ...commonOptions,
    entryPoints: ["src/popup/popup.ts"],
    outfile: path.join(distDir, "popup.js"),
    format: "iife"
  },
  {
    ...commonOptions,
    entryPoints: ["src/options/options.ts"],
    outfile: path.join(distDir, "options.js"),
    format: "iife"
  }
];

async function run() {
  fs.rmSync(distDir, { recursive: true, force: true });
  copyStaticAssets();

  if (isWatch) {
    const contexts = await Promise.all(builds.map((cfg) => esbuild.context(cfg)));
    await Promise.all(contexts.map((ctx) => ctx.watch()));
    console.log("Watching for changes...");
  } else {
    await Promise.all(builds.map((cfg) => esbuild.build(cfg)));
    console.log(`Built extension to ${distDir}`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
