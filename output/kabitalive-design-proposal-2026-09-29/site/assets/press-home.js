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
