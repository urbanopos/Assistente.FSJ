# FSJ-LEGADO-SUPABASE-001 — Marcação do fluxo Supabase externo para descarte futuro

**Decisão do Proprietário: 26/12/2026.** A migração do acesso central para o PostgreSQL da VM substitui o fluxo Supabase hospedado. Todo processo, integração, configuração, automação ou rotina que dependa exclusivamente do Supabase externo passa a ser legado, marcado para descarte futuro. **Não excluir, mover, desativar, executar, reinstalar ou reconfigurar nada nesta etapa.**

## Classificação obrigatória

- **LEGADO — DESCARTE PROGRAMADO, NÃO AUTORIZADO:** executores, implantação, chamadas diretas e configurações exclusivamente do serviço externo. Não reutilizar em novas entregas. A marca se estende a qualquer cópia equivalente descoberta no futuro, independentemente do nome/localização.
- **MISTO — TRECHO EXTERNO MARCADO; PRESERVAR O ARQUIVO:** contém referência externa, mas pode fornecer tela, regra, segurança, TV, cliente ou código reaproveitado na VM. Verificar dependências antes de separar. Funcionalidade homologada jamais é lixo devido apenas a nome/pasta/variável.
- **PROTEGIDO — COMPATIBILIDADE/OPERACIONAL:** PostgreSQL nativo, GoTrue local, PostgREST local, gateway, autenticação, permissões/RLS, rotas equivalentes `/rest/v1`, `/auth/v1` e `/functions/v1`, usuários, registros, layouts, TV, certificados e encaminhamentos, WhatsApp manual e agendado na VM, links existentes e redirecionamento GitHub Pages. Nomes históricos como `SUPABASE_URL` não implicam ligação ao serviço externo: o destino efetivo é determinante.
- **HISTÓRICO/PROVA — PRESERVAR:** cópias anteriores, scripts de migração, dados, arquivos SQL, regras e testes. O processo externo associado é obsoleto, mas os artefatos podem ter valor de auditoria ou recuperação.
- **PENDENTE DE INSPEÇÃO:** binários, pacotes, serviços e instalações cujo destino ou uso real não foi comprovado. Não restaurar, instalar ou eliminar até inventário e prova de ausência de dependência operacional.

## Evidências e estado em 26/12/2026

- Cópia de 23/12: 41 tabelas, 4.126 registros; preparação da base nativa confirmada nos logs apresentados pelo Proprietário. Origem preservada.
- Operação Desktop VM, acesso celular do Gestor e TV FSJ validados pelo Proprietário. Disparo Emergencial manual com URL convencional GitHub Pages e redirecionamento para entrada nativa validado em 26/12. Timer Debian das 7h ativo conforme log; primeiro envio real de 27/12 ainda pendente de confirmação.
- Nenhuma leitura/escrita no Supabase, remoção de arquivos, reinício de serviços ou envio de WhatsApp foi realizada para esta marcação. Inspeção direta das instalações da VM/Windows depende do ambiente do Proprietário.

## Inventário do GitHub

Base: `3e11325b7912d82e5fb37279fe80903bab21eef0` (main; árvore completa com 860 entradas). Triagem direta de 349 arquivos de código/configuração legíveis, 117 com sinais de referência externa, variáveis ou API/implantação associada. Busca indexada não retornou resultados apesar das ocorrências verificadas no código. Excluídos da leitura individual: testes/fixtures, backups/restauros de raiz, documentação, lockfiles, artefatos binários e itens acima do corte de tamanho. A regra geral abrange itens não listados; os resultados não comprovam execução.

### Processos e agendamentos

| Componente | Situação e marca |
| --- | --- |
| `.github/workflows/tarefas-7h.yml` + `automation/run.mjs` | **LEGADO.** Workflow GitHub retorna `active` em 26/12; envio depende de variável de habilitação e executor Windows, valor não consultado. Marcar para retirada futura; não desativado nesta entrega. Timer nativo Debian protegido. |
| `.github/workflows/disparo-emergencial.yml` + `automation/emergency-agent/` | **LEGADO.** Executor externo com credenciais Supabase; workflow `active`. Marcar operação externa, preservar testes reaproveitáveis; não acionar fluxo. |
| `.github/workflows/disparo-automatico.yml` + `automation/disparo-automatico/` | **LEGADO – configuração antiga.** Workflow `active`, acionamento manual, sem envio próprio. Conferir consumidores antes de eventual retirada. |
| `supabase/functions/` | Toda implantação hospedada está marcada como legado. **Fonte de funções portadas ou reutilizáveis protegida** até separar implantação e lógica. |
| `supabase/migrations/`, `supabase/features/`, `supabase/tests/`, `database/`, `automation/sql/` | Execução contra serviço externo legado; arquivos SQL/regras/testes preservados para base nativa, recuperação e auditoria. |
| Windows: `FSJ-Tarefas-07h` e executores/instaladores externos antigos | Tarefa desabilitada no diagnóstico apresentado em 25/12. Marcar fluxo antigo; reconsultar tarefa e ações antes de retirada. |
| VM: serviço/arquivo com destino efetivo Supabase externo | Marcar dependência externa comprovada; inventário privado pendente de inspeção direta. |
| Projeto, dados, anexos, credenciais e buckets na origem | Substituído, retenção obrigatória. Não excluir, revogar, reconfigurar ou restaurar. |

