'use strict';
const tasks = [
  { title: 'Записка на фасаде', key: 'Ш' },
  { title: 'Страница 404', key: 'Ö' },
  { title: 'Архив помнит', key: 'М' },
];
const task = document.querySelector('#task');
const progress = document.querySelector('#progress');
const tokens = [...document.querySelectorAll('#tokens span')];
const chapters = [...document.querySelectorAll('[data-stage]')];
const finale = document.querySelector('#game-end');
const storageKey = 'omanko-demo-progress-v3';
let stage = 0;
let unlocked = false;
let found = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(saved)) found = new Set(saved.filter(index => Number.isInteger(index) && index >= 0 && index < tasks.length));
} catch { /* The demo also runs when browser storage is unavailable. */ }

function saveProgress() {
  try { localStorage.setItem(storageKey, JSON.stringify([...found])); } catch { /* Session state remains available. */ }
}

function updateProgress() {
  progress.textContent = `Собрано ${found.size} из ${tasks.length}`;
  tokens.forEach((token, index) => {
    token.textContent = found.has(index) ? tasks[index].key : '?';
    token.classList.toggle('found', found.has(index));
  });
  chapters.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(stage === index));
    button.classList.toggle('completed', found.has(index));
    button.querySelector('span').textContent = found.has(index) ? '✓' : `0${index + 1}`;
  });
}

function copyPanel(text, action, note = '') {
  return `<div class="task-copy">
    <h3 id="task-title" tabindex="-1">${tasks[stage].title}</h3><p>${text}</p>
    ${note ? `<p class="aside">${note}</p>` : ''}
    <div class="task-action">${action}</div>
    <p class="status" role="status" aria-live="polite"></p>
  </div>`;
}

const facadeDemo = './facade.html?v=myas1';

function checkStreetAnswer(expected, hint) {
  const form = task.querySelector('form');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const answer = form.elements.answer.value.normalize('NFKC').toLocaleLowerCase('ru-RU').replace(/[^а-я]/g, '');
    if (answer === expected) solve();
    else showStatus(hint, 'bad');
  });
}

function renderFacade() {
  task.innerHTML = `<div class="scene yandex-scene">
    <div class="facade-launch">
      <img src="assets/street.jpg" width="1600" height="900" alt="" loading="lazy">
      <button class="action facade-open" type="button">Открыть панораму</button>
    </div>
    <div class="panorama-footer"><span>Москва / Мясницкая</span><a href="${facadeDemo}" target="_blank" rel="noopener noreferrer">Открыть отдельно</a></div>
  </div>${copyPanel('На фасаде на Мясницкой спрятана записка с буквой Ö. Осмотритесь в панораме и введите слово с записки.', `<form class="entry">
    <label for="facade-answer">Слово с записки</label><input id="facade-answer" name="answer" type="text" maxlength="32" autocomplete="off" spellcheck="false" required>
    <button class="action" type="submit">Проверить</button>
  </form>`, 'Записка видна с точки старта. Приблизьте фасад, чтобы прочитать слово. По стрелкам можно пройти дальше по улице. Если потеряли записку, нажмите «На старт».')}`;

  task.querySelector('.facade-open').addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.className = 'panorama-frame';
    frame.title = 'Москва. Записка на фасаде';
    frame.src = facadeDemo;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    task.querySelector('.facade-launch').replaceWith(frame);
    frame.focus();
  });
  checkStreetAnswer('линия', 'Не совпало. Приблизьте записку с буквой Ö и проверьте слово.');
}

function render404() {
  task.innerHTML = `<div class="scene error-scene">
    <div class="error-page"><div class="error-code" aria-hidden="true">404</div>
      <p class="error-title">Страница не найдена</p>
      <p class="error-description">Возможно, ссылка устарела<br>или в адресе есть ошибка.</p>
      <a class="error-back" href="#demo">Вернуться назад</a>
      <p class="error-message">Это не тупик. Твой фрагмент: <strong>Ö</strong></p>
    </div>
  </div>${copyPanel('Ссылка из предыдущей улики привела сюда. Как продолжить маршрут?', '')}`;
  task.querySelector('.error-back').addEventListener('click', event => {
    event.preventDefault(); openTask(0, true);
  });
}

