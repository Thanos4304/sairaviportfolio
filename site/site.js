'use strict';
const $ = (query, root = document) => root.querySelector(query);
const all = (query, root = document) => [...root.querySelectorAll(query)];
const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
const theme = $('.theme');
function themeLabel() {
  theme.setAttribute(
    'aria-label',
    document.documentElement.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
  );
}
themeLabel();
theme.onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('sai-theme', next);
  } catch {}
  themeLabel();
};

const toggle = $('.toggle');
function menu(open) {
  toggle.setAttribute('aria-expanded', open);
  $('nav').classList.toggle('open', open);
}
toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', (e) => {
  if (!toggle.contains(e.target)) menu(false);
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('header')) menu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('nav.open')) {
    menu(false);
    toggle.focus();
  }
});
const links = all('nav a');
const sections = links.map((a) => $(a.hash));
function markSection() {
  const nearEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
  const selected = links.findIndex((link) => link.hash === location.hash);
  const atEndTarget =
    selected >= 0 &&
    sections[selected].getBoundingClientRect().top >=
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--head')) - 2;
  const active = nearEnd
    ? atEndTarget
      ? selected
      : sections.length - 1
    : sections.findLastIndex((el) => el.getBoundingClientRect().top <= 135);
  links.forEach((el, i) =>
    i === active ? el.setAttribute('aria-current', 'location') : el.removeAttribute('aria-current'),
  );
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
window.addEventListener('hashchange', markSection);
markSection();

const more = $('.more');
const archive = $('#archive');
more.onclick = () => {
  archive.hidden = !archive.hidden;
  more.setAttribute('aria-expanded', !archive.hidden);
  more.innerHTML = archive.hidden
    ? 'View all projects ' + icon('arrow-up-right')
    : 'Show featured ' + icon('minus');
  if (!archive.hidden) {
    archive.scrollIntoView({ block: 'nearest' });
    $('a', archive).focus({ preventScroll: true });
  } else {
    $('#work').scrollIntoView();
  }
};
let copyTimer;
$('.copy').onclick = async () => {
  const address = $('.email a');
  try {
    await navigator.clipboard.writeText(address.textContent);
    $('.copy').innerHTML = icon('check');
    $('#feedback').textContent = 'Email copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    $('#feedback').textContent = 'Email selected. Use Copy to save it.';
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    $('.copy').innerHTML = icon('copy');
    $('#feedback').textContent = '';
  }, 3000);
};

