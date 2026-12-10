import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { saveEarlyAccess } from "./api/save-early-access.js";

function earlyAccessApi(): Plugin {
  return {
    name: "early-access-api",
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      if (env.SHEETS_WEBHOOK) process.env.SHEETS_WEBHOOK = env.SHEETS_WEBHOOK;
      server.middlewares.use("/mehmaaan/api/early-access", (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ ok: false, error: "Use POST." }));
          return;
        }
        const chunks: Buffer[] = [];
        req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        req.on("end", async () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
            const result = await saveEarlyAccess(body);
            res.statusCode = result.ok ? 200 : 400;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify(result));
          } catch {
            res.statusCode = 500;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify({ ok: false, error: "We couldn’t save that. Please try again." }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), earlyAccessApi()],
  // Served at aaryastays.com/mehmaaan (proxied) and at mehmaaan.in / mehmaaan.vercel.app.
  // Files live under dist/mehmaaan so the same URLs work on both hosts.
  base: "/mehmaaan/",
  build: { outDir: "dist/mehmaaan", emptyOutDir: true },
  server: { port: 5173, strictPort: true },
});
