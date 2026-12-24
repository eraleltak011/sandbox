import { defineCollection } from 'astro:content'; import { glob } from 'astro/loaders'; import { z } from 'astro/zod';
// 記事は src/content/articles/ に .md を1枚置くだけで増える
export const collections = { articles: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/articles' }), schema: z.object({
  title: z.string(), lead: z.string(), date: z.coerce.date(), kind: z.enum(['作り方', '特集']), works: z.array(z.string()).min(1), image: z.string(), at: z.string().default('50% 50%'), order: z.number().default(0) }) }) };
