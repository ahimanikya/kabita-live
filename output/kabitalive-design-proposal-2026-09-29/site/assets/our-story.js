// Open nested policies and move keyboard focus to the linked section.
function revealStoryReference(hash = location.hash) {
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  if (!target) return;
  const disclosure = id === 'creative-process' ? target.querySelector('details') : target;
  for (let element = disclosure; element; element = element.parentElement) {
    if (element.tagName === 'DETAILS') element.open = true;
  }
  const summary = disclosure?.matches('details') ? disclosure.querySelector('summary') : null;
  if (summary) summary.focus({preventScroll:true});
  else if (target.matches('section, h1, h2, h3')) {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  }
  target.scrollIntoView();
}
window.addEventListener('hashchange', () => revealStoryReference());
// A repeated link must reopen a disclosure even when the URL hash is unchanged.
document.querySelector('.our-story')?.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link) revealStoryReference(link.getAttribute('href'));
});
if (location.hash) revealStoryReference();
