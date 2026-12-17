import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Tells Vite to use both React and Tailwind CSS
export default defineConfig({
  plugins: [react(), tailwindcss()]
});
