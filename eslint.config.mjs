import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypes from 'eslint-config-next/typescript';
export default defineConfig([...nextVitals, ...nextTypes, globalIgnores(['public/ocr/**','.next/**','.next-*/**','private-media/**','private-data/**','next-env.d.ts','**/test-results/**']), {rules:{'@next/next/no-img-element':'off'}}]);
