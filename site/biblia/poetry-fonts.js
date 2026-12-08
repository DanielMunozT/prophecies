'use strict';
(() => {
  const language = document.documentElement.lang === 'es' ? 'es' : 'en';
  const spanish = language === 'es';
  const choices = [
    { key: 'sans', letter: 'A', family: 'DejaVu Sans',
      title: spanish ? 'Sans clásica' : 'Classic sans',
      description: spanish ? 'Formas abiertas y sencillas, con un contraste suave frente a la prosa.' : 'Open, simple shapes with a gentle contrast against the prose.' },
    { key: 'mono', letter: 'B', family: 'DejaVu Sans Mono',
      title: spanish ? 'Monoespaciada' : 'Monospaced',
      description: spanish ? 'Letras de ancho uniforme para una diferencia visual más marcada.' : 'Uniform letter widths for a more pronounced visual difference.' },
    { key: 'condensed', letter: 'C', family: 'Oswald',
      title: spanish ? 'Alta y estrecha' : 'Tall and narrow',
      description: spanish ? 'Trazos compactos y verticales que distinguen la poesía con claridad.' : 'Compact, vertical shapes that clearly distinguish the poetry.' },
    { key: 'hand', letter: 'D', family: 'Patrick Hand',
      title: spanish ? 'Actual · manuscrita vertical' : 'Current · upright handwriting',
      description: spanish ? 'Un trazo manuscrito informal; las palabras proporcionadas siguen en cursiva.' : 'An informal handwritten style; supplied words remain italic.' },
  ];
  const container = document.getElementById('comparisons');
  const status = document.getElementById('comparison-status');

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function sample(verse) {
    const passage = element('div', 'sample');
    passage.setAttribute('aria-label', 'Daniel 7:9');
    for (const group of verse.groups) {
      const unit = element('span', 'sample-group');
      const target = element('span', 'sample-target');
      for (const segment of group.segments) {
        const part = element(segment.supplied ? 'em' : 'span', 'sample-segment', segment.text);
        if (segment.poetry) part.classList.add('poetry-text');
        if (segment.gender === 'm' || segment.gender === 'f') part.classList.add('gender-' + segment.gender);
        target.append(part);
      }
      unit.append(target, element('span', 'sample-pronunciation', group.pron));
      passage.append(unit);
    }
    return passage;
  }

  function card(choice, verse) {
    const article = element('article', 'font-card');
    article.dataset.poetryFont = choice.key;
    const headingId = 'font-' + choice.key;
    article.setAttribute('aria-labelledby', headingId);
    const heading = element('div', 'font-card-heading');
    heading.append(element('span', 'option-letter', choice.letter));
    const names = element('div');
    const title = element('h2', '', choice.title);
    title.id = headingId;
    names.append(title, element('p', 'font-family-name', choice.family));
    heading.append(names);
    article.append(heading, element('p', 'font-description', choice.description), element('p', 'verse-label', 'DANIEL 7:9'), sample(verse));
    const link = element('a', 'reader-link', spanish ? 'Leer Daniel con esta letra →' : 'Read Daniel with this typeface →');
    const url = new URL('/biblia/daniel/' + (spanish ? '' : 'en.html'), location.href);
    url.search = new URLSearchParams({ chapter: '7', verse: '9', design: 'interlineal', pron: '1', color: '1', poetryFont: choice.key }).toString();
    link.href = url.pathname + url.search;
    link.setAttribute('aria-label', (spanish ? 'Leer Daniel con ' : 'Read Daniel with ') + choice.family);
    article.append(link);
    return article;
  }

  async function load() {
    try {
      const response = await fetch('daniel/' + (spanish ? 'data.json' : 'data-en.json'), { cache: 'no-cache' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      const verse = data.verses.find(v => v.chapter === 7 && v.number === 9);
      if (!verse || !verse.groups.length) throw new Error('Daniel 7:9 is unavailable');
      container.replaceChildren(...choices.map(choice => card(choice, verse)));
      status.textContent = spanish ? 'Cuatro muestras listas para comparar.' : 'Four samples ready to compare.';
      status.classList.add('visually-hidden');
    } catch {
      status.textContent = spanish ? 'No se pudo cargar el texto. Recarga la página para intentarlo de nuevo.' : 'The text could not be loaded. Reload the page to try again.';
      status.classList.add('load-error');
    }
  }
  load();
})();
