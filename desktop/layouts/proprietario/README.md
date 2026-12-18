# Desktop — Proprietário | Contrato vigente

Atualizado em 17/11/2026. Este arquivo descreve **somente a solução atual**. Propostas, versões intermediárias e protótipos rejeitados não são instruções para implantação.

## Fonte de verdade e isolamento
- Entrada operacional: `index.html`. Adaptador do menu lateral: `desktop/layouts/proprietario/menu-lateral.js`.
- O menu lateral só se ativa no Desktop, após confirmação do perfil Proprietário. Não alterar layouts Celular/VM nem permissões de outros perfis.
- O histórico Git guarda as versões antigas; **não restaurar arquivos antigos isolados** sobre a aplicação atual.
- Manter a integridade dos dados Supabase, permissões, calendários, cores, numeração, filtros e tarefas.

## Menu lateral
- **Início** no alto; demais opções vêm do Menu Principal. Há opção de recolher e expandir.
- O clique real nos botões do menu lateral é tratado no adaptador `menu-lateral.js`; não presumir que mudar apenas `navTo` no `index.html` é suficiente.
- **Relatórios:** cada clique no item do menu, inclusive quando já está aberto, deve reiniciar para página 1, mês atual, todas as pessoas, situação Em aberto e Tarefas Periódicas; renderizar a consulta atualizada.
- Correção específica publicada em `c5ff9048a3fed4a236856e30df861b4876143395`, **ainda aguardando validação funcional do Proprietário**. Não registrar como validada antes do teste.

## Tarefas em Execução
- Filtros: Tarefas Periódicas, Tarefas Pontuais e Tarefas de Grupo. Não ressuscitar o antigo seletor independente Grupo Executor.
- Seleção de pessoa distingue suas atribuições como executor e, quando aplicável, supervisão. Grupo inclui tarefas coletivas.
- Duas tarefas por página; conservar filtros e contexto quando retornar da edição, quando disponível.
- No build `20261117-execucao-desktop-numero-decrescente-01`, alinhar os botões das três categorias à base dos seletores **Executor Individual ou Supervisor** e **Situação da tarefa**, na mesma linha quando houver espaço. Permitir quebra de linha em janelas estreitas.
- À esquerda do seletor de executor ou supervisor, o campo **Número da tarefa** localiza a tarefa pelo número, inclusive em outras situações ou categorias. As sugestões de número aparecem em ordem decrescente. O campo usa o estilo e alinhamento dos demais seletores da linha e dispensa ditado de voz. O link abre a consulta. A edição segue as ações disponíveis para a situação encontrada.
- O link roxo e o campo Situação identificam a tarefa arquivada.
- Ao abrir a tela ou acionar novamente o item do menu lateral, selecionar **Tarefas Periódicas** com situação **Em aberto**, na página 1. Cada clique em uma categoria volta à situação **Em aberto** e à página 1. Ao voltar da edição, restaurar a situação e a página da consulta anterior.
- Usar as classes comuns do sistema nos links de tarefa. Preto em aberto, azul em andamento, amarelo pendente, verde-escuro concluída, vermelho prioritária, vermelho pulsante urgente e roxo arquivada.
- Agrupar as setas e o indicador de página no centro do painel, com uma seta de cada lado e distância do avatar da MarIA. A consulta vazia oculta o paginador.

- Teste automatizado: `node --test tests/desktop-proprietario-regressao.cjs`, com Playwright e Chromium. Exercita o menu lateral, as cores e a posição do rodapé a partir dos arquivos operacionais.

## Ficha da tarefa

Aprovado por Urbano em 17/11/2026, para Desktop e Celular. Versão aprovada: `20261117-ficha-historico-aberto-01`, commit `a4f9e54`. O padrão vale em todas as abas do painel operacional que abriam a ficha anterior, incluindo Tarefas em Execução, consultas por situação, Minhas Tarefas e demandas individuais ou de grupo. Quando a aba abre calendário de ocorrências, o calendário conserva o fluxo próprio.

O código abre a ficha com descrição integral, ações existentes e situação atual abaixo dos botões. A situação aparece ao abrir a ficha com o valor da lista e é atualizada após a consulta. As pausas aparecem quando registradas. **Histórico e registros** abre por padrão, pode ser recolhido e mostra responsáveis, situação, data do registro e conclusão. **Editar** continua usando o formulário operacional.

