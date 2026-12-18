const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const menu = fs.readFileSync(path.join(root, 'desktop/layouts/proprietario/menu-lateral.js'), 'utf8');
const supervision = fs.readFileSync(path.join(root, 'compartilhado/supervisao.min.js'), 'utf8');
const styles = Array.from(index.matchAll(/<style(?:\s[^>]*)?>[\s\S]*?<\/style>/g), match => match[0]).join('\n');
const executionPanel = index.match(/<div id="tarefasEmExecucao"[\s\S]*?<\/div><\/div>/)[0];
const pageMarkup = `<!doctype html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width,initial-scale=1">${styles}</head><body>
  <header></header><main><div id="gestor"><div id="dashboard"><label>Texto de teste<input id="campoComVoz" type="text"></label></div>${executionPanel}</div></main>
  <select id="fsjSimpleSelect">
    <option value="dashboard">Início</option>
    <option value="tarefasEmExecucao">Tarefas em Execução</option>
  </select>
  <button id="brisaFab" class="brisa-fab" type="button">MarIA</button>
</body></html>`;

function sourceBetween(start, end) {
  const from = index.indexOf(start);
  const to = index.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, start);
  return index.slice(from, to);
}

const application = [
  sourceBetween('function navTo(id,b,record=true){', 'function fsjLimparSelecoesAoSair('),
  sourceBetween('function fsjTaskClass(', '\n'),
  sourceBetween('function fsjRestaurarFiltroExecucao(', '\nfunction fsjRenderTarefasEmExecucao('),
  sourceBetween('function fsjRenderTarefasEmExecucao(){', '\n}\n') + '\n}'
].join('\n');

const statuses = [
  ['Em aberto', 'normal', 'rgb(0, 0, 0)'],
  ['Em aberto', 'prioritaria', 'rgb(185, 28, 28)'],
  ['Em aberto', 'urgente', 'rgb(185, 28, 28)'],
  ['Pendente', 'normal', 'rgb(181, 138, 0)'],
  ['Concluída', 'normal', 'rgb(20, 83, 45)'],
  ['Em aberto', 'normal', 'rgb(21, 101, 192)'],
  ['Arquivado', 'urgente', 'rgb(255, 255, 255)']
];

async function openFixture(page, desktop) {
  await page.route('**/*', route => route.abort());
  await page.setContent(pageMarkup);
  await page.evaluate(({ desktop, statuses }) => {
    Object.assign(window, {
      FSJ_PLATFORM: { platform: desktop ? 'desktop' : 'celular' },
      fsjOwnerVerified: true,
      fsjPainelPronto: true,
      fsjFonteOperacionalConfirmada: true,
      fsjNavSequence: 0,
      currentPage: 'dashboard',
      fsjTemposExecucoes: [{ tarefa_id: '6', estado: 'em_andamento', iniciado_em: 'agora' }],
      ids: task => task.personIds,
      names: () => 'Pessoa fictícia',
      fsjFrequency: task => task.frequency,
      fsjFrequencyLabel: () => 'Pontual',
      fsjTarefaPeriodica: task => task.frequency !== 'pontual',
      fsjDataHora: () => 'hoje',
      fsjOpenTaskDetails: code => { window.consultada = code; },
      editTask: id => { window.editada = id; },
      fsjSimpleSelectGo: id => window.navTo(id),
      fsjNavToShow(id) {
        window.currentPage = id;
        document.querySelectorAll('#gestor > div').forEach(view => {
          view.classList.toggle('hidden', view.id !== id);
        });
        if (id === 'tarefasEmExecucao') window.fsjRenderTarefasEmExecucao();
      },
      S: {
        people: [{ id: '1', name: 'Pessoa fictícia' }],
        groups: [],
        tasks: statuses.map(([status, priority], i) => ({
          id: String(i + 1), code: 'Tar-' + (i === 6 ? 17 : i + 1),
          text: 'Tarefa fictícia ' + (i + 1), frequency: i===0?'diaria':i===4?'semanal':'pontual', status, priority, personIds: ['1']
        }))
      }
    });
    // O painel pode receber display inline durante a navegação. O rodapé continua no lugar.
    document.getElementById('tarefasEmExecucao').style.display = 'block';
  }, { desktop, statuses });
  await page.addScriptTag({ content: application });
  await page.addScriptTag({ content: menu });
  await page.addScriptTag({ content: supervision });
}

