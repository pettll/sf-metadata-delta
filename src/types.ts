export interface DeltaOptions {
  from: string;
  to: string;
  repoPath: string;
  outputDir: string;
  apiVersion: string;
  includeDestructive: boolean;
}

export interface MetadataEntry {
  name: string;
  members: string[];
}

export interface Package {
  apiVersion: string;
  types: MetadataEntry[];
}

export interface DeltaResult {
  added: string[];
  modified: string[];
  deleted: string[];
  packageXml: string;
  destructiveXml: string | null;
}

// Map of file extension / path pattern to Salesforce metadata type
export const METADATA_TYPE_MAP: Record<string, string> = {
  ".cls":                "ApexClass",
  ".trigger":            "ApexTrigger",
  ".page":               "ApexPage",
  ".component":          "ApexComponent",
  "-meta.xml":           "CustomObject",
  ".field-meta.xml":     "CustomField",
  ".layout-meta.xml":    "Layout",
  ".permissionset-meta.xml": "PermissionSet",
  ".profile-meta.xml":   "Profile",
  ".flow-meta.xml":      "Flow",
  ".lwc":                "LightningComponentBundle",
  ".aura":               "AuraDefinitionBundle",
  ".email-meta.xml":     "EmailTemplate",
  ".report-meta.xml":    "Report",
  ".dashboard-meta.xml": "Dashboard",
  ".staticresource-meta.xml": "StaticResource",
};
