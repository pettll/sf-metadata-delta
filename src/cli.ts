#!/usr/bin/env node
import { Command } from "commander";
import fs from "fs";
import path from "path";
import { generateDelta } from "./delta.js";

const program = new Command();

program
  .name("sf-delta")
  .description("Generate Salesforce metadata delta packages between git refs")
  .version("0.1.0")
  .requiredOption("-f, --from <ref>", "Base git ref (e.g. HEAD~1, main, v1.2.0)")
  .requiredOption("-t, --to <ref>", "Target git ref (default: HEAD)", "HEAD")
  .option("-o, --output <dir>", "Output directory for package files", "./delta")
  .option("-r, --repo <path>", "Path to git repository", ".")
  .option("-a, --api-version <version>", "Salesforce API version", "59.0")
  .option("--destructive", "Include destructiveChanges.xml for deleted metadata", false)
  .option("--json", "Output summary as JSON")
  .action(async (opts) => {
    try {
      const result = await generateDelta({
        from: opts.from,
        to: opts.to,
        repoPath: path.resolve(opts.repo),
        outputDir: path.resolve(opts.output),
        apiVersion: opts.apiVersion,
        includeDestructive: opts.destructive,
      });

      fs.mkdirSync(opts.output, { recursive: true });
      fs.writeFileSync(path.join(opts.output, "package.xml"), result.packageXml, "utf-8");

      if (result.destructiveXml) {
        fs.writeFileSync(
          path.join(opts.output, "destructiveChangesPost.xml"),
          result.destructiveXml,
          "utf-8"
        );
      }

      const summary = {
        added: result.added.length,
        modified: result.modified.length,
        deleted: result.deleted.length,
        total: result.added.length + result.modified.length,
        outputDir: opts.output,
      };

      if (opts.json) {
        console.log(JSON.stringify({ ...summary, files: result }, null, 2));
      } else {
        console.log(`\n✓ Delta generated: ${opts.output}/package.xml`);
        console.log(`  Added:    ${summary.added}`);
        console.log(`  Modified: ${summary.modified}`);
        console.log(`  Deleted:  ${summary.deleted}${result.destructiveXml ? " (destructiveChangesPost.xml generated)" : ""}`);
        console.log(`  Total components to deploy: ${summary.total}`);
      }
    } catch (err) {
      console.error("Error:", (err as Error).message);
      process.exit(1);
    }
  });

program.parse();
