import express from "express";
import { createServer as createViteServer } from "vite";
import { ApifyClient } from "apify-client";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ACTOR_ID = "shu8hvrXbJbY3Eb9W";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/api/verify-token", async (req, res) => {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: "Token is required" });

    try {
      const client = new ApifyClient({ token });
      const user = await client.user().get() as any;
      if (!user) throw new Error("User not found");
      
      res.json({
        valid: true,
        username: user.username || user.fullname || user.name || "—",
        email: user.email || "—"
      });
    } catch (error: any) {
      res.status(401).json({ error: error.message || "Invalid token" });
    }
  });

  app.post("/api/check-reels", async (req, res) => {
    const { token, urls } = req.body;
    if (!token || !urls || !Array.isArray(urls)) {
      return res.status(400).json({ error: "Token and URLs are required" });
    }

    try {
      const client = new ApifyClient({ token });

      const runInput = {
        directUrls: urls,
        resultsType: "posts",
        resultsLimit: urls.length,
        scrapeDetails: true,
        scrapeComments: false,
      };

      const run = await client.actor(ACTOR_ID).call(runInput);
      const { items } = await client.dataset(run.defaultDatasetId).listItems();

      const results = items.map((item: any) => {
        const keys = new Set(Object.keys(item));
        let status = "UNKNOWN";

        if (keys.has("videoUrl") || keys.has("videoViewCount") || keys.has("videoPlayCount")) {
          status = "ACTIVE";
        } else if (item.error === "page_not_found" || item.error === "not_found") {
          status = "DELETED (CONFIRMED)";
        } else if (item.error === "restricted_page") {
          const hasDetails = ["image", "title", "description"].some(k => keys.has(k));
          status = hasDetails ? "RESTRICTED" : "DELETED (PROBABLE)";
        }

        let views = "";
        if (status === "ACTIVE") {
          views = String(item.videoPlayCount ?? item.videoViewCount ?? "");
        }

        return {
          url: item.url || item.inputUrl || "Unknown",
          status,
          views,
          timestamp: new Date().toISOString()
        };
      });

      res.json({ results });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Apify process failed" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
