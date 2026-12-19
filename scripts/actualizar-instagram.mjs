// =====================================================================
//  Actualizador de Instagram para la web de Luz
//  - Renueva solo el token (así no vence a los 60 días)
//  - Baja las publicaciones nuevas a img/instagram/
//  - Borra las que se eliminaron de Instagram
//  - Escribe data/posts.js, que es lo que lee la web
//
//  Uso:  node scripts/actualizar-instagram.mjs
//  Necesita Node 18 o más nuevo.
// =====================================================================
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOKEN_FILE = path.join(ROOT, "instagram-token.txt");
const NEW_TOKEN_FILE = path.join(ROOT, ".nuevo-token"); // lo usa GitHub Actions
const IMG_DIR = path.join(ROOT, "img", "instagram");
const OUT_FILE = path.join(ROOT, "data", "posts.js");
const MAX_POSTS = Number(process.env.IG_MAX_POSTS || 48);
const API = process.env.IG_API_BASE || "https://graph.instagram.com";

function fail(msg) {
  console.error("\n❌ " + msg + "\n");
  process.exit(1);
}

async function readToken() {
  if (process.env.IG_TOKEN) return process.env.IG_TOKEN.trim();
  try {
    const t = (await fs.readFile(TOKEN_FILE, "utf8")).trim();
    if (!t || t.startsWith("PEGÁ")) throw new Error();
    return t;
  } catch {
    fail("No encontré el token. Pegalo en el archivo instagram-token.txt (ver LEEME.md).");
  }
}

async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    const m = data.error ? data.error.message : res.statusText;
    throw new Error(m);
  }
  return data;
}

async function refreshToken(token) {
  try {
    const data = await getJson(
      `${API}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`
    );
    const days = Math.round((data.expires_in || 0) / 86400);
    console.log(`🔑 Token renovado (vale ${days} días más).`);
    if (process.env.IG_TOKEN) {
      await fs.writeFile(NEW_TOKEN_FILE, data.access_token);
    } else {
      await fs.writeFile(TOKEN_FILE, data.access_token);
    }
    return data.access_token;
  } catch (e) {
    // Si el token tiene menos de 24 h, Instagram no lo renueva: seguimos igual.
    console.log("ℹ️  No se renovó el token esta vez (" + e.message + "). Sigo con el actual.");
    return token;
  }
}

async function fetchPosts(token) {
  const fields = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp";
  let url = `${API}/me/media?fields=${fields}&limit=25&access_token=${encodeURIComponent(token)}`;
  const all = [];
  while (url && all.length < MAX_POSTS) {
    let data;
    try {
      data = await getJson(url);
    } catch (e) {
      fail(
        "Instagram rechazó el pedido: " + e.message +
        "\n   Si dice que el token venció o es inválido, generá uno nuevo (ver LEEME.md)."
      );
    }
    all.push(...(data.data || []));
    url = data.paging && data.paging.next;
  }
  return all.slice(0, MAX_POSTS);
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
}

async function main() {
  console.log("📸 Actualizando fotos de Instagram…");
  let token = await readToken();
  token = await refreshToken(token);

  const media = await fetchPosts(token);
  await fs.mkdir(IMG_DIR, { recursive: true });
  const existing = new Set(await fs.readdir(IMG_DIR));
  const keep = new Set();
  const posts = [];
  let nuevas = 0;

  for (const m of media) {
    const src = m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url;
    if (!src) continue;
    const file = `${m.id}.jpg`;
    keep.add(file);
    if (!existing.has(file)) {
      try {
        await download(src, path.join(IMG_DIR, file));
        nuevas++;
      } catch (e) {
        console.log(`⚠️  No pude bajar la publicación ${m.id}: ${e.message}`);
        continue;
      }
    }
    posts.push({
      id: m.id,
      tipo: m.media_type,
      imagen: `img/instagram/${file}`,
      enlace: m.permalink,
      texto: (m.caption || "").trim(),
      fecha: m.timestamp,
    });
  }

  // Borrar fotos de publicaciones que ya no están en Instagram
  let borradas = 0;
  for (const f of existing) {
    if (f.endsWith(".jpg") && !keep.has(f)) {
      await fs.unlink(path.join(IMG_DIR, f));
      borradas++;
    }
  }

  const out =
    "// Archivo generado automáticamente por scripts/actualizar-instagram.mjs — no editar a mano\n" +
    `window.IG_UPDATED = ${JSON.stringify(new Date().toISOString())};\n` +
    `window.IG_POSTS = ${JSON.stringify(posts, null, 2)};\n`;
  await fs.writeFile(OUT_FILE, out);

  console.log(`✅ Listo: ${posts.length} publicaciones en la web (${nuevas} nuevas, ${borradas} borradas).`);
}

main();
