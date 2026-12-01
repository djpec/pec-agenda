const zone = 'America/Sao_Paulo';
const monthLabel = new Intl.DateTimeFormat('pt-BR', {month: 'long', year: 'numeric', timeZone: 'UTC'});
const weekday = new Intl.DateTimeFormat('pt-BR', {weekday: 'short', timeZone: 'UTC'});
const current = new Intl.DateTimeFormat('sv-SE', {year: 'numeric', month: '2-digit', timeZone: zone}).format(new Date());
const requested = new URLSearchParams(location.search).get('mes');
let month = /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : current;
let request = 0;
const heading = document.querySelector('#monthHeading');
const state = document.querySelector('#state');
const list = document.querySelector('#events');
const photo = document.querySelector('#photo');

const rowObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  let visibleIndex = 0;
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    target.style.setProperty('--delay', Math.min(visibleIndex++, 4) * 45 + 'ms');
    target.classList.add('on-screen');
    rowObserver.unobserve(target);
  }
}, {threshold: 0}) : null;

function setUpStage() {
  let letterIndex = 0;
  for (const line of document.querySelectorAll('.title-line')) {
    const letters = Array.from(line.textContent, character => {
      const letter = document.createElement('span');
      letter.textContent = character === ' ' ? '\u00a0' : character;
      letter.style.setProperty('--beat', letterIndex++ * 55 + 'ms');
      return letter;
    });
    line.replaceChildren(...letters);
  }

  const wave = document.querySelector('.wave');
  const bars = document.createDocumentFragment();
  for (let i = 0; i < 104; i++) {
    const bar = document.createElement('i');
    const level = Math.abs(Math.sin(i * .19) * Math.cos(i * .53));
    bar.style.setProperty('--level', (16 + 84 * level) + '%');
    bar.style.setProperty('--tempo', (1.1 + level) + 's');
    bar.style.setProperty('--offset', (-i * .27) + 's');
    bars.append(bar);
  }
  wave.append(bars);

  const motion = document.querySelector('#motion');
  const root = document.documentElement;
  function setPaused(paused) {
    root.toggleAttribute('data-paused', paused);
    const label = paused ? 'Retomar animações' : 'Pausar animações';
    motion.setAttribute('aria-label', label);
    motion.title = label;
  }
  try { setPaused(localStorage.getItem('pec-datas-motion') === 'paused'); } catch {}
  motion.addEventListener('click', () => {
    const paused = !root.hasAttribute('data-paused');
    setPaused(paused);
    try { localStorage.setItem('pec-datas-motion', paused ? 'paused' : 'playing'); } catch {}
  });
  motion.hidden = false;
}

async function load() {
  const turn = ++request;
  const monthName = document.createElement('span');
  monthName.textContent = monthLabel.format(new Date(month + '-01T12:00:00Z'));
  heading.replaceChildren(monthName);
  rowObserver?.disconnect();
  state.textContent = 'Carregando datas…';
  list.replaceChildren();
  photo.hidden = true;
  photo.removeAttribute('src');
  try {
    const client = ArtistAuth.client;
    const {data, error} = await ArtistAuth.timeout(client.from('published_agenda').select('events,photo').eq('month', month).maybeSingle());
    if (turn !== request) return;
    if (error) throw error;
    if (data?.photo?.startsWith('data:image/jpeg;base64,')) {
      photo.src = data.photo;
      photo.hidden = false;
    }
    const events = data?.events ?? [];
    list.style.setProperty('--rows-per-column', Math.ceil(events.length / 2));
    for (const event of events) {
      const item = document.createElement('li');
      const date = document.createElement('time');
      date.dateTime = event.date;
      const day = document.createElement('strong');
      day.textContent = event.date.slice(-2);
      date.append(day, weekday.format(new Date(event.date + 'T12:00:00Z')));
      const detail = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = event.title;
      detail.append(title);
      if (event.place) {
        const place = document.createElement('p');
        place.textContent = event.place;
        detail.append(place);
      }
      item.append(date, detail);
      list.append(item);
      rowObserver?.observe(item);
    }
    state.textContent = events.length ? '' : 'Ainda não há datas divulgadas neste mês.';
  } catch {
    if (turn === request) state.textContent = 'Não deu para carregar as datas agora. Atualize a página para tentar de novo.';
  }
}

function move(step) {
  const date = new Date(month + '-01T12:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + step);
  month = date.toISOString().slice(0, 7);
  const url = new URL(location.href);
  url.searchParams.set('mes', month);
  history.replaceState(null, '', url);
  load();
}
list.addEventListener('click', event => {
  const ticket = event.target.closest('li');
  if (!ticket || document.documentElement.hasAttribute('data-paused') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ticket.classList.add('ticket-pulse');
  const pulse = ticket.getAnimations().find(animation => animation.animationName === 'ticket-tap');
  if (pulse) pulse.currentTime = 0;
});
list.addEventListener('animationend', event => {
  if (event.animationName === 'ticket-tap') event.target.classList.remove('ticket-pulse');
});
list.addEventListener('animationcancel', event => {
  if (event.animationName === 'ticket-tap') event.target.classList.remove('ticket-pulse');
});

setUpStage();
document.querySelector('#previous').onclick = () => move(-1);
document.querySelector('#next').onclick = () => move(1);
load();
