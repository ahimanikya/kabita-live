// Keep the global theme toggle as the single owner of the site's appearance.
(() => {
  const controls = document.querySelector('.press-type');
  const verse = document.getElementById('experience-verse');
  if (!controls || !verse) return;
  const key = 'kabita-live-verse-scale-v1';
  const steps = [0.85, 1, 1.15, 1.3, 1.45];
  let index = 1;
  try {
    const value = localStorage.getItem(key);
    if (value !== null && steps.includes(Number(value))) index = steps.indexOf(Number(value));
  } catch {}
  const sizes = controls.querySelectorAll('[data-press-adjust]');
  function resize() {
    verse.style.setProperty('--press-scale', steps[index]);
    sizes[0].disabled = index === 0;
    sizes[1].disabled = index === steps.length - 1;
  }
  for (const button of sizes) {
    button.addEventListener('click', () => {
      index = Math.max(0, Math.min(steps.length - 1, index + Number(button.dataset.pressAdjust)));
      resize();
      try { localStorage.setItem(key, String(steps[index])); } catch {}
    });
  }
  resize();
  controls.hidden = false;
  const theme = document.querySelector('[data-theme-toggle]');
  if (!theme) return;
  const shortcut = controls.querySelector('[data-press-theme]');
  function sync() {
    shortcut.hidden = theme.hidden;
    shortcut.textContent = document.body.classList.contains('night') ? '☼ Day' : '☾ Night';
  }
  shortcut.addEventListener('click', () => {
    // The shared control cycles system, light and dark. Skip equivalent modes.
    const night = document.body.classList.contains('night');
    for (let i = 0; i < 3 && document.body.classList.contains('night') === night; i++) theme.click();
    sync();
  });
  new MutationObserver(sync).observe(theme, {attributes:true, attributeFilter:['hidden','data-theme']});
  new MutationObserver(sync).observe(document.body, {attributes:true, attributeFilter:['class']});
  sync();
})();
