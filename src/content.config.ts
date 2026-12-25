import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import systems from "./data/systems.json";
import tools from "./data/tools.json";

const oneOf = (names: string[], what: string) =>
  z.string().refine((v) => names.includes(v), { error: `not listed in src/data/${what}.json` });

const artifacts = defineCollection({
  loader: glob({ pattern: "*/*.mdx", base: "./src/content/artifacts" }),
  schema: z.strictObject({
    title: z.string().min(1),
    system: oneOf(systems.map((s) => s.id), "systems"),
    category: z.string().min(1),
    order: z.number(),
    versions: z.string().min(1),
    /* For the version filter, when "versions" names a program instead of a system version */
    runsOn: z.string().optional(),
    shows: z.string().min(1),
    tools: z.array(oneOf(Object.keys(tools), "tools")).min(1),
    questions: z.array(z.string()).default([]),
  }),
});

const picks = z.array(z.string());
const questions = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/questions" }),
  schema: z.strictObject({
    order: z.number(),
    label: z.string().min(1),
    question: z.string().min(1),
    attack: z.string().optional(),
    startWith: z.strictObject({ windows: picks, macos: picks, linux: picks, ios: picks, android: picks }),
    answer: z.string().min(1),
    compare: z.array(z.strictObject({
      artifact: z.string(),
      evidence: z.enum(["direct", "supporting"]),
      shows: z.string().min(1),
      when: z.string().min(1),
      who: z.string().min(1),
      watch: z.string().min(1),
    })).min(1),
  }),
});

export const collections = { artifacts, questions };
