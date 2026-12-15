/* Ro Bassetto Surf · cuenta de alumno y administración */
(function () {
"use strict";

const D = window.Datos;
if (!D || D.modo === "apagado") return;

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const plata = n => "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");
const NIVELES = ["Principiante", "Intermedio", "Avanzado"];
const HORAS = ["8:00", "9:00", "10:00", "11:00", "12:00"];
const ESTADOS = { pendiente: "Pendiente", confirmado: "Confirmado", rechazado: "No disponible" };
const fechaLinda = iso => { const [a, m, d] = String(iso).split("-").map(Number); if (!a) return iso; return new Date(Date.UTC(a, m - 1, d, 12)).toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }); };

const mensajeError = e => {
  const c = (e && e.code) || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return "El email o la contraseña no coinciden.";
  if (c.includes("email-already-in-use")) return "Ya hay una cuenta con ese email. Entrá con tu contraseña.";
  if (c.includes("weak-password")) return "La contraseña tiene que tener al menos 6 caracteres.";
  if (c.includes("invalid-email")) return "Revisá el email.";
  if (c.includes("popup-closed")) return "Se cerró la ventana de Google. Probá de nuevo.";
  if (c.includes("permission-denied")) return "Tu cuenta no tiene permiso para hacer esto.";
  return (e && e.message) || "Algo no funcionó. Probá de nuevo.";
};
const avisar = (el, t, tipo) => { if (el) { el.textContent = t; el.dataset.tipo = tipo || "ok"; } };

/* ---------- Botón de ingreso y hoja ---------- */
const hoja = $("#hoja-cuenta"), cuerpo = $("#hoja-cuerpo"), titulo = $("#hoja-titulo");
$$("[data-cuenta]").forEach(b => { b.hidden = false; b.addEventListener("click", e => { e.preventDefault(); abrir(); }); });
function abrir() { pintar(); if (hoja.showModal) hoja.showModal(); else hoja.setAttribute("open", ""); }
function cerrar() { if (hoja.close) hoja.close(); else hoja.removeAttribute("open"); }
$("#hoja-cerrar").addEventListener("click", cerrar);
hoja.addEventListener("click", e => { if (e.target === hoja) cerrar(); });

/* ---------- Precios editables ---------- */
let planes = null;
function pintarPlanes() {
  const grid = $(".plan-grid");
  if (!grid || !planes) return;
  const base = Number(planes.clase_individual) || 40000;
  const lista = planes.planes || [];
  const max = Math.max(...lista.map(p => (base * p.clases - p.precio)));
  grid.innerHTML = lista.map(p => {
    const por = p.precio / p.clases, ahorro = base * p.clases - p.precio, off = Math.round((1 - por / base) * 100);
    const hot = ahorro > 0 && ahorro === max;
    const nombre = p.clases === 1 ? "Clase suelta" : p.nombre;
    return `<article class="plan${hot ? " hot" : ""} reveal in">
      ${hot ? '<span class="flag">Mayor ahorro</span>' : ""}<div class="plan-top"><h3>${esc(nombre)}</h3><span class="off${off > 0 ? "" : " ghost"}">${off > 0 ? off + "% OFF" : "Sin pack"}</span></div>
      <span class="dots" aria-hidden="true">${"<i></i>".repeat(Math.min(p.clases, 12))}</span><span class="sr-only">${p.clases} ${p.clases === 1 ? "clase" : "clases"}</span>
      <p class="amt">${plata(p.precio)}</p>
      <p class="per">${off > 0 ? `<s><span class="sr-only">Antes </span>${plata(base)}</s> ` : ""}<b>${plata(por)}</b> por clase</p>
      <p class="save${ahorro > 0 ? "" : " muted"}">${ahorro > 0 ? `Ahorrás <b>${plata(ahorro)}</b>` : "Ideal para probar"}</p>
      <a class="btn plan-btn${hot ? "" : " line"}" href="#contacto" data-plan="${esc(nombre)}" data-precio="${p.precio}" data-clases="${p.clases}">Elegir ${esc(p.clases === 1 ? "clase suelta" : nombre)}</a>
    </article>`;
  }).join("");
}
D.listo.then(() => D.planes()).then(p => { planes = p; pintarPlanes(); }).catch(() => {});

