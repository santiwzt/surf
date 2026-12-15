(function(){
  document.documentElement.classList.add('js');

  /* Al abrir el link, siempre arrancar en la portada */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function toTop(){
    if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch(e){} }
    window.scrollTo(0, 0);
  }
  toTop();
  window.addEventListener('load', toTop);
  window.addEventListener('pageshow', function(e){ if (e.persisted) window.scrollTo(0, 0); });
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header sólido al bajar */
  var top = document.getElementById('top');
  var heroBg = document.querySelector('.hero-bg');
  function onScroll(){
    var y = window.scrollY || 0;
    top.classList.toggle('solid', y > 60);
    if (heroBg && !reduce && y < 1200) heroBg.style.transform = 'translateY(' + (y * 0.25) + 'px)';
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  /* Aparición suave de secciones */
  var items = [].slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduce){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    }, {rootMargin:'0px 0px -8% 0px'});
    items.forEach(function(el){ io.observe(el); });
  } else {
    items.forEach(function(el){ el.classList.add('in'); });
  }

  /* Solo una pregunta abierta a la vez */
  var qs = [].slice.call(document.querySelectorAll('.qa details'));
  qs.forEach(function(d){
    d.addEventListener('toggle', function(){
      if (d.open) qs.forEach(function(o){ if (o !== d) o.open = false; });
    });
  });

  /* Menú en celular */
  var mbtn = document.getElementById('menu-btn'), menu = document.getElementById('menu');
  if (mbtn && menu){
    var setMenu = function(open){
      menu.classList.toggle('open', open);
      mbtn.setAttribute('aria-expanded', String(open));
      mbtn.querySelector('.menu-txt').textContent = open ? 'Cerrar' : 'Menú';
    };
    mbtn.addEventListener('click', function(){ setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('click', function(e){ if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && menu.classList.contains('open')){ setMenu(false); mbtn.focus(); } });
    document.addEventListener('click', function(e){ if (menu.classList.contains('open') && !e.target.closest('.nav')) setMenu(false); });
  }

  /* Pack elegido: arma el mensaje para mandarle a Ro */
  var PACKS = {
    'Clase suelta': 'una clase suelta ($40.000)',
    'Pack 4': 'el Pack 4 (4 clases, $152.000)',
    'Pack 8': 'el Pack 8 (8 clases, $288.000)',
    'Pack 10': 'el Pack 10 (10 clases, $340.000)'
  };
  var pick = document.getElementById('pick'), pickMsg = document.getElementById('pick-msg'), copyMsg = document.getElementById('copy-msg');
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('[data-plan]');
    if (!a || !pick) return;
    var nombre = a.getAttribute('data-plan'), precio = Number(a.getAttribute('data-precio')), clases = Number(a.getAttribute('data-clases'));
    var txt = precio && clases
      ? (clases === 1 ? 'una clase suelta ($' + precio.toLocaleString('es-AR') + ')' : 'el ' + nombre + ' (' + clases + ' clases, $' + precio.toLocaleString('es-AR') + ')')
      : PACKS[nombre];
    if (!txt) return;
    pickMsg.textContent = 'Hola Ro, quiero empezar con ' + txt + '. ¿Qué días tenés lugar?';
    pick.hidden = false;
  });
  if (copyMsg){
    copyMsg.addEventListener('click', function(){
      var ok = function(){ copyMsg.textContent = '¡Copiado! Pegalo en Instagram'; copyMsg.classList.add('ok'); setTimeout(function(){ copyMsg.textContent = 'Copiar mensaje'; copyMsg.classList.remove('ok'); }, 2400); };
      var sel = function(){ var r = document.createRange(); r.selectNodeContents(pickMsg); var s = getSelection(); s.removeAllRanges(); s.addRange(r); };
      try { navigator.clipboard.writeText(pickMsg.textContent).then(ok, sel); } catch(e){ sel(); }
    });
  }

  /* Año en el pie */
  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();

  /* Copiar alias */
  var btn = document.getElementById('copy-alias'), code = document.getElementById('alias');
  if (btn){
    var done = function(){ btn.textContent = '¡Copiado!'; btn.classList.add('ok'); setTimeout(function(){ btn.textContent = 'Copiar'; btn.classList.remove('ok'); }, 1800); };
    var select = function(){ var r = document.createRange(); r.selectNodeContents(code); var s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = 'Seleccionado'; };
    btn.addEventListener('click', function(){
      try { navigator.clipboard.writeText(code.textContent.trim()).then(done, select); } catch(e){ select(); }
    });
  }
})();