test('Desktop Proprietário usa o menu real, as cores vigentes e o centro do rodapé', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1914, height: 912 } });
    await openFixture(page, true);
    const sidebar = page.locator('#fsjOwnerSidebar');
    const open = sidebar.getByRole('button', { name: 'Tarefas em Execução' });
    const status = page.locator('#fsjExecucaoStatus');
    const pager = page.locator('#fsjExecucaoPaginador');
    const count = pager.locator('strong');
    const periodic = page.getByRole('button', { name: 'Tarefas Periódicas', exact: true });
    await open.click();
    assert.equal(await status.inputValue(), 'Em aberto');
    assert.equal(await periodic.getAttribute('aria-pressed'), 'true');
    assert.equal(await count.textContent(), '1 / 1');
    assert.equal(await page.locator('#fsjExecucaoLista article').count(), 1);
    await periodic.click();
    await status.selectOption('');
    assert.equal(await count.textContent(), '1 / 4');
    await pager.getByRole('button', { name: '→' }).click();
    assert.equal(await count.textContent(), '2 / 4');

    const links = page.locator('#fsjExecucaoLista .fsj-task-number');
    const colors = await links.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).color));
    assert.deepEqual(colors, statuses.map(([, , color]) => color));
    assert.equal(await links.nth(2).evaluate(node => getComputedStyle(node).animationName), 'fsjUrgentPulse');
    assert.equal(await links.last().evaluate(node => getComputedStyle(node).animationName), 'none');
    assert.equal(await links.last().evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(107, 33, 168)');

    for (const name of ['Tarefas Periódicas', 'Tarefas Pontuais', 'Tarefas de Grupo']) {
      await status.selectOption('');
      const category = page.getByRole('button', { name, exact: true });
      await category.click();
      assert.equal(await status.inputValue(), 'Em aberto');
      assert.equal(await category.getAttribute('aria-pressed'), 'true');
    }

    await open.click();
    assert.equal(await status.inputValue(), 'Em aberto');
    assert.equal(await periodic.getAttribute('aria-pressed'), 'true');
    assert.equal(await count.textContent(), '1 / 1');
    await status.selectOption('');
    await sidebar.getByRole('button', { name: 'Início' }).click();
    await open.click();
    assert.equal(await status.inputValue(), 'Em aberto');
    assert.equal(await periodic.getAttribute('aria-pressed'), 'true');

    const number = page.getByLabel('Número da tarefa',{exact:true});
    const list = page.locator('#fsjExecucaoLista');
    const numberLabel = page.locator('#fsjExecucaoNumeroLabel');
    assert.equal(await numberLabel.locator('.fsj-voice-button, .fsj-voice-field').count(), 0);
    assert.equal(await page.locator('#campoComVoz + .fsj-voice-button').count(), 1);
    const controlStyle = node => {
      const { height, padding, border, borderRadius } = getComputedStyle(node);
      return { height, padding, border, borderRadius };
    };
    assert.deepEqual(await number.evaluate(controlStyle), await page.locator('#fsjArquivoPessoa').evaluate(controlStyle));
    const person = page.locator('#fsjArquivoPessoa');
    await person.selectOption('1');
    await page.locator('#fsjExecucaoCategorias button[value="grupo"]').click();
    assert.equal(await number.locator('xpath=..').evaluate(el => el.nextElementSibling.querySelector('select').id), 'fsjArquivoPessoa');
    const suggestions = await page.locator('#fsjExecucaoNumeros option').evaluateAll(options => options.map(option => option.value));
    assert.deepEqual(suggestions, ['Tar-17', 'Tar-6', 'Tar-5', 'Tar-4', 'Tar-3', 'Tar-2', 'Tar-1']);
    await number.fill('0017');
    assert.equal(await list.locator('article').count(), 1);
    assert.ok(await list.locator('.fsj-task-archived').isVisible());
    assert.equal(await list.getByText('ARQUIVADA', { exact: true }).count(), 0);
    await list.locator('.fsj-task-number').click();
    assert.equal(await page.evaluate(() => window.consultada), 'Tar-17');
    assert.equal(await list.getByRole('button', { name: 'Editar' }).count(), 0);
    await number.fill('Tar-000002 P');
    assert.equal(await list.locator('article').count(), 1);
    await list.getByRole('button', { name: 'Editar' }).click();
    assert.equal(await page.evaluate(() => window.editada), '2');
    await number.fill('9999');
    assert.match(await list.textContent(), /Nenhuma tarefa encontrada para esse número/);
    await open.click();
    assert.equal(await number.inputValue(), '');
    assert.equal(await status.inputValue(), 'Em aberto');
    assert.equal(await periodic.getAttribute('aria-pressed'), 'true');
    await periodic.click();

    for (const viewport of [{ width: 1914, height: 912 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(viewport);
      const controls = await page.locator('#fsjArquivoFiltros select, #fsjExecucaoNumero, #fsjExecucaoCategorias button').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().bottom));
      assert.equal(controls.length, 6);
      assert.ok(Math.max(...controls) - Math.min(...controls) < 2, 'Filtros e categorias devem ficar na mesma linha');
      const panel = await page.locator('#tarefasEmExecucao').boundingBox();
      const avatar = await page.locator('#brisaFab').boundingBox();
      const footer = await pager.boundingBox();
      const back = await pager.getByRole('button', { name: '←' }).boundingBox();
      const indicator = await count.boundingBox();
      const next = await pager.getByRole('button', { name: '→' }).boundingBox();
      assert.ok(Math.abs(panel.x + panel.width / 2 - footer.x - footer.width / 2) < 2, 'Paginador deve ficar centralizado');
      const bottomGap = panel.y + panel.height - footer.y - footer.height;
      assert.ok(bottomGap >= 0 && bottomGap < 35, 'Paginador deve ficar no rodapé');
      assert.ok(back.x + back.width < indicator.x && indicator.x + indicator.width < next.x);
      assert.ok(Math.abs(back.y - next.y) < 2 && next.x + next.width < avatar.x);
    }
    await status.evaluate(select => {
      [...select.options].find(option => option.value === 'Pendente').value = 'Sem resultados';
      select.value = 'Sem resultados';
      select.dispatchEvent(new Event('change'));
    });
    assert.equal(await pager.isVisible(), false);
  } finally {
    await browser.close();
  }
});

