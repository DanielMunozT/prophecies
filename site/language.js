'use strict';
(() => {
  const language = document.documentElement.lang === 'es' ? 'es' : 'en';
  const key = 'prophecies-language';

  // Routes are explicit so old reader links remain valid and shareable.
  function translatedUrl(href, target) {
    const url = new URL(href, location.href);
    const path = url.pathname;
    const reader = path.match(/^\/biblia\/(daniel|revelation)\/(index\.html|en\.html|methodology(?:-en)?\.html)?$/);
    const study = path.match(/^\/(?:es\/)?(daniel|revelation)\/(.*)$/);
    if (/^\/biblia\/poetry-fonts(?:-en)?\.html$/.test(path)) {
      url.pathname = '/biblia/poetry-fonts' + (target === 'en' ? '-en' : '') + '.html';
    } else if (reader) {
      const methodology = (reader[2] || '').startsWith('methodology');
      url.pathname = `/biblia/${reader[1]}/` + (methodology
        ? (target === 'en' ? 'methodology-en.html' : 'methodology.html')
        : (target === 'en' ? 'en.html' : ''));
    } else if (study) {
      url.pathname = `/${target === 'es' ? 'es/' : ''}${study[1]}/${study[2]}`;
    } else if (/^\/(?:es\/)?(?:index\.html)?$/.test(path)) {
      url.pathname = target === 'es' ? '/es/' : '/';
    } else {
      return null;
    }
    return url;
  }

  let remembered;
  try { remembered = localStorage.getItem(key); } catch { /* Private browsing may disable storage. */ }
  // Only the unqualified home page uses the saved preference. Direct links
  // to an edition always retain the language explicitly requested by its URL.
  if ((location.pathname === '/' || location.pathname === '/index.html') && remembered === 'es') {
    location.replace(translatedUrl(location.href, 'es').href);
    return;
  }
  try { localStorage.setItem(key, language); } catch { /* Navigation still works without storage. */ }

  document.querySelectorAll('[data-language-select]').forEach(select => {
    select.value = language;
    select.addEventListener('change', () => {
      const target = select.value;
      if (target !== 'en' && target !== 'es') return;
      const url = translatedUrl(location.href, target);
      if (!url) return;
      try { localStorage.setItem(key, target); } catch { /* Optional preference. */ }
      // Read the current URL at change time: the reader updates it as a user
      // changes chapter, verse, selected word, layout, colors, or pronunciation.
      location.assign(url.href);
    });
  });
})();
