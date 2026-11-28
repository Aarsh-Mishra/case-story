import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: '../../db/migrations',
  dbCredentials: { url: process.env.DATABASE_URL ?? 'postgres://case_story:case_story@localhost:5432/case_story' },
});