### LEGADO — arquivos de execução/configuração externa

- `.github/workflows/disparo-emergencial.yml`
- `automation/autocheck.mjs`
- `automation/diagnose-today.mjs`
- `automation/emergency-agent/component.mjs`
- `automation/emergency-agent/github-state.py`
- `automation/emergency-agent/worker.mjs`
- `automation/emergency-worker.mjs`
- `automation/install-autocheck.ps1`
- `automation/install-emergency.ps1`
- `automation/run.mjs`
- `automation/whatsapp-caption-v2/Instalar-FSJ-Legenda-Web.ps1`
- `automation/whatsapp-caption-v2/fsj-emergencia-legenda.mjs`
- `automation/whatsapp-delivery-policy-v3/Instalar-FSJ-Continuidade.ps1`
- `automation/whatsapp-delivery-policy-v3/fsj-delivery-policy.mjs`
- `automation/whatsapp-delivery-policy-v3/fsj-emergencia-legenda.mjs`
- `automation/whatsapp-delivery-policy-v3/fsj-send-daily.mjs`
- `automation/whatsapp-web-only/Instalar-FSJ-Retorno-Web.ps1`
- `automation/whatsapp-web-only/fsj-delivery-policy.mjs`
- `automation/whatsapp-web-only/fsj-emergencia-legenda.mjs`
- `automation/whatsapp-web-only/fsj-send-daily.mjs`

### MISTO — trechos externos marcados; preservar a funcionalidade

- `android-reserva/app/src/main/java/br/com/fazendasaojose/reserva/MainActivity.java`
- `android-reserva/app/src/main/java/br/com/fazendasaojose/reserva/ReminderJob.java`
- `automation/sso-tv/fsj_sso.py`
- `automation/sso-tv/install.py`
- `board-videos.js`
- `celular/duvidas.min.js`
- `celular/executor/index.html`
- `celular/interface.min.js`
- `celular/layouts/executor/folgas.html`
- `celular/layouts/supervisor/folgas.html`
- `celular/supervisor-view.min.js`
- `celular/supervisor/index.html`
- `compartilhado/supervisao.min.js`
- `desktop/index.html`
- `desktop/perfil.min.js`
- `diagnostico-navegacao.html`
- `espelho-executor.html`
- `espelho-executor.js`
- `fsj-diagnostico-proprietario.js`
- `fsj-diagnostico.js`
- `fsj-owner-entry.js`
- `period-review.js`
- `reserva/app.js`
- `reserva/index.html`
- `supervisao/interface.min.js`
- `supervisor-board.js`
- `supervisor-duvidas.js`
- `supervisor-view.js`
- `task-reminders.js`
- `task-suggestions.js`
- `teste-nao-cumpridas-20261107.html`
- `teste-proprietario/index.html`
- `weekly-off-employee.js`
- `weekly-off-manager.js`

### PROTEGIDO — redirecionamento para VM e links existentes

- `celular/layouts/executor/folgas-v2.html`
- `celular/layouts/executor/index.html`
- `celular/layouts/gestor/index.html`
- `celular/layouts/supervisor/folgas-v2.html`
- `celular/layouts/supervisor/index.html`
- `entrada-index-celular.html`
- `index.html`
- `inicio-usuario.html`
- `quadro.html`
- `responder.html`
- `supervisor.html`

Marcar apenas eventuais trechos de consulta externa remanescentes para limpeza futura; preservar redirecionamentos, rotas e layouts válidos.

### PROTEGIDO — testes com referência de diretório antigo

- `.github/workflows/aprovacao-periodos.yml`
- `automation/daily-progress/check-syntax.cjs`

### HISTÓRICO/PROVA — cópias com referências remotas