test('Celular conserva seus seletores de executor e grupo', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 393, height: 800 }, isMobile: true });
    await openFixture(page, false);
    await page.evaluate(() => window.navTo('tarefasEmExecucao'));
    assert.equal(await page.locator('#fsjArquivoPessoa').count(), 1);
    assert.equal(await page.locator('#fsjArquivoGrupo').count(), 1);
    assert.equal(await page.locator('#fsjExecucaoStatus').count(), 0);
    assert.equal(await page.locator('#fsjExecucaoNumero').count(), 0);
    assert.equal(await page.locator('.fsj-owner-execution-desktop').count(), 0);
  } finally {
    await browser.close();
  }
});

test('ficha da tarefa mostra situação, ações e pausas no Desktop e no Celular', async () => {
  const browser = await chromium.launch();
  try {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 393, height: 800 }]) {
      const page = await browser.newPage({ viewport });
      await page.route('**/*', route => route.abort());
      await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">');
      await page.evaluate(() => {
        const day = '2026-11-17';
        Object.assign(window, {
          withPause: true,
          person: () => ({ name: 'Pessoa fictícia' }),
          fsjDia: () => day,
          fsjDataHora: value => value.toISOString(),
          fsjIntervaloHoras: () => '',
          api(path) {
            if (path.startsWith('/rest/v1/tarefas?')) {
              return [{ descricao: 'Descrição integral da tarefa', situacao: 'Em aberto' }];
            }
            if (!window.withPause) return [];
            if (path.startsWith('/rest/v1/execucoes_tarefa?')) {
              return [{ pessoa_id: '1', dia: day, estado: 'suspensa', suspenso_em: day + 'T13:00:00Z' }];
            }
            if (path.startsWith('/rest/v1/execucoes_historico?')) {
              return [
                { pessoa_id: '1', dia: day, acao: 'suspender', criado_em: day + 'T13:00:00Z' },
                { pessoa_id: '1', dia: day, acao: 'suspender', criado_em: day + 'T11:00:00Z' }
              ];
            }
            return [];
          },
          editTask(id) { window.editada = id; },
          delTask(id) { window.excluida = id; },
          windowOwnerActions() {
            return window.fsjAcoesPontuaisProprietario({ id: 'ficticia', frequency: 'pontual' });
          },
          fsjOwnerVerified: true,
          fsjTarefaPeriodica: () => false
        });
      });
      const ownerActions = sourceBetween('function fsjAcoesPontuaisProprietario(t){', '\nfunction fsjRestaurarFiltroExecucao(');
      await page.addScriptTag({ path: path.join(root, 'task-list-ui.js') });
      await page.addScriptTag({ path: path.join(root, 'task-detail-manager.js') });
      await page.addScriptTag({ content: ownerActions });
      const open = () => page.evaluate(() => window.fsjOpenTaskDetails(
        'Tar-000015', 'Descrição inicial', 'Responsável fictício',
        () => window.fsjLoadTaskDetails('ficticia',{ summaryOnly: true }), 'pontual', window.windowOwnerActions
      ));
      await open();
      const dialog = page.locator('#fsj-task-detail');
      const status = dialog.locator('#fsj-task-detail-current-status');
      assert.equal(await dialog.locator('#fsj-task-detail-description').textContent(), 'Descrição integral da tarefa');
      assert.equal(await status.textContent(), 'Situação: Suspensa');
      const actions = dialog.locator('.fsj-owner-pontual-actions');
      assert.equal(await status.evaluate(el => el.previousElementSibling.classList.contains('fsj-owner-pontual-actions')), true);
      const actionsBounds = await actions.boundingBox();
      const statusBounds = await status.boundingBox();
      assert.ok(statusBounds.y >= actionsBounds.y + actionsBounds.height);
      assert.equal(await dialog.locator('#fsj-task-detail-history > ul li').count(), 2);
      const executionHistory = dialog.getByText('Situação da tarefa', { exact: true });
      assert.equal(await dialog.getByText('Execução — histórico', { exact: true }).count(), 0);
      assert.equal(await dialog.getByText('Respostas e justificativas', { exact: true }).count(), 0);
      assert.match(await dialog.locator('#fsj-task-detail-history > details').textContent(), /Responsável fictício.*Registro:/s);
      const historyDisclosure = dialog.getByText('Histórico e registros', { exact: true });
      assert.equal(await executionHistory.isVisible(), true);
      await historyDisclosure.click();
      assert.equal(await executionHistory.isVisible(), false);
      await historyDisclosure.click();
      assert.equal(await executionHistory.isVisible(), true);
      for (const label of ['Editar', 'Concluir', 'Excluir']) {
        assert.equal(await dialog.getByRole('button', { name: label, exact: true }).count(), 1);
      }
      await dialog.getByRole('button', { name: 'Editar', exact: true }).click();
      assert.equal(await page.evaluate(() => window.editada), 'ficticia');
      await page.evaluate(() => { window.withPause = false; });
      await open();
      assert.equal(await status.textContent(), 'Situação: Em aberto');
      assert.equal(await dialog.getByText('Pausas', { exact: true }).count(), 0);
      assert.equal(await dialog.locator('#fsj-task-detail-history > details').evaluate(el => el.open), true);
      await page.evaluate(() => {
        window.historyRequest = window.fsjOpenTaskDetails(
          'Tar-000015', 'Descrição integral da tarefa', 'Responsável fictício',
          () => new Promise((resolve, reject) => { window.failHistory = reject; }),
          'pontual', window.windowOwnerActions, 'Arquivado'
        );
      });
      assert.equal(await status.textContent(), 'Situação: Arquivada');
      assert.equal(await status.evaluate(el => el.previousElementSibling.classList.contains('fsj-owner-pontual-actions')), true);
      await page.evaluate(() => {
        window.failHistory(new Error('Consulta indisponível'));
        return window.historyRequest;
      });
      assert.equal(await status.textContent(), 'Situação: Arquivada');
      assert.ok(await dialog.getByRole('button', { name: 'Tentar novamente' }).isVisible());
      assert.ok(await dialog.getByRole('button', { name: 'Editar', exact: true }).isVisible());
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test('calendário pinta todos os dias do período semanal e respeita o arquivamento', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    await page.addScriptTag({ path: path.join(root, 'task-periods.js') });
    await page.addScriptTag({ content: sourceBetween('async function fsjCalendarioExecucaoDesktop(', '\nfunction fsjAcoesPontuaisProprietario(') });
    await page.evaluate(() => Object.assign(window, {
      today: '2026-11-07',
      fsjDia: () => window.today,
      fsjOwnerVerified: true,
      S: { people: [] },
      fsjTemposExecucoes: [],
      fsjFrequency: t => t.frequency,
      fsjFrequencyLabel: t => t.frequency,
      names: () => 'Responsável fictício',
      api: async path => path.includes('/functions/')?{indisponiveis:[]}:[]
    }));
    const dates = await page.evaluate(() => {
      const periods = window.FSJTaskPeriods;
      return ['semanal','quinzenal','mensal','trimestral','semestral','anual']
        .map(frequency => periods.bounds(frequency,'2026-01-01').end);
    });
    assert.deepEqual(dates,['2026-01-08','2026-01-15','2026-01-31','2026-04-01','2026-06-30','2027-01-01']);
    const show = (today,month,status='Em aberto',archivedAt) => page.evaluate(async ({today,month,status,archivedAt}) => {
      window.today=today;
      await window.fsjCalendarioExecucaoDesktop({
        id:'period-test',created:'2026-10-31T12:00:00Z',frequency:'semanal',personIds:['pessoa-teste'],status,archivedAt
      },month,undefined,true);
    },{today,month,status,archivedAt});
    const active=page.locator('[data-competencia="active"]'),late=page.locator('[data-competencia="late"]');
    await show('2026-11-07','2026-11');
    await active.first().waitFor();
    assert.equal(await active.count(),7);
    assert.equal(await late.count(),0);
    await show('2026-11-08','2026-11');
    await late.first().waitFor();
    assert.equal(await late.count(),7);
    await show('2026-11-08','2026-10');
    await page.getByRole('status').filter({hasText:'Verde: período no prazo'}).waitFor();
    assert.equal(await late.count(),0);
    assert.ok(await page.getByText('REGISTRO',{exact:true}).isVisible());
    await show('2026-11-08','2026-11','Arquivado','2026-11-03T12:00:00Z');
    await page.getByRole('status').filter({hasText:'Verde: período no prazo'}).waitFor();
    assert.equal(await late.count(),0);
    await page.evaluate(()=>{window.api=async path=>path.includes('/functions/')?{indisponiveis:[]}: [{tipo:'sim',dia_previsto:'2026-10-31',criado_em:'2026-11-03T12:00:00Z'}];});
    await show('2026-11-08','2026-11');
    const done=page.locator('[data-competencia="done"]');
    await done.first().waitFor();
    assert.equal(await done.count(),7);
    assert.equal(await late.count(),0);
    const showLong=month=>page.evaluate(month=>window.fsjCalendarioExecucaoDesktop({
      id:'long-period',created:'2026-10-31T12:00:00Z',frequency:'trimestral',personIds:['pessoa-teste'],status:'Em aberto'
    },month,undefined,true),month);
    await showLong('2026-11');
    await done.first().waitFor();
    assert.equal(await done.count(),30);
    await showLong('2026-12');
    await page.getByRole('status').filter({hasText:'Sem ocorrência neste mês'}).waitFor();
    assert.equal(await done.count(),0);
    await page.evaluate(() => {
      window.today='2026-11-17';
      window.api=async (path, opts) => {
        if(!path.includes('/functions/'))return [];
        window.calendarPerson=JSON.parse(opts.body).pessoa_id;
        return {indisponiveis:[
         {dia:'2026-11-01',tipo:'leave',motivo:'Folga semanal'},
         {dia:'2026-11-15',tipo:'holiday',motivo:'Feriado — Proclamação da República'},
         {dia:'2026-11-16',tipo:'vacation',motivo:'Férias'}
        ]};
      };
      return window.fsjCalendarioExecucaoDesktop({
        id:'daily-test',created:'2026-11-01',frequency:'diaria',status:'Em aberto',personIds:['pessoa-teste']
      },'2026-11','pessoa-teste');
    });
    for(const kind of ['leave','holiday','vacation']){
      const day=page.locator('[data-competencia="'+kind+'"]');
      await day.waitFor();
      assert.equal(await day.getAttribute('role'),null);
    }
    assert.equal(await page.evaluate(() => window.calendarPerson),'pessoa-teste');
    assert.equal(await late.count(),13);
  } finally {
    await browser.close();
  }
});

