'use strict';
(async () => {
  const language = document.documentElement.lang === 'en' ? 'en' : 'es';
  const t = text => language === 'en' ? (window.revelationEnglishUI[text] ?? text) : text;
  const $ = selector => document.querySelector(selector);
  const passage = $('#passage');
  let data;
  try {
    const response = await fetch(language === 'en' ? 'data-en.json' : 'data.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    data = await response.json();
  } catch {
    passage.replaceChildren();
    const p = document.createElement('p');
    p.textContent = t('No se pudo cargar Apocalipsis. Recarga la página o usa el enlace al texto completo al pie.');
    passage.append(p);
    return;
  }
  const el = (tag, cls = '', text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '').toLowerCase().trim();
  const bookLabel = language === 'en' ? 'Revelation' : 'Apocalipsis';
  const refLabel = ref => bookLabel + ' ' + ref.split('.').slice(1).join(':');
  const langLabel = () => t('Griego');
  const verses = new Map(data.verses.map(v => [v.ref, v]));
  const groups = new Map(data.verses.flatMap(v => v.groups.map(g => [g.id, g])));
  const wordGroups = new Map();
  data.verses.forEach(v => v.groups.forEach(g => g.sourceIds.forEach(id => {
    if (!wordGroups.has(id)) wordGroups.set(id, []);
    wordGroups.get(id).push(g);
  })));
  const descriptions = {
    lectura: t('Texto continuo. La pronunciación puede acompañar la lectura entre líneas.'),
    interlineal: t('Texto y transliteración, con espacio para leer los dos.'),
    subrayado: t('Tinta oscura y subrayados de color para la gramática del original.')
  };
  const params = new URLSearchParams(location.search);
  const state = {
    chapter: Math.max(1, Math.min(22, Math.trunc(Number(params.get('chapter'))) || 1)),
    design: Object.hasOwn(descriptions, params.get('design')) ? params.get('design') : 'interlineal',
    pronunciation: params.get('pron') !== '0',
    color: params.get('color') !== '0',
    large: params.get('size') === 'large',
    selected: data.words[params.get('word')] ? params.get('word') : null,
    group: null,
    lemma: data.words[params.get('word')]?.lexemeKeys.includes(params.get('lemma')) ? params.get('lemma') : null,
    verse: Math.trunc(Number(params.get('verse'))) || 1
  };
  if (!params.has('pron') && state.design === 'lectura') state.pronunciation = false;
  if (state.selected) state.chapter = Number(data.words[state.selected].ref.split('.')[1]);
  const emptyDetails = $('#word-details').cloneNode(true);
  function syncUrl() {
    const url = new URL(location.href);
    url.search = ''; url.hash = '';
    url.searchParams.set('chapter', state.chapter);
    if (state.verse !== 1) url.searchParams.set('verse', state.verse);
    url.searchParams.set('design', state.design);
    url.searchParams.set('pron', state.pronunciation ? '1' : '0');
    url.searchParams.set('color', state.color ? '1' : '0');
    if (state.large) url.searchParams.set('size', 'large');
    if (state.selected) url.searchParams.set('word', state.selected);
    if (state.selected && state.lemma) url.searchParams.set('lemma', state.lemma);
    history.replaceState(null, '', url);
    const other = new URL(language === 'en' ? './' : 'en.html', location.href);
    other.search = url.search;
    $('#language-switch').href = other.href;
  }
  function applyAppearance() {
    document.body.classList.remove('design-lectura', 'design-interlineal', 'design-subrayado');
    document.body.classList.add('design-' + state.design);
    document.body.classList.toggle('has-pronunciation', state.pronunciation);
    document.body.classList.toggle('no-gender', !state.color);
    document.body.classList.toggle('large-text', state.large);
    $('#pronunciation').checked = state.pronunciation;
    $('#gender').checked = state.color;
    $('#font-size').setAttribute('aria-pressed', String(state.large));
    $('#font-size').setAttribute('aria-label', state.large ? t('Restaurar tamaño del texto') : t('Aumentar tamaño del texto'));
    document.querySelectorAll('[data-design]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.design === state.design)));
    $('#design-description').textContent = descriptions[state.design];
    syncUrl();
  }
  function appendTranslation(translation, g, color = true) {
    g.segments.forEach(s => {
      const part = el(s.supplied ? 'em' : 'span', color && s.gender === 'm' ? 'masculine' : color && s.gender === 'f' ? 'feminine' : '', s.text);
      if (s.supplied) {
        part.classList.add('supplied');
        part.title = t('Palabras proporcionadas por la traducción.');
      }
      translation.append(part);
    });
  }
  function appendGroup(container, g) {
    if (!g.text.trim()) return;
    const button = el('button', 'word');
    button.id = 'group-' + g.id;
    button.dataset.group = g.id;
    button.setAttribute('aria-label', g.text + t(' — ver original y coincidencias'));
    button.setAttribute('aria-controls', 'word-details');
    button.setAttribute('aria-pressed', 'false');
    const translation = el('span', 'translation');
    appendTranslation(translation, g);
    const pron = el('span', 'pron', g.pron);
    pron.setAttribute('aria-hidden', 'true');
    if (g.pronShared) pron.title = t('Una misma palabra original puede corresponder a varios grupos españoles. Su transliteración aparece una sola vez.');
    button.append(translation, pron);
    button.addEventListener('click', () => {
      const first = g.sourceIds.find(id => data.words[id].lexemeKeys.length) || g.sourceIds[0];
      if (first) selectWord(first, g.id);
      else showUnaligned(g);
    });
    container.append(button, document.createTextNode(' '));
  }
  function renderChapter() {
    const chapterVerses = data.verses.filter(v => v.chapter === state.chapter);
    if (!chapterVerses.length) return;
    state.verse = Math.max(1, Math.min(chapterVerses.length, state.verse));
    $('#chapter').value = state.chapter;
    $('#chapter-label').textContent = String(state.chapter).padStart(2, '0');
    $('#page-title').textContent = bookLabel + ' ' + state.chapter;
    document.title = bookLabel + ' ' + state.chapter + t(' · Biblia de estudio');
    $('#chapter-progress').textContent = chapterVerses.length + t(' versículos · ') + state.chapter + t(' / 22 capítulos');
    $('#verse-select').replaceChildren(...chapterVerses.map(v => {
      const option = el('option', '', String(v.number)); option.value = v.number; return option;
    }));
    $('#verse-select').value = state.verse;
    ['#previous', '#previous-bottom'].forEach(id => $(id).disabled = state.chapter === 1);
    ['#next', '#next-bottom'].forEach(id => $(id).disabled = state.chapter === 22);
    passage.replaceChildren();
    chapterVerses.forEach(v => {
      const verse = el('span', 'verse');
      verse.id = 'verse-' + v.number;
      verse.setAttribute('aria-label', t('Versículo ') + v.number);
      const number = el('a', 'verse-number', String(v.number));
      number.href = '?chapter=' + state.chapter + '&verse=' + v.number;
      number.addEventListener('click', event => {event.preventDefault(); navigate(v.ref);});
      let target = verse;
      let numberPlaced = false;
      let previousPoetry = null;
      v.groups.forEach((g, index) => {
        const isPoetry = g.poetry !== null && g.poetry !== undefined;
        if (g.paragraph && index > 0 && !isPoetry) {
          target = verse;
          verse.append(el('span', 'paragraph-break'));
        }
        if (isPoetry && (g.paragraph || index === 0 || previousPoetry !== g.poetry)) {
          target = el('span', 'poetry-line indent-' + g.poetry);
          verse.append(target);
        }
        if (!isPoetry && previousPoetry !== null) target = verse;
        if (!numberPlaced && g.text.trim()) {target.append(number); numberPlaced = true;}
        appendGroup(target, g);
        previousPoetry = g.poetry;
      });
      passage.append(verse, document.createTextNode(' '));
    });
    syncUrl();
  }
  function navigate(ref, wordId = null, lemmaKey = null) {
    const v = verses.get(ref);
    if (!v) return;
    state.chapter = v.chapter; state.verse = v.number;
    state.selected = null; state.group = null; state.lemma = null;
    renderChapter();
    if (wordId) selectWord(wordId, null, false, lemmaKey);
    else clearSelection();
    $('#verse-select').value = v.number;
    const target = $('#verse-' + v.number);
    target.scrollIntoView({block: 'start'});
    syncUrl();
  }
  function clearSelection() {
    state.selected = null; state.group = null; state.lemma = null;
    document.body.classList.remove('has-selection');
    document.querySelectorAll('.word').forEach(b => {b.classList.remove('selected', 'related'); b.setAttribute('aria-pressed', 'false');});
    $('#word-details').replaceChildren(...Array.from(emptyDetails.childNodes).map(n => n.cloneNode(true)));
    syncUrl();
  }
  function showUnaligned(g) {
    clearSelection();
    const heading = el('h2', '', g.text); heading.id = 'inspector-heading';
    $('#word-details').replaceChildren(heading, el('p', 'detail-note', t('Palabras auxiliares de la traducción sin una equivalencia léxica independiente en el original.')));
  }
  function selectWord(id, groupId = null, scroll = true, lemmaKey = null) {
    const word = data.words[id];
    if (!word) return;
    const group = groups.get(groupId) || (wordGroups.get(id) || []).find(g => g.text.trim());
    state.selected = id; state.group = group?.id || null;
    state.lemma = lemmaKey || word.lexemeKeys[0] || null;
    state.verse = Number(word.ref.split('.')[2]);
    $('#verse-select').value = state.verse;
    const entry = data.lexicon[state.lemma];
    document.body.classList.add('has-selection');
    document.querySelectorAll('.word').forEach(b => {
      const g = groups.get(b.dataset.group);
      const selected = g.sourceIds.includes(id);
      const related = state.lemma && g.sourceIds.some(wid => data.words[wid].lexemeKeys.includes(state.lemma));
      b.classList.toggle('selected', selected);
      b.classList.toggle('related', Boolean(related && !selected));
      b.setAttribute('aria-pressed', String(selected));
    });
    const panel = $('#word-details'); panel.replaceChildren();
    panel.append(el('p', 'source-ref', refLabel(word.ref) + (word.sourceRef !== word.ref ? ' · UGNT ' + word.sourceRef.split('.').slice(1).join(':') : '')));
    const heading = el('h2', '', group?.text || entry?.preferredLabel || word.surface); heading.id = 'inspector-heading';
    panel.append(heading);
    if (group && group.sourceIds.length > 1) {
      panel.append(el('p', 'detail-note', t('Esta frase reúne varias palabras. Selecciona una:')));
      const chooser = el('div', 'source-choices');
      group.sourceIds.forEach(wid => {
        const b = el('button', '', data.words[wid].surface); b.lang = 'grc'; b.dir = 'ltr';
        b.setAttribute('aria-pressed', String(wid === id));
        b.addEventListener('click', () => selectWord(wid, group.id, false)); chooser.append(b);
      }); panel.append(chooser);
    }
    const original = el('p', 'original', word.surface); original.dir = 'ltr'; original.lang = 'grc';
    panel.append(original, el('p', 'phonetic', word.pron));
    const meta = el('dl', 'word-meta');
    const info = [[t('Idioma'), langLabel(word.language)], ['Strong', entry?.strong || t('Sin número clásico verificado')], [t('Etiqueta fija'), entry?.displayLabel || t('Sin lema numérico independiente')]];
    if (entry?.headword) info.push([t('Lema original'), entry.headword]);
    if (entry) info.push([t('Identidad UGNT'), entry.augmentedStrong]);
    info.forEach(([label, value]) => meta.append(el('dt', '', label), el('dd', '', value)));
    panel.append(meta);
    (entry?.sourceFlags || []).forEach(flag => panel.append(el('p', 'detail-note source-flag', flag[language === 'en' ? 'noticeEn' : 'noticeEs'])));
    if (word.analysisKey) {
      const definition = data.analysisDefinitions[word.analysisKey];
      panel.append(el('p', 'detail-note source-flag', word.analysisNotice));
      const label = definition[language === 'en' ? 'preferredEn' : 'preferredEs'];
      panel.append(el('p', 'detail-note', t('Análisis editorial: ') + label));
      const sameAnalysis = Object.values(data.words).filter(w => w.analysisKey === word.analysisKey).map(w => w.id);
      const analysisPanel = el('details', 'editorial-notes');
      analysisPanel.append(el('summary', '', t('Apariciones con este análisis: ') + label + ' (' + sameAnalysis.length + ')'));
      renderOccurrences(analysisPanel, {wordIds:sameAnalysis}, state.lemma);
      panel.append(analysisPanel);
      panel.append(el('p', 'detail-note', t('La lista siguiente conserva todas las apariciones de la identidad original, incluidos los otros sentidos.')));
    }
    if (word.lexemeKeys.length > 1) {
      const choices = el('div', 'lemma-choices');
      word.lexemeKeys.forEach(key => {const b = el('button', '', data.lexicon[key]?.displayLabel || key); b.addEventListener('click', () => selectWord(id, group?.id, false, key)); choices.append(b);}); panel.append(choices);
    }
    const grammar = el('div', 'grammar');
    word.components.forEach(c => {
      const p = el('p'); p.append(el('span', 'component-original', c.surface + ' '), el('strong', '', c.description), document.createTextNode(' '), el('code', '', c.code)); grammar.append(p);
    }); panel.append(grammar);
    if (group?.note) panel.append(el('p', 'detail-note', group.note));
    if (word.notes?.length) panel.append(el('p', 'detail-note', word.notes.join(' ')));
    const fullOriginal = el('details', 'editorial-notes');
    fullOriginal.append(el('summary', '', t('Versículo en el orden original')));
    const sourceWords = verses.get(word.ref).wordIds.map(id => data.words[id]);
    const sourceText = el('p', 'original-context', sourceWords.map(w => w.surface).join(' ')); sourceText.dir = 'ltr'; sourceText.lang = 'grc';
    fullOriginal.append(sourceText, el('p', 'phonetic original-pronunciation', sourceWords.map(w => w.pron).join(' ')));
    panel.append(fullOriginal);
    if (entry) renderOccurrences(panel, entry, state.lemma);
    else {
      panel.append(el('p', 'detail-note', t('Esta forma no tiene un lema Strong independiente. Se buscan las palabras del mismo idioma con la misma combinación de partículas de la fuente; no se presenta esa combinación como una entrada de diccionario.')));
      const particleIds = Object.keys(data.words).filter(wid => {
        const candidate = data.words[wid];
        return candidate.language === word.language && candidate.lemma === word.lemma && !candidate.lexemeKeys.length;
      });
      renderOccurrences(panel, {wordIds:particleIds}, null, word);
    }
    const verseNotes = verses.get(word.ref)?.notes || [];
    if (verseNotes.length) {
      const details = el('details', 'editorial-notes'); details.append(el('summary', '', t('Notas de traducción del versículo')));
      verseNotes.forEach(note => details.append(el('p', 'detail-note', typeof note === 'string' ? note : JSON.stringify(note)))); panel.append(details);
    }
    const originalNotes = verses.get(word.ref)?.textualNotes || [];
    if (originalNotes.length) {
      const details = el('details', 'editorial-notes'); details.append(el('summary', '', t('Lecturas y notas de la fuente')));
      originalNotes.forEach(note => details.append(el('p', 'detail-note', note))); panel.append(details);
    }
    $('.inspector').scrollTop = 0;
    if (scroll && matchMedia('(max-width: 760px)').matches) $('.inspector').scrollIntoView({block:'start'});
    syncUrl();
  }
  function renderOccurrences(panel, entry, key, particleWord = null) {
    const ids = entry.wordIds;
    const refs = [...new Set(ids.map(id => data.words[id].ref))];
    const header = el('div', 'occurrence-header');
    header.append(el('h3', '', key ? t('Misma identidad original en Apocalipsis') : t('Misma combinación en Apocalipsis')), el('span', 'count', ids.length + (ids.length === 1 ? t(' aparición') : t(' apariciones')))); panel.append(header);
    panel.append(el('p', 'detail-note', langLabel(key ? key[0] : particleWord.language) + t(' · Recuento de palabras del texto UGNT fijado; no incluye un aparato de variantes.')));
    const renderings = new Set();
    ids.forEach(id => (wordGroups.get(id) || []).forEach(g => {if (g.text.trim()) renderings.add(g.text.replace(/[.,;:!?¡¿«»“”]/g, '').trim().toLowerCase());}));
    const wording = el('details', 'editorial-notes'); wording.append(el('summary', '', key ? t('Redacciones españolas de este lema') : t('Redacciones españolas de esta combinación')));
    wording.append(el('p', 'detail-note', Array.from(renderings).join(' · '))); panel.append(wording);
    const list = el('div', 'occurrences');
    refs.forEach(ref => {
      const v = verses.get(ref); if (!v) return;
      const hits = ids.filter(id => data.words[id].ref === ref);
      const item = el('details', 'occurrence');
      item.append(el('summary', '', refLabel(ref) + (hits.length > 1 ? ' · ' + hits.length + t(' veces') : '')));
      const context = el('p', 'selected-context');
      v.groups.forEach(g => {
        if (!g.text) return;
        const match = g.sourceIds.some(id => ids.includes(id));
        const text = el(match ? 'mark' : 'span'); appendTranslation(text, g, false);
        context.append(text, document.createTextNode(' '));
      }); item.append(context);
      const jump = el('button', 'jump', t('Leer este pasaje'));
      jump.addEventListener('click', () => navigate(ref, hits[0], key)); item.append(jump); list.append(item);
    }); panel.append(list);
  }
  function search() {
    const query = $('#search').value.trim();
    const panel = $('#search-results'); panel.hidden = false; panel.replaceChildren();
    const heading = el('div', 'results-heading');
    heading.append(el('h2', '', t('Buscar en Apocalipsis')));
    const close = el('button', '', '×'); close.setAttribute('aria-label', t('Cerrar resultados')); close.addEventListener('click', () => panel.hidden = true); heading.append(close); panel.append(heading);
    if (!query) {panel.append(el('p', '', t('Escribe una palabra, un número Strong o una referencia, por ejemplo 8:4.'))); return;}
    const reference = query.match(/^(?:dan(?:iel)?\s*)?(\d{1,2})\s*[:.,]\s*(\d{1,2})$/i);
    if (reference && verses.has('Rev.' + Number(reference[1]) + '.' + Number(reference[2]))) {
      panel.hidden = true; navigate('Rev.' + Number(reference[1]) + '.' + Number(reference[2])); return;
    }
    const needle = normalize(query);
    const matchingKeys = new Set(Object.entries(data.lexicon).filter(([key, e]) => normalize(e.preferredLabel).includes(needle) || normalize(e.displayLabel).includes(needle) || normalize(e.headword || '').includes(needle) || ((e.strong || '').toLowerCase() === needle || (e.augmentedStrong || '').toLowerCase() === needle) || key.toLowerCase() === needle).map(([key]) => key));
    const results = data.verses.filter(v => normalize(v.groups.map(g => g.text).join(' ')).includes(needle) || v.groups.some(g => g.sourceIds.some(id => data.words[id].lexemeKeys.some(key => matchingKeys.has(key)))));
    panel.append(el('p', 'result-count', results.length + t(' versículos · texto español y etiquetas de vocabulario')));
    let count = 0;
    const list = el('div', 'search-list'); panel.append(list);
    const more = el('button', 'more', t('Mostrar más'));
    function batch() {
      results.slice(count, count + 30).forEach(v => {
        const b = el('button', 'search-result');
        const excerpt = el('span');
        v.groups.forEach(g => {appendTranslation(excerpt, g, false); excerpt.append(document.createTextNode(' '));});
        b.append(el('strong', '', refLabel(v.ref)), excerpt);
        b.addEventListener('click', () => {panel.hidden = true; navigate(v.ref);}); list.append(b);
      }); count += 30; more.hidden = count >= results.length;
    }
    more.addEventListener('click', batch); panel.append(more); batch();
  }
  let vocabularyLimit = 70;
  function renderVocabulary() {
    const needle = normalize($('#lexicon-search').value);
    const entries = Object.entries(data.lexicon).filter(([key, e]) => !needle || normalize([key, e.preferredLabel, e.displayLabel, e.headword, e.strong, e.augmentedStrong].join(' ')).includes(needle)).sort((a,b) => a[1].preferredLabel.localeCompare(b[1].preferredLabel, language));
    $('#lexicon-count').textContent = entries.length + t(' lemas · ') + Object.keys(data.lexicon).length + t(' en todo Apocalipsis');
    $('#lexicon-list').replaceChildren(...entries.slice(0, vocabularyLimit).map(([key, e]) => {
      const b = el('button', 'lexicon-entry');
      b.append(el('strong', '', e.displayLabel), el('span', '', langLabel(key[0]) + ' · ' + (e.strong || e.augmentedStrong) + ' · ' + e.wordIds.length + t(' apariciones')));
      b.addEventListener('click', () => {$('#lexicon-section').hidden = true; $('#lexicon-toggle').setAttribute('aria-expanded', 'false'); navigate(data.words[e.wordIds[0]].ref, e.wordIds[0], key);}); return b;
    }));
    $('#lexicon-more').hidden = entries.length <= vocabularyLimit;
  }
  for (let n = 1; n <= 22; n++) {const option = el('option', '', String(n)); option.value = n; $('#chapter').append(option);}
  $('#chapter').addEventListener('change', event => navigate('Rev.' + event.target.value + '.1'));
  $('#verse-select').addEventListener('change', event => navigate('Rev.' + state.chapter + '.' + event.target.value));
  ['#previous', '#previous-bottom'].forEach(id => $(id).addEventListener('click', () => navigate('Rev.' + (state.chapter - 1) + '.1')));
  ['#next', '#next-bottom'].forEach(id => $(id).addEventListener('click', () => navigate('Rev.' + (state.chapter + 1) + '.1')));
  document.querySelectorAll('[data-design]').forEach(b => b.addEventListener('click', () => {state.design = b.dataset.design; state.pronunciation = state.design !== 'lectura'; applyAppearance();}));
  $('#pronunciation').addEventListener('change', event => {state.pronunciation = event.target.checked; applyAppearance();});
  $('#gender').addEventListener('change', event => {state.color = event.target.checked; applyAppearance();});
  $('#font-size').addEventListener('click', () => {state.large = !state.large; applyAppearance();});
  $('#clear-selection').addEventListener('click', clearSelection);
  $('#close-inspector').addEventListener('click', clearSelection);
  document.addEventListener('keydown', event => {if (event.key === 'Escape') {clearSelection(); $('#search-results').hidden = true; $('#lexicon-section').hidden = true; $('#lexicon-toggle').setAttribute('aria-expanded', 'false');}});
  $('#search-form').addEventListener('submit', event => {event.preventDefault(); search();});
  $('#lexicon-toggle').addEventListener('click', () => {const open = $('#lexicon-section').hidden; $('#lexicon-section').hidden = !open; $('#lexicon-toggle').setAttribute('aria-expanded', String(open)); if (open) {renderVocabulary(); $('#lexicon-search').focus();}});
  $('#lexicon-close').addEventListener('click', () => {$('#lexicon-section').hidden = true; $('#lexicon-toggle').setAttribute('aria-expanded','false'); $('#lexicon-toggle').focus();});
  $('#lexicon-search').addEventListener('input', () => {vocabularyLimit = 70; renderVocabulary();});
  $('#lexicon-more').addEventListener('click', () => {vocabularyLimit += 70; renderVocabulary();});
  $('#copy-link').addEventListener('click', async () => {
    try {await navigator.clipboard.writeText(location.href); $('#copy-status').textContent = t('Enlace copiado');}
    catch {$('#copy-status').textContent = t('La dirección del navegador ya contiene tus ajustes; puedes copiarla.');}
  });
  renderChapter(); applyAppearance();
  if (state.selected) selectWord(state.selected, null, false, state.lemma);
  if (state.verse > 1) $('#verse-' + state.verse)?.scrollIntoView({block:'start'});
})();