## Minhas Tarefas
- Três categorias: Periódicas, Pontuais e Grupo. Usar atribuições reais do titular.
- Códigos pontuais exibem a letra `P` e numeração padronizada. Atualizar consulta sem alterar os registros.

## Relatórios e calendários
- Relatório mensal tem filtros de mês, pessoa, situação e categoria. Não confundir a consulta Desktop com a gravação de conclusões pelos botões dia do Celular.
- Calendário de execução do Desktop foi validado visualmente; gravação e sincronização do Celular ainda requerem teste em aparelho real.

## Critérios de manutenção
1. Identificar o componente real que recebe o clique, arquivo de origem e dependências antes do patch.
2. Fazer alteração mínima, exclusivamente no Desktop Proprietário quando este for o escopo.
3. Testar menu com aba aberta, filtros aplicados, página avançada e retorno à primeira página.
4. Preservar ponto de reversão via Git e não copiar protótipos ou backups antigos para produção.
5. Distinguir **publicado** de **validado pelo Proprietário**.

Referências técnicas: `docs/CORRECOES_CONSOLIDADAS_REGRESSAO_2026-11-15.md` e `docs/registro-melhorias-prevencao-regressoes-20261117.md`.

## Decisão vigente — prazos por período (17/11/2026)

Esta regra substitui os meses/anos civis da descrição histórica de periodicidade. O dia do registro em America/Recife é D (dia zero). **Até o vencimento, inclusive, todos os dias do período vigente aparecem verdes. Se não houver conclusão válida até o vencimento, no dia seguinte todos os dias daquele período passam a vermelho.** O dia previsto ainda pode receber uma marca de conclusão verde quando houver registro válido.

| Frequência | Último dia em vigência | Primeiro dia em atraso |
| --- | --- | --- |
| Semanal | D+7 | D+8 |
| Quinzenal | D+14 | D+15 |
| Mensal | D+30 | D+31 |
| Trimestral | D+90 | D+91 |
| Semestral | D+180 | D+181 |
| Anual | D+365 | D+366 |

A diária mantém sua contagem e tolerância própria. O calendário e o relatório de tarefas não cumpridas do Proprietário (Desktop e Celular) devem ter o mesmo critério. O vencimento não arquiva tarefa automaticamente. **Somente o Proprietário pode decidir arquivar**, mediante autenticação e auditoria; Supervisor, Gestor e Executor não podem arquivar. Uma nova ocorrência só pode nascer após o vencimento da anterior e quando o fluxo de conclusão/arquivamento permitir; ela conta novo período desde o próprio registro.

Implementação: os calendários do painel usam index.html e celular/ocorrencias-proprietario.js. A geração de ocorrências e seu cálculo no banco foram atualizados pelas migrações fsj_periodos_fixos_contagem_dia_registro e fsj_nova_ocorrencia_conta_do_proprio_registro. A exclusividade de arquivamento está protegida por fsj_arquivamento_exclusivo_proprietario e fsj_arquivamento_decisao_na_mesma_transacao. Não executar envios nem gravar respostas em testes; preservar históricos e versões. Publicação não equivale a conferência na sessão real.


## Conclusão pelo calendário

Na tarefa diária, concluir o botão do dia marca apenas aquela ocorrência. O dia fica vermelho em D+1 se estiver sem conclusão. O executor ou supervisor ainda pode registrar durante D+1. A regularização posterior é exclusiva do Proprietário. Nas demais frequências, o registro é D0. O período pintado começa em D+1, com a conclusão já permitida em D0. Uma conclusão no prazo pinta em verde-escuro todos os dias da vigência. O verde-claro indica vigência aberta. Sem conclusão no prazo, o intervalo fica vermelho após o vencimento. Prazos acima de 30 dias exibem a ocorrência até o mês da conclusão e retomam a exibição com a próxima ocorrência, após o fim do ciclo. O arquivamento continua reservado à decisão do Proprietário.

## Folgas e feriados nos calendários de tarefas

Os calendários de consulta e de registro de tarefas usam as dispensas do calendário individual oficial antes de classificar atrasos. O botão-dia da tarefa em **Tarefas em Execução** leva a pessoa selecionada ao calendário. Folgas, férias e feriados gozados têm marcação própria e bloqueiam a conclusão naquele dia. O feriado trabalhado por autorização ou compensação é elegível, e a data da folga compensatória fica dispensada. Em consulta consolidada, o dia só é dispensado quando todos os responsáveis estão dispensados.


