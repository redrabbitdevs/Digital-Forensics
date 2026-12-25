import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import systems from "./data/systems.json";
import tools from "./data/tools.json";
import questions from "./data/questions.json";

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
    shows: z.string().min(1),
    tools: z.array(oneOf(Object.keys(tools), "tools")).min(1),
    questions: z.array(oneOf(questions.map((q) => q.id), "questions")).default([]),
  }),
});

export const collections = { artifacts };
