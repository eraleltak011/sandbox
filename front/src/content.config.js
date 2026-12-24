import { defineCollection } from 'astro:content'; import { glob } from 'astro/loaders'; import { z } from 'astro/zod';
// 作り方の記事は src/content/articles/ に .md を1枚置くと増える。image は src/art/pic/ の絵の名前
export const collections = { articles: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/articles' }), schema: z.object({ title: z.string(), lead: z.string(), date: z.coerce.date(), work: z.string(), image: z.string() }) }) };
