# sf-metadata-delta

Generate Salesforce metadata delta `package.xml` (and optional `destructiveChangesPost.xml`) by diffing two git refs. Use it in CI/CD pipelines to deploy only what changed — dramatically faster than full-org deployments.

## Why

Full-org Salesforce deployments can take 30–60 minutes. Delta deployments targeting only changed components typically run in under 5 minutes. This tool automates the git diff → `package.xml` translation that makes that possible.

## Install

```bash
npm install -g sf-metadata-delta
```

Or run directly with npx:

```bash
npx sf-metadata-delta --from HEAD~1
```

## Usage

```
sf-delta --from <ref> [options]

Options:
  -f, --from <ref>          Base git ref (required) — e.g. HEAD~1, main, v1.2.0
  -t, --to <ref>            Target git ref (default: HEAD)
  -o, --output <dir>        Output directory for package files (default: ./delta)
  -r, --repo <path>         Path to git repository (default: .)
  -a, --api-version <ver>   Salesforce API version (default: 59.0)
  --destructive             Also generate destructiveChangesPost.xml for deleted metadata
  --json                    Output summary as JSON
  -h, --help                Show help
  -V, --version             Show version
```

## Examples

**Deploy last commit only:**
```bash
sf-delta --from HEAD~1
```

**Deploy diff between branches:**
```bash
sf-delta --from main --to feature/my-feature
```

**Deploy diff with destructive changes:**
```bash
sf-delta --from v1.1.0 --to v1.2.0 --destructive --output ./deploy
```

**Use in GitHub Actions:**
```yaml
- name: Generate delta package
  run: npx sf-metadata-delta --from ${{ github.event.before }} --to ${{ github.sha }} --destructive

- name: Deploy to Salesforce
  run: sf project deploy start --manifest ./delta/package.xml --target-org production
```

**JSON output for scripting:**
```bash
sf-delta --from HEAD~1 --json | jq '.total'
```

## Supported Metadata Types

| File Pattern | Salesforce Type |
|---|---|
| `.cls` | ApexClass |
| `.trigger` | ApexTrigger |
| `.page` | ApexPage |
| `.component` | ApexComponent |
| `-meta.xml` | CustomObject |
| `.field-meta.xml` | CustomField |
| `.layout-meta.xml` | Layout |
| `.permissionset-meta.xml` | PermissionSet |
| `.profile-meta.xml` | Profile |
| `.flow-meta.xml` | Flow |
| `.email-meta.xml` | EmailTemplate |
| `.report-meta.xml` | Report |
| `.dashboard-meta.xml` | Dashboard |
| `.staticresource-meta.xml` | StaticResource |
| `/lwc/` path | LightningComponentBundle |
| `/aura/` path | AuraDefinitionBundle |

## Output

Running the tool creates:

```
./delta/
  package.xml                   # Components to deploy (added + modified)
  destructiveChangesPost.xml    # Components to delete (only with --destructive)
```

Example `package.xml`:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<Package xmlns="http://soap.sforce.com/2006/04/metadata">
    <types>
        <members>AccountService</members>
        <members>ContactService</members>
        <name>ApexClass</name>
    </types>
    <types>
        <members>Account.Name__c</members>
        <name>CustomField</name>
    </types>
    <version>59.0</version>
</Package>
```

## Build

```bash
npm install
npm run build   # compiles TypeScript to dist/
npm run dev     # watch mode
```

## Requirements

- Node.js >= 20
- Git repository with at least two refs to compare

## License

MIT