test('botão-dia do executor envia uma conclusão e colore todos os dias retornados', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:393,height:800}});
    await page.setContent('<div id="detail"></div><p id="message"></p>');
    const responder=fs.readFileSync(path.join(root,'responder.html'),'utf8');
    const from=responder.indexOf('function fsjCalendarioExecutor(');
    const to=responder.indexOf('\nasync function load()',from);
    assert.ok(from>=0&&to>from);
    await page.addScriptTag({content:`
      const detail=document.getElementById('detail'),status=document.getElementById('message'), token='teste', endpoint='https://example.invalid';
      const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date());
      const first=today.slice(0,8)+'01';
      const days=[...new Set([first,today,first.slice(0,8)+'02'])];
      let completed=false;
      window.writes=0;
      window.confirm=()=>true;
      window.fetch=async () => {
        completed=true;
        window.writes++;
        return {ok:true,json:async()=>({ok:true})};
      };
      const post=async()=>({
        periodo:{fim:today,registrado:completed},
        dias:days.map(dia=>({dia,situacao:completed?'cumprida':'prevista'}))
      });
      `+responder.slice(from,to)+`\nfsjCalendarioExecutor({periodicidade:'semanal'});`});
    const eligible=page.locator('#fsjCalendarioExecutor button[data-situacao="prevista"]:enabled');
    await eligible.first().click();
    const done=page.locator('#fsjCalendarioExecutor button[data-situacao="cumprida"]');
    await done.first().waitFor();
    assert.ok(await done.count()>=2);
    assert.equal(await done.count(),await done.locator('xpath=self::button[@disabled]').count());
    assert.equal(await page.evaluate(()=>window.writes),1);
  } finally {
    await browser.close();
  }
});

