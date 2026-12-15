/* Ro Bassetto Surf · cuentas y datos
   Tres modos:
   - "firebase": hay configuración en js/firebase-config.js. Cuentas reales.
   - "demo": vista previa o ?demo en la dirección. Todo funciona, pero se guarda solo en este navegador.
   - "apagado": sin configuración. La página se ve igual y no muestra cuentas. */
(function () {
"use strict";

const cfg = window.FIREBASE_CONFIG || {};
const modo = cfg.apiKey ? "firebase"
  : (window.__DATA__ || /[?&]demo\b/.test(location.search)) ? "demo"
  : "apagado";

const copia = x => JSON.parse(JSON.stringify(x));
function leerPlanes() {
  if (window.__DATA__ && window.__DATA__.planes) return Promise.resolve(copia(window.__DATA__.planes));
  return fetch("data/planes.json").then(r => { if (!r.ok) throw new Error("planes"); return r.json(); });
}
const hoyISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const ordenarTurnos = l => l.sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));

let usuario = null;
const oyentes = [];
function avisarUsuario(u) { usuario = u; oyentes.forEach(f => f(u)); }

/* ---------- Modo demo (solo este navegador) ---------- */
function crearDemo() {
  const CLAVE = "rb-demo-v1";
  let db = null;
  try { db = JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch (e) {}
  const guardarLocal = () => { try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch (e) {} };
  const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const semilla = () => leerPlanes().then(p => {
    db = {
      planes: p,
      usuarios: [
        { uid: "demo-admin", nombre: "Ro Bassetto", email: "ro@ejemplo.com", rol: "admin", alta: "2026-10-22" },
        { uid: "demo-alumno", nombre: "Juli Pérez", email: "juli@ejemplo.com", rol: "alumno", nivel: "Intermedio", objetivo: "Mejorar el bottom turn", pack: { nombre: "Pack 8", clases: 8, usadas: 3 }, alta: "2026-11-10" },
        { uid: "demo-3", nombre: "Tomás Ríos", email: "tomas@ejemplo.com", rol: "alumno", nivel: "Principiante", objetivo: "Remar y pararme más rápido", pack: { nombre: "Pack 4", clases: 4, usadas: 4 }, alta: "2026-11-18" },
        { uid: "demo-4", nombre: "Sofi Lago", email: "sofi@ejemplo.com", rol: "alumno", nivel: "Avanzado", objetivo: "Preparación para un viaje", pack: null, alta: "2026-12-02" }
      ],
      turnos: [
        { id: "t1", uid: "demo-alumno", nombre: "Juli Pérez", fecha: dia(2), hora: "9:00", estado: "confirmado", nota: "" },
        { id: "t2", uid: "demo-4", nombre: "Sofi Lago", fecha: dia(3), hora: "10:00", estado: "pendiente", nota: "Primera clase" },
        { id: "t3", uid: "demo-3", nombre: "Tomás Ríos", fecha: dia(4), hora: "8:00", estado: "pendiente", nota: "" }
      ],
      sesion: null
    };
    guardarLocal();
  });
  const listo = (db ? Promise.resolve() : semilla()).then(() => {
    const u = db.sesion && db.usuarios.find(x => x.uid === db.sesion);
    avisarUsuario(u ? copia(u) : null);
  });
  const soloAdmin = () => { if (!usuario || usuario.rol !== "admin") throw new Error("Solo administración puede hacer esto."); };
  const refrescar = uid => { const u = db.usuarios.find(x => x.uid === (uid || usuario.uid)); avisarUsuario(copia(u)); };
  return {
    listo,
    planes: () => listo.then(() => copia(db.planes)),
    guardarPlanes: p => listo.then(() => { soloAdmin(); db.planes = p; guardarLocal(); }),
    entrarDemo: rol => listo.then(() => {
      db.sesion = rol === "admin" ? "demo-admin" : "demo-alumno"; guardarLocal(); refrescar(db.sesion);
    }),
    salir: () => listo.then(() => { db.sesion = null; guardarLocal(); avisarUsuario(null); }),
    guardarPerfil: datos => listo.then(() => {
      const u = db.usuarios.find(x => x.uid === usuario.uid);
      u.nombre = datos.nombre; u.nivel = datos.nivel; u.objetivo = datos.objetivo; guardarLocal(); refrescar();
    }),
    pedirTurno: t => listo.then(() => {
      db.turnos.push(Object.assign({ id: "t" + Date.now().toString(36), uid: usuario.uid, nombre: usuario.nombre, estado: "pendiente" }, t)); guardarLocal();
    }),
    cancelarTurno: id => listo.then(() => { db.turnos = db.turnos.filter(t => !(t.id === id && (t.uid === usuario.uid || usuario.rol === "admin"))); guardarLocal(); }),
    misTurnos: () => listo.then(() => ordenarTurnos(db.turnos.filter(t => usuario && t.uid === usuario.uid).map(copia))),
    listarUsuarios: () => listo.then(() => { soloAdmin(); return copia(db.usuarios); }),
    listarTurnos: () => listo.then(() => { soloAdmin(); return ordenarTurnos(copia(db.turnos)); }),
    cambiarTurno: (id, estado) => listo.then(() => { soloAdmin(); db.turnos.find(t => t.id === id).estado = estado; guardarLocal(); }),
    asignarPack: (uid, pack) => listo.then(() => { soloAdmin(); db.usuarios.find(x => x.uid === uid).pack = pack; guardarLocal(); if (uid === usuario.uid) refrescar(); }),
    cambiarUsadas: (uid, usadas) => listo.then(() => { soloAdmin(); const u = db.usuarios.find(x => x.uid === uid); if (u.pack) u.pack.usadas = usadas; guardarLocal(); }),
    cambiarRol: (uid, rol) => listo.then(() => { soloAdmin(); db.usuarios.find(x => x.uid === uid).rol = rol; guardarLocal(); }),
    reiniciarDemo: () => { try { localStorage.removeItem(CLAVE); } catch (e) {} location.reload(); }
  };
}

/* ---------- Modo Firebase ---------- */
function crearFirebase() {
  const V = "https://www.gstatic.com/firebasejs/10.12.2/";
  let F = null, auth = null, db = null;
  const listo = Promise.all([import(V + "firebase-app.js"), import(V + "firebase-auth.js"), import(V + "firebase-firestore.js")])
    .then(([app, a, f]) => {
      F = Object.assign({}, app, a, f);
      const inst = F.initializeApp(cfg);
      auth = F.getAuth(inst); db = F.getFirestore(inst);
      return new Promise(res => {
        F.onAuthStateChanged(auth, async u => {
          if (!u) { avisarUsuario(null); return res(); }
          const ref = F.doc(db, "usuarios", u.uid);
          let snap = await F.getDoc(ref);
          if (!snap.exists()) {
            await F.setDoc(ref, { nombre: u.displayName || (u.email || "").split("@")[0], email: u.email, rol: "alumno", nivel: "", objetivo: "", pack: null, alta: hoyISO() });
            snap = await F.getDoc(ref);
          }
          avisarUsuario(Object.assign({ uid: u.uid }, snap.data()));
          res();
        });
      });
    });
  const docs = snap => snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
  const refrescar = async () => { const s = await F.getDoc(F.doc(db, "usuarios", usuario.uid)); avisarUsuario(Object.assign({ uid: usuario.uid }, s.data())); };
  return {
    listo,
    planes: () => listo.then(async () => {
      const s = await F.getDoc(F.doc(db, "ajustes", "planes"));
      return s.exists() ? s.data() : leerPlanes();
    }),
    guardarPlanes: p => listo.then(() => F.setDoc(F.doc(db, "ajustes", "planes"), p)),
    entrarGoogle: () => listo.then(() => F.signInWithPopup(auth, new F.GoogleAuthProvider())),
    entrarEmail: (email, clave) => listo.then(() => F.signInWithEmailAndPassword(auth, email, clave)),
    registrarEmail: (nombre, email, clave) => listo.then(async () => {
      const c = await F.createUserWithEmailAndPassword(auth, email, clave);
      await F.updateProfile(c.user, { displayName: nombre });
    }),
    recuperarClave: email => listo.then(() => F.sendPasswordResetEmail(auth, email)),
    salir: () => listo.then(() => F.signOut(auth)),
    guardarPerfil: datos => listo.then(async () => {
      await F.updateDoc(F.doc(db, "usuarios", usuario.uid), { nombre: datos.nombre, nivel: datos.nivel, objetivo: datos.objetivo });
      await refrescar();
    }),
    pedirTurno: t => listo.then(() => F.addDoc(F.collection(db, "turnos"), { uid: usuario.uid, nombre: usuario.nombre, fecha: t.fecha, hora: t.hora, nota: t.nota || "", estado: "pendiente" })),
    cancelarTurno: id => listo.then(() => F.deleteDoc(F.doc(db, "turnos", id))),
    misTurnos: () => listo.then(async () => ordenarTurnos(docs(await F.getDocs(F.query(F.collection(db, "turnos"), F.where("uid", "==", usuario.uid)))))),
    listarUsuarios: () => listo.then(async () => (await F.getDocs(F.collection(db, "usuarios"))).docs.map(d => Object.assign({ uid: d.id }, d.data()))),
    listarTurnos: () => listo.then(async () => ordenarTurnos(docs(await F.getDocs(F.collection(db, "turnos"))))),
    cambiarTurno: (id, estado) => listo.then(() => F.updateDoc(F.doc(db, "turnos", id), { estado })),
    asignarPack: (uid, pack) => listo.then(async () => { await F.updateDoc(F.doc(db, "usuarios", uid), { pack }); if (uid === usuario.uid) await refrescar(); }),
    cambiarUsadas: (uid, usadas) => listo.then(() => F.updateDoc(F.doc(db, "usuarios", uid), { "pack.usadas": usadas })),
    cambiarRol: (uid, rol) => listo.then(() => F.updateDoc(F.doc(db, "usuarios", uid), { rol }))
  };
}

const Datos = modo === "firebase" ? crearFirebase() : modo === "demo" ? crearDemo() : { listo: Promise.resolve() };
Datos.modo = modo;
Datos.hoy = hoyISO;
Datos.usuario = () => usuario;
Datos.alCambiarUsuario = f => { oyentes.push(f); };
window.Datos = Datos;
})();