## 20261218-home-desktop-avisos-01 — Página inicial Desktop Proprietário

Solicitação de 18/12/2026: manter **Tarefas em Execução** e **Avisos de devolução** na última linha, lado a lado, com a mesma largura e altura. O botão duplicado com contador deixa de ser exibido; o botão sem contador continua acionando a consulta real existente. Alteração exclusivamente visual em `index.html`, condicionada à plataforma Desktop e à disponibilidade do botão de consulta exclusivo do Proprietário. O layout Celular, os demais perfis, a operação dos botões, os registros e as permissões não são modificados.

Teste: contrato de atualização automática passou; cenário de geometria e clique foi acrescentado a `tests/desktop-proprietario-regressao.cjs` com dados fictícios. A execução local da suíte visual foi impedida pela ausência do binário Chromium; conferir resultado do GitHub Actions. Atualização Web pelo mecanismo habitual ao abrir/retomar com segurança. Referência de recuperação: `f8f3888c0ada1b62d38b1a699f2b9899520442b7` (reverter somente este patch, sem restaurar dados ou modificar a VM). Aguardando publicação e validação do Proprietário na sessão real.


### 20261218-home-desktop-avisos-02 — correção da estrutura efetiva

A versão -01 não produziu o efeito na sessão real relatada pelo Proprietário. Inspeção do site publicado confirmou que mobile-pages.js envolve os elementos do painel em `.fsj-page-flow.grid` mesmo no Desktop. O seletor anterior somente atingia filhos diretos de #dashboard. A versão -02 cobre ambos os contêineres, mantendo o escopo Desktop e a condição de visibilidade do botão de consulta exclusivo do Proprietário. Não altera a lógica de consulta, registros, permissões ou layouts de outros perfis. O teste de regressão agora inclui o contêiner que existe após o carregamento, além da estrutura de origem, e verifica geometria, clique e isolamento do Celular. O contrato de atualização automática passou localmente; a verificação visual depende do GitHub Actions (Chromium não disponível localmente). Recuperação: commit `28b1210944ce13fe2f840a81106d19594cc3b259`. Publicação e homologação serão verificadas separadamente; aguarda conferência do Proprietário.


## 18/12/2026 — Correção do clique de aprovação no calendário Desktop (`20261218-aprovacao-periodos-02`)

Na homologação da tarefa semanal 000142, o Proprietário relatou que clicar em **CONCLUÍDA** não acionava a aprovação. A abertura por consultas/relatórios usa `somenteConsulta=true` e a versão -01 confundia a proibição de registrar uma conclusão nova com a proibição de aprovar uma conclusão já registrada. A nova versão permite a confirmação exclusivamente para o Proprietário autenticado em calendário Desktop, incluindo a consulta histórica; a autorização do serviço, a evidência existente, a confirmação e a chave da competência permanecem obrigatórias. Não habilita registro de conclusão nova em consulta, não modifica tarefas arquivadas, os outros perfis, frequências diárias, layout ou regras de prazo. Celular operacional conserva a mesma função existente.

O caso de 12/12/2026 foi verificado no Supabase: a competência de 06 a 12/12 é elegível, a função transacional aceitou o teste e a transação foi revertida; nenhuma aprovação real foi efetuada. O teste de navegador reproduz a abertura com `somenteConsulta=true`, clique, cancelamento, confirmação, cinco dias de trabalho roxos, feriado e folga preservados e competência seguinte sem aprovação. Recuperação do código: `backup/pre-correcao-clique-aprovacao-20261218-e1edc4a` (base `e1edc4af06187bca7338b3d51cc4059715c8dc44`); sem migração ou mudança de dados. A atualização Web segue a rotina automática. Homologação da sessão real pendente do Proprietário.


## 18/12/2026 — Calendário de execução conforme Folgas e Feriados por executor (`20261218-calendario-folgas-executor-01`)

