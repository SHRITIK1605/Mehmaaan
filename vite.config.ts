import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import authHandler from "./api/auth.js";
import workspaceHandler from "./api/workspaces.js";
import { saveEarlyAccess } from "./api/save-early-access.js";

function accountApi(): Plugin {
  return {name: "account-api", configureServer(server) {
    const env = loadEnv(server.config.mode, process.cwd(), "");
    for (const key of ["APP_URL","SUPABASE_URL","SUPABASE_PUBLISHABLE_KEY"]) if (env[key]) process.env[key] = env[key];
    for (const [path,handler] of [["auth",authHandler],["workspaces",workspaceHandler]] as const) {
      const middleware = async (req: any,res: any) => {
        res.status = (code: number) => {res.statusCode=code;return res;};
        res.json = (data: unknown) => {res.setHeader("Content-Type","application/json");res.end(JSON.stringify(data));return res;};
        const url=new URL(req.url||"/","http://localhost");req.query=Object.fromEntries(url.searchParams);
        if(req.method==="POST") {
          const chunks: Buffer[]=[];let size=0;
          for await (const chunk of req) {size+=Buffer.byteLength(chunk);if(size>16000){res.status(413).json({error:"Request too large."});return;}chunks.push(Buffer.from(chunk));}
          try{req.body=JSON.parse(Buffer.concat(chunks).toString()||"{}");}catch{res.status(400).json({error:"Invalid JSON."});return;}
        }
        await handler(req,res);
      };
      server.middlewares.use("/api/"+path,middleware);
      server.middlewares.use("/mehmaaan/api/"+path,middleware);
    }
  }};
}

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
  plugins: [react(), tailwindcss(), earlyAccessApi(), accountApi()],
  // Served at aaryastays.com/mehmaaan (proxied) and at mehmaaan.in / mehmaaan.vercel.app.
  // Files live under dist/mehmaaan so the same URLs work on both hosts.
  base: "/mehmaaan/",
  build: { outDir: "dist/mehmaaan", emptyOutDir: true },
  server: { port: 5173, strictPort: true },
});
