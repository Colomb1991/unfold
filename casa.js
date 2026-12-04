// Pagina di una casa: la visita 3D si carica solo quando la si chiede (pesa circa 2 MB e
// prepara la scena sul dispositivo), poi i pulsanti per mandare il link.
(function () {
  'use strict';
  var box = document.getElementById('visita');
  var indirizzo = location.href.split('#')[0].split('?')[0];

  function apri(variante) {
    var f = document.createElement('iframe');
    f.title = 'Visita 3D della casa';
    f.allow = 'fullscreen';
    f.src = 'visita.html?variante=' + encodeURIComponent(variante) + '&modo=vista&luce=giorno&v=3';
    box.textContent = '';
    box.appendChild(f);
    f.focus();
  }
  if (box) {
    box.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-apri]') : null;
      if (b) apri(b.getAttribute('data-apri'));
    });
  }

  // Il testo del messaggio lo scrive il generatore (data-testo): per una casa che ha solo la variante
  // vuota non nomina l'altra. Qui si aggiunge l'indirizzo vero della pagina.
  var wa = document.getElementById('whatsapp');
  if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent((wa.getAttribute('data-testo') || document.title.split(' · ')[0] + ': guarda la casa in 3D.') + ' ' + indirizzo);

  var copia = document.getElementById('copia');
  if (copia) {
    // L'etichetta si legge una volta sola: con due tocchi ravvicinati restava scritto "Link copiato" per sempre.
    var etichetta = copia.textContent, rimetti = null;
    copia.addEventListener('click', function () {
      var fatto = function () {
        copia.textContent = 'Link copiato';
        clearTimeout(rimetti);
        rimetti = setTimeout(function () { copia.textContent = etichetta; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(indirizzo).then(fatto, function () { prompt('Copia il link:', indirizzo); });
      else prompt('Copia il link:', indirizzo);
    });
  }
})();
