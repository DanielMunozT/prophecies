'use strict';
(() => {
  const data = window.DANIEL_PREVIEW;
  const passage = document.querySelector('#passage');
  if (!data) {
    passage.textContent = 'No se pudo cargar el pasaje. Recarga la página para intentarlo de nuevo.';
    return;
  }
  const groups = data.verses.flatMap(v => v.groups);
  const byId = new Map(groups.map(g => [g.id, g]));
  const params = new URLSearchParams(location.search);
  const descriptions = {
    lectura: 'Una lectura continua. Activa la pronunciación si quieres verla entre líneas.',
    interlineal: 'Texto y transliteración, con espacio para leer los dos.',
    subrayado: 'La tinta permanece oscura; el género se señala debajo de las palabras.'
  };
  const state = {
    design: Object.hasOwn(descriptions, params.get('design')) ? params.get('design') : 'interlineal',
    pronunciation: params.get('pron') !== '0',
    gender: params.get('color') !== '0',
    large: params.get('size') === 'large',
    selected: byId.has(params.get('word')) ? params.get('word') : null
  };
  if (!params.has('pron') && state.design === 'lectura') state.pronunciation = false;

  function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function spanish(g) { return g.segments.map(s => s.text).join(''); }
  function refLabel(ref) { return 'Daniel ' + ref.split('.').slice(1).join(':'); }
  function syncUrl() {
    const url = new URL(location.href);
    url.search = '';
    url.searchParams.set('design', state.design);
    url.searchParams.set('pron', state.pronunciation ? '1' : '0');
    url.searchParams.set('color', state.gender ? '1' : '0');
    if (state.large) url.searchParams.set('size', 'large');
    if (state.selected) url.searchParams.set('word', state.selected);
    history.replaceState(null, '', url);
  }
  function renderPassage() {
    passage.replaceChildren();
    data.verses.forEach(v => {
      const p = el('p', 'verse');
      p.id = 'verse-' + v.number;
      p.append(el('span', 'verse-number', String(v.number)));
      v.groups.forEach(g => {
        const button = el('button', 'word');
        button.id = 'word-' + g.id;
        button.dataset.id = g.id;
        button.setAttribute('aria-label', spanish(g) + ' — ver palabra original y coincidencias');
        button.setAttribute('aria-controls', 'word-details');
        button.setAttribute('aria-pressed', 'false');
        const translation = el('span', 'translation');
        g.segments.forEach(s => translation.append(el('span', s.gender === 'm' ? 'masculine' : s.gender === 'f' ? 'feminine' : '', s.text)));
        const pron = el('span', 'pron', g.pron);
        pron.setAttribute('aria-hidden', 'true');
        button.append(translation, pron);
        button.addEventListener('click', () => select(g.id));
        p.append(button, document.createTextNode(' '));
      });
      passage.append(p);
    });
  }
  function applyAppearance() {
    document.body.classList.remove('design-lectura', 'design-interlineal', 'design-subrayado');
    document.body.classList.add('design-' + state.design);
    document.body.classList.toggle('has-pronunciation', state.pronunciation);
    document.body.classList.toggle('no-gender', !state.gender);
    document.body.classList.toggle('large-text', state.large);
    document.querySelector('#pronunciation').checked = state.pronunciation;
    document.querySelector('#gender').checked = state.gender;
    document.querySelector('#font-size').setAttribute('aria-pressed', String(state.large));
    document.querySelector('#font-size').setAttribute('aria-label', state.large ? 'Restaurar tamaño del texto' : 'Aumentar tamaño del texto');
    document.querySelectorAll('[data-design]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.design === state.design)));
    document.querySelector('#design-description').textContent = descriptions[state.design];
    syncUrl();
  }
  const details = document.querySelector('#word-details');
  const emptyContent = details.cloneNode(true);
  function select(id, scroll = true) {
    const group = byId.get(id);
    state.selected = group ? id : null;
    document.body.classList.toggle('has-selection', Boolean(group));
    document.querySelectorAll('.word').forEach(button => {
      button.classList.toggle('selected', button.dataset.id === state.selected);
      button.classList.toggle('related', Boolean(group && byId.get(button.dataset.id).key === group.key));
      button.setAttribute('aria-pressed', String(button.dataset.id === state.selected));
    });
    details.replaceChildren();
    if (!group) {
      details.append(...Array.from(emptyContent.childNodes).map(n => n.cloneNode(true)));
      syncUrl();
      return;
    }
    details.append(el('p', 'source-ref', refLabel(group.verse)));
    const heading = el('h2', '', spanish(group));
    heading.id = 'inspector-heading';
    details.append(heading);
    const hebrew = el('p', 'original', group.hebrew);
    hebrew.dir = 'rtl'; hebrew.lang = 'he';
    details.append(hebrew, el('p', 'phonetic', group.pron));
    const meta = el('dl', 'word-meta');
    const strongs = group.lemma.split('/').filter(s => /^\d/.test(s));
    const metadata = [
      ['Idioma', 'Hebreo'],
      ['Strong', strongs.length ? strongs.map(s => 'H' + s.replace(/\s/g, '')).join(', ') : 'Sin número propio'],
      ['Glosa', group.label],
      ['Lema OSHB', group.lemma]
    ];
    metadata.forEach(([label, value]) => meta.append(el('dt', '', label), el('dd', '', value)));
    details.append(meta);
    const grammar = el('div', 'grammar');
    group.grammar.forEach(item => {
      const p = el('p');
      p.append(el('strong', '', item.description), document.createTextNode(' '), el('code', '', item.code));
      grammar.append(p);
    });
    details.append(grammar);
    if (group.note) details.append(el('p', 'detail-note', group.note));
    const hits = data.concordance[group.key];
    const header = el('div', 'occurrence-header');
    header.append(el('h3', '', strongs.length ? 'Mismo lema en Daniel' : 'Misma combinación en Daniel'), el('span', 'count', hits.length + (hits.length === 1 ? ' aparición' : ' apariciones')));
    details.append(header);
    const scope = strongs.length ? 'Texto hebreo · Todas las formas del lema. Las coincidencias visibles también se resaltan en el pasaje.' : 'Conjunción y preposición con la misma anotación de lema; no es una entrada léxica Strong independiente.';
    details.append(el('p', 'detail-note', scope));
    const occurrences = el('div', 'occurrences');
    const refs = [...new Set(hits.map(hit => hit.verse))];
    refs.forEach(ref => {
      const entry = el('details', 'occurrence');
      const refHits = hits.filter(hit => hit.verse === ref);
      const summary = el('summary', '', refLabel(ref) + (refHits.length > 1 ? ' · ' + refHits.length + ' veces' : ''));
      entry.append(summary);
      const sample = data.verses.find(v => v.ref === ref);
      if (sample) entry.append(el('p', 'selected-context', sample.groups.map(spanish).join(' ')));
      const context = el('p', 'hebrew-context');
      context.lang = 'he'; context.dir = 'rtl';
      data.contexts[ref].forEach(t => {
        context.append(el(t.key === group.key ? 'mark' : 'span', '', t.text), document.createTextNode(' '));
      });
      entry.append(context);
      if (sample) {
        const jump = el('button', 'jump', 'Ver en el pasaje');
        jump.addEventListener('click', () => {
          const visible = refHits.find(hit => byId.has(hit.id));
          if (!visible) return;
          select(visible.id, false);
          const target = document.querySelector('#word-' + visible.id);
          target.scrollIntoView({block: 'center'});
          target.focus({preventScroll: true});
        });
        entry.append(jump);
      } else entry.append(el('p', 'detail-note', 'Traducción española de este versículo pendiente.'));
      occurrences.append(entry);
    });
    details.append(occurrences);
    document.querySelector('.inspector').scrollTop = 0;
    if (scroll && matchMedia('(max-width: 760px)').matches) document.querySelector('.inspector').scrollIntoView({block: 'start'});
    syncUrl();
  }
  document.querySelectorAll('[data-design]').forEach(button => button.addEventListener('click', () => {
    state.design = button.dataset.design;
    state.pronunciation = state.design !== 'lectura';
    applyAppearance();
  }));
  document.querySelector('#pronunciation').addEventListener('change', event => {
    state.pronunciation = event.target.checked;
    applyAppearance();
  });
  document.querySelector('#gender').addEventListener('change', event => {
    state.gender = event.target.checked;
    applyAppearance();
  });
  document.querySelector('#font-size').addEventListener('click', () => {
    state.large = !state.large;
    applyAppearance();
  });
  document.querySelector('#clear-selection').addEventListener('click', () => select(null));
  document.querySelector('#close-inspector').addEventListener('click', () => {
    const previous = state.selected;
    select(null);
    if (previous) document.querySelector('#word-' + previous).focus({preventScroll: true});
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && state.selected) {
      const previous = state.selected;
      select(null);
      document.querySelector('#word-' + previous).focus({preventScroll: true});
    }
  });
  details.addEventListener('click', event => {
    const trigger = event.target.closest('[data-select]');
    if (trigger) select(trigger.dataset.select);
  });
  document.querySelector('#copy-link').addEventListener('click', async () => {
    const status = document.querySelector('#copy-status');
    try {
      await navigator.clipboard.writeText(location.href);
      status.textContent = 'Enlace copiado';
    } catch {
      status.textContent = 'Copia la dirección del navegador: ya contiene tus ajustes.';
    }
  });
  document.querySelector('#source-link').href = data.source.url;
  renderPassage();
  applyAppearance();
  if (state.selected) select(state.selected, false);
})();
