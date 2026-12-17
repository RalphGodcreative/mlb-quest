import { defineConfig } from 'vite';

// `base` must be '/<repo-name>/' before publishing (TECH_SPEC section 7).
// The repo name is still open, so it stays '/' until step 4.
export default defineConfig({
  base: '/',
});