- `celular/backups/INDEX_Executor_Celular_06-11-2026_18h42.html`
- `celular/backups/INDEX_Executor_Supervisor_Celular_06-11-2026_18h42.html`
- `celular/executor/restauro/index-2026-11-06-antes-tv-fsj.html`
- `celular/layouts/executor/restauro/folgas-2026-11-06-antes-motivo-na-data.html`
- `celular/layouts/executor/restauro/folgas-v2.html-antes-cabecalho-20261106.html`
- `celular/layouts/executor/restauro/index-2026-11-06-antes-ajuste-tarefas.html`
- `celular/layouts/executor/restauro/index-2026-11-06-antes-atualizar-cache-sair.html`
- `celular/layouts/executor/restauro/index-2026-11-06-antes-bloqueio-visual-descanso.html`
- `celular/layouts/executor/restauro/index-2026-11-06-antes-cache-calendario.html`
- `celular/layouts/executor/restauro/index-2026-11-06-antes-calendario-v2.html`
- `celular/layouts/executor/restauro/index-2026-11-06-antes-redirecionamento-tv-fsj.html`
- `celular/layouts/executor/restauro/index-2026-11-06-antes-restaurar-horario-descanso.html`
- `celular/layouts/executor/restauro/index-2026-11-06-antes-sair-padrao.html`
- `celular/layouts/executor/restauro/index-2026-11-06-estado-atual-preservado.html`
- `celular/layouts/executor/restauro/index-2026-11-06-pre-alteracao.html`
- `celular/layouts/executor/restauro/index.html-antes-cabecalho-20261106.html`
- `celular/layouts/executor/restauro/quadro-2026-11-06-antes-ajuste.html`
- `celular/layouts/supervisor/restauro/folgas-2026-11-06-antes-motivo-na-data.html`
- `celular/layouts/supervisor/restauro/folgas-v2.html-antes-cabecalho-20261106.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-ajuste-tarefas.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-atualizar-cache-sair.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-bloqueio-visual-descanso.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-cache-calendario.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-cadastro-supervisao.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-calendario-v2.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-correcao-autorizacao-supervisao.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-corrigir-menininha-supervisao.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-redirecionamento-tv-fsj.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-restaurar-horario-descanso.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-antes-sair-padrao.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-estado-atual-preservado.html`
- `celular/layouts/supervisor/restauro/index-2026-11-06-pre-alteracao.html`
- `celular/layouts/supervisor/restauro/index-supervisor-celular-aprovado-2026-11-06.html`
- `celular/layouts/supervisor/restauro/index.html-antes-cabecalho-20261106.html`
- `celular/layouts/supervisor/restauro/inicio-usuario-antes-cabecalho-20261106.html`
- `celular/layouts/supervisor/restauro/quadro-2026-11-06-antes-correcao-tarefas-menininha-v2.html`
- `celular/layouts/supervisor/restauro/quadro-2026-11-06-antes-retirada-terceiros.html`
- `celular/layouts/supervisor/restauro/quadro-2026-11-06-antes-separacao-individuais.html`
- `celular/layouts/supervisor/restauro/quadro-antes-cabecalho-20261106.html`
- `celular/layouts/supervisor/restauro/supervisor-antes-cabecalho-20261106.html`
- `celular/restauro/interface-2026-11-06-antes-corrigir-indicadores-proprietario-v2.js`
- `celular/restauro/interface-2026-11-06-antes-menu-principal-proprietario.js`
- `celular/supervisor/restauro/index-2026-11-06-antes-tv-fsj.html`
- `raw/INDEX_Principal_Sistema_2026-11-07_12h00-BRT.html`
- `raw/index-executor-2026-11-07_12h00-BRT.html`
- `raw/index-supervisor-2026-11-07_12h00-BRT.html`
- `supervisao/restauro/interface-2026-11-06-antes-correcao-sintaxe.js`
- `supervisao/restauro/interface-2026-11-06-antes-duvidas-por-tarefa.js`
- `supervisao/restauro/supervisor-2026-11-06-antes-cache-sair.html`
- `supervisao/restauro/supervisor-2026-11-06-antes-duvidas-por-tarefa.html`

### Demais itens abrangidos

- `backups/`, `restauro/`, histórico de commits/branches: preservar; não reativar executores antigos.
- `downloads/`, APKs, ZIPs, PS1/CMD, cache, cópias locais, serviços e configurações Windows/Debian: inspeção de destino e uso real pendente. Não classificar todo APK/instalador por nome; proteger TV, reserva, atualização e dispositivos homologados.
- `automation/routine.mjs`, `automation/core.mjs`, `automation/wa.mjs`, `automation/daily-message.mjs`, `automation/manual-history.mjs` e módulos comuns: preservar seleção, calendários, mensagens e prevenção de duplicidades reaproveitadas na VM. Somente adaptador remoto é objeto do descarte.
- Autoatualização, contratos, regressões e testes fictícios: protegidos. Revisar testes que assumem banco remoto apenas quando limpeza técnica for autorizada.

## Antes de futura remoção

1. Autorização expressa do Proprietário para a lista. Identificar arquivos/unidades/tarefas realmente acionados e comprovar que o fluxo antigo não recebe tráfego nem pode enviar em duplicidade.
2. Confirmar acesso e gravação PostgreSQL Desktop/Celular, perfis, calendários, permissões, links existentes, envio manual/automático, TV, backups e recuperação. Mapear dependências de APKs e instaladores, inventariar VM/Windows sem segredos.
3. Fazer backup recuperável, retirar separadamente somente o que se provar sem uso, testar regressões e registrar situação. Não apagar dados/histórico, restaurar soluções rejeitadas ou executar migrações antigas automaticamente.

**Estado: decisão e inventário documental. Nenhum descarte, desativação, envio ou alteração funcional.** Este catálogo não é script de remoção nem substitui auditoria das instalações.
