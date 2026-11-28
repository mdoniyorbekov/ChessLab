import { defineConfig } from 'drizzle-kit';
export default defineConfig({dialect:'sqlite',schema:'./hosted/schema.ts',out:'./drizzle'});