test('Celular Proprietário ajusta as Concluídas à altura e mantém toda a sequência', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 393, height: 768 }, isMobile: true, hasTouch: true });
    await page.route('**/*', route => route.abort());
    const panel = sourceBetween('<div id="tarefasPorSituacao"', '<div id="tarefasEmExecucao"');
    const mobileCss = fs.readFileSync(path.join(root, 'mobile-pages.css'), 'utf8');
    await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">${styles}<style>${mobileCss}</style></head><body><header style="height:84px"></header><main><div id="gestor">${panel}</div></main></body></html>`);
    await page.evaluate(() => {
      Object.assign(window, {
        FSJ_PLATFORM: { platform: 'celular' },
        fsjOwnerVerified: true,
        fsjFonteOperacionalConfirmada: true,
        fsjFiltroResumoSituacao: 'Concluída',
        retornosDia: [],
        fsjDia: () => '2026-11-29',
        fsjDataHora: () => '29/11/2026, 10:00:00',
        fsjFrequency: task => task.frequency,
        fsjCompareTaskPriority: () => 0,
        fsjOpenTaskDetails: code => { window.consultada = code; },
        S: {
          people: [{ id: '1', nick: 'Carlos', name: 'José Carlos', active:true }, { id: '2', name: 'Outra pessoa', active:true }],
          groups: [],
          tasks: Array.from({ length: 12 }, (_, i) => ({ id: String(i + 1), code: 'Tar-' + (i + 1),
            text: 'Descrição da tarefa fictícia para verificar a leitura de duas linhas no celular',
            status: 'Concluída', frequency: 'pontual', personIds:[i<11?'1':'2'], completedBy: i < 11 ? '1' : '2', completedAt: '2026-11-29T10:00:00Z' }))
        }
      });
      document.getElementById('tarefasPorSituacao').classList.remove('hidden');
    });
    await page.addScriptTag({ path: path.join(root, 'task-periods.js') });
    await page.addScriptTag({ path: path.join(root, 'celular/conclusoes-proprietario.js') });
    await page.addScriptTag({ path: path.join(root, 'celular/paginas-de-tarefas.js') });
    await page.addScriptTag({ path: path.join(root, 'mobile-pages.js') });
    await page.addScriptTag({ content: application.split('\n').find(line => line.startsWith('function fsjTaskClass(')) + '\n' +
      index.split('\n').find(line=>line.startsWith('function fsjPessoaAptaExecucao('))+'\n'+
      'const ids=t=>t.personIds;\n'+sourceBetween('function fsjTarefaElegivelConsulta(', '/* Consulta celular do Proprietário')+
      '\nfsjPeriodosPendentes=[];' });
    await page.evaluate(() => window.fsjRenderTarefasPorSituacao());
    await page.locator('#fsjResumoPessoaFiltro').selectOption('1');
    const cards = page.locator('#fsjResumoSituacaoLista article:visible');
    const pager = page.locator('#fsjOpenTasksPager');
    const next = pager.getByRole('button', { name: 'Próxima página' });
    const previous = pager.getByRole('button', { name: 'Página anterior' });
    await cards.nth(2).waitFor();
    const roomy = await cards.count();
    await cards.first().getByRole('button').click();
    assert.equal(await page.evaluate(() => window.consultada), 'Tar-1');
    const seen = [];
    for (;;) {
      const bottoms = await cards.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().bottom));
      assert.ok(Math.max(...bottoms) <= (await pager.boundingBox()).y, 'cartões acima do paginador');
      seen.push(...await cards.getByRole('button').allTextContents());
      if (await next.isDisabled()) break;
      await next.click();
    }
    assert.deepEqual(seen.map(text => Number(text.match(/Tar-(\d+)/)[1])), Array.from({ length: 11 }, (_, i) => i + 1));
    await previous.click();
    await page.locator('#fsjResumoPessoaFiltro').selectOption('2');
    assert.equal(await cards.count(), 1);
    assert.equal(await pager.locator('span').textContent(), '1 / 1');
    await page.locator('#fsjResumoPessoaFiltro').selectOption('1');
    await page.setViewportSize({ width: 393, height: 510 });
    await page.waitForFunction(max => document.querySelectorAll('#fsjResumoSituacaoLista article:not([hidden])').length < max, roomy);
    assert.ok(await cards.count() > 0);
  } finally {
    await browser.close();
  }
});


