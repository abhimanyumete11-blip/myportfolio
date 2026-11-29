/**
 * Portfolio server - zero dependencies (only Node's built-in modules).
 * - Serves everything inside /public
 * - POST /api/contact  -> validates the contact form
 * - GET  /healthz      -> health check used by Render
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

// Load .env for local development (tiny built-in loader, no "dotenv" needed)
try {
  const envFile = fs.readFileSync(path.join(__dirname, ".env"), "utf8");
  envFile.split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && !line.trim().startsWith("#") && !(m[1] in process.env)) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  });
} catch (_) { /* no .env file - that's fine */ }

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}

function sendJson(res, status, obj) {
  send(res, status, JSON.stringify(obj), { "Content-Type": MIME[".json"] });
}

/* ---------- Static files ---------- */
function serveStatic(req, res) {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  } catch (_) {
    return send(res, 400, "Bad request");
  }
  if (urlPath === "/") urlPath = "/index.html";

  // Block path traversal (../)
  let filePath = path.normalize(path.join(PUBLIC_DIR, urlPath));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, "Forbidden");

  if (!path.extname(filePath) && fs.existsSync(filePath + ".html")) filePath = filePath + ".html"; // /about -> about.html

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      return fs.readFile(path.join(PUBLIC_DIR, "404.html"), (e, html) =>
        send(res, 404, e ? "Not found" : html, { "Content-Type": MIME[".html"] })
      );
    }
    const ext = path.extname(filePath).toLowerCase();
    const headers = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": stat.size,
      "Cache-Control": [".html", ".js", ".css"].includes(ext) ? "no-cache" : "public, max-age=3600",
    };
    if (ext === ".pdf") headers["Content-Disposition"] = 'inline; filename="' + path.basename(filePath) + '"';
    res.writeHead(200, { ...SECURITY_HEADERS, ...headers });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ---------- Contact form ---------- */
const hits = new Map(); // very small in-memory rate limiter
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5; // max 5 messages per minute per IP
}

const clean = (v, max) => String(v || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);

function handleContact(req, res) {
  const ip = req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.socket.remoteAddress;
  if (rateLimited(ip)) return sendJson(res, 429, { ok: false, error: "Too many messages. Please wait a minute." });

  let raw = "";
  req.on("data", (chunk) => {
    raw += chunk;
    if (raw.length > 20_000) req.destroy(); // body too large
  });
  req.on("end", async () => {
    let data;
    try { data = JSON.parse(raw); } catch (_) { return sendJson(res, 400, { ok: false, error: "Invalid request." }); }

    if (data.website) return sendJson(res, 200, { ok: true }); // honeypot: bots fill this hidden field

    const msg = {
      name: clean(data.name, 100),
      email: clean(data.email, 150),
      subject: clean(data.subject, 150),
      message: clean(data.message, 3000),
    };
    const errors = {};
    if (msg.name.length < 2) errors.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(msg.email)) errors.email = "Please enter a valid email.";
    if (msg.subject.length < 3) errors.subject = "Please enter a subject.";
    if (msg.message.length < 10) errors.message = "Message must be at least 10 characters.";
    if (Object.keys(errors).length) return sendJson(res, 422, { ok: false, errors });

    const record = { ...msg, receivedAt: new Date().toISOString() };
    console.log("New contact message:", record);

    // Save locally (on Render's free plan this file is temporary)
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const file = path.join(DATA_DIR, "messages.json");
      const list = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
      list.push(record);
      fs.writeFileSync(file, JSON.stringify(list, null, 2));
    } catch (e) { console.error("Could not save message:", e.message); }

    // Optional: forward to your inbox with Formspree
    if (process.env.FORMSPREE_URL) {
      try {
        const r = await fetch(process.env.FORMSPREE_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ ...msg, _replyto: msg.email }),
        });
        if (!r.ok) throw new Error("Formspree responded " + r.status);
      } catch (e) {
        console.error("Forwarding failed:", e.message);
        return sendJson(res, 502, { ok: false, error: "Could not deliver your message. Please email me directly." });
      }
    }
    sendJson(res, 200, { ok: true });
  });
}

/* ---------- Router ---------- */
const server = http.createServer((req, res) => {
  const pathname = req.url.split("?")[0];
  if (pathname === "/healthz") return sendJson(res, 200, { status: "ok" });
  if (pathname === "/api/contact") {
    if (req.method === "POST") return handleContact(req, res);
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed");
  serveStatic(req, res);
});

server.listen(PORT, () => console.log(`Portfolio running at http://localhost:${PORT}`));
