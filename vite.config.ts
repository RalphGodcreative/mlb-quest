import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site is published at https://<user>.github.io/mlb-quest/ (TECH_SPEC section 7).
// If this is wrong, the page loads blank.
export default defineConfig({
  base: '/mlb-quest/',
  plugins: [react()],
});
