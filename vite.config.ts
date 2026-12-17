import { defineConfig } from 'vite';

// The site is published at https://<user>.github.io/mlb-quest/ (TECH_SPEC section 7).
// If this is wrong, the page loads blank.
export default defineConfig({
  base: '/mlb-quest/',
});