test('Início Desktop Proprietário: execução e avisos dividem a última linha sem duplicar a consulta', async () => {
  const browser = await chromium.launch();
  try {
    for (const wrapped of [false,true]) {
    const page = await browser.newPage({ viewport: { width: 1914, height: 912 } });
    const dashboard = index.match(/<div id="dashboard" class="grid">[^\n]+/)[0];
    await page.setContent('<!doctype html><html data-fsj-platform="desktop"><head>'+styles+'</head><body>'+dashboard+'</body></html>');
    await page.evaluate((wrapped) => {
      const board=document.getElementById('dashboard');
      let container=board;
      if(wrapped){
        const viewport=document.createElement('div');
        viewport.className='fsj-page-viewport';
        const flow=document.createElement('div');
        flow.className='fsj-page-flow grid';
        while(board.firstChild)flow.append(board.firstChild);
        viewport.append(flow);
        board.className='fsj-page-shell';
        board.append(viewport);
        container=flow;
      }
      const b=document.createElement('button');
      b.id='fsjHomeReturnedCases';
      b.textContent='Avisos de devolução (1)';
      b.onclick=()=>window.consultaAberta=true;
      container.append(b);
      window.navTo=id=>window.destino=id;
    },wrapped);
    const running=page.locator('#fsjHomeRunningTasksButton');
    const notices=page.locator('#fsjHomeAvisosDiagnosticoRow>button');
    const counted=page.locator('#fsjHomeReturnedCases');
    assert.equal(await counted.isVisible(),false);
    for(const width of [1914,1280]) {
      await page.setViewportSize({width,height:912});
      const a=await running.boundingBox(), b=await notices.boundingBox();
      assert.ok(a&&b&&Math.abs(a.y-b.y)<2);
      assert.ok(Math.abs(a.width-b.width)<2 && Math.abs(a.height-b.height)<2);
      assert.ok(a.x+a.width<=b.x);
    }
    await notices.click();
    assert.equal(await page.evaluate(()=>window.consultaAberta),true);
    await running.click();
    assert.equal(await page.evaluate(()=>window.destino),'tarefasEmExecucao');
    await counted.evaluate(b=>b.hidden=true);
    assert.equal(await running.evaluate(b=>getComputedStyle(b).gridColumn),'1 / -1');
    await page.evaluate(()=>{document.documentElement.dataset.fsjPlatform='celular';document.getElementById('fsjHomeReturnedCases').hidden=false});
    await page.setViewportSize({width:393,height:800});
    assert.equal(await counted.isVisible(),true,'A regra Desktop não pode ocultar o botão no Celular');
    await page.close();
    }
  } finally {
    await browser.close();
  }
});

