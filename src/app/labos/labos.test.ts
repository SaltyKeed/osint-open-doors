import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { LABOS } from "./labos";

const directory = fileURLToPath(new URL(".", import.meta.url));
const slugs = LABOS.map((labo) => labo.slug);

it("gives each lab its own address", () => {
  expect(new Set(slugs).size).toBe(slugs.length);
});

it("uses only lowercase letters, digits and hyphens in addresses", () => {
  for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
});

it("lists exactly the folders that have a page", () => {
  const folders = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(`${directory}/${entry.name}/page.tsx`))
    .map((entry) => entry.name);
  expect([...slugs].sort()).toEqual(folders.sort());
});
