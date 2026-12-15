# Ro Bassetto Surf

Sitio web de **Ro Bassetto Surf · Coaching & Training Integral 360°** (Club Ocampo · Costa Salguero, CABA).

## Estructura

```
index.html            Página principal
css/styles.css        Estilos (modo claro y oscuro)
js/main.js            Menú del celular, aparición de secciones, mensaje del pack elegido y botón para copiar el alias
data/planes.json      Precios de la clase individual y los packs (referencia)
data/contenido.json   Datos del negocio: programa, herramientas, contacto
assets/img/           Fotos (la portada también en WebP: hero-800.webp y hero-1600.webp)
```

## Cambiar precios

Los precios están en tres lugares: las tarjetas de `index.html` (sección Planes), el mensaje que arma `js/main.js` (constante `PACKS`) y los datos para Google al principio de `index.html` (`makesOffer`). `data/planes.json` queda como referencia.

## Ver el sitio en tu compu

Abrí `index.html` en el navegador. Para que se lean los JSON, levantá un servidor local:

```
python3 -m http.server 8000
```

y entrá a http://localhost:8000.

## Publicar

Es un sitio estático: sirve tal cual en GitHub Pages, Netlify o Vercel.

## Cuentas (opcional, gratis con Firebase)

La página tiene dos tipos de cuenta:

- **Alumno:** ve su pack y cuántas clases le quedan, pide turnos (día y hora) y los cancela mientras están pendientes.
- **Administración (Ro):** confirma o rechaza turnos, activa packs a cada alumno, descuenta clases y cambia los precios de la página.

Para probarlas sin configurar nada, abrí la página con `?demo` al final de la dirección: todo funciona, pero se guarda solo en ese navegador.

Mientras `js/firebase-config.js` esté vacío, la página se ve igual que siempre y no muestra "Ingresar". Para activarlas de verdad:

1. Entrá a console.firebase.google.com con la cuenta de Google de Ro y creá un proyecto (plan Spark, gratis).
2. En **Authentication**, activá **Google** y **Correo electrónico/contraseña**. En **Configuración > Dominios autorizados**, agregá el dominio de la página.
3. En **Firestore Database**, creá la base y pegá `firestore.rules` en la pestaña **Reglas**.
4. En **Configuración del proyecto > Tus apps**, agregá una app web y copiá `apiKey`, `authDomain`, `projectId` y `appId` en `js/firebase-config.js`.
5. Publicá, entrá con la cuenta de Ro y, en Firestore, abrí `usuarios` > su documento y cambiá `rol` a `admin`.
