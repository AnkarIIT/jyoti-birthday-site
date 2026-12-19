import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    // Not Vite's default ("modules" ≈ es2020). This page is meant for whatever
    // phone the guest happens to be holding, including a few-year-old Android,
    // so optional chaining and nullish coalescing are compiled down instead of
    // being left for the browser to parse. Costs a little output size; the
    // bundle budget in scripts/check-bundle.mjs is what keeps that honest.
    target: "es2019",
    rollupOptions: {
      output: {
        // Keep the two things that change at different rates apart: the
        // framework/vendor code (rarely changes, cached forever) and this
        // site's own code. Without this the entry chunk is one 290 kB lump
        // that any copy edit invalidates.
        manualChunks: {
          vendor: ["react", "react-dom"],
          motion: ["framer-motion"],
        },
      },
    },
  },
});
