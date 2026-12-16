import { defineConfig } from 'drizzle-kit';
export default defineConfig({dialect:'sqlite',schema:'./cloudflare/schema.ts',out:'./cloudflare/migrations'});