test('Links de situação do Desktop Proprietário consultam Tarefas em Execução sem filtros residuais', async () => {
  const browser = await chromium.launch();
  try {
    for (const desktop of [true, false]) {
      const page = await browser.newPage({ viewport: desktop ? { width: 1440, height: 900 } : { width: 393, height: 800 }, isMobile: !desktop });
      page.setDefaultTimeout(5000);
      await page.route('**/*', route => route.abort());
      const dashboardLink = [...index.matchAll(/<a\b[^>]*aria-label="Ver tarefas (?:em aberto|concluídas|pendentes|com perguntas)"[^>]*>[\s\S]*?<\/a>/g)].map(m=>m[0]).join('');
      await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>.hidden{display:none}</style><main><div id="gestor"><div id="dashboard">'+dashboardLink+'</div><div id="tarefasPorSituacao" class="hidden"></div><div id="demandas" class="hidden">Minhas Tarefas</div>'+executionPanel+'</div></main>');
      await page.evaluate(desktop => {
        const items = [
          { root:'s', task:'s', code:'Tar-142', inicio:'2026-12-06', fim:'2026-12-12', completion:'c1', executor:'carlos', completedAt:'2026-12-10T12:00:00Z' },
          { root:'m', task:'m', code:'Tar-143', inicio:'2026-11-18', fim:'2026-12-17', completion:'c2', executor:'carlos', completedAt:'2026-12-11T12:00:00Z' }
        ];
        const task = (id, code, frequency, status, personIds, groupId='') => ({id,code,frequency,status,personIds,groupId,text:'Tarefa '+id, priority:'normal',created:'2026-11-18'});
        Object.assign(window,{
          FSJ_PLATFORM:{platform:desktop?'desktop':'celular'},
          fsjOwnerVerified:true,fsjPainelPronto:true,fsjFonteOperacionalConfirmada:true,fsjNavSequence:0,currentPage:'dashboard',
          fsjTemposExecucoes:[],ids:t=>t.personIds,names:t=>t.personIds.join(', '),fsjFrequency:t=>t.frequency,
          fsjFrequencyLabel:t=>t.frequency,fsjTarefaPeriodica:t=>t.frequency!=='pontual',fsjDataHora:String,
          fsjPessoaAptaExecucao:p=>p.active===true,fsjOpenTaskDetails:()=>{},fsjCompactOwnerPersonSelector:()=>{},
          fsjNavToShow(id){
            window.currentPage=id;
            document.querySelectorAll('#gestor > div').forEach(v=>v.classList.toggle('hidden',v.id!==id));
            if(id==='tarefasEmExecucao')fsjRenderTarefasEmExecucao();
            if(id==='tarefasPorSituacao')fsjRenderTarefasPorSituacao();
          },
          fsjRenderTarefasPorSituacao(){window.resumo=window.fsjFiltroResumoSituacao;document.getElementById('tarefasPorSituacao').textContent='Consulta por situação: '+window.resumo;},
          async fsjAtualizarRetornos(){await fsjConsultarPendencias();},
          api:async()=>({items}),
          S:{
            people:[{id:'owner',name:'Proprietário',active:true},{id:'carlos',name:'Carlos',active:true}],
            groups:[{id:'g',name:'Grupo de teste',members:['carlos']}],
            tasks:[
              task('s','Tar-142','semanal','Em aberto',['carlos']),
              task('m','Tar-143','mensal','Em aberto',['carlos'],'g'),
              task('p','Tar-144','pontual','Concluída',['owner']),
              task('a','Tar-145','semanal','Concluída',['carlos']), // período aprovado, ausente dos pendentes
              task('o','Tar-146','pontual','Em aberto',['carlos']),
              task('x','Tar-147','pontual','Arquivado',['carlos']),
              task('n','Tar-148','quinzenal','Pendente',['carlos']),
              task('g','Tar-149','pontual','Pendente',['carlos'],'g'),
              task('q','Tar-150','pontual','Aguardando gestão',['carlos']),
              task('h','Tar-151','mensal','Aguardando gestão',['carlos'],'g')
            ]
          }
        });
      }, desktop);
      await page.addScriptTag({path:path.join(root,'period-review.js')});
      await page.addScriptTag({content:application+'\n'+sourceBetween('async function abrirDemandasSituacao(', 'let fsjExecucoes=')+'\n'+sourceBetween('function fsjTarefaElegivelConsulta(', 'function fsjRenderTarefasPorSituacao(')});
      const link=page.getByRole('link',{name:'Ver tarefas concluídas'});
      await page.evaluate(()=>fsjConsultarPendencias());
      assert.equal(await link.textContent(),'3');
      await link.click();
      await page.waitForFunction(()=>currentPage===(FSJ_PLATFORM.platform==='desktop'?'tarefasEmExecucao':'tarefasPorSituacao'));
      if(desktop){
        const list=page.locator('#fsjExecucaoLista');
        const status=page.locator('#fsjExecucaoStatus');
        const number=page.locator('#fsjExecucaoNumero');
        const person=page.locator('#fsjArquivoPessoa');
        const cards=list.locator('article');
        const expected=['Tarefa m','Tarefa p','Tarefa s'];
        const check=async()=>{
          assert.equal(await status.inputValue(),'Concluída');
          assert.equal(await number.inputValue(),'');
          assert.equal(await person.inputValue(),'');
          assert.equal(await page.locator('#fsjExecucaoCategorias [aria-pressed="true"]').count(),0);
          assert.equal(await page.locator('#fsjExecucaoPaginador strong').textContent(),'1 / 2');
          assert.equal(await page.locator('#demandas').isVisible(),false);
          assert.equal(await page.locator('#tarefasPorSituacao').isVisible(),false);
          assert.equal(await page.locator('#tarefasEmExecucao').isVisible(),true);
          const labels=await cards.locator('.fsj-task-number').allTextContents();
          assert.deepEqual(labels.map(s=>s.match(/Tarefa [a-z]/)[0]).sort(),expected);
        };
        await check();
        // Simula o uso anterior: página 2, seleção de pessoa/categoria e busca por número.
        await page.locator('#fsjExecucaoPaginador').getByRole('button',{name:'→'}).click();
        await person.selectOption('owner');
        await page.getByRole('button',{name:'Tarefas Pontuais',exact:true}).click();
        await number.fill('146');
        await page.evaluate(()=>navTo('dashboard'));
        await link.click();
        await page.waitForFunction(()=>currentPage==='tarefasEmExecucao'&&document.getElementById('fsjExecucaoStatus')?.value==='Concluída');
        await check();
        await page.evaluate(()=>fsjConsultarPendencias());
        await check();
      }else{
        // O caminho já homologado do Celular não é alterado por esta correção Desktop.
        assert.equal(await page.evaluate(()=>window.resumo),'Concluída');
        assert.equal(await page.locator('#tarefasPorSituacao').isVisible(),true);
      }
      // As outras situações usam o mesmo conjunto contado no painel e os filtros do módulo.
      for(const [label,situation] of [['Ver tarefas em aberto','Em aberto'],['Ver tarefas pendentes','Pendente'],['Ver tarefas com perguntas','Aguardando gestão']]){
        await page.evaluate(()=>navTo('dashboard'));
        const expected=await page.evaluate(s=>fsjTarefasConsultaSituacao(s).map(t=>t.text).sort(),situation);
        const counter=page.getByRole('link',{name:label});
        await counter.locator('b').evaluate((b,n)=>b.textContent=String(n),expected.length);
        const displayedCount=Number(await counter.textContent());
        await counter.click();
        await page.waitForFunction(({desktop,situation})=>desktop
          ?currentPage==='tarefasEmExecucao'&&document.getElementById('fsjExecucaoStatus')?.value===situation
          :currentPage==='tarefasPorSituacao'&&window.resumo===situation,{desktop,situation});
        if(desktop){
          const actual=await page.locator('#fsjExecucaoLista .fsj-task-number').allTextContents();
          assert.deepEqual(actual.map(s=>s.match(/Tarefa [a-z]/)[0]).sort(),expected);
          assert.equal(actual.length,displayedCount);
          assert.equal(await page.locator('#fsjArquivoPessoa').inputValue(),'');
          assert.equal(await page.locator('#fsjExecucaoNumero').inputValue(),'');
          assert.equal(await page.locator('#fsjExecucaoCategorias [aria-pressed="true"]').count(),0);
          assert.ok((await page.locator('#fsjExecucaoPaginador strong').textContent()).startsWith('1 / '));
          assert.equal(await page.locator('#demandas').isVisible(),false);
          // Deixar filtros residuais para a próxima entrada pelo contador.
          await page.locator('#fsjArquivoPessoa').selectOption('owner');
          await page.locator('#fsjExecucaoNumero').fill('146');
        }else{
          assert.equal(await page.locator('#tarefasPorSituacao').isVisible(),true);
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