// Each detail is addressable by its own URL hash. Browser Back returns to the previous view.
const dialog = $('dialog');
const detail = $('.detail');
const routes = new Map(all('template[data-route]').map((t) => [t.dataset.route, t]));
const cases = [...routes.keys()].filter((key) => key.startsWith('case-'));
// Reuse the notebook entry so the workshop link and notes always show the same text.
const workshop = routes.get('notes').content.querySelector('[data-entry="gitops"]');
const gitops = document.createElement('template');
gitops.dataset.label = 'AWS workshop · KubeCon 2026';
const question = document.createElement('h2');
question.textContent = $('summary', workshop).textContent;
const notebook = document.createElement('a');
notebook.className = 'text-link';
notebook.href = '#notes';
notebook.innerHTML = 'All engineering notes ' + icon('arrow-right');
const observation = $('p', workshop).cloneNode(true);
observation.className = 'lead';
$('a', workshop).classList.add('text-link');
gitops.content.append(question, observation, $('a', workshop).cloneNode(true), notebook);
routes.set('note-gitops', gitops);
const title = document.title;
let previousFocus;
const copyLink = $('.copy-link');
const result = $('.share-result');
let shareTimer;
function resetShare() {
  clearTimeout(shareTimer);
  result.hidden = true;
  result.replaceChildren();
  $('span', copyLink).textContent = 'Copy link';
  $('use', copyLink).setAttribute('href', '#link-2');
}
copyLink.onclick = async () => {
  resetShare();
  // Keep the deployment subdirectory, dropping any query parameters or tracking IDs.
  const url = location.origin + location.pathname + location.hash;
  const privateView =
    /(^|\.)preview\.chatgpt\.site$/.test(location.hostname) ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const message = privateView ? 'This preview link works only for you.' : '';
  try {
    await navigator.clipboard.writeText(url);
    if (location.origin + location.pathname + location.hash !== url || !dialog.open) return;
    $('span', copyLink).textContent = 'Copied';
    $('use', copyLink).setAttribute('href', '#check');
    result.hidden = false;
    result.textContent = 'Link copied. ' + message;
    shareTimer = setTimeout(resetShare, 4000);
  } catch {
    if (location.origin + location.pathname + location.hash !== url || !dialog.open) return;
    result.hidden = false;
    result.textContent = 'Copy the selected link. ' + message;
    const field = document.createElement('input');
    field.readOnly = true;
    field.value = url;
    field.setAttribute('aria-label', 'Link to this page');
    result.append(field);
    field.focus();
    field.select();
  }
};
function renderRoute() {
  resetShare();
  const key = location.hash.slice(1);
  const tpl = routes.get(key);
  dialog.classList.toggle('photo-view', Boolean(tpl?.content.querySelector('.gallery')));
  if (!tpl) {
    if (dialog.open) {
      dialog.close();
      document.documentElement.classList.remove('locked');
      previousFocus?.focus({ preventScroll: true });
    }
    document.title = title;
    return;
  }
  if (dialog.open && location.hash === '#recruiter' && dialog.dataset.lastCase) {
    const hash = dialog.dataset.lastCase;
    delete dialog.dataset.lastCase;
    requestAnimationFrame(() => {
      $('a[href="' + hash + '"]', detail)?.focus({ preventScroll: true });
      dialog.scrollTop = Number(dialog.dataset.resumeScroll || 0);
    });
  }
  if (!dialog.open) {
    delete dialog.dataset.lastCase;
    previousFocus = document.activeElement;
    document.documentElement.classList.add('locked');
    dialog.showModal();
  }
  $('.eyebrow').textContent = tpl.dataset.label;
  detail.replaceChildren(tpl.content.cloneNode(true));
  const heading = $('h2', detail);
  heading.id = 'detail-title';
  document.title = heading.textContent + ' — Sairavi Ganesh Viswanathan';
  if (cases.includes(key)) {
    const next = cases[(cases.indexOf(key) + 1) % cases.length];
    const a = document.createElement('a');
    a.className = 'next text-link';
    a.href = '#' + next;
    a.innerHTML =
      'Next project · ' +
      routes.get(next).content.querySelector('h2').textContent +
      ' ' +
      icon('arrow-right');
    detail.append(a);
  }
  const init = {
    'case-devices': devices,
    'case-marketplace': marketplace,
    'case-sleepguard': sleepGuard,
    'scheduling-lab': placement,
    notes,
  };
  init[key]?.();
  if (dialog.classList.contains('photo-view')) initGallery();
  dialog.scrollTop = 0;
  $('.close').focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (
    !link ||
    e.button !== 0 ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.shiftKey ||
    !routes.has(link.hash.slice(1))
  )
    return;
  e.preventDefault();
  if (location.hash === '#recruiter') {
    dialog.dataset.resumeScroll = dialog.scrollTop;
    dialog.dataset.lastCase = link.hash;
  }
  const state = { from: dialog.open && location.hash !== '#recruiter' ? history.state?.from : location.hash };
  if (dialog.open && location.hash !== '#recruiter') history.replaceState(state, '', link.hash);
  else history.pushState(state, '', link.hash);
  renderRoute();
});
function closeDetails() {
  if (history.state?.from !== undefined) history.back();
  else {
    const dest =
      location.hash === '#note-gitops' || location.hash.startsWith('#photos-')
        ? '#community'
        : ['#case-efrdap', '#scheduling-lab'].includes(location.hash)
          ? '#research'
          : location.hash === '#recruiter'
            ? '#experience'
            : location.hash.startsWith('#case-')
              ? '#work'
              : '#about';
    history.replaceState(null, '', dest);
    renderRoute();
    $(dest).scrollIntoView();
  }
}
$('.close').onclick = closeDetails;
dialog.oncancel = (e) => {
  e.preventDefault();
  closeDetails();
};
dialog.onclick = (e) => {
  const rect = dialog.getBoundingClientRect();
  if (
    e.target === dialog &&
    (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
  )
    closeDetails();
};
window.addEventListener('hashchange', renderRoute);
renderRoute();

function initGallery() {
  const gallery = $('.gallery', detail);
  const slides = all('figure', gallery);
  let active = 0;
  function move(step) {
    active = (active + step + slides.length) % slides.length;
    slides.forEach((slide, i) => (slide.hidden = i !== active));
    $('.photo-position', gallery).textContent = active + 1 + ' / ' + slides.length;
  }
  all('[data-step]', gallery).forEach((button) => {
    button.onclick = () => move(Number(button.dataset.step));
  });
  let start;
  gallery.ontouchstart = (e) => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  };
  gallery.ontouchcancel = () => {
    start = null;
  };
  gallery.ontouchend = (e) => {
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(44, 1.6 * Math.abs(dy))) move(dx < 0 ? 1 : -1);
  };
}
dialog.addEventListener('keydown', (e) => {
  if (
    !dialog.classList.contains('photo-view') ||
    e.target.matches('input') ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey
  )
    return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    $('button[data-step="' + (e.key === 'ArrowLeft' ? -1 : 1) + '"]', detail).click();
  }
});

