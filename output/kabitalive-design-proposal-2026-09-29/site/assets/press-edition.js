(() => {
  for (const tabs of document.querySelectorAll('[data-pe-tabs]')) {
    const gallery = tabs.dataset.peTabs === 'feature';
    const items = document.querySelectorAll(gallery ? '[data-pe-feature]' : '[data-pe-group]');
    const buttons = tabs.querySelectorAll('button');
    for (const button of buttons) {
      button.addEventListener('click', () => {
        const active = button.dataset.code;
        for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
        for (const item of items) {
          item.hidden = active !== 'all' && (gallery ? item.dataset.peFeature : item.dataset.peGroup) !== active;
        }
        if (!gallery) document.querySelector('.pe-columns').classList.toggle('pe-filtered', active !== 'all');
      });
    }
    tabs.hidden = false;
  }
})();
