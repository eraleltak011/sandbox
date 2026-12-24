import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const kiji = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/kiji' }),
  schema: z.object({
    title: z.string(),
    bunrui: z.enum(['basho', 'fuku', 'tabe', 'oto', 'asobi']),
    narabi: z.number(),
    lede: z.string(),
    bun: z.string(),
    hi: z.string(),
    rusu: z.string(),
    // 読んでいる間に進む時計。start から end へ。月で数えるものは unit: tsuki
    start: z.number(),
    end: z.number(),
    unit: z.enum(['jikan', 'tsuki']).default('jikan'),
    owari: z.string(),
  }),
});
export const collections = { kiji };