function devices() {
  const switches = all('[data-watts]');
  const on = (b) => b.getAttribute('aria-pressed') === 'true';
  function draw() {
    let total = 0;
    for (const b of switches) {
      if (on(b)) total += Number(b.dataset.watts);
      $('span', b).textContent = on(b) ? b.dataset.watts + ' W' : 'Off';
    }
    $('#watts').textContent = total + ' W';
    $('#group-switch').textContent = switches.every(on) ? 'Turn all off' : 'Turn all on';
  }
  switches.forEach(
    (b) =>
      (b.onclick = () => {
        b.setAttribute('aria-pressed', !on(b));
        draw();
      }),
  );
  $('#group-switch').onclick = () => {
    const enable = !switches.every(on);
    switches.forEach((b) => b.setAttribute('aria-pressed', enable));
    draw();
  };
  draw();
}

function bar(label, base, extra, max) {
  return (
    '<div class="metric"><div>' +
    label +
    '<b>' +
    (base + extra) +
    ' / ' +
    max +
    '</b></div><div class="track"><i style="width:' +
    (100 * base) / max +
    '%"></i><i style="width:' +
    (100 * extra) / max +
    '%"></i></div></div>'
  );
}
function marketplace() {
  const records = { 0: [100, 51], 1: [100, 52], 3: [83, 67], 5: [71, 71] };
  const buttons = all('[data-retry]');
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        buttons.forEach((el) => el.setAttribute('aria-pressed', el === b));
        const [ok, matched] = records[b.dataset.retry];
        $('#measurements').innerHTML =
          bar('REST successes', ok, 0, 100) + bar('Matching Cassandra rows', 0, matched, 100);
      }),
  );
  buttons[0].click();
}
function sleepGuard() {
  const input = $('#openness');
  input.oninput = () => {
    const h = Number(input.value);
    const top = 61 - h,
      bottom = 61 + h;
    // Six points. Each vertical pair is 2h apart and the horizontal span is 200.
    const curve = 'M50 61 Q150 ' + (61 - 2.38 * h) + ' 250 61 Q150 ' + (61 + 2.38 * h) + ' 50 61Z';
    $('#lid path').setAttribute('d', curve);
    $('#contour').setAttribute('d', curve);
    $('#guides').setAttribute(
      'd',
      'M110 ' + top + 'V' + bottom + ' M190 ' + top + 'V' + bottom + ' M50 61H250',
    );
    $('#landmarks').innerHTML = [
      [50, 61],
      [110, top],
      [190, top],
      [250, 61],
      [190, bottom],
      [110, bottom],
    ]
      .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="4.5"/>')
      .join('');
    $('#ear').value = 'EAR ' + (h / 100).toFixed(2);
  };
  input.oninput();
}
function placement() {
  const input = $('#request');
  const choices = all('[data-mode]');
  const base = [5, 2, 7];
  let mode = 'first';
  function draw() {
    const request = Number(input.value);
    const eligible = base.map((n, i) => i).filter((i) => 8 - base[i] >= request);
    if (mode === 'free') eligible.sort((a, b) => base[a] - base[b]);
    const chosen = eligible[0];
    $('#cpu').value = request + ' vCPU';
    $('#usage').innerHTML = base
      .map((n, i) => bar('Node ' + 'ABC'[i], n, i === chosen ? request : 0, 8))
      .join('');
    $('#decision').textContent =
      chosen === undefined
        ? 'Pending. No single node has enough capacity.'
        : 'Node ' +
          'ABC'[chosen] +
          (mode === 'first' ? ' is the first node with room.' : ' has the most CPU available.');
  }
  choices.forEach(
    (b) =>
      (b.onclick = () => {
        choices.forEach((el) => el.setAttribute('aria-pressed', el === b));
        mode = b.dataset.mode;
        draw();
      }),
  );
  input.oninput = draw;
  draw();
}
function notes() {
  const search = $('#search');
  const items = all('#entries details');
  search.oninput = () => {
    items.forEach(
      (el) => (el.hidden = !el.textContent.toLowerCase().includes(search.value.toLowerCase().trim())),
    );
    $('#empty').hidden = items.some((el) => !el.hidden);
  };
}
