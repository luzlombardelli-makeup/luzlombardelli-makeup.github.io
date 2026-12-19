# Web de Luz Lombardelli · Makeup Artist

## 1. Probarla en la compu
Descomprimí la carpeta y hacé doble clic en **index.html**. Se abre en el navegador.
Hasta que conectes Instagram, la galería muestra cuadros de ejemplo con "LL".

Para cambiar textos (Sobre mí, servicios) editá `index.html` con el Bloc de notas.
Para poner WhatsApp o email editá `config.js`.

### Probar con fotos propias (sin conectar Instagram)
Poné algunas fotos de Luz en la carpeta **fotos-prueba** y hacé doble clic en
**probar-con-mis-fotos.bat**. Después recargá index.html. Necesita Node.js (https://nodejs.org).

---

## 2. Conectar Instagram (para que las fotos se agreguen solas)

Hay dos formas. Elegí una.

### Opción A — Completa y gratis (todas las fotos)
Requisito: la cuenta de Luz tiene que ser **profesional** (Creador o Empresa).
Se cambia gratis en Instagram > Configuración > Tipo de cuenta y herramientas.

1. Entrá a https://developers.facebook.com con una cuenta de Facebook y creá una app
   (tipo "Empresa" / "Business").
2. En la app agregá el producto **Instagram** y entrá a
   **"Configuración de la API con inicio de sesión de Instagram"**.
3. En "Generar tokens de acceso" tocá **Agregar cuenta**, iniciá sesión con la cuenta
   de Luz y después **Generar token**. Copiá ese token (es un texto largo).
4. Abrí `instagram-token.txt`, borrá lo que dice y pegá el token. Guardá.
5. Instalá Node.js (https://nodejs.org, versión LTS) si no lo tenés.
6. Doble clic en **actualizar-fotos.bat** (en Mac/Linux: `node scripts/actualizar-instagram.mjs`).
   Baja las fotos a `img/instagram/` y la web ya las muestra.

Cada vez que lo corrés trae lo nuevo, borra lo que se eliminó de Instagram y
renueva el token solo (el token vence si pasan 60 días sin correrlo).
Cuando la web esté publicada, esto lo hace GitHub solo cada 3 horas (paso 3).

⚠️ El token es como una contraseña: no lo compartas ni lo subas a ningún lado.

### Opción B — La más fácil (solo 6 fotos, se actualiza 1 vez por día)
1. Creá una cuenta gratis en https://behold.so y conectá el Instagram de Luz.
2. Creá un feed de tipo **JSON** y copiá su URL (https://feeds.behold.so/...).
3. Pegala en `config.js`, en `beholdFeedUrl`. Listo, no hace falta nada más.

---

## 3. Publicarla gratis en GitHub Pages

1. Creá una cuenta en https://github.com. El nombre de usuario va a ser parte de la dirección:
   si elegís `luzlombardelli`, la web queda en **https://luzlombardelli.github.io**
2. Tocá **+ > New repository**. Nombre: `luzlombardelli.github.io` (tu usuario + .github.io).
   Marcá **Public** y tocá **Create repository**.
3. Tocá **uploading an existing file** y arrastrá TODO lo que hay dentro de la carpeta luz-web
   **menos `instagram-token.txt`** (nunca subas el token). Abajo tocá **Commit changes**.
4. Entrá a **Settings > Pages**. En "Branch" elegí **main** y **/(root)**, y tocá **Save**.
   En 1 o 2 minutos la web ya está online.

### Que se actualice sola con Instagram (cuando ya tengas el token)
5. La carpeta `.github` a veces no se sube al arrastrar porque está oculta. Si no la ves en el
   repositorio: **Add file > Create new file**, escribí como nombre
   `.github/workflows/actualizar-instagram.yml` y pegá el contenido de ese archivo.
6. **Settings > Secrets and variables > Actions > New repository secret**:
   - Nombre `IG_TOKEN`, valor: el token de Instagram.
   - Nombre `GH_PAT`, valor: un token de GitHub. Se crea en tu foto de perfil > Settings >
     Developer settings > Personal access tokens > Fine-grained tokens > Generate new token.
     En "Repository access" elegí solo este repositorio y en permisos dale a
     **Secrets: Read and write**. Poné la duración más larga posible (renovalo cuando venza).
7. En la pestaña **Actions** tocá "Actualizar fotos de Instagram" > **Run workflow** para probar.
   Desde ahí corre solo cada 3 horas: las fotos nuevas aparecen en la web sin hacer nada.