Os calendários de execução e conferência (Proprietário Desktop/Celular, Gestor autorizado e calendário individual de resposta) consultam as marcações oficiais da pessoa (`folgas_datas`, `folgas_motivos`). Mantêm a data, texto do cadastro (inclusive Folga Compensatória e feriado de origem no título) e a mesma cor verde-clara `#D3EAD9` com borda verde `#197642`. O calendário geral de feriados NÃO acrescenta marcações pessoais a um feriado trabalhado/compensado. As dispensas operacionais do servidor continuam impedindo conclusão/atraso e aprovação roxa; quando não constam da agenda pessoal, não se inventa marcação individual (motivo operacional acessível no título; férias mantêm identificação). Dias de trabalho aprovados permanecem roxos. Grupos sem executor selecionado continuam dispensados apenas quando todos os responsáveis estão dispensados. Nenhuma alteração em datas cadastradas, históricos, prazos, permissões, registros de conclusão ou layouts fora das marcações. Gestor recebe apenas as datas/motivos do mês da pessoa previamente autorizada na consulta do serviço existente; Executor utiliza o endpoint individual existente, sem alteração na função resposta-tarefa.

A divergência foi verificada na Armazenagem em dezembro, incluindo feriado trabalhado em 08/12 com compensação em 10/12 e feriado cadastrado apenas para outro executor. Testes automatizados com dados fictícios com o mesmo padrão de data comparam diretamente a grade oficial com a de tarefas, Desktop e Celular, diária e semanal; preservam clique de aprovação, folgas, férias, feriados e período posterior. Backup `backup/pre-calendario-folgas-executor-20261218-e262334`. Não modificar dados do banco. Aguardar homologação do Proprietário após publicação.

Se a consulta adicional da agenda individual do executor falhar, manter a consulta/conclusão existentes segundo as dispensas efetivas do servidor, usar os últimos dados individuais recebidos quando disponíveis e informar que a agenda não pôde ser atualizada. A falha de leitura não autoriza conclusão em data dispensada nem aprovação indevida.


## 18/12/2026 — Atalho Concluídas do Desktop Proprietário (`20261218-link-concluidas-desktop-01`)

O número-link **Concluídas** do painel inicial do Proprietário Desktop passa a abrir **Tarefas em Execução**, situação **Concluída**, todas as categorias e responsáveis, página 1 e campo de número vazio. A lista usa a própria consulta operacional, que inclui tarefas concluídas individuais e de grupo e os períodos concluídos ainda não aprovados, sem incluir os períodos aprovados/arquivados. Permite abrir o calendário e as ações já existentes. O acesso normal pelo menu continua com Periódicas/Em aberto; o caminho do Celular e os demais atalhos não mudam. Sem alteração de registros, permissões, banco, layouts ou serviços.

Teste de regressão com clique no link real, filtros residuais, tarefas de outro executor e de grupo, período aprovado ausente e preservação do caminho Celular. Backup de recuperação `backup/pre-link-concluidas-desktop-20261218-df63ca5` (base `df63ca580cc5e4b51c93dbeadf1f7236cf56ca91`); reverter somente este patch, sem restaurar dados. Atualização Web pelo mecanismo habitual; homologação na sessão real pendente do Proprietário.


## 18/12/2026 — Atalhos Em aberto, Pendentes e Perguntas do Desktop Proprietário (`20261218-links-indicadores-desktop-01`)

Os números-links **Em aberto**, **Concluídas**, **Pendentes** e **Perguntas** da tela inicial Desktop Proprietário abrem **Tarefas em Execução**, com a respectiva situação, todas as categorias e responsáveis, número vazio e página 1. Os resultados usam o mesmo filtro e os mesmos dados operacionais dos contadores, preservando a aprovação de períodos. Por esclarecimento do Proprietário, Perguntas são as tarefas em que o executor registrou uma dúvida; corresponde à situação Aguardando gestão, com opção Perguntas (aguardando gestão) no seletor Desktop. O contador continua sendo de tarefas nesse estado, não de mensagens. A rotina de registro/resposta de dúvidas, o acesso normal pelo menu, a consulta Celular e demais rotinas mantêm o comportamento anterior. Nenhum dado, layout ou permissão é modificado.

Regressão com cliques nos links reais, comparação das listas com a consulta de situação, filtros residuais e isolamento Celular. Backup de recuperação `backup/pre-links-indicadores-desktop-20261218-e9d7882` (base `e9d7882bb88c0d5ba7628399c601a0894375a20c`); reverter somente esta entrega, sem restaurar dados. Atualização automática Web habitual; aguarda confirmação do Proprietário em sessão real.
