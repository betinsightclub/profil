// Generated assets index for the member performance selector.
// Scan the same approved announcement banners used by the social feed.
// Run automatically by .github/workflows/tipster-banner-index.yml.
import { readdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";

const directory = resolve("assets/social-feed/banners");
const safeFilename = /^[a-z0-9][a-z0-9-]*\.(?:webp|png|jpe?g)$/i;
const files = readdirSync(directory, { withFileTypes: true })
  .filter(entry => entry.isFile() && safeFilename.test(entry.name))
  .map(entry => entry.name)
  .sort((a, b) => a.localeCompare(b, "en"));

writeFileSync(join(directory, "manifest.json"), JSON.stringify({ version: 1, files }, null, 2) + "\n");
console.log("Indexed", files.length, "approved tipster banner files.");
