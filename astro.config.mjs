import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";

export default defineConfig({
  site: "https://redrabbitdevs.github.io",
  base: "/Digital-Forensics",
  trailingSlash: "always",
  integrations: [mdx()],
  // Quotes and dashes in notes and commands must stay exactly as written.
  markdown: { syntaxHighlight: false, smartypants: false },
});
