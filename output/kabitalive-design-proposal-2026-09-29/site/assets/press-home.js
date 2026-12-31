// Show the opening selection first, then rotate within each language on return visits.
(() => {
  const host = document.querySelector('.ph-selection');
  if (!host) return;
  const key = 'kabita.home.trio.' + host.dataset.number;
  try {
    const visit = Number(sessionStorage.getItem(key)) || 0;
    for (const card of host.querySelectorAll('.ph-card')) {
      const lang = card.querySelector('h3').lang;
      const choices = host.querySelectorAll('template[data-ph="' + lang + '"]');
      const next = visit % (choices.length + 1);
      if (next) card.replaceWith(choices[next-1].content.cloneNode(true));
    }
    sessionStorage.setItem(key, String(visit+1));
  } catch { /* The server-rendered selection is complete without storage. */ }
})();

// Keep the issue link usable with scripts disabled and for modified clicks.
(() => {
  const link = document.querySelector('.ph-spread .ph-banner');
  const dialog = document.querySelector('dialog.ph-zoom');
  if (!link || !dialog?.showModal) return;
  link.setAttribute('aria-label', 'Enlarge cover');
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const svg = link.querySelector('svg').cloneNode(true);
    for (const el of svg.querySelectorAll('[id]')) {
      const old = el.id;
      el.id = 'zoom-' + old;
      for (const child of svg.querySelectorAll('*')) {
        for (const attr of child.attributes) {
          if (attr.value.includes('url(#' + old + ')'))
            attr.value = attr.value.replaceAll('url(#' + old + ')', 'url(#' + el.id + ')');
        }
      }
    }
    dialog.append(svg);
    dialog.showModal();
  });
  dialog.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.querySelector('svg')?.remove());
})();
