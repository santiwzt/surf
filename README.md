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
