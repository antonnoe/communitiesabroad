/* Abonnementspagina Infofrankrijk v2: harmonica (laptop) en scrollpagina (telefoon). Bron: Claude Design "Abonnementspagina, harmonica". */
(function () {
  var root = document.querySelector('.ifh');
  if (!root) return;
  var breed = function () { return root.clientWidth > 760; };

  function laadLive(pn) {
    if (!breed()) return;
    var d = pn.querySelector('.tel[data-live]');
    if (!d || d.querySelector('iframe')) return;
    var w = 390, h = 844, f = document.createElement('iframe');
    f.src = d.getAttribute('data-live');
    f.title = 'Live voorbeeld';
    f.setAttribute('loading', 'lazy');
    f.style.setProperty('width', w + 'px', 'important');
    f.style.setProperty('height', h + 'px', 'important');
    function schaal() { f.style.transform = 'scale(' + (d.clientWidth / w) + ')'; }
    schaal();
    f.addEventListener('load', function () { setTimeout(function () { f.classList.add('klaar'); }, 1500); });
    var v = document.createElement('div');
    v.className = 'veeg';
    v.innerHTML = '<svg width="30" height="36" viewBox="0 0 30 36" aria-hidden="true"><path d="M12 34c-3-2-7-7-8-10-1-2 1-3 3-2l3 3V8a2 2 0 0 1 4 0v9h1v-3a2 2 0 0 1 4 0v3h1v-2a2 2 0 0 1 4 0v3h1v-1a2 2 0 0 1 4 0v8c0 4-2 7-4 9z" fill="#fff"/></svg><span>Scroll door de live site</span>';
    var weg = function () { v.classList.add('weg'); };
    d.addEventListener('pointerenter', weg, { once: true });
    d.appendChild(v);
    d.appendChild(f);
    if (window.ResizeObserver) new ResizeObserver(schaal).observe(d); else window.addEventListener('resize', schaal);
  }

  var panelen = root.querySelectorAll('.pn');
  function open(pn) {
    for (var i = 0; i < panelen.length; i++) {
      var aan = panelen[i] === pn;
      panelen[i].classList.toggle('open', aan);
      var b = panelen[i].querySelector('.str');
      if (b) b.setAttribute('aria-expanded', aan ? 'true' : 'false');
    }
    laadLive(pn);
  }
  for (var i = 0; i < panelen.length; i++) {
    (function (pn) {
      var b = pn.querySelector('.str');
      if (b) b.addEventListener('click', function () { open(pn); });
    })(panelen[i]);
  }
  var eerste = root.querySelector('.pn.open');
  if (eerste && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { laadLive(root.querySelector('.pn.open')); io.disconnect(); } });
    }, { rootMargin: '200px' });
    io.observe(root.querySelector('.rij'));
  }
})();

/* Veelgestelde vragen: harmonica */
(function () {
  var lijst = document.getElementById('ifh-faq');
  if (!lijst) return;
  var items = lijst.querySelectorAll('.fqi');
  for (var i = 0; i < items.length; i++) {
    (function (it) {
      var b = it.querySelector('.fqb');
      b.addEventListener('click', function () {
        var was = it.classList.contains('open');
        for (var j = 0; j < items.length; j++) {
          items[j].classList.remove('open');
          items[j].querySelector('.fqb').setAttribute('aria-expanded', 'false');
        }
        if (!was) { it.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
      });
    })(items[i]);
  }
})();