document.addEventListener('selectionchange', () => {
  if (stage !== 1 || found.has(1)) return;
  const clue = task.querySelector('.error-message');
  const selection = window.getSelection();
  if (!clue || !selection || selection.isCollapsed || !selection.rangeCount) return;
  if (selection.getRangeAt(0).intersectsNode(clue) && selection.toString().includes('Ö')) solve(false);
});

function renderArchive() {
  task.innerHTML = `<div class="scene archive-scene">
    <span class="archive-stamp">АРХИВ / ФРАГМЕНТ 03</span>
    <img class="archive-fragment" src="assets/archive-fragment.png" width="212" height="162" alt="Фрагмент синей футболки с белым символом кинопленки">
    <span class="archive-caption">Осталась только деталь.</span>
  </div>${copyPanel('В архиве остался только этот фрагмент. Найдите футболку на сайте ÖMANKÖ и выясните, с кем выпущена эта коллаборация.', `<a class="text-link archive-search" href="https://www.omanko.ru/store" target="_blank" rel="noopener noreferrer">Искать на сайте ÖMANKÖ ↗</a>
    <form class="entry"><label for="collaboration">С кем коллаборация?</label><input id="collaboration" name="answer" type="text" maxlength="80" autocomplete="off" spellcheck="false" required>
    <button class="action" type="submit">Проверить</button></form>
    <details class="archive-hint"><summary>Не получается найти?</summary><p>Старые карточки могут исчезать из магазина. Проверьте также <a href="https://miragebolshoy.ru/kollaboracii" target="_blank" rel="noopener noreferrer">архив коллабораций партнера ↗</a>.</p></details>`)}`;
  const accepted = new Set(['мираж','mirage','mirazh','миражсинема','miragecinema','миражнабольшом','кинотеатрмираж','кинотеатроммираж','скинотеатроммираж','смиражом','миражом','сетькинотеатровмираж']);
  task.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const answer = task.querySelector('#collaboration').value.normalize('NFKC').toLocaleLowerCase('ru-RU').replace(/[^a-zа-я]/g, '');
    if (accepted.has(answer)) solve();
    else showStatus('Пока не совпало. Нужен партнер, с которым выпущена футболка.', 'bad');
  });
}

function showStatus(message, kind) {
  const status = task.querySelector('.status');
  status.textContent = message;
  status.className = `status ${kind}`;
}

function showCompleteAction() {
  const next = tasks.findIndex((_, index) => !found.has(index));
  const actions = task.querySelector('.task-action');
  actions.innerHTML = `<button class="action" type="button">${next === -1 ? 'Открыть финал' : 'Следующее задание'} <span aria-hidden="true">→</span></button>`;
  const action = actions.querySelector('button');
  action.addEventListener('click', () => {
    if (next === -1) {
      unlocked = true;
      renderFinale();
      finale.querySelector('h3').focus({ preventScroll: true });
      finale.scrollIntoView({ block: 'nearest' });
    } else {
      openTask(next, true);
    }
  });
  return action;
}

function solve(focus = true) {
  const alreadyFound = found.has(stage);
  found.add(stage);
  saveProgress();
  updateProgress();
  showStatus(`Фрагмент ${tasks[stage].key} ${alreadyFound ? 'уже собран' : 'найден'}.`, 'good');
  const nextAction = showCompleteAction();
  if (focus) nextAction.focus({ preventScroll: true });
}

function renderFinale() {
  finale.hidden = !unlocked;
  if (!unlocked) { finale.replaceChildren(); return; }
  finale.innerHTML = `<div><h3 tabindex="-1">Дело открыто.</h3><p>Вы собрали ключ ${tasks.map(item => item.key).join(' · ')}. На этом месте в полном квесте откроется финальное задание.</p></div><button class="secondary" type="button">Начать заново</button>`;
  finale.querySelector('button').addEventListener('click', () => {
    found.clear();
    unlocked = false;
    saveProgress();
    openTask(0, true);
    renderFinale();
    task.scrollIntoView({ block: 'nearest' });
  });
}

function openTask(index, focus = false) {
  stage = index;
  if (stage === 0) renderFacade();
  else if (stage === 1) render404();
  else renderArchive();
  if (found.has(stage)) {
    showStatus(`Фрагмент ${tasks[stage].key} уже собран.`, 'good');
    showCompleteAction();
  }
  updateProgress();
  if (focus) task.querySelector('h3').focus({ preventScroll: true });
}

chapters.forEach(button => button.addEventListener('click', () => openTask(Number(button.dataset.stage), true)));
openTask(0);