/* ---------- Contenido de la hoja ---------- */
D.alCambiarUsuario(() => { if (hoja.open) pintar(); marcarBoton(); });
function marcarBoton() { const u = D.usuario(); $$("[data-cuenta]").forEach(b => { const t = $(".cuenta-txt", b) || b; t.textContent = u ? (u.rol === "admin" ? "Administración" : "Mi cuenta") : "Ingresar"; }); }
D.listo.then(marcarBoton);

function pintar() {
  const u = D.usuario();
  if (!u) { titulo.textContent = "Ingresar"; return pintarIngreso(); }
  if (u.rol === "admin") { titulo.textContent = "Administración"; return pintarAdmin(u); }
  titulo.textContent = "Hola, " + (u.nombre || "").split(" ")[0];
  pintarAlumno(u);
}

function pintarIngreso() {
  if (D.modo === "demo") {
    cuerpo.innerHTML = `
      <p class="nota">Vista de prueba: todo funciona, pero lo que cambies se guarda solo en este navegador.</p>
      <div class="pila">
        <button class="btn" type="button" data-demo="alumno">Entrar como alumno</button>
        <button class="btn line" type="button" data-demo="admin">Entrar como Ro (administración)</button>
      </div>`;
    $$("[data-demo]", cuerpo).forEach(b => b.addEventListener("click", () => D.entrarDemo(b.dataset.demo)));
    return;
  }
  cuerpo.innerHTML = `
    <button class="btn line ancho" type="button" id="con-google">Entrar con Google</button>
    <p class="o">o con tu email</p>
    <div class="pestanas" role="tablist">
      <button type="button" role="tab" aria-selected="true" data-p="entrar">Ya tengo cuenta</button>
      <button type="button" role="tab" aria-selected="false" data-p="crear">Crear cuenta</button>
    </div>
    <form id="f-ingreso" class="form" novalidate>
      <label class="solo-crear" hidden>Nombre y apellido<input id="i-nombre" autocomplete="name"></label>
      <label>Email<input id="i-email" type="email" autocomplete="email"></label>
      <label>Contraseña<input id="i-clave" type="password" autocomplete="current-password"></label>
      <button class="btn ancho" type="submit" id="i-enviar">Entrar</button>
      <button class="link solo-entrar" type="button" id="i-olvide">Olvidé mi contraseña</button>
      <p class="aviso" id="aviso-i" role="status"></p>
    </form>`;
  let creando = false;
  const aviso = $("#aviso-i");
  $$(".pestanas button", cuerpo).forEach(b => b.addEventListener("click", () => {
    creando = b.dataset.p === "crear";
    $$(".pestanas button", cuerpo).forEach(x => x.setAttribute("aria-selected", String(x === b)));
    $$(".solo-crear", cuerpo).forEach(x => { x.hidden = !creando; });
    $$(".solo-entrar", cuerpo).forEach(x => { x.hidden = creando; });
    $("#i-enviar").textContent = creando ? "Crear cuenta" : "Entrar";
  }));
  $("#con-google").addEventListener("click", () => D.entrarGoogle().catch(e => avisar(aviso, mensajeError(e), "error")));
  $("#i-olvide").addEventListener("click", () => {
    const email = $("#i-email").value.trim();
    if (!email) return avisar(aviso, "Escribí tu email y te mandamos un enlace.", "error");
    D.recuperarClave(email).then(() => avisar(aviso, "Revisá tu correo para cambiar la contraseña."), e => avisar(aviso, mensajeError(e), "error"));
  });
  $("#f-ingreso").addEventListener("submit", e => {
    e.preventDefault();
    const email = $("#i-email").value.trim(), clave = $("#i-clave").value, nombre = $("#i-nombre").value.trim();
    if (creando && !nombre) return avisar(aviso, "Escribí tu nombre.", "error");
    avisar(aviso, creando ? "Creando tu cuenta..." : "Entrando...");
    (creando ? D.registrarEmail(nombre, email, clave) : D.entrarEmail(email, clave)).catch(err => avisar(aviso, mensajeError(err), "error"));
  });
}

