# Periodicidade das tarefas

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

A lista no cadastro substitui a marcacao diaria e permite pontual, diaria, semanal, mensal, trimestral, semestral e anual. A selecao e preservada no rascunho e na edicao, e exibida nas demandas e relatorios. Cadastros anteriores mantem sua classificacao diaria ou pontual.

A diaria conserva o comportamento anterior. Para as outras repeticoes, o cadastro e a primeira ocorrencia, imediatamente disponivel. A referencia e a data do cadastro no horario de Pernambuco. A proxima ocorrencia nasce quando o prazo vencer e a anterior estiver concluida. Pendencias permanecem abertas sem acumulacao de copias; periodos inteiros ja passados sao saltados. Meses e anos usam calendario, preservando a data de referencia nos limites dos meses e anos bissextos.

Cada nova ocorrencia recebe seu proprio numero, responsaveis e prioridade. A anterior continua no historico, com seus registros de execucao e respostas. Editar a ocorrencia atual altera suas proximas repeticoes; mudar para pontual interrompe a serie. Excluir a ocorrencia atual tambem interrompe a serie. A rotina privada no banco verifica vencimentos a cada minuto, mesmo com os aplicativos fechados. Ela nao envia mensagens nem muda os criterios existentes de acesso e envio.

Validacao: testes de interface para salvar, editar e restaurar todas as opcoes e rascunho legado; teste transacional no banco de calendario, tarefa pendente, geracao unica e copia dos responsaveis (revertido); tarefa agendada confirmada ativa e com execucao bem-sucedida; contrato de atualizacao automatica aprovado.

O teste antigo task-priority-ui.cjs continua com uma fixture desatualizada: executa fsjTaskName sem fornecer fsjExecucoes. A funcao ja depende desse estado na versao publicada antes desta alteracao. Os testes atuais task-list-number-only e task-frequency passaram.


## Correção do calendário periódico no celular — 12/11/2026

Commit `a420938a7b7aee62dc081b6a13ede7bf1603be92` (GitHub, publicação web sujeita à propagação do Pages). No `responder.html`, o bloqueio visual por estado `readonly/checking` foi retirado somente dos botões de dias do calendário. Permanecem bloqueados dias futuros, indisponíveis, concluídos, visitantes e datas anteriores à tolerância sem autorização do Proprietário. O servidor `resposta-tarefa` continua sendo a autoridade para validar o token, a data e a autorização, recusando duplicidade. A seta de próximo mês agora consulta o mês solicitado antes de exibir as marcações. Nenhuma mudança no Desktop ou na função Supabase foi feita. Teste operacional ainda pendente no link do executor/supervisor; confirmar hoje, ontem, atraso, duplicidade e mês seguinte. O commit anterior permite recuperação via histórico do GitHub.

## 18/12/2026 — Aprovação de períodos concluídos (regra vigente)

Semanal, quinzenal, mensal e trimestral (individual e grupo). No Desktop e Celular, Proprietário e Gestor com autorização expressa de **edição em Tarefas em Execução** podem clicar em CONCLUÍDA e confirmar somente a competência indicada. A consulta do Gestor sem edição permanece somente leitura. Aprovação não se estende à diária, pontual, semestral ou anual.

Dias de trabalho do período aprovado: APROVADA, texto branco sobre fundo roxo #6B21A8. Preservar marcações de folgas, feriados e férias, cadastro e interrupção. Remover exclusivamente o período aprovado das concluídas; manter cadastro, número original, histórico e próximas competências. A competência é arquivada internamente em fsj_evolucao_periodica, com evidência e autor, sem arquivar a tarefa. Esta autorização específica do Gestor difere do arquivamento integral da tarefa, que permanece exclusivo do Proprietário.

