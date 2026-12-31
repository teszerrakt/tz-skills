import solid from "@solidjs/vite-plugin";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { defineConfig } from "vite";

const DEV_PORT = 5177;
// A throwaway server to develop against, so the real one on 4777 stays out of it
const SERVER = `http://127.0.0.1:${process.env.SHIP_UI_PORT ?? "4899"}`;

export default defineConfig({
  plugins: [solid(), vanillaExtractPlugin()],
  /** One copy of @ui-sdk/core shared by the page and @ui-sdk/solid in dev */
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  server: {
    port: DEV_PORT,
    strictPort: true,
    /** The server refuses a post from another origin, so the dev page posts as if the server had sent it */
    proxy: {
      "/api": { target: SERVER, headers: { origin: SERVER } },
      "/pictures": { target: SERVER },
    },
  },
});
