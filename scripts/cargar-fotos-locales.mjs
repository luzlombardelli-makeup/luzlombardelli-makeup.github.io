// Modo prueba: arma la galería con las fotos que pongas en la carpeta "fotos-prueba".
// Uso: node scripts/cargar-fotos-locales.mjs   (o doble clic en probar-con-mis-fotos.bat)
// Cuando conectes Instagram, actualizar-fotos.bat reemplaza esto solo.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "fotos-prueba");
const OUT = path.join(ROOT, "data", "posts.js");

await fs.mkdir(DIR, { recursive: true });
const files = (await fs.readdir(DIR)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
if (!files.length) {
  console.log("\nLa carpeta fotos-prueba está vacía. Poné ahí algunas fotos y volvé a correrlo.\n");
  process.exit(0);
}
const withDate = await Promise.all(
  files.map(async (f) => ({ f, t: (await fs.stat(path.join(DIR, f))).mtimeMs }))
);
withDate.sort((a, b) => b.t - a.t); // las más nuevas primero

const posts = withDate.map(({ f, t }, i) => ({
  id: "local-" + i,
  tipo: "IMAGE",
  imagen: "fotos-prueba/" + encodeURIComponent(f),
  enlace: "https://www.instagram.com/luzlombardelli.makeup/",
  texto: "",
  fecha: new Date(t).toISOString(),
}));

await fs.writeFile(
  OUT,
  "// Generado por scripts/cargar-fotos-locales.mjs (modo prueba)\n" +
    `window.IG_UPDATED = ${JSON.stringify(new Date().toISOString())};\n` +
    `window.IG_POSTS = ${JSON.stringify(posts, null, 2)};\n`
);
console.log(`\n✅ Listo: ${posts.length} fotos cargadas. Abrí (o recargá) index.html.\n`);