Fonte: period-review.js, index.html, celular/layouts/gestor/index.html, responder.html, Edge Function fsj-aprovar-periodos e migração 20261218213927_fsj_aprovar_periodo_confirmado.sql. Recuperação: branch backup/pre-aprovacao-periodos-20261218-991ced0. Testes unitários e transacional (revertido) aprovados; homologação real pendente. Ver manual principal.


## 18/12/2026 — Correção do clique de aprovação no calendário Desktop (`20261218-aprovacao-periodos-02`)

Na homologação da tarefa semanal 000142, o Proprietário relatou que clicar em **CONCLUÍDA** não acionava a aprovação. A abertura por consultas/relatórios usa `somenteConsulta=true` e a versão -01 confundia a proibição de registrar uma conclusão nova com a proibição de aprovar uma conclusão já registrada. A nova versão permite a confirmação exclusivamente para o Proprietário autenticado em calendário Desktop, incluindo a consulta histórica; a autorização do serviço, a evidência existente, a confirmação e a chave da competência permanecem obrigatórias. Não habilita registro de conclusão nova em consulta, não modifica tarefas arquivadas, os outros perfis, frequências diárias, layout ou regras de prazo. Celular operacional conserva a mesma função existente.

O caso de 12/12/2026 foi verificado no Supabase: a competência de 06 a 12/12 é elegível, a função transacional aceitou o teste e a transação foi revertida; nenhuma aprovação real foi efetuada. O teste de navegador reproduz a abertura com `somenteConsulta=true`, clique, cancelamento, confirmação, cinco dias de trabalho roxos, feriado e folga preservados e competência seguinte sem aprovação. Recuperação do código: `backup/pre-correcao-clique-aprovacao-20261218-e1edc4a` (base `e1edc4af06187bca7338b3d51cc4059715c8dc44`); sem migração ou mudança de dados. A atualização Web segue a rotina automática. Homologação da sessão real pendente do Proprietário.


## 18/12/2026 — Calendário de execução conforme Folgas e Feriados por executor (`20261218-calendario-folgas-executor-01`)

Os calendários de execução e conferência (Proprietário Desktop/Celular, Gestor autorizado e calendário individual de resposta) consultam as marcações oficiais da pessoa (`folgas_datas`, `folgas_motivos`). Mantêm a data, texto do cadastro (inclusive Folga Compensatória e feriado de origem no título) e a mesma cor verde-clara `#D3EAD9` com borda verde `#197642`. O calendário geral de feriados NÃO acrescenta marcações pessoais a um feriado trabalhado/compensado. As dispensas operacionais do servidor continuam impedindo conclusão/atraso e aprovação roxa; quando não constam da agenda pessoal, não se inventa marcação individual (motivo operacional acessível no título; férias mantêm identificação). Dias de trabalho aprovados permanecem roxos. Grupos sem executor selecionado continuam dispensados apenas quando todos os responsáveis estão dispensados. Nenhuma alteração em datas cadastradas, históricos, prazos, permissões, registros de conclusão ou layouts fora das marcações. Gestor recebe apenas as datas/motivos do mês da pessoa previamente autorizada na consulta do serviço existente; Executor utiliza o endpoint individual existente, sem alteração na função resposta-tarefa.

A divergência foi verificada na Armazenagem em dezembro, incluindo feriado trabalhado em 08/12 com compensação em 10/12 e feriado cadastrado apenas para outro executor. Testes automatizados com dados fictícios com o mesmo padrão de data comparam diretamente a grade oficial com a de tarefas, Desktop e Celular, diária e semanal; preservam clique de aprovação, folgas, férias, feriados e período posterior. Backup `backup/pre-calendario-folgas-executor-20261218-e262334`. Não modificar dados do banco. Aguardar homologação do Proprietário após publicação.

Se a consulta adicional da agenda individual do executor falhar, manter a consulta/conclusão existentes segundo as dispensas efetivas do servidor, usar os últimos dados individuais recebidos quando disponíveis e informar que a agenda não pôde ser atualizada. A falha de leitura não autoriza conclusão em data dispensada nem aprovação indevida.
