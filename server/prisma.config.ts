import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: './prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:123kirill123@localhost:5000/music_platform',
  },
  migrations: {
    path: './prisma/migrations',
    seed: 'npx ts-node prisma/seed.ts',
  },
});