/* ---------- Alumno ---------- */
function tarjetaPack(p) {
  if (!p) return `<div class="tarjeta"><p class="etq">Tu pack</p><p>Todavía no tenés un pack cargado. Cuando pagues, Ro lo activa acá.</p><a class="link" href="#planes" data-cerrar>Ver packs</a></div>`;
  const quedan = Math.max(0, p.clases - (p.usadas || 0));
  return `<div class="tarjeta pack-mio">
    <p class="etq">Tu pack</p>
    <div class="pack-linea"><b>${esc(p.nombre)}</b><span><b class="grande">${quedan}</b> de ${p.clases} clases</span></div>
    <span class="dots" aria-hidden="true">${Array.from({ length: Math.min(p.clases, 12) }, (_, i) => `<i class="${i < (p.usadas || 0) ? "usada" : ""}"></i>`).join("")}</span>
    ${quedan === 0 ? '<p class="nota">Se terminaron las clases de este pack.</p>' : ""}
  </div>`;
}
function pintarAlumno(u) {
  cuerpo.innerHTML = `
    ${tarjetaPack(u.pack)}
    <form class="tarjeta form" id="f-turno" novalidate>
      <p class="etq">Pedir turno</p>
      <div class="par">
        <label>Día<input id="t-fecha" type="date" min="${D.hoy()}" required></label>
        <label>Hora<select id="t-hora">${HORAS.map(h => `<option>${h}</option>`).join("")}</select></label>
      </div>
      <label>Algo para contarle a Ro (opcional)<input id="t-nota" maxlength="140"></label>
      <button class="btn ancho" type="submit">Pedir turno</button>
      <p class="aviso" id="aviso-t" role="status"></p>
    </form>
    <div class="tarjeta"><p class="etq">Tus turnos</p><ol class="turnos" id="mis-turnos"><li class="vacio">Cargando...</li></ol></div>
    <form class="tarjeta form" id="f-perfil" novalidate>
      <p class="etq">Tus datos</p>
      <label>Nombre y apellido<input id="p-nombre" value="${esc(u.nombre || "")}" autocomplete="name"></label>
      <label>Nivel<select id="p-nivel"><option value="">Elegí</option>${NIVELES.map(n => `<option${n === u.nivel ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label>Qué querés mejorar<input id="p-objetivo" value="${esc(u.objetivo || "")}" maxlength="120"></label>
      <button class="btn line ancho" type="submit">Guardar</button>
      <p class="aviso" id="aviso-p" role="status"></p>
    </form>
    <button class="link" type="button" id="salir">Salir</button>`;
  $("#salir").addEventListener("click", () => D.salir());
  $$("[data-cerrar]", cuerpo).forEach(a => a.addEventListener("click", cerrar));
  $("#f-turno").addEventListener("submit", e => {
    e.preventDefault();
    const aviso = $("#aviso-t"), fecha = $("#t-fecha").value;
    if (!fecha) return avisar(aviso, "Elegí un día.", "error");
    if (fecha < D.hoy()) return avisar(aviso, "Elegí un día desde hoy en adelante.", "error");
    D.pedirTurno({ fecha, hora: $("#t-hora").value, nota: $("#t-nota").value.trim() })
      .then(() => { avisar(aviso, "Listo, Ro te confirma el turno."); $("#t-nota").value = ""; pintarMisTurnos(); }, err => avisar(aviso, mensajeError(err), "error"));
  });
  $("#f-perfil").addEventListener("submit", e => {
    e.preventDefault();
    const nombre = $("#p-nombre").value.trim();
    if (!nombre) return avisar($("#aviso-p"), "Escribí tu nombre.", "error");
    D.guardarPerfil({ nombre, nivel: $("#p-nivel").value, objetivo: $("#p-objetivo").value.trim() }).catch(err => avisar($("#aviso-p"), mensajeError(err), "error"));
  });
  pintarMisTurnos();
}
function pintarMisTurnos() {
  const ol = $("#mis-turnos"); if (!ol) return;
  D.misTurnos().then(ts => {
    const hoy = D.hoy(), prox = ts.filter(t => t.fecha >= hoy);
    ol.innerHTML = prox.length ? prox.map(t => `<li><span><b>${esc(fechaLinda(t.fecha))} · ${esc(t.hora)}</b><small class="estado ${esc(t.estado)}">${esc(ESTADOS[t.estado] || t.estado)}</small></span>${t.estado === "pendiente" ? `<button class="link" type="button" data-cancelar="${esc(t.id)}">Cancelar</button>` : ""}</li>`).join("")
      : '<li class="vacio">Todavía no pediste turnos.</li>';
    $$("[data-cancelar]", ol).forEach(b => b.addEventListener("click", () => D.cancelarTurno(b.dataset.cancelar).then(pintarMisTurnos)));
  }).catch(e => { ol.innerHTML = `<li class="vacio">${esc(mensajeError(e))}</li>`; });
}

/* ---------- Administración (Ro) ---------- */
let pestanaAdmin = "turnos";
function pintarAdmin(u) {
  cuerpo.innerHTML = `
    <div class="pestanas" role="tablist">
      ${[["turnos", "Turnos"], ["alumnos", "Alumnos"], ["precios", "Precios"]].map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === pestanaAdmin}" data-a="${k}">${t}</button>`).join("")}
    </div>
    <div id="admin-cont"></div>
    <button class="link" type="button" id="salir">Salir</button>`;
  $("#salir").addEventListener("click", () => D.salir());
  $$("[data-a]", cuerpo).forEach(b => b.addEventListener("click", () => { pestanaAdmin = b.dataset.a; pintarAdmin(u); }));
  const cont = $("#admin-cont");
  if (pestanaAdmin === "turnos") adminTurnos(cont);
  else if (pestanaAdmin === "alumnos") adminAlumnos(cont, u);
  else adminPrecios(cont);
}
function adminTurnos(cont) {
  cont.innerHTML = '<p class="vacio">Cargando...</p>';
  D.listarTurnos().then(ts => {
    const hoy = D.hoy(), prox = ts.filter(t => t.fecha >= hoy);
    const pend = prox.filter(t => t.estado === "pendiente").length;
    cont.innerHTML = `<p class="resumen"><b>${pend}</b> ${pend === 1 ? "turno pendiente" : "turnos pendientes"} de confirmar</p>
      <ol class="turnos">${prox.length ? prox.map(t => `<li class="tarjeta">
        <span><b>${esc(t.nombre)}</b><small>${esc(fechaLinda(t.fecha))} · ${esc(t.hora)}${t.nota ? " · " + esc(t.nota) : ""}</small><small class="estado ${esc(t.estado)}">${esc(ESTADOS[t.estado] || t.estado)}</small></span>
        ${t.estado === "pendiente" ? `<span class="acc"><button class="btn sm" type="button" data-t="${esc(t.id)}" data-e="confirmado">Confirmar</button><button class="link" type="button" data-t="${esc(t.id)}" data-e="rechazado">No puedo</button></span>` : ""}
      </li>`).join("") : '<li class="vacio">No hay turnos próximos.</li>'}</ol>`;
    $$("[data-t]", cont).forEach(b => b.addEventListener("click", () => D.cambiarTurno(b.dataset.t, b.dataset.e).then(() => adminTurnos(cont), e => alertar(cont, e))));
  }).catch(e => alertar(cont, e));
}
function adminAlumnos(cont, yo) {
  cont.innerHTML = '<p class="vacio">Cargando...</p>';
  Promise.all([D.listarUsuarios(), D.planes()]).then(([us, pl]) => {
    const packs = (pl.planes || []);
    const alumnos = us.filter(x => x.uid !== yo.uid);
    cont.innerHTML = `<p class="resumen"><b>${alumnos.length}</b> ${alumnos.length === 1 ? "persona con cuenta" : "personas con cuenta"}</p>
      <ol class="alumnos">${alumnos.map(a => {
        const p = a.pack, quedan = p ? Math.max(0, p.clases - (p.usadas || 0)) : 0;
        return `<li class="tarjeta">
          <div class="al-cab"><b>${esc(a.nombre)}</b><small>${esc(a.email || "")}</small><small>${esc([a.nivel, a.objetivo].filter(Boolean).join(" · "))}</small></div>
          ${a.rol === "admin" ? '<p class="nota">Administración</p>' : `
          <div class="al-pack">${p ? `<span>${esc(p.nombre)}: <b>${quedan}</b> de ${p.clases} clases</span>
            <span class="acc"><button class="btn sm" type="button" data-usar="${esc(a.uid)}" data-n="${(p.usadas || 0) + 1}"${quedan === 0 ? " disabled" : ""}>Descontar clase</button><button class="link" type="button" data-usar="${esc(a.uid)}" data-n="${Math.max(0, (p.usadas || 0) - 1)}"${!p.usadas ? " disabled" : ""}>Devolver</button></span>` : "<span>Sin pack</span>"}</div>
          <label class="al-asignar">Activar pack<select data-asignar="${esc(a.uid)}"><option value="">Elegí un pack</option>${packs.map((x, i) => `<option value="${i}">${esc(x.clases === 1 ? "Clase suelta" : x.nombre)} (${x.clases})</option>`).join("")}</select></label>`}
          <button class="link" type="button" data-rol="${esc(a.uid)}" data-nuevo="${a.rol === "admin" ? "alumno" : "admin"}">${a.rol === "admin" ? "Quitar administración" : "Dar administración"}</button>
        </li>`; }).join("") || '<li class="vacio">Todavía nadie creó una cuenta.</li>'}</ol>`;
    $$("[data-usar]", cont).forEach(b => b.addEventListener("click", () => D.cambiarUsadas(b.dataset.usar, Number(b.dataset.n)).then(() => adminAlumnos(cont, yo), e => alertar(cont, e))));
    $$("[data-asignar]", cont).forEach(s => s.addEventListener("change", () => {
      const x = packs[Number(s.value)]; if (!x) return;
      D.asignarPack(s.dataset.asignar, { nombre: x.clases === 1 ? "Clase suelta" : x.nombre, clases: x.clases, usadas: 0 }).then(() => adminAlumnos(cont, yo), e => alertar(cont, e));
    }));
    $$("[data-rol]", cont).forEach(b => b.addEventListener("click", () => {
      if (b.dataset.ok !== "1") { b.dataset.ok = "1"; b.textContent = "Tocá de nuevo para confirmar"; return; }
      D.cambiarRol(b.dataset.rol, b.dataset.nuevo).then(() => adminAlumnos(cont, yo), e => alertar(cont, e));
    }));
  }).catch(e => alertar(cont, e));
}
function adminPrecios(cont) {
  D.planes().then(pl => {
    cont.innerHTML = `<form class="form" id="f-precios" novalidate>
      <p class="nota">Lo que guardes acá cambia los precios de la página al instante.</p>
      <label>Precio de una clase suelta<input id="pr-base" type="number" min="0" step="500" inputmode="numeric" value="${esc(pl.clase_individual)}"></label>
      ${(pl.planes || []).map((p, i) => `<label>${esc(p.clases === 1 ? "Clase suelta" : p.nombre)} · ${p.clases} ${p.clases === 1 ? "clase" : "clases"} (precio total)<input type="number" min="0" step="500" inputmode="numeric" data-precio="${i}" value="${esc(p.precio)}"></label>`).join("")}
      <button class="btn ancho" type="submit">Guardar precios</button>
      <p class="aviso" id="aviso-pr" role="status"></p>
    </form>`;
    $("#f-precios").addEventListener("submit", e => {
      e.preventDefault();
      const base = Number($("#pr-base").value);
      const nuevos = (pl.planes || []).map((p, i) => Object.assign({}, p, { precio: Number($(`[data-precio="${i}"]`, cont).value) }));
      if (!(base > 0) || nuevos.some(p => !(p.precio > 0))) return avisar($("#aviso-pr"), "Revisá que todos los precios tengan un número.", "error");
      const nuevo = Object.assign({}, pl, { clase_individual: base, planes: nuevos.map(p => p.clases === 1 ? Object.assign(p, { precio: base }) : p) });
      D.guardarPlanes(nuevo).then(() => { planes = nuevo; pintarPlanes(); avisar($("#aviso-pr"), "Guardado. Ya se ve en la página."); }, err => avisar($("#aviso-pr"), mensajeError(err), "error"));
    });
  });
}
function alertar(cont, e) { cont.innerHTML = `<p class="vacio">${esc(mensajeError(e))}</p>`; }
})();
