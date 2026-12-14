import {esc, formatDate} from './core.js';
import {installDialogFocus} from './shell.js?v=29';

export function installPublishedAgenda({button, store, getMonth, openAccount}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'ws-story';
  dialog.setAttribute('aria-labelledby', 'publicAgendaTitle');
  dialog.innerHTML = `
    <header class="ws-drawer-heading">
      <h2 id="publicAgendaTitle">Agenda pública</h2>
      <button type="button" class="ws-icon-button" id="publicClose" aria-label="Fechar">×</button>
    </header>
    <div class="story-body">
      <section class="story-controls">
        <form id="publicForm">
          <label class="ws-field">Mês <input type="month" id="publicMonth" required></label>
          <fieldset id="publicFields" style="border:0;padding:0;margin:16px 0;min-width:0" disabled>
            <label class="ws-field">Foto de fundo pública <input type="file" id="publicPhoto" accept="image/jpeg,image/png,image/webp"></label>
            <button type="button" class="ws-button is-quiet" id="publicRemovePhoto" hidden>Remover foto</button>
            <h3>Datas para divulgar</h3>
            <p class="av-note">Marque as datas e revise o nome e o local que os visitantes vão ver.</p>
            <div id="publicRows"></div>
            <div class="story-actions">
              <button type="submit" class="ws-button">Publicar mês</button>
              <button type="button" class="ws-button is-quiet" id="publicUnpublish" hidden>Retirar mês do ar</button>
            </div>
          </fieldset>
        </form>
        <p id="publicStatus" class="av-note" role="status"></p>
        <button type="button" class="ws-button is-secondary" id="publicSignIn" hidden>Entrar na conta</button>
      </section>
      <section class="story-preview" aria-label="Foto selecionada">
        <img id="publicImage" alt="Foto de fundo escolhida" style="width:100%;max-height:50vh;object-fit:contain" hidden>
        <a id="publicLink" class="ws-button is-secondary" href="./datas/" target="_blank" rel="noopener">Abrir página pública ↗</a>
      </section>
    </div>`;
  document.body.append(dialog);
  installDialogFocus(dialog);
  const $ = selector => dialog.querySelector(selector);
  const month = $('#publicMonth');
  const fieldset = $('#publicFields');
  const status = $('#publicStatus');
  const rows = $('#publicRows');
  const image = $('#publicImage');
  const api = window.ArtistAuth;
  const member=document.documentElement.dataset.accountRole==='member';
  const table=()=>api.client.from(member?'artist_agenda_months':'published_agenda');
  const own=query=>member?query.eq('user_id',api.accountId):query;
  let photo = null;
  let generation = 0;
  let busy = false;

  function showPhoto(value) {
    photo = value;
    image.hidden = !value;
    $('#publicRemovePhoto').hidden = !value;
    if (value) image.src = value;
    else image.removeAttribute('src');
  }

  function renderRows(key, published) {
    const unmatched = [...published];
    const selected = store.events.filter(event => event.date.startsWith(key + '-')).map(event => {
      const title = String(event.title || '').trim().slice(0, 100);
      const place = String(event.place || '').trim().slice(0, 120);
      const match = unmatched.findIndex(item => item.date === event.date && item.title === title && item.place === place);
      if (match >= 0) unmatched.splice(match, 1);
      return {date: event.date, title, place, selected: match >= 0};
    });
    selected.push(...unmatched.map(event => ({...event, selected: true})));
    selected.sort((a, b) => a.date.localeCompare(b.date));
    rows.innerHTML = selected.map(({date, title, place, selected}) => `
      <article class="story-event" data-date="${esc(date)}">
        <label class="av-approval"><input type="checkbox" ${selected ? 'checked' : ''}> ${esc(formatDate(date, {day: '2-digit', month: '2-digit'}))} · incluir</label>
        <label class="ws-field">Nome público <input data-title value="${esc(title)}" maxlength="100"></label>
        <label class="ws-field">Local público <input data-place value="${esc(place)}" maxlength="120"></label>
      </article>`).join('') || '<p class="av-note">Nenhum evento na agenda neste mês.</p>';
  }

  async function load() {
    const turn = ++generation;
    const key = month.value;
    fieldset.disabled = true;
    rows.replaceChildren();
    showPhoto(null);
    $('#publicUnpublish').hidden = true;
    $('#publicSignIn').hidden = true;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(key)) return;
    $('#publicLink').href = (member?'./datas/artista.html?artista='+encodeURIComponent(api.accountId)+'&mes=':'./datas/?mes=') + encodeURIComponent(key);
    status.textContent = 'Carregando mês…';
    try {
      const session = await api.timeout(api.client.auth.getSession());
      if (turn !== generation) return;
      if (session.error) throw session.error;
      if (!session.data.session) {
        status.textContent = 'Entre na sua conta da agenda para publicar.';
        $('#publicSignIn').hidden = false;
        return;
      }
      const {data, error} = await api.timeout(own(table().select('events,photo')).eq('month', key).maybeSingle());
      if (turn !== generation) return;
      if (error) throw error;
      renderRows(key, data?.events ?? []);
      showPhoto(data?.photo ?? null);
      $('#publicUnpublish').hidden = !data;
      status.textContent = data ? 'Este mês já está no ar.' : 'Este mês ainda não foi publicado.';
      fieldset.disabled = false;
    } catch {
      if (turn === generation) status.textContent = 'Não foi possível abrir o mês. Confira sua conexão e tente de novo.';
    }
  }

  async function write(remove = false) {
    if (busy || fieldset.disabled) return;
    const key = month.value;
    const events = [...rows.querySelectorAll('[data-date]')]
      .filter(row => row.querySelector('input[type=checkbox]').checked)
      .map(row => ({date: row.dataset.date, title: row.querySelector('[data-title]').value.trim(), place: row.querySelector('[data-place]').value.trim()}));
    if (!remove && (events.length > 100 || events.some(event => !event.title))) {
      status.textContent = 'Preencha o nome público de cada data marcada e selecione até 100 datas.';
      return;
    }
    busy = true;
    month.disabled = fieldset.disabled = true;
    status.textContent = remove ? 'Retirando mês do ar…' : 'Publicando mês…';
    try {
      const snapshot=member?{user_id:api.accountId,logo:PM.preferences.logo||null}:{};
      const operation = remove ? own(table().delete()).eq('month', key) : table().upsert({...snapshot,month: key, events, photo});
      const {data, error} = await api.timeout(operation.select('month').single());
      if (error || !data) throw error;
      if (remove) {
        renderRows(key, []);
        showPhoto(null);
      }
      $('#publicUnpublish').hidden = remove;
      status.textContent = remove ? 'Mês retirado do ar.' : 'Mês publicado. Você já pode compartilhar o link.';
    } catch {
      status.textContent = 'Não foi possível concluir. Confira se você está na conta do proprietário e tente novamente.';
    } finally {
      busy = false;
      month.disabled = fieldset.disabled = false;
    }
  }

  $('#publicPhoto').onchange = async event => {
    const input = event.target;
    const file = input.files[0];
    input.value = '';
    if (!file || busy) return;
    if (file.size > 12 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      status.textContent = 'Escolha uma foto JPG, PNG ou WebP de até 12 MB.';
      return;
    }
    const turn = generation;
    fieldset.disabled = true;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      if (turn !== generation) return;
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d', {alpha: false});
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const encoded = canvas.toDataURL('image/jpeg', .8);
      if (encoded.length > 1700000) throw Error();
      showPhoto(encoded);
      status.textContent = 'Foto selecionada. Clique em Publicar mês para colocá-la no ar.';
    } catch {
      if (turn === generation) status.textContent = 'Não foi possível preparar essa foto. Escolha outra imagem.';
    } finally {
      bitmap?.close();
      if (turn === generation) fieldset.disabled = false;
    }
  };

  button.onclick = () => {
    dialog.showModal();
    if (busy) return;
    month.value = getMonth();
    load();
  };
  month.onchange = load;
  $('#publicClose').onclick = () => dialog.close();
  $('#publicSignIn').onclick = () => {
    dialog.addEventListener('close', openAccount, {once: true});
    dialog.close();
  };
  $('#publicRemovePhoto').onclick = () => showPhoto(null);
  $('#publicForm').onsubmit = event => { event.preventDefault(); write(); };
  $('#publicUnpublish').onclick = () => {
    if (confirm('Retirar as datas e a foto deste mês da página pública?')) write(true);
  };
}
