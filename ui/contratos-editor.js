
    const $ = (id) => document.getElementById(id);
    const inputs = Array.from(document.querySelectorAll('input, select, textarea'));
    const STORAGE_KEY = 'pec_contract_generator_v3';

    const defaultExtras = [
      { description: 'Bazuca de CO₂ + cilindro', nature: 'locacao', qty: 1, unit: 0 }
    ];

    let extras = [];

    function safeStorageGet(){
      try{
        return (window.ArtistAuth?.storage || localStorage).getItem(STORAGE_KEY);
      }catch(error){
        return null;
      }
    }

    function safeStorageSet(value){
      try{
        (window.ArtistAuth?.storage || localStorage).setItem(STORAGE_KEY, value);
      }catch(error){
        // O gerador continua funcionando mesmo se o navegador bloquear o armazenamento.
      }
    }

    function safeStorageRemove(){
      try{
        safeStorageRemove();
      }catch(error){
        // Sem ação necessária.
      }
    }

    function isoToday(){
      const d = new Date();
      const offset = d.getTimezoneOffset();
      return new Date(d.getTime() - offset * 60000).toISOString().slice(0,10);
    }

    function contractNumberFromDate(value){
      if(!value) return '';
      return `${window.ArtistAuth?.storage?'CTR':'PEC'}-${value.replaceAll('-','')}`;
    }

    function money(value){
      return Number(value || 0).toLocaleString('pt-BR',{
        style:'currency',
        currency:'BRL'
      });
    }

    function dateBR(value){
      if(!value) return 'A definir';
      const [y,m,d] = value.split('-');
      return `${d}/${m}/${y}`;
    }

    function dateLongBR(value){
      if(!value) return 'data da assinatura';
      const [y,m,d] = value.split('-').map(Number);
      const months = [
        'janeiro','fevereiro','março','abril','maio','junho',
        'julho','agosto','setembro','outubro','novembro','dezembro'
      ];
      return `${String(d).padStart(2,'0')} de ${months[m-1]} de ${y}`;
    }

    function timeBR(value){
      if(!value) return '—';
      const [h,m] = value.split(':');
      return `${h}h${m}`;
    }

    function textOr(value, fallback='A definir'){
      return String(value || '').trim() || fallback;
    }

    function combineDateTime(dateValue, timeValue){
      if(!dateValue || !timeValue) return null;
      const dt = new Date(`${dateValue}T${timeValue}:00`);
      return Number.isNaN(dt.getTime()) ? null : dt;
    }

    function durationInfo(){
      const start = combineDateTime($('startDate').value, $('startTime').value);
      const end = combineDateTime($('endDate').value, $('endTime').value);

      if(!start || !end){
        return { valid:false, text:'Aguardando período', minutes:0 };
      }

      const diff = Math.round((end - start) / 60000);
      if(diff <= 0){
        return { valid:false, text:'Verifique as datas e horários', minutes:diff };
      }

      const hours = Math.floor(diff / 60);
      const minutes = diff % 60;
      let text = '';
      if(hours) text += `${hours} ${hours === 1 ? 'hora' : 'horas'}`;
      if(minutes) text += `${hours ? ' e ' : ''}${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`;

      return { valid:true, text, minutes:diff };
    }

    function balanceDueDate(){
      const eventDate = $('startDate').value;
      if(!eventDate) return '';
      const days = Math.max(0, Number($('balanceDaysBefore').value || 0));
      const date = new Date(`${eventDate}T12:00:00`);
      date.setDate(date.getDate() - days);
      const y = date.getFullYear();
      const m = String(date.getMonth()+1).padStart(2,'0');
      const d = String(date.getDate()).padStart(2,'0');
      return `${y}-${m}-${d}`;
    }

    function providerParty(){
      const parts = [];
      parts.push(`<strong>${textOr($('providerName').value,'CONTRATADO')}</strong>`);
      if(!window.ArtistAuth?.storage) parts.push(`nome artístico <strong>DJ pec</strong>`);
      if($('providerCpf').value.trim()) parts.push(`inscrito no CPF sob nº ${$('providerCpf').value.trim()}`);
      if($('providerAddress').value.trim()) parts.push(`residente e domiciliado em ${$('providerAddress').value.trim()}`);
      if($('providerPhone').value.trim()) parts.push(`telefone ${$('providerPhone').value.trim()}`);
      if($('providerEmail').value.trim()) parts.push(`e-mail ${$('providerEmail').value.trim()}`);
      return parts.join(', ');
    }

    function clientParty(){
      const parts = [];
      parts.push(`<strong>${textOr($('clientName').value,'dados a preencher')}</strong>`);
      if($('clientDoc').value.trim()) parts.push(`inscrito(a) no CPF/CNPJ sob nº ${$('clientDoc').value.trim()}`);
      if($('clientRg').value.trim()) parts.push(`portador(a) do RG nº ${$('clientRg').value.trim()}`);
      if($('clientAddress').value.trim()) parts.push(`residente e domiciliado(a) em ${$('clientAddress').value.trim()}`);
      if($('clientPhone').value.trim()) parts.push(`telefone ${$('clientPhone').value.trim()}`);
      if($('clientEmail').value.trim()) parts.push(`e-mail ${$('clientEmail').value.trim()}`);
      return parts.join(', ');
    }

    function serviceLabel(value){
      const labels = {
        warmup_performance:'Warm-up + Performance',
        warmup:'Warm-up',
        performance:'Performance'
      };
      return labels[value] || 'Apresentação artística';
    }

    function serviceObject(value){
      const texts = {
        warmup_performance:'serviços artísticos musicais de DJ, compreendendo Warm-up e Performance',
        warmup:'serviços artísticos musicais de DJ na modalidade Warm-up',
        performance:'serviços artísticos musicais de DJ na modalidade Performance'
      };
      return texts[value] || 'serviços artísticos musicais de DJ';
    }

    function natureLabel(value){
      const labels = {
        servico:'Serviço',
        locacao:'Locação',
        efeito:'Efeito especial',
        produto:'Produto'
      };
      return labels[value] || 'Serviço';
    }

    function validExtras(){
      return extras.filter(item => String(item.description || '').trim());
    }

    function contractTitle(){
      const items = validExtras();
      const hasRental = items.some(item => ['locacao','efeito','produto'].includes(item.nature));
      const hasService = items.some(item => item.nature === 'servico');

      if(hasRental) return 'Contrato de Prestação de Serviços Artísticos e Locação de Equipamentos';
      if(hasService) return 'Contrato de Prestação de Serviços Artísticos e Serviços Adicionais';
      return 'Contrato de Prestação de Serviços Artísticos';
    }

    function travelData(){
      const items = [
        { label:'deslocamento', value:Number($('travelValue').value || 0) },
        { label:'pedágios', value:Number($('tollValue').value || 0) },
        { label:'estacionamento', value:Number($('parkingValue').value || 0) },
        { label:'hospedagem', value:Number($('lodgingValue').value || 0) },
        { label:'outras despesas externas', value:Number($('otherTravelValue').value || 0) }
      ];
      const total = items.reduce((sum,item)=>sum + item.value,0);
      const notes = $('travelNotes').value.trim();
      return {
        items,
        total,
        notes,
        active: total > 0 || Boolean(notes)
      };
    }

    function escapeHtml(text){
      return String(text ?? '')
        .replaceAll('&','&amp;')
        .replaceAll('<','&lt;')
        .replaceAll('>','&gt;')
        .replaceAll('"','&quot;')
        .replaceAll("'",'&#039;');
    }

    function renderExtrasEditor(){
      const wrap = $('extrasEditor');
      wrap.innerHTML = '';

      extras.forEach((item,index)=>{
        const card = document.createElement('div');
        card.className = 'extra-card';
        card.innerHTML = `
          <div class="extra-main">
            <span class="mini-label">Produto ou serviço</span>
            <input data-extra="description" data-index="${index}"
              value="${escapeHtml(item.description)}"
              placeholder="Ex.: Bazuca de CO₂, iluminação, microfone">
          </div>
          <div class="extra-meta">
            <div>
              <span class="mini-label">Natureza</span>
              <select data-extra="nature" data-index="${index}">
                <option value="servico" ${item.nature === 'servico' ? 'selected' : ''}>Serviço</option>
                <option value="locacao" ${item.nature === 'locacao' ? 'selected' : ''}>Locação</option>
                <option value="efeito" ${item.nature === 'efeito' ? 'selected' : ''}>Efeito especial</option>
                <option value="produto" ${item.nature === 'produto' ? 'selected' : ''}>Produto</option>
              </select>
            </div>
            <div>
              <span class="mini-label">Qtd.</span>
              <input data-extra="qty" data-index="${index}" type="number"
                min="0" step="1" value="${Number(item.qty || 1)}">
            </div>
            <div>
              <span class="mini-label">Valor unit.</span>
              <input data-extra="unit" data-index="${index}" type="number"
                min="0" step="0.01" value="${Number(item.unit || 0)}">
            </div>
            <button type="button" class="icon-btn"
              data-remove-extra="${index}" title="Remover">×</button>
          </div>`;

        wrap.appendChild(card);
      });

      wrap.querySelectorAll('[data-extra]').forEach(field=>{
        field.addEventListener('input',event=>{
          const index = Number(event.target.dataset.index);
          const key = event.target.dataset.extra;
          extras[index][key] = ['description','nature'].includes(key)
            ? event.target.value
            : Number(event.target.value || 0);
          updatePreview();
          saveData(false);
        });
        field.addEventListener('change',event=>{
          const index = Number(event.target.dataset.index);
          const key = event.target.dataset.extra;
          extras[index][key] = ['description','nature'].includes(key)
            ? event.target.value
            : Number(event.target.value || 0);
          updatePreview();
          saveData(false);
        });
      });

      wrap.querySelectorAll('[data-remove-extra]').forEach(button=>{
        button.addEventListener('click',()=>{
          extras.splice(Number(button.dataset.removeExtra),1);
          renderExtrasEditor();
          updatePreview();
          saveData(false);
        });
      });
    }

    function renumberClauses(){
      const visibleClauses = Array.from(document.querySelectorAll('.paper .clause'))
        .filter(element => !element.closest('.hidden'));

      visibleClauses.forEach((clause,index)=>{
        const heading = clause.querySelector('h3');
        if(!heading) return;

        const title = heading.textContent
          .replace(/^Cláusula\s+\d+ª?\s+—\s+/i,'')
          .replace(/^Cláusula adicional$/i,'Condição adicional');

        heading.textContent = `Cláusula ${index+1}ª — ${title}`;
      });
    }

    function updatePreview(){
      const presentation = $('contractType').value;
      const duration = durationInfo();
      const travel = travelData();
      const base = Number($('baseValue').value || 0);
      const signal = Number($('signalValue').value || 0);
      const extrasTotal = extras.reduce(
        (sum,item)=>sum + Number(item.qty || 0) * Number(item.unit || 0),
        0
      );
      const grand = base + extrasTotal + travel.total;
      const balance = Math.max(grand - signal,0);
      const items = validExtras();

      $('durationDisplay').value = duration.text;

      $('outTitle').textContent = contractTitle();
      $('outContractNumber').textContent =
        `Contrato nº ${textOr($('contractNumber').value,'—')}`;

      document.querySelectorAll('.contract-number-copy').forEach(element=>{
        element.textContent = `Contrato nº ${textOr($('contractNumber').value,'—')}`;
      });

      $('outIssueDate').textContent = `Emitido em ${dateBR($('issueDate').value)}`;
      document.querySelectorAll('.issue-date-copy').forEach((element,index)=>{
        const labels = [
          'Continuação • Condições comerciais',
          'Continuação • Proteção dos equipamentos',
          'Continuação • Condições finais'
        ];
        element.textContent =
          `${labels[index] || 'Continuação'} • ${dateBR($('issueDate').value)}`;
      });

      const eventLabel = [
        $('eventType').value.trim(),
        $('eventName').value.trim()
      ].filter(Boolean).join(' — ');
      $('outEvent').textContent = eventLabel || 'A definir';

      const startPeriod = $('startDate').value && $('startTime').value
        ? `${dateBR($('startDate').value)} às ${timeBR($('startTime').value)}`
        : 'início a definir';
      const endPeriod = $('endDate').value && $('endTime').value
        ? `${dateBR($('endDate').value)} às ${timeBR($('endTime').value)}`
        : 'término a definir';

      $('outEventDate').textContent = `${startPeriod} até ${endPeriod}`;
      $('outTime').textContent =
        `${serviceLabel(presentation)} • ${duration.text}`;

      const venue = [
        $('venueName').value.trim(),
        $('venueAddress').value.trim()
      ].filter(Boolean).join(' — ');
      $('outVenue').textContent = venue || 'A definir';

      $('outClientParty').innerHTML = clientParty();
      $('outProviderParty').innerHTML = providerParty();

      let objectText =
        `O presente contrato tem como objeto a prestação de ${serviceObject(presentation)} ` +
        `pelo CONTRATADO no evento organizado pelo CONTRATANTE.`;

      if(items.length){
        objectText += ` Integram ainda a contratação os produtos, serviços, efeitos especiais ` +
          `ou equipamentos adicionais discriminados neste instrumento.`;
      }
      $('outObject').textContent = objectText;

      const arrival = $('arrivalDate').value && $('arrivalTime').value
        ? ` O acesso técnico deverá estar liberado em ${dateBR($('arrivalDate').value)}, às ${timeBR($('arrivalTime').value)}.`
        : '';

      const guests = $('guestCount').value
        ? ` O público estimado é de ${$('guestCount').value} convidados.`
        : '';

      const durationSentence = duration.valid
        ? ` A duração estimada da apresentação é de ${duration.text}.`
        : '';

      $('outScheduleClause').textContent =
        `A prestação terá início às ${timeBR($('startTime').value)} do dia ` +
        `${dateBR($('startDate').value)} e término às ${timeBR($('endTime').value)} ` +
        `do dia ${dateBR($('endDate').value)}, no local ` +
        `${textOr($('venueName').value,'a definir')}.` +
        durationSentence + arrival + guests;

      const brief = $('musicBrief').value.trim();
      $('outMusicBrief').textContent = brief
        ? `Briefing informado pelo CONTRATANTE: ${brief}`
        : '';

      const equipmentSecurity = $('clauseEquipmentSecurity').checked;
      const securityPage = $('paper').querySelector('.page-security');
      securityPage.classList.toggle('hidden', !equipmentSecurity);

      $('outEquipmentClause').textContent =
        `O CONTRATADO fornecerá: ${textOr($('includedEquipment').value, textOr($('providerEquipment').value,'equipamentos a definir'))}. ` +
        `O CONTRATANTE deverá disponibilizar: ${textOr($('clientStructure').value,'estrutura a definir').replace(/[.\s]+$/, '')}.` +
        (equipmentSecurity
          ? ' A proteção dos equipamentos próprios e de terceiros observará a cláusula específica de segurança e responsabilidade deste contrato.'
          : '');

      const extrasBody = $('outExtrasBody');
      extrasBody.innerHTML = '';
      $('paper').querySelector('.extras-clause')
        .classList.toggle('hidden', items.length === 0);

      items.forEach(item=>{
        const total = Number(item.qty || 0) * Number(item.unit || 0);
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${escapeHtml(item.description)}</td>
          <td>${natureLabel(item.nature)}</td>
          <td>${Number(item.qty || 0)}</td>
          <td>${money(item.unit)}</td>
          <td>${money(total)}</td>`;
        extrasBody.appendChild(row);
      });

      $('outBaseValue').textContent = money(base);
      $('outTravelValue').textContent = money(travel.total);
      $('outExtrasValue').textContent = money(extrasTotal);
      $('outGrandTotal').textContent = money(grand);

      $('travelTotalRow').classList.toggle('hidden', !travel.active);
      $('paper').querySelector('.travel-clause')
        .classList.toggle('hidden', !travel.active);

      const dueDate = balanceDueDate();
      const daysBefore = Math.max(0, Number($('balanceDaysBefore').value || 0));
      let paymentText =
        `${textOr($('paymentTerms').value,'A reserva será confirmada após o pagamento do sinal.')} ` +
        `O valor total da contratação é de ${money(grand)}, sendo ${money(signal)} de sinal ` +
        `e ${money(balance)} de saldo.`;

      if(dueDate){
        paymentText += ` O saldo deverá ser quitado até ${dateLongBR(dueDate)} ` +
          `(${daysBefore} ${daysBefore === 1 ? 'dia' : 'dias'} antes do evento).`;
      }

      paymentText +=
        ` Meios de pagamento aceitos: ${textOr($('paymentMethod').value,'a combinar')}. ` +
        `Chave Pix do CONTRATADO: ${textOr($('providerPix').value,'a informar')}.`;

      $('outPaymentClause').textContent = paymentText;

      const extraHour = Number($('extraHourValue').value || 0);
      $('outExtraHourClause').textContent = extraHour > 0
        ? `Caso o evento se estenda além do horário contratado e haja solicitação de continuidade, ` +
          `a prorrogação dependerá da disponibilidade do CONTRATADO e será cobrada no valor de ` +
          `${money(extraHour)} por hora excedente. As horas adicionais deverão ser pagas ao término ` +
          `da apresentação, via Pix ou dinheiro em espécie.`
        : `Caso o evento se estenda além do horário contratado, a continuidade dependerá da ` +
          `disponibilidade do CONTRATADO e de ajuste prévio do valor da hora adicional.`;

      const cancellationPercent =
        Math.max(0, Number($('cancellationPercent').value || 0));
      const penalty = grand * cancellationPercent / 100;

      let cancellationText =
        `Em caso de desistência ou cancelamento sem motivo de força maior, será aplicada multa ` +
        `equivalente a ${cancellationPercent}% do valor total do contrato`;

      if(grand > 0) cancellationText += ` (${money(penalty)})`;
      cancellationText += '. ';

      if(signal > 0){
        cancellationText +=
          `Se o cancelamento ocorrer por iniciativa do CONTRATANTE, o sinal de ${money(signal)} ` +
          `não será devolvido e será considerado na compensação da multa. `;
      }else{
        cancellationText +=
          `Se o cancelamento ocorrer por iniciativa do CONTRATANTE, os valores devidos serão ` +
          `apurados conforme a multa prevista e os custos comprovadamente assumidos. `;
      }

      cancellationText +=
        `Se o cancelamento ocorrer por iniciativa do CONTRATADO, o sinal recebido será devolvido ` +
        `integralmente em até 48 horas, sem prejuízo da multa aplicável. A remarcação dependerá ` +
        `de disponibilidade e de acordo escrito entre as partes.`;

      $('outCancellationClause').textContent = cancellationText;

      if(travel.active){
        const breakdown = travel.items
          .filter(item => item.value > 0)
          .map(item => `${item.label}: ${money(item.value)}`)
          .join('; ');

        let travelText =
          `As despesas externas foram ajustadas com origem em ` +
          `${textOr($('originCity').value,'cidade a definir')}.`;

        if(breakdown) travelText += ` Composição: ${breakdown}.`;
        if(travel.notes) travelText += ` Condições adicionais: ${travel.notes}`;
        travelText += ` Total das despesas externas: ${money(travel.total)}.`;

        $('outTravelClause').textContent = travelText;
      }

      $('paper').querySelector('.meal-clause')
        .classList.toggle('hidden', !$('mealIncluded').checked);
      $('paper').querySelector('.weather-clause')
        .classList.toggle('hidden', !$('clauseWeather').checked);
      $('paper').querySelector('.image-clause')
        .classList.toggle('hidden', !$('clauseImage').checked);
      $('paper').querySelector('.forum-clause')
        .classList.toggle('hidden', !$('clauseForum').checked);
      $('witnessesBlock')
        .classList.toggle('hidden', !$('clauseWitnesses').checked);

      const finalPage = document.querySelector('.page-three');
      if(finalPage){
        finalPage.classList.toggle(
          'has-witnesses',
          $('clauseWitnesses').checked
        );
      }

      const custom = $('customClause').value.trim();
      $('paper').querySelector('.custom-clause')
        .classList.toggle('hidden', !custom);
      $('outCustomClause').textContent = custom;

      $('outProviderSignature').textContent =
        textOr($('providerName').value,'CONTRATADO');
      $('outClientSignature').textContent =
        textOr($('clientName').value,'CONTRATANTE');
      $('outClientSignatureDoc').textContent =
        textOr($('clientDoc').value,'—');

      document.querySelectorAll('.footer-site').forEach(element=>{
        element.textContent = textOr($('providerSite').value,window.ArtistAuth?.storage?'':'djpec.com');
      });

      document.querySelectorAll('.footer-email').forEach(element=>{
        const email = textOr($('providerEmail').value,window.ArtistAuth?.storage?'':'contato@djpec.com');
        const phone = $('providerPhone').value.trim();
        element.textContent = phone ? `${email} • ${phone}` : email;
      });

      $('outSignatureIntro').textContent =
        `E, por estarem de acordo, as partes assinam o presente instrumento em ` +
        `${textOr($('signatureCity').value,'local a definir')}, em ` +
        `${dateLongBR($('issueDate').value)}, por meio físico ou eletrônico.`;

      const inventory = $('equipmentInventory').value.trim();
      $('outEquipmentInventory').textContent = inventory ? 'Relação complementar: ' + inventory : '';
      $('outEquipmentInventory').classList.toggle('hidden', !inventory);
      renumberClauses();
    }

    function collectData(){
      const data = {};
      inputs.forEach(element=>{
        if(!element.id) return;
        data[element.id] =
          element.type === 'checkbox' ? element.checked : element.value;
      });
      data.extras = extras;
      return data;
    }

    function applyData(data){
      // Documents saved before the switch was added always included this clause.
      data = {clauseEquipmentSecurity:true, ...data};
      inputs.forEach(element=>{
        if(!element.id || !(element.id in data)) return;
        if(element.type === 'checkbox') element.checked = Boolean(data[element.id]);
        else element.value = data[element.id];
      });

      extras = Array.isArray(data.extras)
        ? data.extras
        : structuredClone(defaultExtras);

      renderExtrasEditor();
      updatePreview();
    }

    function saveData(showMessage=true){
      safeStorageSet(JSON.stringify(collectData()));

      if(showMessage){
        const oldText = $('saveBtn').textContent;
        $('saveBtn').textContent = 'Dados salvos ✓';
        setTimeout(()=>{ $('saveBtn').textContent = oldText; },1300);
      }
    }

    function resetDefaults(){
      safeStorageRemove();
      location.reload();
    }

    inputs.forEach(element=>{
      element.addEventListener('input',()=>{
        updatePreview();
        saveData(false);
      });
      element.addEventListener('change',()=>{
        updatePreview();
        saveData(false);
      });
    });

    $('startDate').addEventListener('change',()=>{
      $('contractNumber').value =
        contractNumberFromDate($('startDate').value);

      if(!$('arrivalDate').value){
        $('arrivalDate').value = $('startDate').value;
      }

      updatePreview();
      saveData(false);
    });

    $('addExtra').addEventListener('click',()=>{
      extras.push({
        description:'',
        nature:'servico',
        qty:1,
        unit:0
      });
      renderExtrasEditor();
      updatePreview();
      saveData(false);
    });

    $('saveBtn').addEventListener('click',()=>saveData(true));

    $('resetBtn').addEventListener('click',()=>{
      if(confirm('Restaurar os dados padrão do gerador? Os campos preenchidos serão apagados.')){
        resetDefaults();
      }
    });

    $('printBtn').addEventListener('click',()=>window.print());

    function init(){
      if(!$('issueDate').value) $('issueDate').value = isoToday();

      extras = structuredClone(defaultExtras);
      const saved = safeStorageGet();
      if(saved){
        try{
          applyData(JSON.parse(saved));
          if($('startDate').value && !$('contractNumber').value){
            $('contractNumber').value =
              contractNumberFromDate($('startDate').value);
          }
          updatePreview();
          return;
        }catch(error){
          console.warn('Não foi possível carregar os dados salvos.',error);
        }
      }

      renderExtrasEditor();
      updatePreview();
    }

    init();
