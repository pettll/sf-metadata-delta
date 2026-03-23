import simpleGit from "simple-git";
import path from "path";
import { METADATA_TYPE_MAP, type DeltaOptions, type DeltaResult, type Package } from "./types.js";

function resolveMetadataType(filePath: string): string | null {
  for (const [pattern, metaType] of Object.entries(METADATA_TYPE_MAP)) {
    if (filePath.endsWith(pattern)) return metaType;
  }
  // LWC and Aura: detect by path
  if (filePath.includes("/lwc/")) return "LightningComponentBundle";
  if (filePath.includes("/aura/")) return "AuraDefinitionBundle";
  return null;
}

function extractMemberName(filePath: string): string {
  const basename = path.basename(filePath);
  // Strip all meta suffixes
  return basename
    .replace(/\.(cls|trigger|page|component|email|report|dashboard|staticresource|flow|layout|permissionset|profile|object)(-meta)?\.xml$/, "")
    .replace(/\.(cls|trigger|page|component|flow)$/, "")
    .replace(/-meta\.xml$/, "");
}

function buildPackageXml(types: Record<string, Set<string>>, apiVersion: string): string {
  const typeEntries = Object.entries(types)
    .filter(([, members]) => members.size > 0)
    .map(([name, members]) => {
      const memberLines = [...members]
        .sort()
        .map((m) => `        <members>${m}</members>`)
        .join("\n");
      return `    <types>\n${memberLines}\n        <name>${name}</name>\n    </types>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<Package xmlns="http://soap.sforce.com/2006/04/metadata">
${typeEntries}
    <version>${apiVersion}</version>
</Package>`;
}

export async function generateDelta(opts: DeltaOptions): Promise<DeltaResult> {
  const git = simpleGit(opts.repoPath);

  const diff = await git.diff([
    "--name-status",
    `${opts.from}...${opts.to}`,
  ]);

  const added: string[] = [];
  const modified: string[] = [];
  const deleted: string[] = [];

  const deployTypes: Record<string, Set<string>> = {};
  const destructiveTypes: Record<string, Set<string>> = {};

  for (const line of diff.split("\n")) {
    if (!line.trim()) continue;
    const [status, filePath] = line.split("\t");
    if (!filePath) continue;

    const metaType = resolveMetadataType(filePath);
    if (!metaType) continue;

    const member = extractMemberName(filePath);

    if (status === "D") {
      deleted.push(filePath);
      if (opts.includeDestructive) {
        if (!destructiveTypes[metaType]) destructiveTypes[metaType] = new Set();
        destructiveTypes[metaType].add(member);
      }
    } else if (status === "A") {
      added.push(filePath);
      if (!deployTypes[metaType]) deployTypes[metaType] = new Set();
      deployTypes[metaType].add(member);
    } else if (status?.startsWith("M") || status?.startsWith("R")) {
      modified.push(filePath);
      if (!deployTypes[metaType]) deployTypes[metaType] = new Set();
      deployTypes[metaType].add(member);
    }
  }

  const packageXml = buildPackageXml(deployTypes, opts.apiVersion);
  const destructiveXml =
    opts.includeDestructive && Object.keys(destructiveTypes).length > 0
      ? buildPackageXml(destructiveTypes, opts.apiVersion)
      : null;

  return { added, modified, deleted, packageXml, destructiveXml };
}
