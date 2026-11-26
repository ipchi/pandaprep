import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import {privateBookMetadata} from './scripts/content-build.mjs';
export default defineConfig({ plugins: [privateBookMetadata(),react(), tailwindcss(), {name:'pandaprep-api',async configureServer(server){const {middleware}=await import('./server/local.mjs');server.middlewares.use(middleware)}}],server:{fs:{deny:['.env','.env.*','**/.git/**','**/.data/**','**/private/**','**/src/book-exercises.json','**/src/book-quiz-seeds.mjs','**/*.keystore']}},build:{outDir:'dist/client'} });

// Auth middleware and profile settings reload together with Vite.
