import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' keeps asset paths relative, so the built site works on GitHub Pages
// under /OrganizeMyWiz/ or at any other address.
export default defineConfig({
  plugins: [react()],
  base: './',
});
