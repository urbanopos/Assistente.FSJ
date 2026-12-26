# Assistente FSJ — Manual de operação e manutenção

### Folgas e feriados no celular do Proprietário — 01/12/2026

No build `20261201-folgas-celular-02`, abra **Folgas e feriados** e selecione a pessoa. A navegação por mês e a grade completa de datas ficam logo abaixo do seletor, na primeira página. O aviso de gravação e o perfil cadastrado ficam depois da grade e continuam nas páginas seguintes quando necessário.

O Proprietário observou que o build `20261201-folgas-celular-01` podia deslocar o calendário inteiro para a segunda página. A correção pagina os avisos separadamente e ajusta a altura das linhas conforme o espaço da página. O teste em Chromium com dados fictícios verificou a primeira página em duas alturas de tela, a navegação para um mês com seis semanas, a abertura do editor de data e a disposição no desktop. A validação da correção na sessão do Proprietário está pendente. A atualização segue a rotina web ao abrir ou retomar o aplicativo. O histórico Git preserva as revisões anteriores para recuperação.

### Folgas e feriados nos calendários de tarefas — 17/11/2026

Build `20261117-calendarios-folgas-oficiais-01`. Os calendários de consulta e de registro de tarefas usam as dispensas do calendário individual oficial antes de classificar atrasos. O botão-dia da tarefa em **Tarefas em Execução** leva a pessoa selecionada ao calendário. Folgas, férias e feriados gozados têm marcação própria e bloqueiam a conclusão naquele dia. O feriado trabalhado por autorização ou compensação é elegível, e a data da folga compensatória fica dispensada. Em consulta consolidada, o dia só é dispensado quando todos os responsáveis estão dispensados.

As migrações `20261117173943` e `20261117174026` centralizam a leitura e a trava da gravação. A verificação consultou as datas oficiais, e a tentativa de registrar em dia dispensado foi rejeitada pelo servidor. A atualização web chega ao abrir ou retomar a sessão. O histórico Git e o histórico das migrações preservam a revisão anterior.

### Conclusão por dia e por período — 17/11/2026

Build `20261117-conclusao-por-periodo-02`. Na tarefa diária, concluir o botão do dia marca apenas aquela ocorrência. O dia fica vermelho em D+1 se estiver sem conclusão. O executor ou supervisor ainda pode registrar durante D+1. A regularização posterior é exclusiva do Proprietário. Nas demais frequências, o registro é D0. O período pintado começa em D+1, com a conclusão já permitida em D0. Uma conclusão no prazo pinta em verde-escuro todos os dias da vigência. O verde-claro indica vigência aberta. Sem conclusão no prazo, o intervalo fica vermelho após o vencimento. Prazos acima de 30 dias exibem a ocorrência até o mês da conclusão e retomam a exibição com a próxima ocorrência, após o fim do ciclo. O arquivamento continua reservado à decisão do Proprietário.

A migração `20261117172012` consolidou as gravações concorrentes do calendário. A validação de banco usou dados fictícios em transação revertida. Para recuperação, reverter a versão web e as funções pelo histórico da implantação, preservando os registros existentes.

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

### Ficha resumida da tarefa no Desktop e no Celular — 17/11/2026

Build `20261117-ficha-historico-aberto-01`. O painel do Proprietário abre a ficha pelo código da tarefa. A apresentação inicial mostra a descrição integral, os botões já disponíveis, a situação atual abaixo deles e as pausas da execução quando registradas. A situação aparece imediatamente com o valor da lista e é atualizada após a consulta da ficha. Em falha no histórico, o valor da lista continua visível com aviso de consulta. Para uma tarefa diária, o resumo considera a ocorrência do dia. **Histórico e registros** fica aberto por padrão, pode ser recolhido e mostra responsáveis, situação, data do registro e conclusão. **Editar** abre o formulário existente.

Aprovado por Urbano em 17/11/2026, para Desktop e Celular. Versão aprovada: `20261117-ficha-historico-aberto-01`, commit `a4f9e54`. O padrão vale em todas as abas do painel operacional que abriam a ficha anterior, incluindo Tarefas em Execução, consultas por situação, Minhas Tarefas e demandas individuais ou de grupo. Quando a aba abre calendário de ocorrências, o calendário conserva o fluxo próprio. O teste no Chromium passou com telas de Desktop e Celular. A atualização chega pelo GitHub Pages ao abrir ou retomar a sessão.

### Tarefas em Execução no Desktop do Proprietário — 17/11/2026

Build `20261117-execucao-desktop-numero-decrescente-01`. Ao abrir a tela ou clicar novamente em **Tarefas em Execução** no menu lateral, a consulta inicia com **Tarefas Periódicas** selecionado, situação **Em aberto**, na página 1. Acionar **Tarefas Periódicas**, **Tarefas Pontuais** ou **Tarefas de Grupo** volta para **Em aberto**, na página 1. O seletor de situação permite consultar os demais estados. Ao voltar da edição, a consulta recupera a situação, o responsável, a categoria e a página anteriores.

O campo **Número da tarefa**, à esquerda de **Executor Individual ou Supervisor**, tem o mesmo estilo e alinhamento dos seletores da linha, oferece sugestões de código em ordem decrescente e aceita o número com ou sem o prefixo `Tar-`. O campo usa pesquisa pelo teclado. A busca direta consulta todas as situações. A tarefa encontrada abre pelo código e oferece **Editar** quando a situação permite. Ao retornar da edição, a busca é recuperada. As arquivadas são identificadas pelo link roxo e pelo campo **Situação**.

Os botões de categoria ficam alinhados aos seletores quando houver espaço. A navegação de duas tarefas por página fica agrupada no centro do rodapé, com uma seta de cada lado da numeração. Os links de tarefa usam as classes de cor do sistema conforme situação e prioridade.

A simulação com dados fictícios verificou os filtros, as classes de cor, o clique do menu lateral, a paginação, o retorno da edição e o fluxo do Celular. O contrato de atualização automática passou. Conferir o alinhamento na sessão do Proprietário após a publicação no GitHub Pages. O commit deste ajuste é o ponto de reversão. Consulte [Layout Desktop do Proprietário](../desktop/layouts/proprietario/README.md).

### Menu lateral do Proprietário no Desktop — 14/11/2026

O build `20261114-menu-lateral-desktop-01` traz para o painel operacional a barra azul recolhível do protótipo Desktop Lateral. O adaptador só é carregado no Desktop. A barra aparece no painel após a validação de titularidade já existente e reutiliza os comandos do Menu Principal. O cabeçalho e as telas do painel permanecem em uso, com o conteúdo à direita. O Celular, os demais perfis e a entrada direta de emergência mantêm sua navegação.

O modo lateral é o padrão no Desktop do Proprietário. **Usar menu anterior** restaura o menu anterior sem recarregar e **Ativar menu lateral** reativa a barra. A preferência é guardada no navegador. A recuperação pelo repositório consiste em reverter apenas o commit deste build, sem restaurar versões anteriores dos registros.

Validação local: contrato de atualização automática e simulação dos 14 destinos, titularidade, emergência, destaque, recolhimento, retorno e isolamento Celular. Conferir a sessão real no Dell após a publicação. Consulte [Layout Desktop do Proprietário](../desktop/layouts/proprietario/README.md).

### Tela inicial mais compacta no Celular do Proprietário — 13/11/2026

Build `20261113-inicio-proprietario-compacto-01`. O atalho superior de **Diagnóstico** deixa de ser criado no Celular. O comando da linha de **Avisos de devolução** e o acesso pelo menu conservam a validação do Proprietário. O ajuste reduz a margem acima do painel e o espaço em torno dos avisos e dos indicadores. O escopo é a tela inicial móvel do painel web.

O teste do contrato de atualização e a simulação da criação do atalho em Celular e Desktop passaram. A confirmação visual no Galaxy depende da publicação no GitHub Pages. Consulte [Layout Celular do Proprietário](../celular/layouts/proprietario/README.md) para a recuperação.

### Paginação de Tarefas em aberto no Celular do Proprietário — 13/11/2026

Build `20261113-tarefas-abertas-proprietario-01`. No painel web do Proprietário, o contador **Em aberto** abre uma lista com duas tarefas por página e uma única barra de navegação. A sequência mantém as tarefas individuais seguidas das coletivas e respeita o filtro de responsável. Trocar o filtro volta à primeira página. Uma consulta vazia mostra 1 / 1 com as setas desativadas. O detalhe de cada tarefa continua acessível pelo seu botão.

O teste no Galaxy confirmou as duas tarefas por página e revelou que o rodapé geral ainda aparecia. No build `20261113-tarefas-abertas-proprietario-02`, o paginador geral retira seu rodapé da tela **Em aberto**, conserva a altura do painel e recoloca o rodapé nas demais situações. A simulação de layout verificou a retirada, a troca de situação e a preservação do único rodapé de tarefas. A conferência da correção no Galaxy segue pendente. O ajuste é entregue pelo GitHub Pages. A recuperação e o escopo estão registrados em [Layout Celular do Proprietário](../celular/layouts/proprietario/README.md).

### Ocorrências periódicas em Tarefas Não Cumpridas no Celular do Proprietário — 13/11/2026

Build `20261113-ocorrencias-periodicas-proprietario-01`. O botão verde da tela inicial abre a consulta por mês do vencimento e responsável. A lista reúne tarefas periódicas que tiveram execução prevista e ficaram sem conclusão válida até o fim do dia seguinte ao vencimento, no horário de Recife. A tarefa coletiva aparece uma vez e aceita conclusão por integrante. Uma conclusão posterior ao prazo aparece como regularização ao abrir o dia.

Ao abrir a tarefa, os dias de atraso são marcados em vermelho no calendário. Folgas fixas, escolhidas, registradas ou compensatórias, feriados e férias aparecem conforme o cadastro. Feriado com decisão de trabalho mantém a previsão. Em períodos de vários dias, o marcador fica no último dia de trabalho aplicável no calendário consultado e o botão detalha o vencimento original. O Desktop e os demais perfis seguem suas telas existentes.

Os testes locais cobriram a tolerância, o calendário, as conclusões e a tarefa coletiva. As fontes centrais foram conferidas por leitura. A validação visual no Galaxy segue pendente. Para recuperação, consulte [Layout Celular do Proprietário](../celular/layouts/proprietario/README.md).

### Tarefas concluídas e revisão no Celular do Proprietário — 13/11/2026

Build `20261113-concluidas-proprietario-01`. O contador **Concluídas** abre a lista por executor que registrou a conclusão, em páginas de duas tarefas. O filtro aceita todos os executores ou um executor específico. A tarefa de grupo aparece uma vez, atribuída ao autor da conclusão. Registros antigos sem autoria disponível aparecem como **Executor não identificado**.

No detalhe, **Arquivar** aprova o arquivamento da tarefa e preserva o histórico. **Devolver para ajustes** exige motivo, reabre a conclusão no servidor e deixa a tarefa pendente para nova resposta. Em tarefas diárias, a devolução usa o registro do dia exibido. Ambas as ações exigem a sessão validada do Proprietário e usam os fluxos centrais existentes.

O contrato de atualização e os testes simulados de paginação, autoria, confirmação, concorrência e repetição passaram. Nenhum registro operacional foi alterado nos testes. A validação em aparelho real segue pendente. Para recuperação, consulte [Layout Celular do Proprietário](../celular/layouts/proprietario/README.md).

## Critérios permanentes de acesso — 30/10/2026

Consultar a decisão [Destinatário e perfil da sessão](decisoes/acesso-destinatario-sessao.md). O link individual determina o perfil destinatário; o Proprietário pode conferi-lo com as restrições daquele usuário. Em seu próprio link, destinatário e perfil coincidem como Proprietário, mediante identidade titular validada. Usuários comuns não podem obter titularidade por link encaminhado, URL, token isolado, estado local ou sessão salva. A autorização deve ser validada no servidor.

Estado: critérios registrados; esta entrega é documental. A correção de precedência do destinatário já foi publicada no commit `5f12ec6`; a exigência de comprovação da identidade de quem abre um link do titular ainda demanda revisão de autenticação no servidor. Não declarar segurança integral validada somente com base neste registro. Sem alteração de banco, sessões, tarefas, disparos ou instalação. Recuperação: reverter o commit documental preservando as correções anteriores.


## Identidade do destinatário no link individual — 30/10/2026

Correção `20261030-destinatario-01`: a entrada `inicio-usuario.html#token=...` preserva o perfil associado ao token recebido. Uma sessão de proprietário no mesmo aparelho não redireciona esse acesso para o painel administrativo; token inválido ou vazio também não causa promoção para proprietário. A entrada sem token mantém o reconhecimento autenticado do titular. O bloqueio de 07:00–12:00 e 14:00–16:20 (America/Recife) e a exceção para links do próprio titular continuam validados pelo servidor.

Validação: testes de entrada com sessão titular, sessão expirada, link individual válido, inválido e vazio; testes de expediente e contrato de atualização. Publicação no GitHub não comprova atualização de aba antiga, instalação na VM ou validação do link real da Menininha. Não há alteração no banco, nas tarefas, nos disparos ou nas sessões salvas. Instalação web: recurso versionado na página inicial. Recuperação: reverter apenas o commit desta correção; preservar as demais melhorias. Validação no aparelho com o link recebido permanece pendente.



## Correção do bloqueio visual no celular — 30/10/2026

Versão dos recursos: `20261030-expediente-tela-03`. A tela inicial (`inicio-usuario.html`) tinha painéis e navegação fora dos seletores ocultados pelo bloqueio anterior. O aviso agora fica diretamente no `main`, separado dos quadros protegidos; as quatro páginas individuais ocultam todo o conteúdo do `main`, navegação inferior e diálogos ao bloquear. Os controles ficam inertes durante o bloqueio, restaurando seu estado anterior ao liberar; rascunhos não são apagados. A conferência ocorre a cada segundo, ao retomar a tela e ao restaurar o histórico. Uma resposta iniciada antes do fim do expediente não reabre a tela depois do limite; o retorno ao horário permitido depende de uma nova resposta autorizada do servidor.

Mantidas as faixas 07:00–12:00 e 14:00–16:20, America/Recife, e a exceção do Proprietário confirmada pelo servidor. O diagnóstico administrativo não altera essa exceção. A negativa do servidor prevalece mesmo com relógio local dentro do expediente. Não houve alteração de folgas, disparos, perfis, banco ou funções implantadas.

Validações desta entrega: `node tests/expediente-screen.cjs`, `node tests/expediente-banner.cjs`, `node tests/owner-hours-access.cjs`, `node tests/automatic-update-contract.cjs` e `git diff --check`, aprovados. Consulta real confirmou a regra SQL; chamada HTTP sem token real de usuário recebeu 403/fora_expediente no período fechado. Não havia quadros vigentes para validar uma sessão individual real nesta checagem. Teste visual no aparelho do usuário e validação de seu link específico permanecem pendentes.

Instalação: recursos publicados no GitHub Pages das páginas individuais, sem nova instalação de APK ou atualização da VM. Publicação do repositório e resposta dos arquivos servidos devem ser conferidas antes do encerramento; isso não comprova atualização de uma aba antiga ainda aberta. Recuperação: reverter somente o commit desta correção visual, preservando o controle já existente no servidor e as demais melhorias. Histórico anterior permanece no Git.


Revisão operacional: 26/10/2026 (complementa histórico de 22–24/10/2026). Responsável pelo sistema: Urbano. Nome de uso: Assistente FSJ — Tarefa.
Este é o ponto de entrada vigente para operação e manutenção. Os documentos vinculados detalham cada módulo. Decisões antigas permanecem como histórico; não devem ser usadas isoladamente para restaurar funcionalidades substituídas.

## Manuais por tipo de usuário — regra vigente (26/10/2026)

**Consultar primeiro o [índice de manuais por perfil](manuais/README.md):** [Proprietário](manuais/PROPRIETARIO.md), [Gestor](manuais/GESTOR.md), [Funcionário](manuais/FUNCIONARIO.md), [Visitante](manuais/VISITANTE.md), [Outros](manuais/OUTROS.md).

**Regra prevalente sobre propostas antigas deste histórico:** Proprietário e Gestor compartilham a mesma configuração **operacional**, no escopo delegado. **Somente o Proprietário** tem acesso a manutenção, VM, arquitetura, código-fonte, repositórios, segredos e implantação. Funcionário, Visitante e Outros entram por **link pessoal** com as limitações configuradas pelo Proprietário/Gestor, sem senha administrativa. Visitante não tem supervisão. Outros é um visitante com facilidades específicas explicitamente concedidas. Essas regras precisam ser implementadas e testadas no servidor; o manual não é comprovação de implantação.

Cada seção dos manuais individuais deve começar com **captura real atual** da tela; as imagens ainda estão pendentes de incorporação, e não devem ser inventadas nem expor dados privados.

## Guia visual vigente — desktop e celular (26/10/2026)

**Ordem obrigatória da documentação de cada tela:** (1) captura real da tela na versão publicada, identificada como **Desktop** ou **Celular**; (2) finalidade e caminho de acesso; (3) campos e botões; (4) permissões por perfil; (5) origem e atualização dos dados; (6) testes e recuperação. **As capturas reais ainda não foram incorporadas ao repositório**: não utilizar imagens fictícias, telas antigas nem afirmar que existe um print atualizado. Após capturar e conferir, inserir imagem Markdown no início da seção correspondente, por exemplo `![Página Pessoas — desktop](imagens/pessoas-desktop.png)` e `![Página Pessoas — celular](imagens/pessoas-celular.png)`. Os caminhos são **exemplos de organização, não arquivos já existentes**. Não publicar prints com telefone, token de WhatsApp, senha, nomes privados ou dados pessoais sem ocultação.

### 1. Menu Principal e Pessoas
**Print inicial:** captura real da página Pessoas desktop e celular — **pendente**.

No desktop, Menu Principal → Pessoas → selecionar pessoa → ficha. O botão **Salvar alterações** foi acrescentado logo após os dados cadastrais da pessoa selecionada; mantém o salvamento da ficha. A seleção da pessoa e da página deve ser preservada. A página não deve ficar bloqueada em “Atualizando dados da Armazenagem”. A versão de navegação leve **20261026-nav-light-04** abre a página imediatamente, usa dados já disponíveis e atualiza apenas recursos relevantes em segundo plano. Não exigir Ctrl + F5 como rotina. **Publicação confirmada; validação final no navegador pendente.**

Categorias e regras: Proprietário administra; Funcionário executa tarefas próprias e pode ter acompanhamento autorizado; Gestor acompanha e orienta sem criar tarefas; Visitante **não possui supervisão**. O checkbox “Atua como supervisor” não deve ser oferecido nem aceito para Visitante, inclusive em cadastros antigos. A imagem enviada em 26/10 mostrou um Visitante ainda marcado como supervisor; **essa correção específica na ficha e no servidor permanece pendente de validação/implementação completa**. Não confundir decisão de produto com permissão já comprovada.

### 2. Demandas e retornos — painel administrativo
**Print inicial:** captura real do filtro por responsável e dos dois quadros — **pendente**.

Selecionar funcionário/responsável e situação. A lista de **tarefas individuais** aparece primeiro. As **tarefas de grupo** atribuídas ao responsável aparecem em quadro próprio abaixo, com nome do grupo e participantes, sem duplicar as individuais. Manter colunas de situação, retorno, R/I, E/C, conclusão, edição/exclusão e supervisão conforme autorização. A separação foi publicada no `index.html`, commit `64832cbf1bbaf0768afef805abeceb3ba12f3e73`; **teste visual e funcional pendente**. A tela “Demandas e retornos — Grupos” continua disponível para filtrar por grupo. Não usar o filtro administrativo como prova de que o link do WhatsApp está atualizado.

### 3. Quadro diário recebido pelo WhatsApp
**Print inicial:** captura real de `quadro.html#token=...` com token e dados privados ocultados, no desktop e celular — **pendente**.

O usuário abre o link diário e vê **Tarefas individuais** primeiro e **Tarefas de grupo** abaixo. Para cada tarefa coletiva, exibir **grupo e participantes**, mantendo código Tar, cores, prioridade e andamento. O quadro não deve repetir uma tarefa na seção individual. O front-end `quadro.html` foi publicado nos commits `0607f333cbf609892cfa4689f842f61117f93ca7` e `4d1e78e9131090f2363e3c05758d149ecf4ae6da`; a função Supabase `resposta-tarefa` foi implantada na versão **23** para retornar `grupo_id`, `grupo_nome` e `participantes`. **Conferência em link real e ambos os dispositivos pendente**. Não alterar por isso a rotina de disparo das 7h.

### 4. Resposta individual da tarefa
**Print inicial:** captura real de `responder.html` com tarefa válida, no desktop e celular — **pendente**.

O formulário vigente tem **três botões verdes**: **Iniciar tarefa**, **Dúvidas sobre a tarefa**, **Sugestão de tarefas**. Abaixo, o botão **← Página anterior**, centralizado, retorna pela navegação do navegador quando existe histórico; link direto pode não ter página anterior. A versão antiga com apenas dois botões **não é padrão válido**. Em link sem token, mostrar apenas erro de link inválido, sem formulário de tarefa ou controles de sugestão soltos. Correções publicadas em `responder.html` e `task-suggestions.js`; conferir o comportamento real antes de dar a remoção por validada. Não restaurar telas antigas para resolver incidentes.

**Visitante — demonstração sem gravação:** os controles apresentam apenas estas mensagens:
- Iniciar: “Se executor, iniciaria a tarefa.”
- Concluir — SIM: “Se executor, concluiria a tarefa.”
- Concluir — NÃO: “Se executor, justificaria a não execução.”
- Finalizar: “Se executor, informaria a conclusão.”

Nenhuma dessas ações deve alterar situação, execução, conclusão, justificativa, anexo ou envio de WhatsApp. O bloqueio de escrita foi acrescentado à função `resposta-tarefa`; validar com link de visitante real. Os quatro botões demonstrativos e a autorização no servidor são regras complementares.

### 5. Painel de Manutenção e acesso à VM
**Print inicial:** captura da autenticação sem credenciais nem informações sensíveis — **pendente**.

O acesso de manutenção é exclusivo do Proprietário autenticado. A tela HTTPS da VM (porta 9443) **não deve ser aberta automaticamente** por navegação ou atualização do aplicativo: o caminho previsto é o botão **Manutenção da VM**, dentro do **Painel de Manutenção**. Acesso direto por URL continua sujeito à VPN e autenticação no servidor; ocultar botão não é controle suficiente. **Restrição de abertura exclusiva pelo botão ainda não foi implementada/validada.** Não remover a senha nem expor credenciais.

### 6. Atualização, preservação da tela e manutenção de versões
Não recarregar todas as tabelas a cada seleção de página. Priorizar atualização seletiva e assíncrona dos elementos funcionais, sem bloquear a página. Preservar página, pessoa selecionada e posição de leitura durante atualização automática. Não apagar dados de formulários não salvos. As correções intermediárias `20261026-nav-stay-auto-01`, `nav-fix-02` e `nav-unblock-03` foram substituídas pelo padrão leve `20261026-nav-light-04`; **não restaurar a espera geral bloqueante**. Validar especialmente seleção de Pessoas, filtros, mudanças de versão e ausência de Ctrl + F5.

### 7. Matriz de apresentação e testes
| Recurso | Desktop | Celular | Estado |
| --- | --- | --- | --- |
| Pessoas e Salvar alterações | Ficha com botão sob cadastro | Mesma função com layout adaptado | Publicado; teste pendente |
| Demandas individuais e de grupo | Quadros separados | Mesma separação, layout responsivo | Publicado; teste pendente |
| Link diário WhatsApp | Individuais e grupos com participantes | Mesmo conteúdo com adaptação móvel | Publicado; teste pendente |
| Resposta individual | Três ações + Página anterior | Três ações + Página anterior | Publicado; teste pendente |
| Visitante | Simulação, sem escrita | Simulação, sem escrita | Parcialmente publicado; validar bloqueios e cadastro |
| Manutenção VM | Autenticação exclusiva | Acesso somente se autorizado | Acesso pelo botão ainda pendente |

**Regra de recuperação:** preservar backup, sessão WhatsApp, banco e histórico. Antes de restaurar, comparar a versão com este guia; não ressuscitar PDF de cartões, telas antigas de dois botões, navegação bloqueante ou permissões antigas de Visitante. Publicação no GitHub/Supabase não comprova validação em todos os aparelhos.

## Controle de versão e implantação

Toda melhoria, correção ou mudança de fluxo deve atualizar este manual e o documento do módulo na mesma entrega. Registrar comportamento, perfis autorizados, versão/commit, validação, aplicação necessária e recuperação. Diferenciar: solicitado, publicado, instalado e validado no aparelho. Publicar no GitHub não comprova instalação na VM, no Windows ou no Android.

| Melhoria | Situação conhecida nesta revisão |
| --- | --- |
| Finalização SIM/NÃO no desktop do proprietário | Publicada no commit aed1dab5487a0e43d8710e045f176c5c95c3b8ed; teste real pendente |
| Indicador mensal de tarefas diárias | Migração e APIs implantadas; testes controlados concluídos |
| Cancelar conclusão insatisfatória | Migração e APIs implantadas; nenhuma conclusão real cancelada nos testes |
| Nome do vídeo, classificação legada em Outros e seleção sem repetição por ID | Atualizador publicado; aplicação na VM ainda não confirmada |
| Ponte SSH Desktop → VM | Verificação manual publicada; conexão ainda não confirmada |
| VPN/canal virtual permanente | Planejado; não instalado por esta entrega |
| Chamadas, áudio, vídeo e toque com aplicativo fechado | Funcionamento integral ainda não confirmado nos aparelhos |

## Pessoas, responsabilidades e acesso

O Proprietário administra o sistema e também pode ser responsável por tarefas pessoais. A atividade não precisa representar uma ordem para funcionário. Uma tarefa deve ter o responsável correto no cadastro.

Funcionários acessam as próprias tarefas pelo link individual do WhatsApp e registram execução conforme autorização; podem consultar tarefas de terceiros se expressamente autorizados como supervisores, sem modificá-las. **Visitantes não são supervisores:** apenas consultam as tarefas autorizadas e experimentam os botões demonstrativos, sem qualquer gravação. **Gestores:** definição vigente solicitada pelo Proprietário é acompanhar e orientar a execução, **sem criar tarefas**; a implementação integral e as permissões efetivas precisam de validação. O Proprietário mantém a administração técnica e as decisões exclusivas. O documento [perfil Gestor](decisoes/perfil-gestor.md) pode conter propostas anteriores e não prevalece sobre esta regra. Toda permissão precisa ser verificada no servidor, não apenas ocultada na tela.

A autorização de Vídeos e Chamadas é controlada em Pessoas e não amplia as permissões de tarefas. Não compartilhar links pessoais nem credenciais.

## Consultar e finalizar tarefas, inclusive pessoais

Em Demandas e retornos, selecione o responsável e a situação desejada. A lista mostra o código Tar, a periodicidade e um trecho curto da descrição; a descrição completa fica na tela da tarefa.

Ao clicar em tarefa não arquivada na lista de demandas do painel, abre-se o formulário de resposta tanto no desktop quanto no celular. O registro fica vinculado ao responsável selecionado. Para tarefas pessoais do Proprietário, selecionar seu próprio cadastro. O acesso administrativo já existente é validado pelo servidor; esta alteração não delega administração aos participantes.

- SIM registra a conclusão pelo fluxo de respostas existente e, após confirmação do servidor, retorna automaticamente à lista com o responsável e o filtro preservados.
- NÃO abre a justificativa, com texto/voz conforme o aparelho, anexos opcionais e pedidos à administração quando disponíveis. Depois de enviar e receber confirmação do servidor, retorna à mesma lista. Se houver erro ou falha parcial de anexos, permanece na tela com o aviso; não oculta a falha.
- A execução conserva os registros de início, suspensão, retomada e conclusão.
- Tarefas arquivadas permanecem somente para consulta.
- Resposta já registrada, calendário, prazo do link e restrições de expediente continuam sujeitos às regras existentes. A correção de desktop não libera automaticamente tarefas pessoais fora dessas condições.

Preto indica em aberto; azul, em andamento; amarelo, pendente; vermelho, prioritária. Urgência pulsa somente no rótulo. Conclusão elimina a pulsação. O detalhe mantém leitura convencional.

R/I informa horas entre registro e início; E/C, entre início e conclusão, como tempo decorrido incluindo pausas. Ausência de informação não equivale a zero.

## Tarefas diárias e periódicas

As periodicidades são pontual, diária, semanal, mensal, trimestral, semestral e anual; consultar [decisão de periodicidade](decisoes/tarefas-periodicas.md).

Para tarefa diária, X / Y significa dias previstos com conclusão no prazo sobre dias de trabalho previstos no mês. A conclusão é pontual até o final do dia imediatamente seguinte ao previsto, em America/Recife. Cada dia conta uma vez; o mês é o da ocorrência. Calendário salvo, folgas, férias e feriados afetam o denominador. O indicador não substitui a situação operacional nem arquiva tarefas automaticamente.

Detalhes e testes: [indicador mensal](../automation/daily-progress/README.md).

## Revisar conclusão e arquivar

Na edição da demanda, o Proprietário usa Revisar conclusão, identifica o registro/dia e informa o motivo. O cancelamento devolve a ocorrência a Pendente, permite nova resposta válida e ajusta o indicador mensal. Respostas, anexos e auditoria são preservados; o SIM cancelado deixa de valer como conclusão.

O cancelamento não estende a validade de links vencidos. Tarefas arquivadas não podem ser revistas por essa edição. Após análise, usar Aprovar e arquivar quando a conclusão estiver válida. Não presumir que permissão de consulta inclui essa ação.

Detalhes: [revisão de conclusão](../automation/completion-review/README.md).

## Dúvidas, sugestões e pedidos

A dúvida deve identificar a tarefa e descrever a pergunta. O encaminhamento deve alcançar os responsáveis pela supervisão e o Proprietário conforme as permissões do sistema. Sugestões têm identificação própria, tema e descrição. Pedidos em Itens faltantes podem gerar tarefa vinculada ao Proprietário. Conferir o histórico e o vínculo antes de criar uma segunda demanda.

Referências: [itens faltantes](itens-faltantes.md), [execução e suspensão](inicio-suspensao-tarefas.md).

## TV FSJ e biblioteca

**Acesso móvel pela Hi-Link — 13/11/2026.** O botão verde dos índices móveis de Executor e Supervisor passa a apontar para a [entrada Espectador da Hi-Link](https://168.196.84.147:9443/espectador) após a validação do destinatário, inclusive em acesso espelho e durante o descanso. A VM autentica o Espectador com credencial própria da TV. O piloto responde localmente na VM e pelo Dell. O encaminhamento TCP 9443 foi configurado no roteador Hi-Link para o Dell, e o teste no celular depende da confiança na CA da Fazenda no aparelho. Na mesma entrega, a identificação da versão do índice principal foi alinhada à versão já declarada no HTML, para evitar recargas indevidas. A situação, os testes e a recuperação estão no [contrato do Espectador](tv-fsj/modo-espectador-contrato.md).

**Entrada pelo cadastro Pessoas — 13/11/2026.** Nos índices móveis de Executor e Supervisor, o botão verde usa o link individual vigente para validar o destinatário ativo no cadastro Pessoas, inclusive no espelho. A VM recebe somente um código de TV válido por até 60 segundos e cria sessão de Espectador, sem exigir conta ou senha própria da TV. O espectador recebe vídeos compartilhados e, quando houver vínculo, os vídeos autorizados para sua conta. A abertura depende da instalação do pacote do piloto na VM e do certificado confiável no celular. Veja o [contrato do Espectador](tv-fsj/modo-espectador-contrato.md).

**Saída da TV no celular — 13/11/2026.** Ao tocar em **Sair da TV**, o Espectador encerra a sessão da TV e usa a página de origem do navegador para voltar ao mesmo índice móvel de Executor ou Supervisor. O link individual permanece no Assistente e o formulário de senha é removido da interface Espectador. A correção é aplicada na VM pelo pacote `TV-FSJ-Saida-Celular.zip`. Consulte o [contrato do Espectador](tv-fsj/modo-espectador-contrato.md).

**TV FSJ do Proprietário no celular pela Hi-Link — 13/11/2026.** O botão verde abre a TV já existente na VM pela porta 9443. A entrada valida a sessão autenticada e a titularidade ativa, abre uma sessão de TV separada e volta ao Assistente em **Sair da TV**. A entrada do Espectador tem rota própria. A validação central está publicada e a ativação na VM requer `TV-FSJ-Proprietario-Hi-Link.zip`. Veja o [contrato da TV](tv-fsj/modo-espectador-contrato.md).

**Compatibilidade da sessão do Proprietário — 13/11/2026.** O serviço da porta 9443 passa a reconhecer o cookie de sessão da TV que contém `Partitioned`, inclusive quando a versão local do Python não reconhece esse atributo. O pacote `TV-FSJ-Proprietario-Correcao-Sessao.zip` atualiza a leitura do cookie no piloto. A correção foi testada localmente com o cabeçalho da VM e aguarda aplicação e teste no Galaxy.

**Tela inicial da TV do Proprietário — 13/11/2026.** A entrada do Proprietário usa o padrão visual do Espectador, com cartaz, botão central e videoteca. Os botões **Administração** e **Edição** abrem os controles existentes da TV. O cartaz permanece fixo até o toque para reproduzir. A mudança requer o pacote `TV-FSJ-Proprietario-Layout.zip` na VM.

**Botões da videoteca no celular do Proprietário — 13/11/2026.** Assistir, Edição e Administração ficam nessa ordem, em uma linha logo abaixo do seletor de vídeos. O pacote `TV-FSJ-Proprietario-Botoes.zip` aplica a mudança de apresentação na VM.

**Navegação da Edição da TV no celular do Proprietário — 13/11/2026.** A área Edição recebe cabeçalho da Fazenda São José, com retorno à TV, e rodapé com setas e numeração da videoteca e do vídeo institucional. O pacote `TV-FSJ-Proprietario-Navegacao-Edicao.zip` foi testado localmente e instalado na VM. A conferência visual no Galaxy segue pendente. Consulte o [contrato da TV](tv-fsj/modo-espectador-contrato.md).

**Editor de vídeo no celular do Proprietário — 13/11/2026.** O vídeo selecionado aparece abaixo dos dois botões da Edição, seguido de **Diretório**, **Denominação**, **Cortes** e **Exclusão**. O pacote `TV-FSJ-Proprietario-Editor-de-Video.zip` aguarda instalação na VM. Os cortes de arquivos dependem de FFmpeg e FFprobe na VM. Veja o [contrato da TV](tv-fsj/modo-espectador-contrato.md).

**Acesso à TV FSJ pelo link individual — 13/11/2026.** O botão da TV abre o Espectador para Executor, Supervisor e Gestor ativos, conforme a identificação no cadastro Pessoas. A área administrativa usa a sessão autenticada do Proprietário. O perfil Visitante mantém a TV demonstrativa. O pacote `TV-FSJ-Acesso-Sem-Aviso.zip` foi preparado para substituir o certificado privado por um certificado público no mesmo endereço da Hi-Link. A emissão e a validação em aparelho externo aguardam instalação na VM.

Vídeos e Chamadas é uma aba do sistema; não tratar Reserva como novo aplicativo independente. Os nomes antigos de diretórios e serviços são identificadores técnicos legados.

A TV inicia no cartaz com logotipo e botão de reprodução; ao terminar o institucional, retorna à tela estática. A TV pode ser assistida a qualquer horário por participante autorizado. Essa permissão não elimina automaticamente restrições de chamadas.

Na biblioteca, selecionar tema: Campo, Aviário, Limpeza, Máquinas, Serviços ou Outros. O tema vale para seleção e inclusão. O novo atualizador exige Nome do vídeo para arquivo ou YouTube; sugere o nome do arquivo e permite alteração. Vídeos antigos sem classificação são migrados para Outros. Proprietário ou autor autorizado pode editar o tema sem reenviar.

A seleção elimina repetição do mesmo ID de vídeo/YouTube por tema; vídeos distintos com o mesmo nome são preservados. Isso não é exclusão de arquivos duplicados por conteúdo. Institucional e exclusão seguem as permissões do Proprietário e confirmação existente.

Aplicação da atualização na VM ainda precisa ser confirmada. Consultar [biblioteca, instalador, validações e recuperação](../automation/tv-library-form/README.md).

## Chamadas

Selecionar até três convidados e iniciar a chamada; o destinatário aceita ou recusa. Controles de microfone, câmera e encerramento pertencem à tela da chamada. Som de espera no originador não comprova toque nem conexão do destinatário.

Testar nos dois aparelhos: convite, aceite, áudio bidirecional, vídeo bidirecional, recusa, encerramento e liberação de câmera/microfone. Recebimento com aplicativo fechado depende do cliente Android e permissões reais; não prometer funcionamento sem teste. Permissões exigidas pelo Android dependem de confirmação do usuário.

Encerrar uma chamada não deve provocar encerramento da sessão administrativa geral do sistema. Regras antigas de logout do aplicativo separado não devem ser reaplicadas sem verificar o fluxo integrado.

## Rotina WhatsApp das 7h

Preservar o executor, a sessão vinculada, o agendamento e o diário persistente. Somente um executor de disparo deve atuar. Não iniciar rotina real para testar telas, conexão ou documentação.

O padrão vigente é Web, sem cartões PDF, inclusive em recuperação. A decisão substituída de PDF não autoriza sua restauração. Referência: [retorno Web sem PDF](decisao-retorno-web-sem-pdf-20261019.md).

Cabeçalho com data, CONSULTA/CONSULTAR TAREFAS conforme o modelo instalado, TAREFAS DE TERCEIROS somente quando autorizado e aviso em negrito ESTA MENSAGEM CANCELA AS ANTERIORES. Conferir o formato instalado antes de trocar arquivos locais.

Envio confirmado é diferente de entrega/leitura. Resultado incerto exige conferência antes de repetir. Nunca apagar recibos, diário ou trava para forçar reenvio. Envio manual confirmado segue o [procedimento de emergência](envio-emergencia.md).

A política de tentativas descrita no [manual específico das 7h](MANUAL-ROTINA-WHATSAPP-7H.md) está identificada nesse documento como aprovada e pendente de implantação/testes. Não convertê-la em “instalada” sem evidência.

## Atualização habitual

A decisão permanente exige busca de atualizações ao abrir/retomar, aplicação segura e preservação de dados, sessão, rascunhos e chamadas. Android pode exigir confirmação de instalação. Não instruir recarga manual como procedimento habitual nem confundir configuração inicial com atualização recorrente.

Referência obrigatória: [atualização automática](decisoes/atualizacao-automatica.md). Falha de atualização deve ser diagnosticada; a existência da decisão não comprova atualização em todos os dispositivos.

## Manutenção, backup e recuperação

1. Identificar versão, serviço real e arquivos alterados antes de instalar; conferir alterações locais.
2. Confirmar ausência de chamada, edição e envio de tarefas em andamento.
3. Criar backup de código/configuração e snapshot consistente do banco; proteger credenciais e permissões.
4. Usar instalador revisado e commit fixo, preservando contas, respostas, vídeos, autorizações e recibos.
5. Validar saúde do serviço e o fluxo alterado. Testes devem usar dados isolados ou transação com rollback; não enviar mensagens ou iniciar chamadas reais sem autorização.
6. Se falhar, seguir recuperação do módulo. Não sobrescrever banco com registros mais recentes usando backup antigo.
7. Registrar resultado, backup, versão aplicada e validação real no histórico desta documentação.

VM conhecida: /home/urbano/fsj-video-v001; serviço legado fsj-reserva.service. Windows: tarefa conhecida FSJ-Tarefas-07h. Confirmar esses identificadores no ambiente antes de atuar. Não reiniciar VM, Windows ou sessão do WhatsApp por simples mudança de interface.

GitHub Actions depende do executor conectado. A verificação verificar-ponte-vm.yml é manual, não cria VPN e bloqueia antes das 8h de Recife e quando detecta a tarefa local em execução. Não colocar senha ou chave privada no código/log. Configurar acesso remoto autenticado somente após confirmar os pré-requisitos.

## Histórico desta revisão

22/10/2026: consolidação dos fluxos pessoais e administrativos, SIM/NÃO no desktop, indicador diário, revisão de conclusão, biblioteca por nome/tema e estado real do canal remoto. Instituída atualização obrigatória do manual a cada melhoria. Esta revisão documental não executa rotinas, instala pacotes ou altera dados operacionais.

22/10/2026: corrigido retorno à lista do Proprietário após resposta confirmada SIM ou NÃO, preservando responsável/filtro e mantendo erros e falhas de anexos visíveis. Testes de interface usam respostas simuladas; validação no aparelho permanece necessária.

22/10/2026: registrada nova definição do Gestor operacional, substituindo acompanhamento/orientação apenas. Administração técnica e titularidade exclusivas do Proprietário. Ampliação de permissões pendente de implantação; limites de confidencialidade do repositório público e do código cliente documentados.



## Identidade da assistente — MarIA (24/10/2026)

Nome vigente no Assistente: **MarIA**, sem o sufixo FSJ. Brisa continua sendo o nome usado pelo Proprietário em sua conversa no ChatGPT, da OpenAI. As escolhas anteriores Zelia e MarIA FSJ estão substituídas.

A interface, apresentação por voz, rótulos de acessibilidade e contexto preparado para o ChatGPT passam a usar MarIA na versão `20261024-maria-01`. O avatar instalado permanece nesta entrega. Identificadores técnicos legados `brisa*`, arquivos de imagem e preferências de voz são preservados para compatibilidade. Chamadas por “MarIA” são reconhecidas e “Brisa” permanece como alias legado. A voz Microsoft Maria é um nome do sistema operacional e não foi renomeada.

Esta mudança de identidade não instala inteligência local, acesso de manutenção ou sincronização da VM. Ollama e o modelo pequeno foram testados separadamente na VM e não estão integrados às respostas do aplicativo. A assistente deverá respeitar dados e permissões existentes. Melhorias novas devem ser encaminhadas ao Proprietário para desenvolvimento com a Brisa no ChatGPT.

Validação da entrega: contrato de atualização automática, sintaxe dos scripts e testes de identidade/comandos por voz com dados simulados. Publicação do código, disponibilização pelo Pages e atualização da cópia na VM são estados distintos; a VM ainda depende de sincronização confirmada. Detalhes: [identidade MarIA](maria-identidade.md).

Recuperação: reverter apenas as alterações de identidade e versão deste commit, respeitando o contrato de atualização; nenhum banco, credencial, registro, imagem, sessão ou arquivo de preferências é substituído por esta mudança.


### Atualização visual de 24/10/2026 — `20261024-maria-avatar-02`

Substitui a indicação anterior de avatar preservado: o painel, o ícone de abertura e a miniatura do cabeçalho passam a usar a identidade morena apresentada para MarIA. `maria-avatar.webp` contém o retrato e `maria-expressoes.webp` quatro expressões para a animação existente (repouso, piscar, fala aberta e fala arredondada). Os arquivos antigos permanecem no histórico para recuperação. Novos nomes de arquivo evitam reutilização indevida das imagens anteriores no cache. A animação visual não representa uma implementação de reconhecimento de fala local.

Validado: identidade das imagens, dimensões da folha de expressões, referências dos três pontos de exibição, sintaxe e contrato de atualização automática. Publicar não comprova atualização da cópia na VM. Recuperação: reverter somente referências e imagens da alteração visual pelo Git, mantendo as regras de versão, sem apagar preferências, sessões ou registros.


### Expressões ampliadas — `20261024-maria-expressoes-03`

Substitui a folha de quatro expressões da preparação anterior por um atlas de 12 quadros em quatro colunas e três linhas: neutra, piscar, atenta, reflexiva, quatro posições de fala (A, E/I, O e U), preocupada, triste, séria/sizuda e repouso. “Ouvindo” usa atenção; “Preparando resposta” usa reflexão. Expressões de preocupação, tristeza e seriedade são selecionadas por frases explícitas de erro, lamento ou restrição da resposta, sem atribuir sentimentos reais à assistente.

A boca acompanha eventos de palavras da voz quando o navegador os oferece, com duração aproximada por palavra e retorno ao repouso. Sem esses eventos, há sequência visual aproximada. Não se promete sincronização fonética exata; o atlas não contém todas as combinações de emoção e posição labial. A preferência de movimento reduzido é respeitada. Interromper a fala cancela os temporizadores da animação.

Validações: coordenadas dos 12 quadros, vogais e repouso, escolha de expressão em erros/restrições/lamento, cancelamento de temporizadores, bloqueio de movimento reduzido e voz interrompida, contrato de atualização e comandos existentes. Microfone e vozes reais permanecem sujeitos ao teste no dispositivo.


### Destinação oficial das imagens — decisão do Proprietário em 24/10/2026

Por determinação de Urbano Possidônio de Carvalho Junior, titular do Assistente FSJ, o retrato moreno da MarIA e o atlas correspondente de expressões passam a integrar o patrimônio visual e a identidade oficial do sistema. Arquivos vigentes: `maria-avatar.webp` e `maria-expressoes.webp`. A destinação abrange o painel da assistente, o botão de acesso e a miniatura do cabeçalho. A imagem não identifica a Brisa usada pelo Proprietário no ChatGPT.

Origem: imagem de personagem fictícia gerada por IA nesta colaboração e suas variações de expressão. Esta anotação registra a adoção e a destinação do ativo no projeto; os termos gerais já documentados em LICENSE e COPYRIGHT.md continuam aplicáveis conforme os direitos existentes sobre cada componente. Não constitui registro no INPI ou certificação de exclusividade. Preservar os arquivos originais e o histórico Git como documentação de origem e uso.

Estado: designação aprovada pelo Proprietário; os arquivos e a integração visual foram publicados no commit `520b95bea4a514480e892e8d55ce5d34b29679d5`. A atualização das cópias locais depende do mecanismo de atualização de cada instalação. Esta anotação não altera permissões, dados, serviços ou agendamentos.


## Base documental local da MarIA — preparação V1 em 24/10/2026

Instalador: [MarIA — base documental privada](../automation/maria-knowledge/README.md). Esta entrega prepara a leitura periódica dos manuais e de fatos locais (versão do código, RAM, disco e estados dos serviços), com atualização a cada quinze minutos e uma única versão anterior. A pasta `~/maria-fsj` é privada do usuário urbano. Não lê arquivos de credenciais nem registros do banco e não altera serviços operacionais. A base é destinada ao atendimento técnico do Proprietário; sua consulta pela aplicação ainda depende de integração autenticada. Não disponibilizar este arquivo aos participantes.

As regras aprovadas para MarIA são documentadas: usar informações verificadas, reconhecer limitações e distinguir solicitado/publicado/instalado/validado; manutenção somente de funções implantadas sob autorização; novas funcionalidades encaminhadas ao Proprietário para avaliação com a Brisa no ChatGPT. A instalação desta base não concede poderes de manutenção, não integra Ollama e não aprova o modelo testado anteriormente.

Estado desta entrega: código e testes preparados para publicação; instalação real e conexão ao chat ainda pendentes. Validações e recuperação estão no manual do módulo. Nenhuma pasta do Dell foi montada por esta etapa; a referência origin/main registra somente a última busca já efetuada, sem confirmar a versão remota atual.


## MarIA — ponte documental HTTPS, preparação V1 em 24/10/2026

[Instalador, limites e recuperação da ponte](../automation/maria-knowledge-bridge/README.md). Usa o HTTPS existente da VM na porta 8443 e a autenticação central de titularidade do Proprietário. Não publica knowledge.json, não concede acesso técnico a participantes e não ativa Ollama. Consulta somente fatos documentados, recusa base técnica com mais de uma hora e pede esclarecimento diante de assunto desconhecido.

Instalação inicial faz backup do código e requer estado ocioso verificado; bloqueia novas escritas brevemente, instala o módulo e reinicia somente o serviço HTTPS. Gatilhos do atualizador são restaurados ao terminar. Nenhum banco ou mídia é substituído. Pacotes assinados posteriores devem preservar a ponte.

Estado desta entrega: módulo e instalador preparados e testados em isolamento para publicação; execução na VM e autenticação pelo navegador pendentes. A conexão da interface web à ponte ainda não foi implantada. Esta etapa não é uma IA generativa integrada e não concede execução de manutenção.


## MarIA — conexão web documental V1, 24/10/2026

Confirmado pelo Proprietário: base documental instalada com quatro documentos e timer ativo; ponte HTTPS instalada com verificação de autenticação e backup `maria-documental-20261024T212723297786Z`. A versão web `20261024-maria-vm-04` encaminha perguntas técnicas à ponte autenticada e preserva as respostas locais já verificadas de tarefas. Modelo de linguagem livre continua desativado; a conexão documental não é uma implantação de IA generativa nem de execução autônoma de manutenção.

O painel deve informar conexão ou limitação de acesso à VM, sem presumir funcionamento. Respostas técnicas trazem fatos medidos ou regras aprovadas; dúvida desconhecida pede esclarecimento. Acesso técnico é exclusivo do Proprietário. Não amplia os perfis dos participantes. Endereços de rede são restritos aos existentes no sistema; certificados continuam sujeitos à validação normal do navegador.

Validação: autenticação ausente/negada, cancelamento, resposta sem execução de ações, prioridade da consulta local de tarefas, identidade, expressões e contrato de atualização. O teste real de memória/tarefas no navegador permanece pendente. Detalhes e recuperação: [ponte documental](../automation/maria-knowledge-bridge/README.md).


### Movimento facial discreto — `20261024-maria-suave-05`

Ajuste após relato do Proprietário de expressões mecânicas: desativados os ciclos automáticos de boca, piscar e balanço do retrato. A alternância dos quadros passa a usar duas camadas com transição curta de opacidade, sem deslizar pela folha de imagens. A fala usa no máximo duas posições de boca por palavra, com pausa e repouso, em lugar de uma mudança por letra. As expressões contextuais permanecem disponíveis e o movimento reduzido continua respeitado.

Sem eventos de palavra fornecidos pela voz do navegador, a assistente mantém uma expressão discreta, sem simular sincronização labial por um ciclo repetitivo. A suavização é uma aproximação visual, não animação facial contínua nem sincronização fonética exata. Não corrige por si só problemas de captação do microfone ou reprodução do áudio. O relato de voz continua dependendo do teste de pergunta digitada no dispositivo.

Validados em código: limite de movimentos por palavra, cancelamento de temporizadores, pausa/repouso, movimento reduzido, identidade, consulta documental e contrato de atualização. Avaliação visual e teste de microfone/voz no dispositivo permanecem pendentes. Recuperação: reverter as mudanças de apresentação e versão, sem alterar dados, credenciais ou arquivos da VM.


## Diagnósticos em vídeo da MarIA — `20261024-maria-diagnostico-06`

O Proprietário determinou limite de cinco vídeos de diagnóstico, com rotação: sexto substitui a posição 1, sétimo a 2, e assim sucessivamente. O controle fica no painel MarIA em “Gravar diagnóstico · até 5 vídeos”, separado da videoteca operacional. Usa captura de tela autorizada pelo navegador e armazenamento local deste navegador, sem upload à VM. Gravações externas da Xbox Game Bar e cópias baixadas na pasta Downloads não são gerenciadas por esta rotação.

Cada gravação dura até um minuto e tem limite de 12 MB. A seleção de tela e o áudio dependem da confirmação e dos recursos do navegador. Microfone pessoal é opcional. A substituição só ocorre na mesma transação que salva o novo vídeo; falha de armazenamento preserva as posições anteriores. Captura cancelada ou com erro não elimina o vídeo antigo. A atualização automática da página é adiada durante gravação/salvamento.

Usar Baixar vídeo e anexar manualmente no chat da Brisa. O aplicativo não envia mensagens nem detecta sozinho a conclusão do compartilhamento no ChatGPT. Limpar dados do navegador ou descarte pelo navegador pode remover diagnósticos; não são backups dos registros do negócio.

Validação: rotação repetida até 30 gravações simuladas, substituição correta das posições 1 e 2, falha atômica sem perda dos anteriores, rejeição de vazio/tamanho excessivo, ausência de upload no módulo e contrato de atualização. Captura real, áudio e anexação no dispositivo dependem de teste do Proprietário. Instalação de serviços na VM não é necessária. Detalhes: [diagnósticos da MarIA](maria-diagnosticos.md).


### Controle visível — `20261024-maria-gravar-visivel-07`

Após relato de dificuldade para localizar a seção recolhida, adicionado botão fixo “Gravar diagnóstico” imediatamente abaixo do cabeçalho MarIA, antes do retrato e fora da área rolável. O botão abre a seção de gravação e leva os controles à vista. Durante a gravação, muda para “Parar e salvar”; preparação/salvamento impedem cliques concorrentes. A seleção/autorização de tela continua pertencendo ao navegador, ao clicar Iniciar gravação. A rotação de cinco posições permanece inalterada.

Se o módulo não carregar, o botão exibe aviso em vez de ficar sem efeito. Validar botão visível no desktop/celular e abertura da seção; a captura real ainda requer confirmação do usuário. Nenhum serviço na VM foi alterado.


## Gravação direta — 20261024-maria-gravar-direto-08
O botão superior Gravar diagnóstico abre diretamente a seleção de captura do navegador. Depois da autorização com áudio compartilhado, informa que está gravando e inicia a apresentação falada da MarIA como amostra. O evento de término da fala (ou falha de voz) encerra e salva a gravação, exibindo o link para download. A seleção e autorização do navegador são obrigatórias. Sem áudio compartilhado, interrompe com orientação e preserva os cinco vídeos anteriores. Parar e salvar permanece como saída manual; limite de um minuto e 12 MB preservados. Nenhum upload automático nem gravação na VM.
Validação: sintaxe, rotação local e contrato de atualização; captura real com voz do Windows depende da verificação no dispositivo. Publicação web não representa instalação no aparelho. Recuperação: reverter o módulo e HTML juntos para a versão anterior, preservando IndexedDB e registros operacionais.


### Decisão vigente: gravar a pergunta e a resposta — versão 20261024-maria-gravar-pergunta-09
Substitui a apresentação automática descrita na versão 08. Acione Gravar diagnóstico, confirme a seleção de tela com áudio no navegador e, após aparecer Gravando, faça a pergunta por voz ou texto. Nenhuma apresentação é disparada automaticamente. A gravação termina ao final da primeira resposta falada da MarIA e mostra o download. Limites de um minuto/12 MB, cinco posições locais e saída manual preservados. Captura real de áudio permanece dependente do navegador e da validação no dispositivo; não se promete captura da voz do sistema sem essa verificação. Testes: término e erro de fala, armazenamento e atualização automática. Publicação web não confirma atualização em cada aparelho.


## Filtro de tarefas — 20261024-maria-filtro-tarefas-10
Corrigida consulta em aberto, incluindo abertas/abertos: exige situação Em aberto. Pendentes exige Pendente; em andamento exige Em andamento; concluídas exige Concluída. Arquivadas só aparecem se solicitadas explicitamente. Consultas comuns excluem Arquivado. Contagem da resposta usa a lista filtrada. Não altera tarefas, permissões ou banco. Validação com situações distintas e nomes flexionados; teste de atualização. Publicação não equivale à validação no dispositivo. Recuperação: reverter interface e versão em conjunto, sem restaurar registros.


## Publicador independente de arquivos — entrega 2026-10-28

Adicionado [publicador de arquivos](../publicar.html), com logotipo original, para o Proprietário escolher o arquivo recebido e substituir o caminho correspondente em urbanopos/Assistente.FSJ pela API do GitHub. O caminho é conferido antes da escrita e a substituição usa o SHA atual; o token não é armazenado. Não altera VM, páginas operacionais ou mecanismo de atualização. A versão anterior fica no histórico Git, sem criação de backups parciais. Arquivo salvo no GitHub não comprova conclusão do GitHub Pages. Testes simulados de substituição, criação, cancelamento e bytes aprovados; uso real com token ainda não validado. O contrato de atualização do index atual foi executado e apresenta divergência de versão preexistente, registrada no documento do módulo; não houve alteração desse index. Instruções, limites e recuperação: [publicador](publicador.md).


## Emergência para Urbano no laptop — 29/10/2026

Na tela Disparo de Emergência, usar **Preparar disparo para Urbano — Proprietário**. A rotina consulta a titularidade oficial e seleciona a pessoa pelo identificador, sem presumir identidade pelo nome ou gravar telefone no código. Se a identificação falhar, interrompe. Reutiliza o envio individual autenticado e suas proteções contra duplicidade; não amplia permissões. No laptop, a mensagem é copiada para colar e enviar na conversa de Urbano no WhatsApp Web ativo. Confirmar no FSJ somente depois de enviar. Publicação não comprova envio, entrega ou instalação na VM. Nenhuma rotina das 7h é alterada. Versão: 20261029-emergencia-proprietario-01. Recuperação: reverter o commit desta entrega. Validação local: contrato de atualização e sintaxe; seleção vinculada ao ID da titularidade; envio real pendente no laptop.


## Regra vigente — envio antecipado e consulta às 7h (29/10/2026)

Substitui a exigência de esperar até 7h para preparar o envio individual. O proprietário pode preparar e enviar mensagens antes das 7h. O destinatário somente consulta tarefas a partir das 7h, horário America/Recife. As funções resposta-tarefa e supervisao bloqueiam no servidor as consultas por token e ações operacionais antes desse horário, sem retornar conteúdo de tarefas. A administração autenticada e as regras existentes de cadastro, folgas, férias, feriados, duplicidade e confirmação continuam vigentes. Agendamentos não foram alterados. Implantado no Supabase: envio-manual v6, resposta-tarefa v27, supervisao v12. Verificado localmente: envio às 6h59, bloqueio das consultas e ações, liberação às 7h e autenticação preservada. Envio real no WhatsApp depende do laptop. Recuperação: reimplantar as funções do commit anterior a esta mudança. Teste: node tests/horario-consulta.cjs (Node 24).


## WhatsApp Web no laptop — 29/10/2026, versão 20261029-whatsapp-web-02

O envio individual agora abre uma aba nomeada do WhatsApp Web, com telefone e mensagem retornados pelo serviço autenticado. A sessão já conectada no mesmo navegador é reutilizada. Conferir o destinatário e pressionar Enviar no WhatsApp; só então confirmar no FSJ. Se o navegador bloquear a abertura, usar **Abrir mensagem no WhatsApp**, disponível abaixo do botão. Cancelamento ou erro fecha a aba reservada. Não há confirmação automática nem comprovação de envio/entrega. Celular mantém o acesso ao WhatsApp pelo link móvel. Sem alteração de agendamentos. Verificação: contrato de atualização e teste whatsapp-web-open.cjs (abertura, URL, bloqueio de pop-up, cancelamento e falha). Validação na sessão real do laptop pendente. Recuperação: reverter o commit desta versão.


### WhatsApp em nova aba — 29/10/2026

Versão 20261029-whatsapp-nova-aba-03: a abertura automática e o link alternativo usam `_blank`, mantendo o FSJ na aba original. Substitui a reutilização de aba nomeada descrita acima. Contrato de atualização, sintaxe e teste de abertura passaram. O navegador pode exigir permissão para pop-ups; o link alternativo permanece disponível. Recuperação por reversão deste commit.


### Botão de emergência abre diretamente o destinatário — 29/10/2026

Versão 20261029-emergencia-destino-04. O botão do proprietário reserva uma nova aba no próprio clique, antes de consultar a titularidade, e encaminha essa mesma aba à conversa do número oficial retornado pelo envio individual. Evita perder a ativação do usuário durante a consulta assíncrona. Não busca contato apenas pelo nome; Urbano é identificado pela titularidade central. A mensagem fica preenchida e o proprietário confere e envia no WhatsApp. Falha na titularidade fecha a aba; pop-up bloqueado mantém o link alternativo. Validações locais: contrato de atualização, whatsapp-web-open.cjs e emergencia-destino.cjs. Sessão real do laptop ainda depende da conferência do usuário. Recuperação: reverter este commit.


## Disparo Emergencial — rotina permanente do proprietário (29/10/2026)

Versão 20261029-disparo-emergencial-05. Acesso direto: https://urbanopos.github.io/Assistente.FSJ/?fsj_acao=disparo-emergencial . O endereço abre a tela após a autenticação existente do proprietário, inclusive após recuperar a sessão, sem enviar nada ao abrir a página. Funciona pela internet, sem VPN ou acesso à VM. É necessário estar conectado ao WhatsApp no navegador utilizado (ou no aplicativo no celular). A conta conectada é mantida; o destinatário é identificado no cadastro central, nunca apenas pelo nome.

Fluxo: abrir o acesso direto, autenticar como proprietário, acionar **Disparar mensagem do dia para Urbano — Proprietário**, conferir destinatário e mensagem na outra aba e pressionar Enviar no WhatsApp. Voltar ao FSJ para confirmar o envio real. Para outros destinatários, selecionar a pessoa no quadro de Disparo Emergencial e usar o envio individual existente. O proprietário continua sendo a única identidade autorizada pelo servidor a preparar e confirmar mensagens. Nenhum telefone ou token diário é fixado no acesso permanente.

A mensagem usa a data atual, CONSULTA TAREFAS, TAREFAS DE TERCEIROS quando autorizadas e o aviso em negrito ESTA MENSAGEM CANCELA AS ANTERIORES. O aviso não comprova exclusão automática de mensagens antigas. Mensagens podem ser enviadas antes das 7h; consultas e ações por token permanecem bloqueadas até 7h, America/Recife. Permanecem as regras de cadastro, folgas, férias, feriados e duplicidade. Nenhum agendamento ou serviço da VM foi alterado.

Estado: implementação e manual publicados no GitHub; texto diário atualizado no envio-manual do Supabase. Validação local: sintaxe, contrato de atualização, abertura com destinatário e mensagem, alternativa para pop-up bloqueado, cancelamento/falha, aba reservada antes da consulta, envio antecipado e liberação de consulta às 7h. O proprietário já confirmou a abertura do acesso individual e o bloqueio antes das 7h; essa evidência não confirma envio real pelo botão desta versão. Recuperação: reverter o commit no GitHub e reimplantar a versão anterior do envio-manual. Operação não exige instalar executores, copiar tokens nem repetir comandos.


### Botões Desktop e Celular apontam para o acesso público — 29/10/2026

Versão 20261029-botoes-emergencial-06. Decisão do proprietário: substituir nos dois ambientes o destino anterior do botão Disparo Emergencial pelo endereço https://urbanopos.github.io/Assistente.FSJ/?fsj_acao=disparo-emergencial . Na interface responsiva publicada, botão inicial e menu abrem esse endereço absoluto em outra aba, preservando a tela de origem. A chegada pelo endereço abre a tela autenticada, sem enviar mensagens automaticamente e sem redirecionamento circular. WhatsApp usa a sessão do dispositivo; autenticação do proprietário permanece exigida pelo serviço.

Validação: contrato de atualização e tests/emergencia-acesso-publico.cjs. Publicado no GitHub para as visualizações Desktop/Celular. Não equivale a comprovar instalação nas pastas isoladas da VM/Windows; essas cópias não estão acessíveis nesta sessão. Ao atualizá-las, manter exatamente o mesmo endereço absoluto, sem substituir pelo endereço local ou VPN. Recuperação: reverter o commit desta versão. Agendamentos preservados.


### Correção da abertura no celular — 29/10/2026

Versão 20261029-emergencia-celular-07. O botão do proprietário e os controles individuais passam a reservar a abertura no próprio toque também em Android/iPhone, antes da preparação assíncrona. O mesmo fluxo do laptop encaminha essa aba ao link móvel do WhatsApp com telefone oficial e mensagem codificados. Não substitui a aba do FSJ por uma navegação tardia. Se o navegador ou sistema impedir a abertura, o link visível **Abrir conversa de [destinatário] com a mensagem** permite um toque direto. Esse toque é necessário quando o dispositivo bloqueia a transferência automática para o aplicativo; não é possível garantir troca de conta conectada. Confirmação continua manual após envio real. Validação local simula Windows, Android, iPhone, bloqueio, cancelamento e erro; confirmação no aparelho real pendente. Contrato de atualização passou. Recuperação: reverter o commit desta versão. Consulta às 7h e agendamentos preservados.


## Código temporal da mensagem — 29/10/2026

A mensagem diária preparada para Desktop e Celular passa a incluir `Código da mensagem: FSJ-<instante UTC do quadro>-<identificador único do quadro>`. O instante identifica a criação do quadro, não comprova o horário do envio no WhatsApp. O código permanece estável ao preparar novamente o mesmo quadro e muda entre quadros; tentativas repetidas podem gerar cópias com o mesmo código. A API também retorna codigo_mensagem e o inclui no histórico quadro_manual_confirmado quando o proprietário confirma o envio. Publicado no GitHub e implantado em envio-manual v8. Nenhuma mensagem já enviada é modificada retroativamente.

O código prepara uma identificação exata para eventual executor de exclusão: exigir conta remetente, destinatário e código correspondentes e obter o identificador real do WhatsApp; em caso de duplicidade/ambiguidade, não apagar automaticamente. O código não concede ao link web acesso à conversa nem aciona Apagar para todos. A exclusão automática não foi implantada nesta entrega. Não registrar mensagem como apagada sem confirmação efetiva do WhatsApp. Mantém lembrete de exclusão manual e as regras de envio/consulta existentes.

Validações: sintaxe, estabilidade do código, diferenciação por quadro, presença na mensagem e no histórico da confirmação; fluxo de envio antecipado e bloqueio de consulta preservado. Recuperação: reverter este commit e reimplantar a versão anterior de envio-manual. Agendamentos e pastas isoladas da VM não alterados.


## Substituição emergencial estrita — ordem do proprietário em 29/10/2026

Sequência solicitada: identificar a mensagem anterior da mesma conta e conversa; solicitar Apagar para todos; aguardar confirmação do WhatsApp; somente então enviar a mensagem nova e registrar seu identificador real. Para esta operação, falha ou incerteza no apagamento bloqueia a nova mensagem. A decisão de continuidade após falha de 19/10 permanece histórica e aplicável à rotina diária existente; não alterar essa rotina para ativar a nova operação emergencial.

Preparação publicada: automation/emergency-replacement.mjs exporta identifyPrevious (código exato, fromMe e conversa; bloqueia ausência/ambiguidade) e replaceEmergency (apagamento confirmado antes do envio, diário associado a destinatário/texto/mensagem anterior, proteção contra repetição em envio incerto e retomada sem reenviar). Usar o revoke existente em automation/wa.mjs, que solicita message.delete(true) e espera message_revoke_everyone. O chamador deve manter lock exclusivo por conta WhatsApp, persistência durável do diário, autenticação exclusiva do proprietário e seleção explícita de um destinatário; nunca disparar para todos como efeito de uma solicitação individual. Não iniciar outro cliente sobre a mesma sessão.

Validação: cinco testes em tests/emergency-replacement.test.mjs passaram para ordem de exclusão/envio, bloqueio em falha ou incerteza, impedimento de repetição e seleção da mensagem correta. Esses testes usam executor simulado; não comprovam exclusão real.

Estado real: código complementar preparado no GitHub, NÃO integrado aos botões nem instalado/ativado no executor. A consulta ao fsj_executor_emergencia não retornou heartbeat; VM inacessível nesta sessão. Nenhuma mensagem apagada ou enviada por esta entrega. As rotinas de abertura manual Desktop/Celular continuam funcionando. Pendente: conectar o executor autenticado já existente, instalar o complemento respeitando as pastas separadas, ligar a solicitação individual autenticada do botão ao executor e validar com o proprietário. O GitHub por si só não controla a sessão de WhatsApp do laptop ou celular. Recuperação: remover a integração futura ou reverter o commit deste complemento; não modificar agendamentos existentes.


## Executor integrado ao pacote — determinação do proprietário em 29/10/2026

O Executor de Emergência é componente interno do pacote Disparo de Emergência; não criar outra tarefa operacional para o proprietário, botão de iniciar executor nem comando diário. Uma única solicitação do Desktop/Celular deve executar e acompanhar a substituição. Configuração técnica inicial e vínculo da sessão continuam necessários uma vez no computador hospedeiro.

Pacote preparado: automation/emergency-agent/{component.mjs,worker.mjs,README.md}; database/emergency-agent.sql; supabase/functions/emergency-agent/index.ts; disparo-emergencial/executor-client.js; adaptadores separados desktop/disparo-emergencial.js e celular/disparo-emergencial.js. Preservar as interfaces próprias das pastas /home/urbano/fsj-instalacoes-isoladas/desktop e /home/urbano/fsj-instalacoes-isoladas/celular. O processo hospedeiro inicia/encerra o componente automaticamente; cliente usa apenas a API autenticada e nunca recebe a chave privilegiada. Fila dedicada não é consumida pela rotina geral antiga.

Validação: nove testes locais passaram para ciclo de vida do componente, configuração, desconexão, comando único, ordem apagar-confirmar-enviar, ausência/ambiguidade, falha e resultado incerto. Sintaxe do worker, cliente e função validada. Não houve envio real nos testes.

Estado: publicado como código preparado; NÃO aplicar SQL ou ativar botões antes da instalação e vínculo do executor no hospedeiro. SQL, nova função, executor e adaptadores ainda não implantados. VM inacessível. Não afirmar funcionamento automático em produção. O fluxo manual existente permanece. Recuperação: desativar o componente futuro sem apagar diários nem repetir pedidos incertos. Não alterar os agendamentos diários como parte desta preparação.


## Botões ligados ao executor integrado — 29/10/2026

Versão 20261029-emergencia-integrada-08. Na interface pública responsiva Desktop/Celular, o botão do proprietário e o envio individual dentro da seção Disparo Emergencial chamam emergency-agent via executor-client.js. Não abrem aba WhatsApp, não pedem envio manual nem confirmação manual. A preparação do pedido é autenticada pela titularidade, e só aceita pessoa cadastrada. Mensagem/telefone vêm do serviço envio-manual. Os controles manuais de Pessoas/Comunicação permanecem fora deste fluxo.

Fila e presença dedicadas fsj_emergency_jobs/fsj_emergency_agent foram implantadas no Supabase; RLS ativa, sem privilégios para anon/authenticated, claim permitido apenas a service_role. Função emergency-agent v1 publicada com autenticação própria por validação do usuário e titularidade no servidor. Se não houver executor conectado com presença recente, a solicitação é bloqueada. Repetição de clique é protegida no cliente, por request_id e pelo índice de pedido ativo por pessoa/dia.

Estado real: servidor e ligação dos botões publicados; executor do computador não instalado/vinculado, presença conectada ausente. Não afirmar que o apagamento está operacional. Pastas isoladas da VM continuam pendentes de receber a integração, preservando seus layouts. Teste real determinado pelo proprietário: exclusivamente Urbano, após comprovar conexão do executor. Nenhum outro destinatário autorizado para o teste.

Verificação: contrato de atualização, testes do botão integrado e nove testes de componente/substituição passaram. Checagem HTTP ao endpoint real foi bloqueada pela revisão automática por possível efeito de apagamento/envio; não repetida nem usada como evidência de funcionamento. Sem exclusão/envio real nesta entrega. Para recuperação, reverter o front-end ao fluxo anterior; manter diários e fila para investigar qualquer estado incerto. Não repetir pedidos em execução/incertos automaticamente.


## GitHub Actions — implementação vigente em 29/10/2026

A ação **Disparo Emergencial FSJ**, arquivo .github/workflows/disparo-emergencial.yml, executa em runner hospedado no GitHub, sem usar a rede da fazenda. workflow_dispatch restrito ao proprietário, concorrência única, modo padrão validar sem exclusão/envio. O modo executar tem duração de 5 a 60 minutos e não é um serviço permanente. O envio final é manual no WhatsApp do proprietário, para a pessoa explicitamente selecionada.

A execução exige SUPABASE_SERVICE_ROLE_KEY em secret, FSJ_EMERGENCY_CONFIG_VERSION=manual-final-v1 em variável somente após configuração validada, e sessão já vinculada em arquivo executor.tar.gz no bucket privado fsj-emergency-state (ou nome definido em FSJ_EMERGENCY_STATE_BUCKET). O arquivo de sessão não é publicado no repositório, cache ou artefatos GitHub. O serviço de armazenamento deve permanecer privado; chave somente no runner/servidor. Não criar ou guardar sessão por dispositivo do proprietário: o executor é central e a interface Desktop/Celular comanda o mesmo pacote. Vínculo inicial pode exigir autorização no WhatsApp.

O worker foi alterado para preparar/apagar e nunca executar send. Após confirmação do apagamento, registra pronto_para_envio, permitindo ao navegador abrir o número e a mensagem preparados. O usuário pressiona Enviar. O worker pode identificar depois o envio manual pelo código exato, remetente, conversa e horário, sem declarar envio apenas pela abertura do link.

Estado: workflow e código publicados; seis testes da ação/preparação e contrato de atualização passaram. A ação NÃO foi disparada nesta entrega. Credencial, bucket privado e sessão vinculada NÃO configurados nem comprovados. Banco em produção ainda precisa receber database/emergency-agent-manual-send.sql para admitir pronto_para_envio; a trava manual-final-v1 impede executar antes dessa configuração. A publicação da função emergency-agent v2 já admite retornar o preparo. O início da ação pelo botão da página ainda depende de configurar um mecanismo autenticado de acionamento GitHub; nenhum token GitHub foi criado ou exposto nesta sessão. O link da página está disponível pela internet, mas isso não comprova executor online.

A regra atual substitui a intenção anterior de envio integralmente automático: o envio final é SEMPRE manual. O teste real deve limitar-se a Urbano após configurar e vincular o executor. Rotina das 7h e pastas isoladas da VM não foram alteradas. Recuperação: desativar a ação e reverter o commit; conservar fila/diários para analisar qualquer operação incerta.


## Banner aprovado e controle de acesso por expediente — 29/10/2026

Publicado o modelo aprovado: banner verde com detalhe dourado, título CONSULTA DE TAREFAS e texto contínuo justificado, com tamanho uniforme: **A partir das 7:00h, disponível para consulta, exceto nos horários de descanso e após o expediente.** Rodapé: Horário de Pernambuco. Substitui o aviso de horário em texto vermelho nas páginas inicio-usuario.html, quadro.html, responder.html e supervisor.html.

O bloqueio agora consulta no servidor a regra já vigente public.fsj_horario_resposta: 07:00–12:00 e 14:00–16:20, America/Recife. Resposta-tarefa v28 e supervisao v13 implantadas; não basta alterar o relógio do navegador para receber dados. Fora do horário, as respostas retornam codigo=fora_expediente sem conteúdo das tarefas. Dentro do horário, seguem as mesmas validações de token, vínculo, perfil, supervisão, validade e autorização, sem ampliar permissões. Diagnóstico administrativo autenticado permanece separado. Não foram alteradas folgas, feriados, cadastros nem direitos de cada perfil.

Os recursos do banner preservam formulários e rascunhos ao ocultar o conteúdo protegido fora de horário. A tela inicial revalida o acesso a cada 30 segundos e ao retomar; o quadro mantém sua revalidação existente. O banner também é exibido se o período encerrar com uma página já aberta, sem gravar respostas nem reenviar operações. Erros de link/sessão diferentes de expediente continuam usando o tratamento existente.

Separação determinada pelo proprietário: envio antecipado entre 6:30 e 7:00 é independente do horário de consulta. Esta entrega publica o banner e o bloqueio de consulta; NÃO configura nem comprova mudança dos agendamentos de envio, executor online ou disparos para todos. O transporte emergencial no GitHub Actions ainda depende de credenciais, sessão vinculada e configuração inicial. Publicação do banner não deve ser apresentada como validação do apagamento/envio emergencial.

Verificações: testes em oito limites de horário para board/detail/start/submit/reminders e ações de supervisão, sem leitura de tarefas fora do expediente; consulta real à regra SQL em nove limites; sintaxe e inclusão dos recursos em quatro páginas; contrato de atualização passou. Sem mensagens enviadas/apagadas. Recuperação: reverter o commit dos recursos visuais e reimplantar as versões anteriores das duas funções, mediante decisão do proprietário; não promover esta alteração como backup completo das instalações isoladas da VM.


## Correção urgente — abertura direta do destinatário (29/10/2026)

Versão 20261029-emergencia-abertura-direta-11. Por determinação do proprietário, o botão operacional de emergência volta a preparar a mensagem por envio-manual e abrir diretamente o WhatsApp do destinatário explicitamente selecionado, com texto preenchido. Reserva a abertura no próprio clique em Desktop/Android/iPhone e mostra link direto se o navegador bloquear. Não depende do heartbeat do executor ainda desconectado. A identidade do proprietário e o telefone permanecem conferidos pelo serviço existente; nenhum telefone é fornecido pelo cliente nem fixado no botão.

O envio final é manual no WhatsApp; confirmar no Assistente somente após envio real. Registro prévio é informado para evitar duplicidade. O apagamento automático NÃO é executado por este fluxo; permanece pendente da ativação real do executor. Corrige a ligação prematura ao executor não configurado, que impedia abrir a conversa. A ação GitHub preparada permanece separada e não foi executada nesta entrega. Permissões, calendário e bloqueios dos demais perfis não alterados. Pastas da VM não atualizadas nesta sessão.

Validação: contrato de atualização e teste emergency-direct-open.cjs passaram em simulações Windows/Android/iPhone com destinatário, mensagem, abertura antes da consulta e alternativa para pop-up bloqueado. Nenhum envio ou apagamento real. Recuperação: reverter este commit se necessário, sem repetir mensagens já enviadas.


### Exceção permanente do proprietário — 29/10/2026

O proprietário está dispensado do bloqueio de expediente. O servidor reconhece a identidade pela titularidade oficial e por sessão autenticada válida ou token válido vinculado à pessoa titular ativa; não confia em nome, parâmetro de URL ou sinalizador enviado pelo cliente. Outros perfis continuam sujeitos às faixas de expediente. Validade dos tokens, atribuições e âmbito de supervisão são preservados.

Resposta-tarefa v29 e supervisao v14 implantadas com o indicador de horário livre retornado pelo servidor. O banner respeita esse indicador e não bloqueia o proprietário por relógio local. O banco já possuía exceção do proprietário em fsj_registrar_resposta; nenhuma função SQL ou permissão foi alterada nesta correção. Testes cobrem titular ativo, outro usuário, inativo, link inválido e expirado. O painel autenticado do proprietário continua podendo preparar o disparo antes das 7h.


### Verificação de liberação no expediente e correção da ação — 29/10/2026

Revalidado o código publicado e as funções implantadas: os demais usuários têm consulta liberada nas faixas 07:00–12:00 e 14:00–16:20, America/Recife; proprietário titular ativo permanece dispensado. O teste expediente-banner.cjs passou contra cópias atuais das duas funções e quatro páginas. A tela inicial consulta novamente a cada 30 segundos e ao retomar, retirando o banner em resposta autorizada; não depende da ação de disparo. Às 06:54 de Pernambuco, o servidor ainda indicava bloqueio dos demais perfis, como esperado. Esse teste determinístico não equivale a confirmação manual no aparelho às 7h.

Corrigida causa de rejeição do workflow Disparo Emergencial FSJ: runner.temp não é permitido no env do job. A pasta privada passa a ser definida por RUNNER_TEMP dentro da etapa do runner, via GITHUB_ENV. Adicionada validação automática em push apenas para arquivos deste pacote, sem iniciar WhatsApp, apagar ou enviar mensagens. Entradas ausentes em push assumem validar/15 minutos. A execução real continua exigindo configuração protegida, sessão vinculada e trava manual-final-v1. O fluxo manual operacional do botão foi preservado; não religar o botão ao executor enquanto a configuração real não estiver concluída.

Validação local: YAML, contextos e Python da etapa aprovados. A execução GitHub de validação será acompanhada após a publicação. Credenciais e sessão do executor ainda não configuradas nesta sessão; não declarar implantação definitiva concluída nem apagamento ativo. Nenhuma mensagem real enviada/apagada nesta verificação. Recuperação por reversão deste commit; nenhuma mudança nos agendamentos diários.


## Aba única do WhatsApp no Disparo Emergencial — 29/10/2026

Correção adicional de tarefas, tela 20261029-acoes-tarefas-13: consultar docs/inicio-suspensao-tarefas.md. Corrige conclusão SIM bloqueada pelo botão oculto/desabilitado de justificativa, interferência de sessão administrativa antiga e mensagem de folga pendente no envio; acrescenta suspensão explícita com auditoria e retomada pelo token. NÃO mantém justificativa obrigatória e preserva rascunho após erro. Mantidos expediente, exceção do Proprietário e permissões de servidor. Validação com DOM/API simulados e contrato de atualização; sem gravar tarefas reais. Publicação web/API não equivale a instalação na VM. Recuperação por reversão dos arquivos/função, sem apagar histórico. Não criar backup parcial.

Decisão adicional do Proprietário: operação acessível pelo GitHub, desenvolvimento/manutenção na VM e proteção do material reservado em repositórios privados. Ver docs/decisoes/operacao-github-manutencao-vm.md. Privacidade por pasta não existe em repositório público. Migração de visibilidade/hospedagem e instalação na VM permanecem pendentes; dados e segredos de servidor não devem ser publicados.

Versão 20261029-emergencia-aba-unica-12. A cada acionamento, reutilizar a referência da aba de WhatsApp aberta pelo Assistente; usar o nome fixo fsjWhatsAppEmergencial também no link alternativo. Atualizar destinatário e mensagem nessa aba e trazê-la à frente, sem abrir uma nova aba sem nome em cada disparo. Se a aba foi fechada, abrir outra para retomar a operação. Não fechar abas antigas ou independentes do usuário. Não recarregar a aba reutilizada em branco durante a preparação; falha de preparação não fecha uma conversa que já estava aberta. Browser isolation/encerramento de contexto pode impedir reaproveitamento de uma aba externa; a referência é mantida durante a operação do Assistente e não se promete localizar qualquer aba pré-existente do navegador.

Preservar envio final manual, confirmação posterior, seleção explícita de destinatário, sessão pessoal do WhatsApp, calendário e permissões. O vínculo da conta não é recriado pelo código. O apagamento automático permanece pendente do executor, separado desta correção de navegação. O fluxo fora da seção de emergência não foi alterado.

Validações: contrato de atualização, destinatário/mensagem em Windows/Android/iPhone, dois disparos reutilizando uma aba, abertura após fechamento e destino fixo no link alternativo. Testes simulados; validar no navegador do proprietário. Recuperação: reverter este commit. Cópias isoladas da VM não atualizadas nem promovidas a backup nesta sessão.



## Correção da execução própria do Proprietário — 29/10/2026

Versão 20261029-titular-executor-14. Urbano estava cadastrado como Visitante; o desbloqueio do diagnóstico não permitia gravar suas tarefas. A API e a RPC de suspensão reconhecem a titularidade persistida no servidor e o token da própria pessoa antes da limitação de Visitante. Outros visitantes permanecem sem gravação. Não altera cadastro, folgas, responsabilidades, expediente ou auditoria. Detalhes, testes e recuperação em docs/inicio-suspensao-tarefas.md. Consulta de produção sem concluir/iniciar tarefas reais; nenhuma instalação na VM nesta entrega.


Complemento 20261029-proprietario-acesso-15: entrada individual reconhece automaticamente a sessão do titular por RLS e abre o painel completo. O menu do Proprietário mantém todas as abas originais em celular e desktop, inclusive após mudar de módulo. Validação de identidade vem do servidor, sem promoção por nome, categoria ou parâmetro. Sem sessão autenticada não se concede administração; instalação na VM permanece fora desta publicação. Testes de propriedade, menu em 390/1280 pixels, entrada automática e negação a não titular em tests/owner-mobile-access.cjs.


Nas tarefas próprias do titular, o reconhecimento autenticado libera automaticamente as ações; inspeção de terceiros preserva desbloqueio explícito. O diagnóstico retorna apenas a confirmação do vínculo, sem credenciais ou dados administrativos.



## Calendário mensal: salvar e consultar relatórios — 29/10/2026

Versão 20261029-calendario-relatorios-16. Em Folgas e feriados, abrir o calendário, selecionar a pessoa, tocar na data, escolher Folga semanal, Feriado ou Folga compensatória e clicar em Salvar datas. A tela confirma a gravação central. Sem pessoa selecionada ou durante a consulta, a edição fica indisponível. Datas existentes são carregadas do servidor. O salvamento atualiza somente folgas_datas e folgas_motivos da pessoa escolhida, preservando os demais campos cadastrais. Falha mantém as marcações pendentes. É necessário salvar antes de trocar pessoa ou fechar. Marcar um Feriado no calendário mensal registra uma data de folga individual; não cria feriado oficial nem altera a decisão de recebimento no módulo oficial.

Consultar / Imprimir relatório está disponível na seção Folgas e feriados e dentro do calendário. Escolher uma pessoa ou Todas as pessoas e informar data inicial/final inclusivas. Consultar relatório busca novamente a armazenagem central com paginação. Reúne marcações mensais, folgas semanais, feriados oficiais com decisão individual de envio e compensações cuja data esteja no período, inclusive quando o feriado de origem estiver fora dele. Informa origem, tipo, data e pessoa; fontes distintas podem registrar o mesmo dia, por isso a contagem é de registros, não de dias únicos. O relatório retrata registros atualmente salvos, não versões anteriores de marcações excluídas. Imprimir / Salvar PDF usa a impressão do navegador, em A4 paisagem, com cabeçalho repetido. Permitir a janela de impressão se bloqueada no celular.

Permissões: utiliza sessão e RLS existentes de pessoas, folgas_semana, feriados_fsj e feriados_envio. Nenhuma chave privilegiada no cliente, nenhuma alteração de políticas, tabelas ou Edge Functions. A consulta SQL sob papel authenticated confirmou acesso do e-mail proprietário e zero linhas para outro e-mail. A escolha de pessoa no navegador não concede acesso administrativo.

Validações: quatro testes em tests/calendar-records.cjs para gravação restrita de campos, falha e rascunho, troca de pessoa, filtros inclusivos, compensação fora do feriado, paginação, escape de conteúdo e erro de período. Contrato tests/automatic-update-contract.cjs aprovado. Testes usam DOM/API simulados, sem alteração de datas reais; impressão e layout no aparelho do proprietário aguardam validação. O navegador de teste local não possui Chromium instalado.

Instalação: publicação da interface index.html e calendar-records.js no GitHub Pages; atualização automática existente protegida durante edição/gravação do calendário. Nenhuma instalação na VM ou nas pastas isoladas foi executada. Preservados expediente, disparos WhatsApp e permissões dos demais perfis. Não gerar backup parcial nem promover a tela ainda não validada no celular a versão de recuperação aprovada. Recuperação por reversão do commit desta interface; não apagar dados centrais já salvos e não restaurar cartões PDF.


### Mesma operação no Desktop — 29/10/2026

Versão 20261029-calendario-desktop-17. O painel web do Desktop também oferece Salvar datas e Consultar / Imprimir relatório, com pessoa e período inclusivo, usando os mesmos registros centrais do celular. Clicar normalmente na data abre a escolha de motivo no computador; clique direito e teclado continuam disponíveis. A versão anterior exigia clique direito com mouse. Não altera o layout próprio do Desktop nem cria cópia independente dos dados. Publicação GitHub Pages; cópias isoladas da VM não foram atualizadas nesta sessão. Contrato de atualização e quatro testes do calendário aprovados. Conferência visual e impressão no computador do proprietário pendentes. Recuperação: reverter somente esta alteração de interface, preservando datas centrais.



## Disparo emergencial após envio confirmado — 30/10/2026

Versão `20261030-emergencia-reenvio-18`. Corrigida a aplicação indevida do bloqueio diário dos controles comuns ao Disparo Emergencial. A confirmação de envio de hoje continua visível no histórico e impede repetição pelo botão comum; o botão emergencial permite preparar novamente a mensagem da pessoa selecionada, avisando quando o serviço informa envio anterior. Trocar de destinatário não herda bloqueio de outra pessoa. O link alternativo e a orientação de envio permanecem visíveis após a consulta das confirmações. O botão Confirmar envio aparece após preparar a emergência, apenas se ainda faltar a confirmação do dia.

Operação: Proprietário → Disparo Emergencial → selecionar Carlos ou outra pessoa → Preparar mensagem → conferir conversa e pressionar Enviar no WhatsApp. O servidor continua validando titularidade, cadastro, recebimento, calendário e telefone; o cliente não amplia permissões nem altera destinatários. A confirmação repetida não apaga nem substitui o registro original. Corrigida também referência inexistente a preparedTab ao confirmar envio já confirmado/em andamento.

Validação: regressão com envio confirmado, troca de pessoa, atualização de estado durante preparação, confirmação, cadastros bloqueados e envio comum; testes de abertura/reuso de aba e contrato de atualização. Testes simulados, sem envio ou apagamento de mensagens reais. Entrega destinada ao GitHub Pages; o commit e a implantação devem ser conferidos separadamente. Validação no celular do Proprietário pendente. Nenhuma instalação na VM ou alteração de função/banco/agendamento. Histórico Git preservado; recuperação por reversão apenas deste commit, sem apagar confirmações ou restaurar cartões PDF.


## Alerta de condições no Disparo Emergencial — 30/10/2026

Versão `20261030-emergencia-folga-19`. Quando a preparação individual retorna envio bloqueado, o painel consulta os registros centrais da pessoa e mostra alerta e texto persistente com nome, data e condições registradas: folga semanal, calendário mensal com motivo, compensação e feriado de origem, férias, feriado sem recebimento autorizado ou condição cadastral. Não presume folga se a consulta falhar ou não identificar motivo. A preparação continua sob decisão do servidor; não amplia permissões, não libera envio e não altera registros ou agendamentos. Confirmar envio fica oculto e a alternativa anterior não pode ser usada após falha. Fecha a aba em branco antes do alerta.

Operação: Proprietário → Disparo Emergencial → pessoa → preparar. No bloqueio, ler e dispensar o alerta; consultar Folgas e feriados se necessário. As consultas usam a sessão e as políticas existentes. Instalação: publicação no GitHub Pages com atualização automática do painel; não modifica função Supabase ou VM. Testes simulados aprovados: folga semanal, mensal, compensatória, indisponibilidade da consulta; regressões de reenvio confirmado e reuso de aba; contrato de atualização e sintaxe. Nenhuma mensagem real enviada. Verificação no celular e dos registros reais de Carlos pendente. Recuperação: reverter este commit, preservando o calendário central e confirmações.


## Tela de aviso de folga no Disparo Emergencial — 30/10/2026

Versão `20261030-emergencia-tela-folga-20`. Substitui o alerta nativo do navegador pela tela do FSJ no padrão verde e dourado do aviso de expediente. Quando os registros indicam descanso, apresenta “O destinatário executor (nome) está de folga”, seguido dos motivos e datas consultados no servidor. Condição cadastral ou falha de consulta não afirma folga sem evidência. Nenhuma mensagem é preparada ou enviada no bloqueio.

O botão “← Voltar ao Disparo Emergencial” fica no rodapé fixo, inclusive no celular, e fecha a tela, devolvendo o foco ao botão da pessoa selecionada. Voltar não repete a preparação nem abre o WhatsApp. O aviso usa texto seguro e não interpreta nomes ou motivos como HTML. Mantidos perfil Proprietário, consultas autenticadas, decisões do servidor, calendário, confirmações e reuso da aba do WhatsApp.

Validação: contrato de atualização, cenários de folga semanal/mensal/compensação e falha de consulta, reenvio confirmado e abertura/reuso de aba passaram em simulações. Sem envio real. Publicação destinada ao GitHub Pages; implantação e conferência visual no aparelho devem ser distinguidas. Nenhuma instalação na VM, alteração de banco, serviço ou agendamento. Recuperação por reversão deste commit, preservando dados centrais e histórico Git; não promover esta tela a backup validado antes da conferência do proprietário.


## Aviso de folga com fonte dourada — 30/10/2026

Versão `20261030-emergencia-aviso-dourado-21`. No Disparo Emergencial, o aviso usa fundo verde e fonte dourada no título, nome, motivos e datas, conforme a minuta aprovada. O botão “← Voltar ao Disparo Emergencial” permanece fixo no rodapé, com texto dourado e espaço reservado no celular para não cobrir a mensagem. A consulta dos motivos, o bloqueio do envio e as permissões existentes permanecem preservados.

Operação: Proprietário → Disparo Emergencial → selecionar destinatário → preparar mensagem. Se houver bloqueio por folga, ler o aviso e voltar pelo botão do rodapé. Validação local: contrato de atualização, testes de folga, reenvio confirmado e abertura/reuso da aba, sem envio real. Publicação no GitHub Pages; conferência no aparelho do proprietário pendente. Sem instalação na VM ou alteração de registros/agendamentos. Código anterior preservado no histórico Git; recuperação por reversão deste commit, sem restaurar cartões PDF.


## Publicação do layout Desktop — 30/10/2026

Versão `20261030-desktop-inicio-22`. No desktop/laptop, números de consulta antes das ações, Tarefas em Execução ao lado de Responder dúvidas e sugestões, aplicativos nativos e agenda depois dos botões. Celular mantém o layout anterior. Ver [operação, instalação, validações e recuperação](layout-inicial-desktop.md). Distribuição pelo endereço habitual com atualização automática; sem instalação na VM ou alteração de dados/permissões. Conferência visual na sessão real permanece pendente.


## Interface Celular 0.2.1 — 30/10/2026

FSJ-CELULAR, build 20261030-celular-operacional-24. Nos celulares Android e iPhone reconhecidos, o menu individual mostra os módulos autorizados e encaminha as tarefas aos formulários operacionais existentes. O botão casa retorna ao início do destinatário. TV FSJ aparece após autorização e continua dependente do servidor da fazenda disponível. Acesso do Proprietário mantém todas as funções anteriores.

Folgas e férias contém Marcar datas e Consultar solicitações, com calendário mensal e gravação central da folga semanal permitida pelo serviço. Férias, feriados, compensações e alterações de folga já registrada continuam com o Proprietário. Não há nova solicitação de férias do executor nesta entrega. Sugestões requerem link de tarefa vigente; texto é preservado em falha e atualização adiada durante edição. Visitante não envia por estes controles. Não alterados os endpoints, a autorização, os registros, as sessões ou os disparos.

O adaptador não modifica Desktop, laptop, tablet Android ou iPad. As duas linhas de interface mantêm códigos e versões independentes; não há instalador nativo novo. Fontes originais novos permanecem na pasta Celular do repositório privado. Neste repositório é distribuído somente o adaptador compilado, sem mapa de fontes; código servido ao navegador continua inspecionável.

Testes locais de navegação, identidade dos links, calendário por contrato, erro de gravação, permissões, rascunho, expediente e atualização passaram sem escrita/envio real. Conferência visual e gravação pelo usuário no aparelho real permanecem pendentes. A disponibilidade depende de conclusão do Pages e conferência HTTP. Para recuperar, reverter somente este commit de adaptação, preservando Desktop e dados centrais. Não restaurar cartões PDF. Nenhuma VM, banco, serviço ou APK foi instalado por esta entrega.

Atualização adiada também durante ditado, TV aberta ou data não salva. Revisão 0.2.1 substitui a preparação 0.2.0.


## Celular 0.2.2 — painel do Proprietário — 30/10/2026

Build `20261030-celular-proprietario-25`. Menu celular com TV primeiro, tarefas, responder dúvidas e sugestões, folgas e férias, registro, disparo e pessoas. Os botões originais permanecem montados com seus eventos. Comunicação, grupos, informações, armazenagem e manutenção são acrescentados a partir do menu permitido somente após confirmação de titularidade; os atalhos são ocultados e revalidados se essa condição for retirada. A montagem tardia do botão Responder dúvidas também é incorporada ao menu. Casa retorna ao início e reinicia a paginação existente. Botões não quebram entre páginas, com numeração e setas do paginador operacional. Fotografia, autenticação e permissões do servidor permanecem existentes; a apresentação não concede perfil administrativo.

Verificação de versão celular acrescentada ao painel: ao abrir/retomar e periodicamente, com proteção de edição já existente; adiada enquanto TV/chamadas estão abertas. Desktops, laptops, tablets Android e iPad continuam fora do adaptador. Não alterados backend, banco, tarefas, sessões, chamadas, WhatsApp nem agendamento das 7h. TV e YouTube continuam dependendo do serviço da fazenda; não se declara recuperação da VM ou reprodução validada. Férias mantêm o fluxo do Proprietário existente.

Validação: testes locais do adaptador fonte e compilado para Android/iPhone, exclusão de computadores/tablets, casa, controle titular e revogação, montagem tardia e eventos originais; contratos de calendário, falhas, rascunhos, expediente e atualização; sintaxe das cinco entradas. Sem gravações ou mensagens reais. Publicação web deve ser distinguida de teste visual/funcional na sessão real do Proprietário, ainda pendente. Não há novo APK/iOS instalado. Recuperação: reverter somente a entrega 0.2.2, sem apagar registros, trocar a versão Desktop ou restaurar cartões PDF.


## Celular 0.2.3 — menu inicial do Proprietário — 30/10/2026

Build `20261030-celular-proprietario-26`. Interface verde compacta em duas colunas, com TV FSJ primeiro, Minhas tarefas, Criar tarefa, Tarefas de terceiros, Responder dúvidas, Sugestões, Folgas e férias, Relatórios, Pessoas e perfis, Comunicação, Disparo emergencial, Disparo automático e Painel de manutenção. Grupos e Armazenagem continuam acessíveis. Casa retorna ao menu; numeração e setas seguem o paginador existente, sem partir botões. A entrada inicial autenticada mostra o menu quando seguro; preservar edição e entrada emergencial.

Minhas tarefas seleciona a pessoa vinculada à titularidade consultada pelo mecanismo existente; se ausente no cadastro, informa a falha e não escolhe outra pessoa. Tarefas de terceiros conserva o seletor original. Dúvidas e Sugestões abrem filtros do módulo operacional já existente. Relatórios recebe filtro por situação, inclusive Arquivada (valor interno Arquivado), sobre o relatório mensal existente; não foi implantado novo relatório por intervalo ou API. Manutenção utiliza o endereço VPN já configurado e depende da VM disponível. Disparo automático informa que ainda não está ativado nesta instalação; não agenda nem envia mensagens. Sua presença no menu não comprova automação Android instalada.

Permissões, autenticação e validações no servidor permanecem existentes. Atalhos adicionais exigem o estado de titularidade existente e revalidam esse estado no clique; revogação os oculta. Isto não constitui nova auditoria de autenticação. Nenhum endpoint, dado central, disparo, agendamento, sessão ou versão Desktop foi alterado. Fontes novos ficam exclusivamente na pasta privada Assistente FSJ - Celular; distribuição pública recebe apenas o adaptador minificado e referências de versão celular. O build geral e o adaptador Desktop permanecem intactos.

Validação local: contrato obrigatório de atualização nas bases privada e pública; sintaxe das cinco entradas; testes do fonte e do compilado de Android/iPhone, exclusão de computadores/tablets, titularidade e revogação, eventos originais, montagem tardia, seleção da pessoa titular, filtro Arquivada, casa e proteção de atualizações durante edição/TV. Somente respostas simuladas; nenhuma gravação ou mensagem real. Teste visual e funcional na sessão real do celular permanece pendente. Publicação deve ser confirmada por Pages e verificação do adaptador servido antes de anunciar disponibilidade.

Instalação web: endereço habitual e atualização automática segura, sem exigir APK ou recarga manual. Backup e recuperação: versão anterior preservada no histórico Git; reverter exclusivamente esta entrega de menu/bundle/referências, preservando Desktop, registros, rascunhos, autenticação e rotina das 7h. Não restaurar cartões PDF nem executar automações copiadas.



## Celular 0.2.4 — SUPERVISÃO no menu inicial — 31/10/2026

Build `20261031-celular-supervisao-27`. O menu inicial do executor recebe exatamente um atalho SUPERVISÃO, somente após resposta `ativo: true` do serviço central para o token do próprio quadro. O atalho abre supervisor.html com esse mesmo token e relaciona as tarefas das pessoas e grupos autorizados. O acesso equivalente antes aninhado no Informativo de tarefas foi movido para a primeira tela, sem duplicação. Perfis comuns, falha de consulta e respostas sem autorização positiva não exibem o botão. As permissões são consultadas novamente ao abrir/retomar; respostas antigas não substituem uma consulta mais recente e uma falha do acesso individual invalida consultas pendentes.

A consulta de tarefas continua protegida no servidor: supervisor e pessoa ativos, quadro válido do dia, prazo e escopos de pessoas/grupos. Nenhuma atribuição de supervisão, autenticação, tabela, política ou função foi modificada por esta entrega. O menu não concede novos poderes sobre tarefas. Desktop/tablets, serviços centrais, chamadas, registros, sessões e rotina das 7h permanecem nos fluxos existentes.

Validação: contrato obrigatório de atualização automática nas entradas privada e pública; testes de DOM do fonte e do minificado, Android/iPhone, exclusão de computadores/tablets, permissões positivas/negativas, falha negando acesso, perfil local sem efeito, token do quadro preservado e revogação ao retomar; regressões do Proprietário, rascunhos, calendário, expediente e atualização segura aprovadas. Conferência somente de leitura das definições operacionais e teste no banco confirmaram rejeição de vínculo/token inválido. Nenhuma tarefa, mensagem ou cadastro real foi alterado. Validação visual na sessão real do usuário permanece pendente.

Instalação web: atualização automática segura no endereço e nos links individuais habituais. Não há novo instalador nativo. Fontes novos somente na pasta privada Assistente FSJ - Celular; distribuição recebe bundle minificado sem mapa e referências de versão. Estado de publicação e commits constam de PUBLICACAO-CELULAR.json. Backup: versão anterior preservada no histórico Git; recuperação por reversão exclusiva desta entrega, sem restaurar cartões PDF nem apagar registros centrais.


## Supervisão, devoluções e relatório de ações — 31/10/2026
Build `20261031-supervisao-aceite-29`. Funcionalidades comuns às interfaces Celular e Desktop; apresentações e pastas independentes, mesmos serviços e dados. Fontes novos somente no repositório privado; publicação contém bundles minificados.
O menu principal é único por perfil. No Celular, SUPERVISÃO ocupa toda a largura em azul e só aparece após autorização positiva do servidor. A casa na supervisão volta ao início do destinatário; não existe atalho repetido Minhas tarefas nas telas internas. O painel do Proprietário mantém sua navegação existente.
SUPERVISÃO abre Tarefas Finalizadas — Pendentes de Aceitação. Lista somente entregas que exigem aceite e têm situação Entregue; permite consultar todas as supervisionadas. Recomendações do Gestor, em dourado, mostra a descrição original registrada pelo solicitante, sem edição pelo supervisor. Não se declara novo fluxo de anexos da tarefa por esse botão. Aceitar conclusão e Confirmar aceite ficam azuis. A devolução exige justificativa textual ou ditada e confirmação explícita; não grava ao ditar. Datas, senhas, seleções e campos de leitura mantêm controles próprios. O ditado depende de suporte/permissão do navegador; preserva digitação e não envia automaticamente.
A devolução autorizada preserva o retorno original e seus anexos, identifica a entrega rejeitada como sim_devolvido, libera os links respondidos e suspende a execução antes concluída para correção; mantém histórico de execução anterior. O motivo aparece na revisão/devolução do executor. O registrador ignora essa entrega invalidada na prevenção de resposta duplicada e exige nova entrega antes do novo aceite. Tarefa e escopo do supervisor são revalidados no servidor, inclusive quando grupo_id é nulo. As avaliações diárias consideram o dia correspondente.
O Proprietário autenticado e vinculado à titularidade recebe Avisos de devolução, com até 200 casos recentes identificados pelo registro DEV-id (não consome numeração de tarefa produtiva), supervisor, data/hora e motivo. Recomendações do Gestor abre a tarefa específica; Relatório de ações abre seu histórico. A consulta e cada operação protegida continuam sujeitas ao servidor; a revogação limpa as telas privadas. O aviso é uma lista dentro do aplicativo; não houve envio WhatsApp, e-mail ou alteração de agendamento.
Relatório de ações fica disponível em cada tarefa supervisionada, inclusive nas listagens do Proprietário. Consulta todas as páginas dos registros disponíveis no escopo: criação, histórico de execução, entregas inclusive invalidadas, avaliações, revisões e solicitações/orientações. Exibe data, hora com segundos (America/Recife), agente, ação e observação. Não presume o executor como autor de uma devolução automática nem inventa autor da criação: ausência aparece como Autoria não registrada. Alterações históricas sem trilha de auditoria não são reconstruídas. Tela paginada em dez registros; impressão inclui todos os registros retornados. Supervisores não consultam tarefas/pessoas fora de seu escopo; o Proprietário precisa de identidade autenticada, pessoa ativa e titularidade.
Validação: contratos obrigatórios de atualização, sintaxe, testes do fonte e bundles em DOM, Android/iPhone e exclusão da adaptação móvel em computadores/tablets; testes de aceite, justificativa, falha, revogação, duplo clique, voz, avisos por caso e relatório. Backend testado em tabelas temporárias isoladas, com rollback: nenhum registro operacional real, disparo ou sequência produtiva foi utilizado. Autorizações e relatórios testados com respostas simuladas. Conferência visual na sessão real do usuário permanece pendente. O estado da implantação é registrado separadamente em PUBLICACAO-SUPERVISAO.json.
Instalação: atualização web no endereço habitual, sem novo APK/iOS ou instalação na VM. Backup: histórico Git, fonte anterior do serviço e referência SQL anterior preservados. Recuperação deve preservar os registros sim_devolvido: não reaplicar o registrador antigo após uso, pois ele desconhece essa marca. Reversão preferencial de interface não apaga registros nem restaura cartões PDF. Chamadas, WhatsApp, rotina das 7h e banco compartilhado mantidos; nenhuma automação copiada foi ativada.


## Correção da apresentação e link único do perfil — 31/10/2026
Build `20261031-supervisor-perfil-30`. A entrega anterior manteve a estrutura antiga de supervisão com controles adicionados; isso não correspondia à apresentação aprovada no simulador. Esta correção substitui integralmente supervisor.html por tela própria, com fonte supervisor-interface.js e artefato supervisao/interface.min.js. Não carrega supervisor-view.js, os filtros antigos nem mobile-pages.js na tela nova.
A abertura de SUPERVISÃO mostra Tarefas Finalizadas — Pendentes de Aceitação, lista paginada com códigos das tarefas e avaliação em página separada. Recomendações do Gestor em dourado abre o texto original, paginado sem alterar as palavras; Aceitar conclusão e Confirmar aceite em azul; devolução em tela própria com texto, voz e confirmação. Relatório de ações e Dúvidas recebidas continuam disponíveis. Não há botão Minhas tarefas nem outro menu principal dentro da supervisão. Casa retorna ao único menu do perfil, com o mesmo token. Cabeçalho identifica o supervisor retornado pelo servidor; a inicial é um substituto identificado quando não há fotografia disponível.
Celular e Desktop/tablet usam adaptadores independentes de menu do perfil, com as mesmas funcionalidades e os mesmos serviços. O Desktop passa a receber desktop/perfil.min.js na entrada individual; ele não atua no painel administrativo nem em telefones. Os dois adaptadores são mutuamente exclusivos. O link de supervisão no menu inclui a versão, para evitar reaproveitar a apresentação anterior.
O disparo emergencial individual, preparado por envio-manual, passa a incluir só ACESSAR MEU PERFIL com inicio-usuario.html?v=build#token=destinatário. Foi retirado o link separado de supervisão. O destinatário e as regras atuais de autenticação, folga, expediente e confirmação são preservados. O link não promove usuário por parâmetro de perfil. O Proprietário continua responsável por preparar/enviar a nova mensagem; nenhum WhatsApp foi enviado nesta correção. Não se alteraram a rotina automática das 7h nem suas mensagens.
A tela de supervisão consulta sua versão ao abrir/retomar e adia atualização em edição, voz, confirmação ou relatório. A API continua revalidando o supervisor e o escopo em cada operação; não foram mudadas permissões, banco ou avaliações existentes. A correção do envio altera somente o endereço e o texto preparados.
Validações: fonte e bundles, paginação celular/desktop, substituição efetiva da estrutura antiga, casa/token, cores, orientações, voz, justificativa, devolução/aceite, falha sem falso sucesso, consultas negadas, menu único Android/iPhone/Desktop/tablet e mensagem com um único endereço. Contratos de atualização executados nas entradas privada e pública. Sem registros reais ou mensagens de teste; a abertura no WhatsApp dos aparelhos do usuário permanece para conferência real.
Fontes salvos nas pastas privadas respectivas; backend comum salvo em ambas como referência, sem executor duplicado. Publicação e serviço ativo registrados em PUBLICACAO-PERFIL-SUPERVISAO.json. Recuperação de interface pelo histórico Git, preservando os registros de devolução e a compatibilidade com sim_devolvido. Nenhuma instalação de VM ou APK integra esta entrega.


## Correção vigente — relatório exclusivo do Proprietário — 31/10/2026
Build `20261031-relatorio-proprietario-31` (supervisão 0.3.2). Substitui a disponibilidade anterior de Relatório de ações no perfil Supervisor. No Supervisor permanecem aceite da conclusão e devolução com justificativa; recomendações e consulta da entrega são preservadas. O relatório com ações, data/hora e agente pertence exclusivamente ao Proprietário autenticado e titular ativo. A ação tokenizada `history` passa a negar acesso (403); `history-owner` preserva validação de sessão, titularidade e pessoa ativa no servidor. Não basta ocultar o botão. O relatório do Proprietário continua disponível junto às tarefas supervisionadas e aos avisos de devolução.
Validação local: fonte e bundles em DOM celular/desktop; ausência do botão no Supervisor, aceite e devolução preservados; API simulada nega relatório por token e sem autenticação, permite titular autenticado; voz, conteúdo seguro e revogação; contrato obrigatório de atualização. Nenhum registro operacional ou mensagem real foi criado. Conferência visual na sessão real permanece pendente.
Instalação: publicação web e substituição do serviço comum; sem novo APK, VM ou rotina de disparo. Backup: histórico Git e versão anterior da função preservados. Recuperação: reverter apenas esta entrega e o serviço correspondente; preservar dados, sessões, rascunhos e marcas sim_devolvido. A reversão do controle de relatório reabre a permissão anterior e exige decisão do Proprietário. Estados de publicação e implantação devem ser conferidos separadamente.


## Visitante exclusivo do simulador e hierarquia de perfis — 31/10/2026
Build `20261031-visitante-simulador-32`. A decisão substitui o acesso demonstrativo anterior do Visitante ao sistema em operação. Visitante abre exclusivamente `visitante.html`: nomes, pessoas, grupos e tarefas fictícios, identificados por SIM. A supervisão usa o mesmo componente de avaliação do Supervisor: lista paginada, recomendações douradas, entrega, aceite azul, devolução com justificativa por texto/voz e dúvidas/respostas. Relatório permanece exclusivo do Proprietário, sem botão no simulador ou no Supervisor.
Menu do visitante inclui demonstrações locais de tarefas pessoais (iniciar, suspender, retomar, SIM/NÃO e justificativa), informativo, marcação/consulta de datas, sugestões e TV. A TV reproduz uma demonstração visual de cinco segundos, retornando ao institucional fictício; não usa a TV ou vídeos reais. Toda ação vive somente na memória da página: reinício confirmado ou fechamento/reabertura apaga os exemplos. Nenhuma numeração produtiva é consumida. Voz usa o suporte do navegador, com texto adjacente e confirmação antes de registrar; indisponibilidade não impede digitação.
Links antigos de quadro/tarefa/supervisão reconhecem o destinatário Visitante no servidor e retornam somente entrada para o simulador ou HTTP 403, sem consultar/devolver tarefas, respostas ou avaliações reais. Calendário e sugestões negam leitura/escrita operacional ao Visitante. RPC de vídeos/chamadas exclui Visitante ativo mesmo com permissão histórica de vídeos. O HTML do simulador permite conexão apenas à própria origem para verificar a versão; não se conecta a Supabase, WhatsApp, TV ou VM. API não aceita parâmetro local de perfil para elevar privilégios.
Definição/alteração de perfis é reservada ao Proprietário e ao Gestor autorizado. Nenhum perfil atribui nível superior ao seu; Gestor não pode atribuir/assumir Proprietário nem alterar o cadastro titular. A titularidade central, e não o texto do campo tipo, define o Proprietário. Trigger valida identidade Auth e vínculo central; delegação de Gestor exige metadados administrativos e pessoa Gestor ativa, jamais user_metadata, URL ou estado local. Não foram criados logins, promovidos usuários nem ampliadas permissões de leitura/escrita do Gestor por esta entrega; o acesso continua sujeito às políticas existentes.
Atualização web ao abrir/retomar; simulador adia recarga enquanto há edição, ditado, seleção de data, TV, avaliação ou alterações nos exemplos. Recomeçar limpa o cenário. Validação: DOM fonte/bundles em celular e desktop, operações simuladas, reinício, ausência de relatório, zero chamadas operacionais; APIs testadas com visitante fictício e chamadas de leitura/escrita rejeitadas; contrato de atualização e regressão do Supervisor/Proprietário. Teste na sessão/aparelho real do usuário permanece pendente. Publicação web e serviço ativo são registrados separadamente.
Backup/recuperação: fontes privados e versões anteriores dos serviços no histórico Git; nenhum serviço de disparo duplicado ou rotina das 7h alterada. Recuperação preferencial da interface preserva bloqueios do Visitante e hierarquia no servidor, dados, sessões e devoluções; não restaurar cartões PDF. Sem instalação na VM/APK e sem envio real nesta entrega.


## Cadastro de supervisor operacional — 31/10/2026
Build `20261031-supervisor-cadastro-33`. O seletor Tipo do cadastro passa a reconhecer Supervisor, preservando esse valor ao abrir/editar uma ficha já classificada. A indicação antiga de pessoa específica como Visitante na mensagem de entrada foi removida. Supervisor abre seu próprio link e o botão SUPERVISÃO; Visitante continua exclusivo do simulador. O tipo Supervisor por si só não concede escopo: cadastro ativo, vínculo de supervisão ativo e pessoas/grupos autorizados continuam validados no servidor. Mudança de Visitante para supervisão real exige determinação do Proprietário/Gestor autorizado; não há promoção em lote. Mantida a hierarquia que impede atribuir perfil superior e protege a titularidade.
Validação: persistência do valor Supervisor no seletor, sintaxe e contrato de atualização automática. Conferência operacional de leitura confirmou cadastro/supervisão ativos e escopo existente, sem alterar tarefas, avaliações, anexos, mensagens ou agendamentos. Instalação web por atualização segura; sem novo APK ou VM. Backup no histórico Git; recuperação da apresentação não deve reclassificar supervisores operacionais como visitantes nem remover os bloqueios do simulador.


## Proprietário no Celular — 31/10/2026

Build `20261031-proprietario-celular-34`; módulo `FSJ-CELULAR-PROPRIETARIO 1.0.0`. O modelo interativo preservado em `desenvolvimento/simulador-proprietario-20261031.html` orienta a apresentação: TV FSJ primeiro, botões dois a dois, Supervisão azul em largura total, casa e rodapé padronizados. A versão operacional reutiliza os serviços e formulários reais, sem nomes, gravações ou confirmações fictícias.

O módulo só monta em telefone Android/iPhone com titularidade já confirmada pela consulta autenticada existente. Não usa `fsj_perfil` nem número recebido por URL como autorização. A API/RLS continua revalidando operações. Falha ou revogação da titularidade recolhe a interface; Desktop/tablets e links individuais de outros destinatários não carregam este módulo. Não constitui auditoria integral da autenticação legada.

Fluxo: Minhas tarefas mostra primeiro apenas números das tarefas próprias e dos grupos do titular. O número abre descrição, situação, responsáveis, edição, exclusão, tempo e registros. Iniciar/retomar/concluir abre o formulário real existente de execução do responsável titular, incluindo SIM/NÃO, justificativas e anexos; não executa automaticamente. Tarefas de terceiros abre Tarefa individual ou Tarefa de grupo, sem misturar as listas. Supervisão mantém consulta das tarefas marcadas; o relatório de ações continua exclusivo do Proprietário. Formulários de cadastro, relatórios, calendário, comunicação e manutenção preservam controles e eventos originais com apresentação móvel compacta e paginação existente. A quantidade operacional de páginas é calculada pelo conteúdo, não fixada artificialmente em 24.

Limites preservados: Disparo automático informa a indisponibilidade já existente quando não ativado; TV e manutenção dependem do servidor/rede da fazenda; APK/iOS nativos não são criados por esta interface. Não há novo endpoint, migração de banco, envio de WhatsApp, alteração de agendamento, instalação de VM ou compilação de aplicativo.

Validação: sintaxe fonte/bundle, contrato obrigatório de atualização nas duas entradas, testes DOM de proprietário/negação/revogação, tarefas próprias/coletivas, divisão individual/grupo e reaproveitamento do executor; Desktop, tablet Android e iPad não montam o adaptador. Inspeção de navegador em fixture local, sem dados reais. Suíte legada ampliada: 13/18 aprovados e 5 falhas reproduzidas sem alterações no commit base `eb3946f`; incluindo fixtures antigas de supervisor/paginação, URLSearchParams ausente em mocks e visitante. Não corrigidos nem enfraquecidos testes fora deste módulo. Conferência no aparelho e sessão reais permanece pendente.

Publicação: bundle operacional `celular/proprietario.min.js` e referência de versão no index; fonte original apenas na pasta privada Celular. Atualização ao abrir/retomar segue mecanismo existente e adia durante edição/chamada. Recuperação: reverter apenas o commit desta interface (index/bundle/documentação), preservando registros, histórico Git e correções anteriores; não restaurar cartões PDF. O simulador continua separado da operação.


## Proprietário Celular 1.0.1 — operação com o layout aprovado — 31/10/2026

Build `20261031-proprietario-operacional-35`. Mantida a integração operacional 1.0.0 com os mesmos registros, autenticação, formulários e serviços centrais. O menu inicial usa o nome Registrar demanda. O botão real Adicionar, Falar e Cancelar edição ficam na barra inferior da tela Registrar demanda, disponíveis desde a primeira página e durante a paginação. Os controles originais são movidos, sem cópias: preservam eventos, rascunhos, estado de gravação e validação no servidor. Ao perder a titularidade, voltam à posição original. Grupos e Armazenagem permanecem acessíveis pelo menu do Proprietário.

A apresentação continua exclusiva do telefone do Proprietário autenticado: TV FSJ em largura total, botões dois a dois, listas de números, tarefas próprias e de grupo, terceiros individuais/grupos, casa e navegação. Nenhum registro operacional foi substituído pelos dados fictícios do simulador; nenhuma alteração no banco, nos endpoints, nos demais perfis, no layout Desktop, nos disparos, nos horários ou na VM.

Validação local: fonte e bundle minificado, controle original Adicionar preservado com evento e estado ocupado, rascunho intacto, revogação restaurando controles, tarefas próprias/grupos, terceiros individuais/grupos, exclusão de Desktop/tablets, contrato obrigatório de atualização automática nas duas entradas e precedência do destinatário (3 casos). Sem gravação de tarefa real ou envio de mensagem. Conferência na sessão e aparelho reais permanece pendente. Publicação confirmada separadamente após GitHub Pages; não confundir commit com instalação no aparelho.

Instalação web pelo endereço habitual, atualização automática ao abrir/retomar quando seguro. Identificação: FSJ-CELULAR-PROPRIETARIO 1.0.1. Backup e recuperação: histórico Git preserva a versão anterior; reverter somente adaptador, metadados e referências desta entrega, mantendo dados e sessões. Não restaurar cartões PDF nem ativar automações copiadas.


## Proprietário Celular 1.0.2 — entrada direta e retorno ao modelo aprovado — 31/10/2026

Build `20261031-proprietario-entrada-direta-36`. O adaptador do telefone é carregado no head para ocultar o cartão de instalação/ícone e a navegação antiga antes da primeira pintura. O painel fica aguardando a consulta de titularidade existente; depois de validada, a entrada comum mostra diretamente o menu verde aprovado. A autenticação continua obrigatória; não foi criada autorização por URL nem alterado o serviço de identidade. Falhas e ausência de sessão continuam no acesso existente. Entrada emergencial conserva seu destino específico.

Casa limpa o histórico de telas antigas e reinicia a paginação no novo menu. O voltar dos formulários abertos pelo novo painel retorna à tarefa de origem ou ao menu; o voltar das listas/detalhes usa a navegação do novo painel. Controles originais, rascunhos e eventos permanecem montados. Elementos antigos fora do paginador também ficam ocultos no dashboard do Proprietário. Desktop/tablets e demais perfis mantêm sua apresentação e autorização. Nenhuma gravação de tarefa, envio de mensagem, alteração de banco, horário, serviço, VM ou APK.

Validação local aprovada: fonte e bundle em DOM simulado, CSS instalado antes do DOM, ocultação do cartão inicial, espera da titularidade, entrada direta, limpeza do histórico, voltar de Editar à tarefa, voltar ao menu, casa, tarefas pessoais e de grupo, revogação, controles Adicionar/rascunho preservados e exclusão de Desktop/tablets. Contrato obrigatório de atualização executado nas duas entradas e testes de precedência do destinatário aprovados. Publicação web deve ser confirmada pelo Pages; instalação e conferência na sessão/aparelho reais não são comprovadas por esses testes.

Instalação web: endereço habitual, atualização automática ao abrir/retomar quando seguro, sem comandos ou novo instalador. Backup: versão anterior preservada no histórico Git. Recuperação: reverter exclusivamente a entrega 1.0.2 (adaptador, referência e metadados), sem apagar registros/sessões nem restaurar cartões PDF.

Verificação adicional das suítes legadas `mobile-pages.cjs` e `owner-mobile-access.cjs`: 6 aprovações e 4 falhas reproduzidas também no commit base, sem mudanças (fixture de CSP/paginação e URLSearchParams ausente no mock). Os testes específicos desta correção e o contrato obrigatório passaram; não foram enfraquecidos testes antigos.


## Proprietário Celular 1.0.3 — ocultação do acesso durante restauração — 31/10/2026

Build `20261031-proprietario-sem-tela-acesso-37`. Corrige a passagem rápida pelo cartão «Acesso do Proprietário»: o adaptador instalado no head agora oculta também loginBox enquanto restaura dados e verifica titularidade. O carregador sinaliza início e término em finally; na ausência de sessão, erro de restauração ou erro de dados, libera o acesso e Tentar novamente. Eventos são registrados antes do DOMContentLoaded para não deixar sem acesso quem não tem sessão. Sucesso aguarda a titularidade antes de mostrar o menu verde. A autenticação e as autorizações existentes permanecem obrigatórias.

Conferência de navegação em fixture: Casa limpa o histórico; Voltar de Editar retorna ao detalhe, depois à lista; formulários abertos pelo menu retornam ao menu aprovado. Tarefas próprias/grupos, terceiros individuais/grupos e execução real reaproveitada mantêm os eventos anteriores. O desaparecimento do cartão inicial não significa que todos os formulários legados foram reconstruídos: os formulários funcionais existentes continuam adaptados ao celular. Não foi comprovada a ausência de qualquer outra tela antiga em todos os fluxos reais.

Validação local aprovada: fonte e bundle em DOM simulado; ocultação antes da autorização; liberação em falha inclusive antes do DOMContentLoaded; repetição do carregamento; titularidade/revogação; Casa/Voltar; rascunho e Adicionar preservados; exclusão de Desktop/tablets; contrato de atualização automática e três testes de precedência do destinatário. O finally do carregador foi exercitado para sessão ausente, erro de restauração e erro de dados. Sem tarefas gravadas, mensagens enviadas, banco alterado, serviços/horários modificados, VM ou APK instalado. Conferência na sessão e celular reais pendente.

Instalação web pelo endereço habitual, atualização automática ao abrir/retomar quando seguro. Backup: histórico Git e fontes privados. Recuperação: reverter somente os arquivos desta entrega, preservando dados, sessão e decisões anteriores; não restaurar cartões PDF. Publicação web deve ser confirmada separadamente pelo Pages.


## Proprietário Celular 1.0.4 — páginas internas — 31/10/2026

Build `20261031-proprietario-telas-internas-39`. Correção das telas subsequentes aos botões verdes: o adaptador agora aplica a apresentação comum a todos os módulos internos do Proprietário, incluindo formulários e diálogos de sugestões, detalhes, calendário e manutenção montados dinamicamente. Cabeçalho, títulos curtos, controles verdes, pares de ações, campos com voz ao lado e rodapé seguem a interface do celular. Orientações extensas passam a uma seção recolhida, preservando seu texto. A paginação existente continua responsável pelo espaço disponível. Os controles originais permanecem nos respectivos módulos com IDs, eventos, valores, arquivos e estados ocupados preservados. Casa e Voltar mantêm o comportamento aprovado. Desktop/tablet não recebe esta apresentação.

Disparo emergencial: destinatário primeiro, aviso ESTA MENSAGEM CANCELA AS ANTERIORES, campo de mensagem e Preparar envio. A prévia é somente leitura e mostra a mensagem oficial retornada pela preparação existente, com o link individual; não oferece edição que o serviço não receberia. Preservados alerta de folga, bloqueios cadastrais, confirmação manual, reutilização da conversa e permissões. A abertura da tela não prepara nem envia mensagens.

Validação local: Android/iPhone, todos os módulos presentes no index, módulos e campos tardios, ordem destinatário/mensagem/envio, prévia oficial, conservação do evento do botão real, valores de rascunho, revogação e nova autenticação, exclusão de Desktop e usuário sem titularidade; com e sem o paginador. Contrato obrigatório de atualização automática e sintaxe executados antes da publicação. Sem envio real, gravação de registros, alteração de banco, agendamento, rotina das 7h, VM ou APK. A equivalência visual completa em cada fluxo e a operação na sessão do telefone real permanecem pendentes de conferência; testes DOM não comprovam essas etapas.

Instalação web: endereço habitual, atualização automática ao abrir/retomar quando seguro. Backup: histórico Git preservado. Recuperação: reverter somente fonte/bundle, referências e metadados desta entrega, sem apagar registros ou sessões e sem restaurar cartões PDF. Código fonte novo preservado exclusivamente na pasta privada Celular. Publicação no GitHub e implantação Pages devem ser confirmadas separadamente.


## 31/10/2026 — Dúvidas dentro de cada tarefa (Proprietário Celular 1.0.5)

Fluxo vigente: Minhas tarefas → selecionar tarefa → Responder dúvidas; Tarefas de terceiros → Individual ou Grupo → selecionar tarefa → Responder dúvidas. O atalho geral sai do menu principal do Proprietário Celular. Sugestões preserva seu acesso próprio. O diálogo identifica o número da tarefa, filtra dúvidas pelo tarefa_origem_id, mantém consulta e resposta existentes e informa quando não há dúvidas disponíveis. Consultas atrasadas não podem substituir a seleção atual. A listagem central existente retorna até 200 registros; a consulta não garante carregar dúvidas mais antigas fora desse limite.

Não amplia permissões: usa a sessão administrativa e a autorização existentes no servidor; executores e supervisores mantêm os acessos atuais. Dados, endpoints, rotinas de envio e Desktop permanecem preservados. Validação local: contrato de atualização, isolamento de dúvidas/respostas, retorno ao acesso de sugestões, Android/iPhone versus Desktop/tablet e execução existente. Nenhuma resposta real ou envio WhatsApp foi realizado. O teste preexistente owner-internal-forms encontrou erro de encerramento do jsdom; não comprova validação visual integral.

Build: 20261031-duvidas-por-tarefa-40. Publicação: artefatos minificados no GitHub Pages após commit privado; confirmar conclusão do deploy antes de anunciar disponibilidade. Instalação na VM e validação no telefone real não foram realizadas. Recuperação: reverter conjuntamente esta alteração e os artefatos do mesmo build no Git, preservando sessões, registros, rascunhos e histórico; nenhuma migração de banco ou reinstalação é necessária.


## 31/10/2026 — Informativo integrado às tarefas (Proprietário Celular 1.0.6)

Build `20261031-informativo-integrado-41`. O menu principal deixa de oferecer Informativo de tarefas separado. Minhas tarefas e as listas Individual/Grupo de Tarefas de terceiros mostram a situação atual ao lado de cada número selecionável, usando o mesmo conjunto de tarefas da respectiva lista. Selecionar o número mantém descrição, responsáveis, registros, execução e Responder dúvidas por tarefa existentes. Não há lista global alternativa de informativo.

Permissões, dados, serviços, Desktop, demais perfis, rotina das 7h e WhatsApp preservados. Validação local do fonte e bundle em DOM: situação vinculada ao número, isolamento das tarefas pessoais, terceiros individuais/grupos, entrada/retorno, dúvidas, execução, revogação e exclusão Desktop/tablet; contrato de atualização automática aprovado. Nenhuma gravação ou mensagem real. Publicação Pages deve ser confirmada separadamente; conferência na sessão/aparelho real pendente. Instalação web recebe atualização ao abrir/retomar quando seguro, preservando sessão e rascunhos; sem APK ou instalação na VM. Backup pelo histórico Git privado/público. Recuperação: reverter conjuntamente o bundle, referência de versão e metadados desta entrega, preservando registros e correções anteriores.


## 31/10/2026 — Responder dúvidas: layout e navegação Celular 1.0.7

Build `20261031-duvidas-layout-42`. No telefone, o diálogo de dúvidas do Proprietário usa cabeçalho com Casa, conteúdo flexível e um único rodapé separado: seta esquerda, contador 01 / NN, seta direita. Esquerda retorna à dúvida anterior e, na primeira, fecha para a tarefa de origem; direita é desativada no fim e na ausência de dúvidas. Casa fecha e volta ao menu principal. Campos e microfone ficam lado a lado; controles ocultos respeitam hidden. O adaptador geral de formulários não reorganiza este diálogo, evitando títulos/avisos deslocados e setas deformadas. Rascunhos de respostas são mantidos em memória durante a sessão ao alternar as dúvidas; não constituem salvamento no servidor.

Escopo: apresentação do celular, sem alterar permissões, endpoints, dados, Desktop/tablet, execução de tarefas, disparos, rotina das 7h ou serviços. Validação: fonte e bundle em DOM simulado Android/iPhone, exclusão Desktop/tablet, seleção, setas, contador, vazio, retorno e Casa; sintaxe e contrato obrigatório de atualização automática aprovados. Teste DOM não comprova aparência final no telefone real, que permanece pendente. Nenhuma resposta ou mensagem real enviada. Publicação e implantação Pages devem ser confirmadas separadamente. Atualização web ao abrir/retomar quando seguro; sem instalação VM/APK. Backup: histórico Git privado e artefatos versionados. Recuperação: reverter conjuntamente os fontes, bundles, referência de build e metadados deste ajuste; preservar registros, sessões e funcionalidades anteriores.


## 31/10/2026 — Sugestões e Comunicação dentro das tarefas

Build 20261031-tarefas-comunicacao-43, FSJ-CELULAR-PROPRIETARIO 1.0.8. Os acessos Sugestões e Comunicação deixam o menu principal do Proprietário e passam às listas de Minhas tarefas e Tarefas de terceiros (seleção individual/grupo e respectivas listas). Os controles existentes e suas permissões são reutilizados; voltar restaura a seleção, página e lista de origem. Os módulos continuam com sua abrangência existente: esta alteração não cria filtro por tarefa nem altera os registros, APIs ou permissões. Responder dúvidas permanece na tarefa selecionada. Desktop/tablets e outros perfis não alterados.

Validação local: testes DOM no fonte e bundle (novos acessos, retorno às listas, revogação de privilégio, execução e exclusão de Desktop/tablets), sintaxe e contrato de atualização automática aprovados. Conferência visual e de sessão no aparelho real pendente. Sem envio de mensagens ou alteração do banco, VM, APK ou rotina de disparos. Publicação web deve ser confirmada separadamente. Recuperação: reverter o commit desta entrega, preservando registros, sessões e histórico; não restaurar cartões PDF.


## 01/11/2026 — Informações reunidas na tarefa · Proprietário 1.0.9

Build `20261101-tarefa-informacoes-44`. Ao abrir o número da tarefa em Minhas tarefas ou Tarefas de terceiros, o Proprietário consulta todas as seções devolvidas pelo serviço existente: situação, execução, linha do tempo, respostas, justificativas, anexos, pedidos e revisões. As dúvidas e suas respostas são filtradas pelo identificador da tarefa e aparecem na própria página. O botão Responder esta dúvida abre o formulário já existente na dúvida selecionada; após envio confirmado pelo serviço, a página atualiza os registros. Não existe botão Informativo de tarefas, nem atalho externo Responder dúvidas no menu aprovado do proprietário. Preservar os módulos de Sugestões e Comunicação nas listas de tarefas.

O simulador privado `desenvolvimento/simulador-proprietario-20261031.html` foi atualizado na mesma entrega para refletir esse fluxo, com dados fictícios e sem acesso à operação. Toda melhoria futura deverá atualizar e conferir o simulador correspondente antes da confirmação de conclusão; identificação comum da versão não significa conexão com registros reais.

Validações: contrato de atualização automática; testes DOM do proprietário sobre fonte e bundle (titularidade, revogação, navegação, dados e seções completas, execução existente e exclusão de Desktop/tablets); dúvidas e respostas isoladas por tarefa, escolha da dúvida, resposta já registrada e consulta atrasada; teste do simulador sem mistura de respostas. Sem envio de mensagem, gravação de tarefa real, mudança de banco, permissões, VM, APK ou rotina das 7h. Publicação Pages e conferência dos arquivos servidos são registradas separadamente no comprovante de publicação. Teste no aparelho real do usuário pendente.

Instalação web: atualização habitual ao abrir/retomar com as proteções existentes de edição e sessão. Recuperação: restaurar os artefatos operacionais do commit anterior validado e a versão correspondente da pasta privada; não restaurar banco, sessão nem agendamentos por esta mudança de interface. Fontes originais permanecem privados; somente bundles operacionais e metadados são enviados à publicação pública.


## 01/11/2026 — Minhas tarefas e consulta de terceiros · Proprietário 1.1.0 / Celular 0.4.0

Build `20261101-executor-consulta-46`. Minhas tarefas separa Atividades de execução (tarefas atribuídas ao titular, individuais ou dos grupos de que participa) de Atividades de supervisão (tarefas em aberto no âmbito autorizado; para o Proprietário, gestão integral). Não usar o perfil salvo para assumir a identidade de outro executor.

Tarefas de terceiros abre o campo Usuário executor, sem pessoa presumida. A seleção apresenta somente suas tarefas em aberto, incluindo execução, pendência/aguardando gestor e suspensão; concluídas/arquivadas ficam fora desta consulta. O Proprietário consulta executores ativos da gestão; supervisores recebem somente pessoas e tarefas autorizadas pelo serviço de supervisão. Sem essa característica, o menu individual não oferece consulta de terceiros. Visitantes continuam exclusivamente no simulador.

Ao abrir uma tarefa de terceiros, a apresentação usa o template real de `responder.html`, com os registros atuais do executor selecionado, dúvidas/respostas e os últimos 100 eventos disponíveis. Todos os controles operacionais ficam desativados; a moldura isolada não recebe scripts, sessão ou tokens. Esta é uma consulta dos registros ao abrir a tela, sem operar pela pessoa consultada. A navegação volta à mesma seleção. Aceites e demais ações de supervisão permanecem no fluxo de supervisão, separado da consulta.

A nova função independente `executor-consulta` aceita exclusivamente leitura. Valida a sessão titular no servidor ou o token individual vigente e o escopo atual da RPC de supervisão; confere o par pessoa/tarefa, vínculo, atividade do executor e situação da tarefa. Token individual inválido não usa sessão administrativa como alternativa. Não concede perfis, não altera SQL/RLS, não emite links executáveis e não aceita início, suspensão, conclusão ou alterações. A verificação JWT da plataforma é desativada somente nessa função porque ela valida os dois contratos de identidade no próprio código; nenhum endpoint existente é substituído.

O simulador privado `desenvolvimento/simulador-proprietario-20261031.html` reflete a seleção, a separação de atividades e a mesma apresentação do executor, com registros fictícios. Toda mudança de fluxo exige atualização e teste do simulador correspondente na mesma entrega.

Validações: contrato de atualização automática; Android/iPhone e preservação de Desktop/tablets; fontes e bundles; classificação de tarefas próprias/supervisão; seleção e vínculo do executor; concluídas/arquivadas ausentes; formulário de consulta sem scripts, tokens ou controles ativos; escopos válidos/negados, visitante, expiração, titularidade e ausência de operações de escrita; navegação e simulador. Não foram enviados avisos, mensagens nem respostas reais. Publicação Pages, implantação da função e consulta servida são registradas no comprovante de publicação; teste no telefone real continua pendente até conferência do usuário.

Instalação web: atualização automática ao abrir/retomar, preservando sessão e edições. VM, APK e rotina das 7h permanecem fora desta alteração. Recuperação: reverter somente os bundles, páginas e manifestos desta entrega para a versão validada anterior; a nova consulta pode ser desativada independentemente, sem substituir `supervisao` nem restaurar dados. Fontes novos permanecem exclusivamente na pasta privada Celular.


## 01/11/2026 — Detalhes pelo link e telas sem rolagem · Celular 0.4.1 / Proprietário 1.1.1

Build `20261101-navegacao-sem-rolagem-47`. O número/link da tarefa é o ponto de entrada em seus detalhes. As setas paginam exclusivamente o conteúdo da função/tarefa já aberta ou a própria lista; não percorrem funções diferentes, não escolhem outra tarefa e não abrem detalhes sem seleção. Na primeira página, Voltar retorna à origem; Casa permanece no menu principal.

Preservar uma tela completa quando o conteúdo couber. Se exceder a altura disponível, distribuir em páginas horizontais com contador e setas, mantendo campos, rótulos e botões inteiros. Nos exemplos verificados, a lista coube em uma tela e detalhes/consulta em duas. Textos e históricos maiores continuam nas páginas necessárias, sem truncar registros nem voltar à rolagem vertical. A altura é recalculada ao redimensionar, ao mudar o espaço útil e quando chegam registros consultados de forma assíncrona.

A paginação move os mesmos nós do formulário e usa fragmentação CSS: não clona controles, não limpa valores, arquivos selecionados ou eventos e não refaz consultas/envios ao mudar apenas de página. Rótulos ficam junto dos campos e grupos de botões não são cortados. Uma tela sem continuação mantém Próximo desativado.

A consulta passiva de terceiros passa a ser apresentada no painel paginado, substituindo a moldura com rolagem interna da entrega anterior. Os dados continuam vindos da mesma consulta protegida por pessoa/tarefa, com todos os controles de alteração desativados, sem scripts ou ações do executor importados para o painel. Nenhuma mudança de identidade, permissões, função no servidor, banco, VM, APK, rotina das 7h ou envio de mensagens nesta entrega.

O simulador privado `desenvolvimento/simulador-proprietario-20261031.html` usa o mesmo paginador desta entrega; foi removida a antiga sequência global 01/24 que permitia chegar a outras funções pelas setas. Novas melhorias devem continuar refletidas nele na mesma entrega.

Validações: contrato de atualização, fontes e bundles, navegação do proprietário e do usuário autorizado, supervisão, rascunhos/arquivos/eventos e isolamento do simulador. Conferência em navegador na moldura de telefone de 660 px: conteúdo útil com clientHeight=scrollHeight=461 px, scrollTop=0; lista 1/1; detalhes e consulta 1/2–2/2, sem excesso vertical e sem troca de tarefa pelas setas. A conferência no telefone real, com suas fontes e teclado, continua pendente; a prévia não equivale a esse teste.

Instalação web pela atualização automática existente. Publicação Pages e igualdade dos arquivos servidos ficam no comprovante de publicação. Recuperação: retornar às páginas, bundles e manifestos do commit operacional anterior validado (`b99839fab5d3088e0aa0521cff11106876b3b1d7`), preservando registros e sessão. O novo paginador deixa de ser carregado por essas páginas anteriores; não restaurar banco ou automações por uma mudança de apresentação.

## Correção de seleção de terceiros — 02/11/2026

Solicitado: seleção independente de executor individual e grupo para Proprietário, Gestor e Supervisor na tela Tarefas de Terceiros. O filtro de grupo deve consultar tarefas coletivas pelo grupo, sem exigir executor individual. Consulta respeita permissões e não autoriza execução por Supervisor.

Publicado parcialmente: simulador Celular/Proprietario/FSJ-Simulador-Celular-Proprietario-v1.1.0.html, commit 55d3f7b7db3104dcafe29e2891b143fafa7cd3d7. Não equivale à implantação operacional em index.html ou à validação em aparelho. Não houve alteração dos dados, serviços, APK, backup ou mecanismos de recuperação.


## 10/11/2026 — Tarefas em Execução, Proprietário

Solicitado e publicado no arquivo principal `index.html`, commit `ce440395f044eea67fda42d73c933f8dd0fa356b`: filtros Executor Individual e Grupo Executor; botões Editar e Arquivar por tarefa ativa; edição por formulário existente; arquivamento lógico pela RPC `fsj_arquivar_tarefa_proprietario` com bloqueio de execução em andamento; exibição da última edição e seu autor por consulta protegida `fsj_consultar_auditoria_proprietario`. O banco possui a tabela `fsj_tarefas_edicoes` e gatilho de auditoria em `tarefas`. O arquivamento mantém o código e histórico. A URL principal é `https://urbanopos.github.io/Assistente.FSJ/`. Backup anterior: branch `backup/antes-filtros-exclusao-proprietario-20261110`. Publicação no GitHub não comprova propagação no Pages nem teste em sessão real; validar antes de arquivar tarefas reais. A consulta do histórico completo das alterações e o rastreamento de mudanças na tabela de responsáveis ainda requerem aperfeiçoamento.


## Desktop lateral experimental — 10/11/2026
Criado `desktop-lateral/index.html` (commit `7cfd42fb5bfb5ab04e96c648a22a229bfee32ef1`) como protótipo visual de navegação paralela. O Menu Principal horizontal de produção não foi modificado. O protótipo não consulta dados reais, não autentica usuários, não altera perfis e não realiza gravações no Supabase ou na FSJ.VM. As áreas de conteúdo são representações sem operações; não confundir com consulta funcional. Teste de navegação pelo usuário pendente; integração somente de leitura e verificação de permissões ainda pendentes. Para reversão, remover a pasta experimental sem alterar o index oficial.


## Teste reversível — moldura inferior da Ficha de Pessoas Desktop (10/11/2026)
Backup: branch `backup/antes-ficha-pessoas-desktop-20261110`. Alteração de CSS apenas em `index.html` da branch main, commit `69539e7fddc36dfea592d778209fe76905bcdfe6`. Organiza a seção `#personSettings` em grade Desktop com Supervisão, Jornada, Férias e Calendário à direita, mantendo os IDs, handlers e controles originais, e a paleta azul-clara. Não altera layout de celular (media query mínima de 900px), banco de dados, FSJ.VM ou os campos superiores. Testar visualmente no GitHub Pages e testar as ações existentes sem alterar registros reais desnecessariamente. Em caso de regressão, restaurar o CSS anterior a partir do backup, sem reverter outras mudanças independentes.


### Compactação visual da ficha Desktop (10/11/2026)
Commit `2345dd7707327c04f3308eed8f4e2966761d48c3`: CSS em `index.html`, restrito a telas >=1050px e `#fichaPessoa.fsj-ficha-editando`. Alinha Nome completo, Nome de identificação, WhatsApp, E-mail e Tipo em uma linha; reduz espaços verticais do bloco cadastral e moldura inferior. Não altera funções, IDs, banco, calendário ou versão Celular. Backup base: `backup/antes-ficha-pessoas-desktop-20261110`. Verificação visual no GitHub Pages ainda necessária.


### Correção calendário na Ficha Pessoas (10/11/2026)
Commit `f9a72f9e59059e69dc1df0215ad3bd8dbd842bfc`: botão da moldura de calendário alterna entre abrir/fechar, sem chamar a função que transfere o calendário para a aba Folgas e Férias. A grade Desktop força calendário na coluna direita, preservando campos e gravações. A aba Folgas e Férias mantém sua função `fsjAbrirCalendarioFolgas()` inalterada. Validar manualmente no GitHub Pages, especialmente navegação de meses e persistência das marcações. Backup original: `backup/antes-ficha-pessoas-desktop-20261110`.


## Correção do calendário periódico no celular — 12/11/2026

Commit `a420938a7b7aee62dc081b6a13ede7bf1603be92` (GitHub, publicação web sujeita à propagação do Pages). No `responder.html`, o bloqueio visual por estado `readonly/checking` foi retirado somente dos botões de dias do calendário. Permanecem bloqueados dias futuros, indisponíveis, concluídos, visitantes e datas anteriores à tolerância sem autorização do Proprietário. O servidor `resposta-tarefa` continua sendo a autoridade para validar o token, a data e a autorização, recusando duplicidade. A seta de próximo mês agora consulta o mês solicitado antes de exibir as marcações. Nenhuma mudança no Desktop ou na função Supabase foi feita. Teste operacional ainda pendente no link do executor/supervisor; confirmar hoje, ontem, atraso, duplicidade e mês seguinte. O commit anterior permite recuperação via histórico do GitHub.


### TV FSJ — Desktop Proprietário (14/11/2026)

- Solicitação aprovada: manter o cabeçalho Fazenda São José; colocar o quadro de vídeo logo abaixo; apresentar o comando único **Assistir vídeo da biblioteca** em seguida; deslocar os quatro botões já existentes para baixo, sem mudar suas ações.
- Escopo: apenas apresentação Desktop do Proprietário. Não modificar layout celular, autenticação SSO, biblioteca, permissões, TV do Executor ou serviço da VM.
- Publicação: commit `74b4d881ca92a8b844a8bcfe63f89abf86eb54bc`, arquivo `tv-fsj-portal.js`.
- Backup prévio: branch `backup/desktop-tv-antes-layout-20261114` (base `e734f6b43036c729ccca16975489586335f74e4a`).
- Validação pendente: abrir TV FSJ no Desktop do Proprietário, verificar ordem dos elementos, assistir vídeo cadastrado e conferir os quatro comandos; comparar com o celular, que deve permanecer inalterado.
- Recuperação: comparar com o backup e reverter exclusivamente a mudança de layout caso haja regressão; preservar alterações posteriores não relacionadas.

## 15/11/2026 — Categorias em Tarefas em Execução no Desktop do Proprietário

Build `20261115-execucao-categorias-desktop-01`. Em **Tarefas em Execução**, selecionar a pessoa em **Executor Individual ou Supervisor** ou selecionar um **Grupo Executor**. A entrada com sufixo **(Supervisão)** reúne as tarefas próprias e as relacionadas às pessoas e aos grupos cadastrados para a supervisão. Abaixo dos seletores, **Tarefas Periódicas** e **Tarefas Pontuais** filtram as tarefas individuais, e **Tarefas de Grupo** reúne as tarefas coletivas de qualquer periodicidade. As categorias preservam a seleção e mantêm a ordenação por código oficial. Clicar novamente na categoria ativa volta à lista geral da seleção. A consulta usa os dados já carregados pelo painel autenticado do Proprietário.

Validação local com dados fictícios: filtros de executor, supervisão e grupo, categoria, ordenação, paginação, abertura de tarefa, retorno à seleção, titularidade e ausência dos novos botões no Celular. O contrato de atualização automática passou. A validação da sessão real do Proprietário fica pendente. A versão web é aplicada ao abrir ou retomar quando seguro. Recuperação pelo histórico Git, revertendo o commit deste build. Consulte [o módulo Desktop do Proprietário](../desktop/layouts/proprietario/README.md#tarefas-em-execução).

### Remoção do filtro Grupo Executor no Desktop

No build `20261115-execucao-categorias-desktop-02`, o seletor **Grupo Executor** foi retirado de **Tarefas em Execução** no Desktop do Proprietário, substituindo o fluxo descrito para o build 01. Para consultar tarefas coletivas, clique em **Tarefas de Grupo**. Com uma pessoa selecionada, a lista segue as atribuições do executor ou da supervisão. Com **Todas as pessoas**, a lista reúne as tarefas coletivas de todos os grupos. O ajuste é de interface e o seletor do Celular foi preservado. Validação local em DOM com dados fictícios e contrato de atualização automática aprovados. A atualização web é aplicada ao abrir ou retomar quando seguro. Para restaurar o seletor no Desktop, reverta este ajuste pelo histórico Git.

## 15/11/2026 — Minhas Tarefas no Desktop do Proprietário

Build `20261115-minhas-tarefas-proprietario-01`. Em **Minhas Tarefas**, os botões **Tarefas Periódicas**, **Tarefas Pontuais** e **Tarefas de Grupo** consultam as atribuições pessoais do titular autenticado, identificado pelo cadastro de titularidade. As duas primeiras categorias listam tarefas individuais atribuídas ao titular. A terceira lista tarefas dos grupos dos quais ele participa. A ordenação usa o código oficial e o calendário individual usa o mesmo cadastro da seleção. A opção de abrir os filtros gerais foi retirada desta tela. O acompanhamento das demais pessoas segue em **Tarefas em Execução** e a área **Informações** mantém o relatório consolidado.

Testes locais em DOM com dados fictícios verificaram titularidade, escopo individual e coletivo, três categorias, ordem crescente, atualização e isolamento do Celular. O contrato de atualização automática passou. A versão web aplica a atualização ao abrir ou retomar quando seguro. A conferência na sessão real do titular fica pendente. Para recuperar a versão anterior, reverta o commit do build pelo histórico Git.

No build `20261115-minhas-tarefas-pontuais-02`, a categoria **Tarefas Pontuais** de **Minhas Tarefas** usa, no Desktop do Proprietário, o formato oficial `Tar - 0000025 P` no link, seguido da descrição. Os códigos cadastrados são preservados. A atualização web é aplicada ao abrir ou retomar quando seguro. Validação local com dados fictícios e contrato de atualização automática. Recuperação pelo histórico Git, revertendo o commit deste build.


## Ajuste de consulta de demandas no celular — 22/11/2026

Solicitado: na tela Demandas e retornos — Individuais, perfil Proprietário no celular, exibir os botões Tarefas Periódicas, Tarefas Pontuais e Tarefas de Grupo acima do filtro de pessoa, remover aviso duplicado e corrigir a paginação.

Publicado no GitHub: commit `3a090b3af67a5d38c0fb2a4291082b58717db283` em `index.html`. O componente de categorias foi reposicionado antes dos filtros; a chave de reinicialização da paginação considera pessoa, situação e mês/ano; a mensagem duplicada do componente foi removida. Os registros operacionais não foram alterados. Instalação no aparelho e validação funcional com registros reais: **pendentes**. É obrigatório verificar a consulta do José Carlos, as três categorias, os filtros e as setas antes de marcar como validado. Recuperação: reverter o commit identificado após preservar o estado vigente.


## Ajuste de cores, prioridade e navegação — 22/11/2026
Publicado em `index.html` no commit `decab4852e68c4f900d9d12583c2e0580f2e120f`: cartões móveis de Demandas e Retornos passam a receber classes oficiais de cor; ordenação por urgentes, prioritárias, em andamento e demais; ocultação da paginação externa duplicada. Escopo: celular proprietário. Dados e desktop preservados. Teste visual e funcional no aparelho, inclusive navegação e classificação de José Carlos, ainda pendente. Recuperação por reversão do commit, preservando alterações posteriores.


## Supressão da navegação geral na consulta — 22/11/2026
Publicado no commit `bed07173004513e53e7350199ebb032a4fd67259`: CSS restrito ao modo celular proprietário e à tela Demandas e Retornos ativa, ocultando a navegação geral `.fsj-page-navigation` e mantendo a navegação própria `.fsj-dm-nav`. Não altera registros, filtros nem desktop. Validação visual e funcional no celular pendente; conferir que resta um paginador e que as setas trocam os registros. Recuperação: reverter o commit mantendo histórico.


## Causa da dupla navegação e correção estrutural — 22/11/2026
Commit publicado: `1b2409d1dd2ac357535a32ffe8796823820de62f`. A rotina geral `fsjDesktopTaskPaginationDefault` aplicava paginação também a `taskRows` da consulta celular, criando o segundo paginador. No celular com cartões de demandas ativos, a rotina agora remove seu paginador anterior e deixa a paginação própria dos cartões controlar os registros. O contêiner de cartões foi reposicionado depois dos filtros e as abas de categoria antes dos filtros. Preservados dados, desktop e outras telas. Testes no aparelho ainda pendentes. Recuperação: reverter o commit se necessário, preservando alterações posteriores.


## VALIDAÇÃO DO PROPRIETÁRIO — 22/11/2026 — CONSULTA CELULAR
O proprietário confirmou expressamente que a navegação duplicada foi corrigida e que a coloração das tarefas está correta. Considerar VALIDADA a tela Demandas e Retornos — Individuais no modo celular, perfil Proprietário, quanto à navegação única e cores. Versão-base de correção: commit `bf8b72e9c6b83d67650ebfa7855dfaf77593b539` em `index.html`, juntamente com as alterações anteriores de categorias e cartões. Não restaurar paginador geral de `taskRows` nesta tela, não alterar a navegação própria dos cartões nem as regras de cores. Preservar filtros, registros e isolamento entre desktop/celular. Quaisquer alterações futuras devem preservar esse comportamento aprovado e passar por teste antes de substituir a versão validada.


## Compactação da consulta celular — 22/11/2026
Commit `0f012b02fa2d07958a2873edd3686118e5be889b`: ocultada exclusivamente no celular proprietário a legenda explicativa das cores imediatamente abaixo do título Demandas e retornos — Individuais, liberando altura para os controles e cartões. As regras de cores continuam ativas; navegação, filtros e registros preservados. Teste visual pendente. A redução de quantidade de tarefas por página e a retirada de botão de voz não foram realizadas neste commit.


## Altura uniforme dos filtros da consulta celular — 22/11/2026
Commit `6cc772abcb6c7d0bc2bdcb4de88e8b0bd542661b`: no celular proprietário, tela Demandas e Retornos, os controles visuais de Pessoas, Situação e Mês/Ano e os botões Relatório de ações/Limpar seleção passam a ter 44 px de altura; espaçamento vertical dos filtros reduzido. Não modifica o funcionamento dos seletores, dados, cores ou navegação validada. Validação visual no aparelho pendente.


## VALIDAÇÃO EXPRESSA — 22/11/2026 — ALTURA DOS FILTROS
Proprietário validou a alteração do commit `e6731c3392d7481bb35f696bd39d0544485e207b`: na tela Demandas e Retornos, modo Celular, perfil Proprietário, os filtros Pessoas, Situação e Mês/Ano e botões Relatório de ações/Limpar seleção adotam altura uniforme de 40 px e espaçamento vertical compacto. Esta é a versão de referência APROVADA, substituindo a tentativa anterior de 44 px (`6cc772a`). Preservar a navegação única e o código de cores já validados, bem como os registros e as demais funcionalidades. Não restaurar estilos antigos sem autorização e nova validação.


## Ajuste de paginação da consulta celular — 22/11/2026 (aguardando validação)
Commit `433b0bd2ba6c858d31f9e8d9b78c5fe2d57e76aa`: na consulta Demandas e Retornos, modo Celular, perfil Proprietário, limite de cartões reduzido de 5 para 2 por página para diminuir a rolagem vertical. A navegação por setas mantém acesso a todas as tarefas; cores, filtros, ordenação e registros não foram alterados. A ausência completa de rolagem ainda depende de teste visual, pois descrições podem ter comprimentos variados. Não marcar como validado antes da confirmação do proprietário.


## Paginação celular — revisão 22/11/2026 (PENDENTE DE VALIDAÇÃO)
O proprietário informou que a tentativa anterior de 2 tarefas por página (`433b0bd`) não eliminou a rolagem. Commit `8439b75cc9734e6afd023590d6a0d5865085138d` altera a rotina `fsjRenderDemandasCards` para exibir **1 tarefa por página** na consulta Demandas e Retornos do celular proprietário, preservando setas, cores, ordenação, filtros e registros. Não afirmar eliminação da rolagem até confirmação visual do proprietário.


## Paginação responsiva da consulta — 22/11/2026 (aguardando validação)
Commit `9e5c02522f22e87503f787668ee3205c64e49c30`: somente na rotina de cartões de Demandas e Retornos do celular proprietário, a quantidade por página passa a depender da altura da janela: 1 tarefa para altura inferior a 950 px, 2 tarefas a partir de 950 px. O total de páginas e os índices das setas usam o mesmo limite. Não foram alterados filtros, cores, ordenação, layout aprovado ou registros. Confirmar no aparelho antes de marcar como validado; uma descrição extensa ainda pode exigir espaço vertical.


## Paginação de duas tarefas por página — 22/11/2026 (aguardando validação)
O proprietário confirmou que a versão anterior exibia uma tarefa por página e solicitou duas. Commit `6c9c99ce8adb357d9040dafab0aa7448bc1f905a` define `pageSize=2` na rotina de cartões de Demandas e Retornos, modo Celular, perfil Proprietário, independentemente da altura da janela. Preservados filtros, cores, ordenação, registros e navegação. Aguardando validação do proprietário.


## Navegação fixa no rodapé — 22/11/2026 (aguardando validação)
Commit `f43c43cc74a8f247132034de24ae8f165a118ed6`: na consulta Demandas e Retornos do celular proprietário, a barra de navegação `.fsj-dm-nav` foi fixada junto ao rodapé da janela, centralizada e independente da altura do texto dos cartões, com espaço reservado para não sobrepor conteúdo. Permanecem duas tarefas por página e todas as demais configurações validadas. Pendente de validação visual pelo proprietário.


## Limites visíveis da navegação fixa — 22/11/2026 (aguardando validação)
Após aprovação da posição fixa dos botões, o proprietário solicitou apenas mantê-los integralmente dentro da área visível da tela. Commit `df9a30e100f2b1ea055ffb0f39803924ff5f9e06` aplica margens laterais de 12 px, distância inferior de 14 px mais safe-area do aparelho, largura limitada à viewport e centralização sem transformações. Duas tarefas por página e demais elementos já validados permanecem inalterados. Aguardando confirmação visual.


## Correção da largura da numeração no rodapé — 22/11/2026 (aguardando validação)
Commit `d644f31677767ccb90bc4a5d588bcf43cc0fdcf0`: corrige exclusivamente a barra fixa `.fsj-dm-nav` da consulta celular Proprietário para evitar compressão ou quebra da numeração de página. O contador passa a ter largura intrínseca (`max-content`), sem encolhimento e com algarismos tabulares; barra centralizada na viewport, setas com largura estável e sem quebra de linha. Mantidas duas tarefas por página e demais configurações aprovadas. Aguardando validação visual.


## VERSÃO VALIDADA E PROTEGIDA — 22/11/2026 — DEMANDAS E RETORNOS / CELULAR PROPRIETÁRIO
**VALIDAÇÃO EXPRESSA DO PROPRIETÁRIO. NÃO ALTERAR SEM SOLICITAÇÃO EXPRESSA.** O proprietário confirmou como definitiva a apresentação da consulta Demandas e Retornos — Individuais no modo Celular, perfil Proprietário. Inclui: (1) duas tarefas por página, com acesso a todas por navegação; (2) setas de anterior/próxima e numeração centralizada, sem quebra, compressão ou distorção, com largura própria; (3) navegação fixa no rodapé, sempre na mesma posição e inteiramente dentro da área visível do celular, independentemente da extensão do texto; (4) filtros de Pessoas, Situação e Mês/Ano compactos com altura de 40 px, junto aos botões de relatório e limpar; (5) cores e prioridades das tarefas preservadas; (6) legenda explicativa removida abaixo do título para aproveitamento vertical; (7) três categorias Periódicas, Pontuais e Grupo e registros preservados. Correção final da numeração: commit `d644f31677767ccb90bc4a5d588bcf43cc0fdcf0`. **Regra de manutenção:** esta versão é a referência operacional aprovada; não modificar layout, paginação, cores, filtros, botões, comportamento ou registros desta tela por efeito colateral de outras correções. Somente modificar qualquer desses itens mediante pedido expresso do proprietário; preservar isolamento entre modos celular e desktop. As tentativas anteriores conflitantes não são referência para restauração.


## Correção pontual de regressão — numeração quebrada (22/11/2026)
O proprietário apresentou captura em que o contador do paginador fixo aparecia em duas linhas (`1 /` e `3`), apesar da homologação anterior. Commit `30603d47cd5a412626d5ac758ce4cb40366cf2cf` corrige exclusivamente o contador de `fsj-dm-nav`: separadores por espaços não quebráveis (NBSP), largura mínima de 72 px, `white-space:nowrap`, `word-break:keep-all`, `overflow-wrap:normal` e `flex:0 0 auto` aplicados diretamente ao elemento, mais reforço CSS. Duas tarefas por página, posição fixa e demais funcionalidades homologadas não foram modificadas. Esta correção aguarda confirmação visual; preservar todas as demais validações.


## HOMOLOGAÇÃO FINAL DA SEÇÃO — 22/11/2026 — DEMANDAS E RETORNOS / CELULAR PROPRIETÁRIO
**VALIDADO EXPRESSAMENTE PELO PROPRIETÁRIO APÓS TESTE VISUAL. NÃO ALTERAR SEM PEDIDO EXPRESSO.** Toda a seção Demandas e Retornos — Individuais no modo Celular, perfil Proprietário, está aprovada: duas tarefas por página; barra de navegação fixa no rodapé dentro dos limites visíveis; setas e numeração centralizada sempre na mesma linha, sem distorção; filtros de Pessoas, Situação e Mês/Ano compactos com botões de ação; cores e prioridades; categorias Periódicas, Pontuais e Grupo; registros e demais funcionalidades preservados. A correção final da quebra de linha da numeração foi implementada no commit `30603d47cd5a412626d5ac758ce4cb40366cf2cf` e confirmada pelo proprietário. **Esta homologação substitui todas as marcações anteriores de 'pendente de validação' referentes à seção.** Não modificar esta seção direta ou indiretamente em futuras manutenções sem solicitação expressa do proprietário. Preservar isolamento desktop/celular e todos os registros.


## Higienização conservadora de versões antigas — 22/11/2026
A pedido do proprietário, iniciou-se a remoção de regras antigas comprovadamente substituídas, para evitar contaminação da versão homologada. Commit `02f548695812a7eb028c238c92725bb234cf67bf`: removida exclusivamente a regra CSS `fsjDemandasFilterHeightOwner20261122` (altura antiga de 44 px), superada pela regra homologada de 40 px `fsjDemandasFiltersCompactDefinitive20261122`. Não foram removidas rotinas ativas, commits históricos, dados ou funcionalidades. A seção homologada permanece protegida; outras regras antigas só poderão ser removidas após comprovação de que não afetam o comportamento validado. Verificação visual após a limpeza ainda pendente.


## Correção da codificação de periodicidade nos cartões — 22/11/2026 (aguardando validação)
Commit `e4483311865ff69a52b03469cf750ec234044683`: nos cartões de Demandas e Retornos, celular Proprietário, o título passa a acrescentar o sufixo de periodicidade conforme `fsjFrequency(task)`: P pontual, D diária, S semanal, Q quinzenal, M mensal, T trimestral, E semestral, A anual. Evita duplicar sufixo já existente. Nenhuma outra característica homologada foi alterada. Aguardando confirmação visual do proprietário.


## REGRA GERAL VINCULANTE — FSJ-HOMOLOGACAO-001 — 22/11/2026
**Determinação do Proprietário:** tudo que já foi validado permanece intocável, exceto mediante pedido expresso do Proprietário. Toda orientação antiga ou futura do manual deve ser interpretada conforme esta norma; trechos que pareçam permitir melhorias implícitas, refatorações gerais, alterações por efeito colateral ou restauração de soluções rejeitadas não autorizam mudanças. O pedido define o escopo exato (seção, perfil, plataforma e função); preservar os demais módulos, dados, registros, cores, filtros, navegação e layout. Antes de publicar, verificar compatibilidade e riscos de regressão; manter capacidade de recuperação; testar o comportamento afetado sem modificar regras homologadas. Publicação de commit não equivale a validação no aparelho. Somente o Proprietário homologa. Limpeza de código antigo exige prova de obsolescência e ausência de efeitos colaterais, não apagamento indiscriminado de histórico ou registros. Em caso de conflito entre instruções operacionais do projeto, prevalece esta regra de preservação.


## FSJ-TV-PROTECAO-001 — infraestrutura e acesso homologados (27/11/2026)

- Preservar IPs internos e externos, portas, NAT, encaminhamentos, DNS quando aplicável, certificados HTTPS e renovação, autenticação, tokens, permissões, serviços Debian e rotas de acesso da TV FSJ. Não registrar segredos neste documento.
- Inclusão ou restauração de botão TV FSJ deve reutilizar a rotina homologada do perfil correspondente; para Gestor, reutilizar a rotina de espectador do Executor, sem privilégios de Proprietário. Gestor celular validado pelo Proprietário em 27/11/2026, commit 36f67a40095266ccb1f9387344fa429313affe5c.
- Nenhuma atualização, refatoração, migração Supabase–Debian ou manutenção de outro módulo autoriza alterar a infraestrutura TV FSJ. Exigir autorização expressa e específica do Proprietário, backup recuperável e testes de acesso interno/externo e permissões antes de declarar homologação. Preservar a renovação automática já estabelecida.
- Em caso de falha, diagnosticar primeiro sem modificar a configuração homologada; não substituir IPs, rotas, certificados ou mecanismos de segurança por tentativa. Alterações documentais não autorizam reiniciar serviços.

## Gestor celular — botão Sair (27/11/2026)

Publicado no commit 6b2ffd1e75a50379846298b8a7a2e84ec8c8bbc7: botão Sair no canto superior direito do cabeçalho de celular/layouts/gestor/index.html, com destino à tela fsj-encerrado.html sem token e substituição da entrada no histórico. Preserva acesso individual, registros, TV FSJ e demais perfis. Recuperação: reverter exclusivamente o commit indicado. Validação no aparelho pendente; não houve teste de navegador nesta entrega.

**Reversão em 27/11/2026:** a pedido do Proprietário, alteração do botão Sair revertida no commit a119ed5ac99459f1732fba4774aeb2ad75b19603 após relato de apresentação incorreta do perfil. Arquivo original restaurado integralmente; validação no aparelho pendente. A seção anterior é histórica, não vigente.

## 29/11/2026 — Listas de tarefas no celular por altura disponível

Na versão `20261129-paginas-tarefas-celular-01`, use os filtros e as setas existentes nas consultas por situação, demandas registradas, Tarefas Não Cumpridas e Tarefas em Execução do Proprietário, e em Tarefas em Execução do Gestor. A paginação calcula quantos cartões inteiros cabem na área de leitura. No teste de Concluídas, selecione Carlos e Tarefas Individuais e percorra as páginas conferindo a contagem, a ordem e a abertura da ficha. As consultas preservam as permissões vigentes e operam sobre os mesmos registros. No Desktop permanecem as regras de paginação homologadas.

O teste de navegação no navegador usa dados fictícios. O registro de validação pelo Proprietário depende do teste na sessão real. A mudança abrange os arquivos web citados em `docs/celular-operacional.md`. O histórico Git conserva a versão anterior `75631e1` para recuperação. Não é necessário reinstalar o cliente para carregar as telas web atualizadas.

## 29/11/2026 — Bloqueio por folga ao abrir links do WhatsApp

O Assistente FSJ usa o link individual das mensagens emergenciais preparadas pelo Proprietário ou Gestor. Um link de data anterior continua utilizável para a pessoa vinculada. Ao abrir tarefas pelo quadro, pela ficha ou pela consulta de supervisão, o serviço confere o calendário oficial da pessoa para a data do acesso em America/Recife. Folga semanal ou registrada, folga compensatória, férias e feriado sem autorização de trabalho bloqueiam as tarefas. A consulta do próprio calendário continua disponível. O titular e o Gestor seguem as permissões vigentes dos respectivos perfis.

A alteração está nos serviços resposta-tarefa v52, supervisao v22 e executor-consulta v3. A instalação é no servidor e vale para links já recebidos. A rotina automática permanece desativada. A validação simulou um link de 25/10 aberto em 29/11, incluindo dia com e sem dispensa, ficha, supervisão, consulta de folgas e indisponibilidade do calendário. Nenhuma mensagem foi enviada. A conferência no aparelho do usuário permanece pendente. Para recuperação, retirar apenas as verificações desta entrega ou restaurar as versões imediatamente anteriores dos serviços (v51, v21 e v2), preservando o calendário e os registros de mensagens.

## 29/11/2026 — Espelho do executor para Proprietário e Gestor

O Proprietário validou a versão web `20261129-05`, commit `9339145`. O espelho abre o próprio quadro **Minhas Tarefas** do executor selecionado. A tela conserva **Tarefas Periódicas**, **Tarefas Pontuais**, **Tarefas de Grupo**, o rótulo com código e trecho da descrição, as cores e o rodapé paginado. Os detalhes ficam disponíveis para leitura. Use **Voltar à lista** para retomar a página e **Nova consulta** para trocar de executor.

Para abrir, use **Consultar espelho do executor** no acesso individual ou na tela do Gestor. O Proprietário usa sua sessão do Assistente FSJ no mesmo navegador. O Gestor precisa da permissão de consulta **Tarefas em Execução** e pode informar seu próprio link quando solicitado. O servidor valida a credencial de quem consulta e, separadamente, o vínculo do executor. Links anteriores continuam aceitos com vínculo ativo. Durante folgas e feriados, a consulta autorizada continua disponível e o acesso do próprio executor segue o calendário oficial.

Se a sessão do Proprietário vencer, o espelho tenta renová-la. Quando for preciso entrar novamente, use **Reabrir sessão do Proprietário**. Ao voltar à aba do espelho, a consulta retoma com o link que ficou preenchido.

Para futuras edições, adote a versão homologada como base. O quadro é `quadro.html`, em modo de consulta pelo espelho. A página de acesso é `espelho-executor.html` e a autorização usa a ação `espelho` do serviço `resposta-tarefa` v53. O histórico Git conserva a implementação homologada para recuperação.

## Seleção no celular do Proprietário — 20261217-seletores-proprietario-01

Ao tocar no campo, use as setas para percorrer cinco opções por página. Fechar cancela sem modificar o campo. A lista de pessoas omite inativos. A atualização web segue o fluxo automático ao abrir ou retomar em condição segura. A instalação no aparelho e a homologação pelo Proprietário continuam pendentes. Consulte [Celular operacional](celular-operacional.md) para testes e recuperação.

Na versão 20261217-seletores-proprietario-02, a janela sempre abre na primeira página. As instruções de seleção de pessoa ficam no campo vazio. Reabrir e fechar mantém a escolha anterior, mesmo quando ela está na segunda página. Referência para recuperação desta correção específica em 9d04ff4. Correção homologada pelo Proprietário no commit `6d64412`. Preservar conforme FSJ-HOMOLOGACAO-001.

## Seleção de pessoas do Proprietário — 20261218-selecao-ativos-01

Desktop e celular usam o estado ativo do cadastro para incluir pessoas nas listas, inclusive quando a titularidade é confirmada depois de carregar os dados. As restrições específicas de cada campo continuam valendo. O filtro usa o identificador, preserva homônimos ativos e mantém os registros históricos. O celular conserva a janela paginada. Em Tarefas em Execução, a lista acompanha a chegada das atribuições de supervisão e recupera categoria e situação ao voltar da edição.

Verifique com dados fictícios em tests/seletores-proprietario.cjs e tests/automatic-update-contract.cjs. Atualização web automática, sem mudança de permissões ou banco. Para recuperação, reverter o commit da correção sobre a referência 4ea9d98. Homologada pelo Proprietário em Desktop e Celular, versão do commit `11c639d`.

## Aviso de jornada no celular — 20261218-01

O aviso bege de descanso nos índices de Executor e Supervisor mostra a jornada da pessoa ativa vinculada ao link, inclusive na visualização pelo espelho. A função fsj-index-identidade v4 aceita incluir_jornada e consulta início, saída para almoço, retorno e fim no cadastro. Sem intervalo registrado, informa início e fim. Dados incompletos deixam somente a mensagem de descanso e TV. A informação não altera a autorização, os períodos de bloqueio ou a TV FSJ.

Publicação web com celular/layouts/jornada.js. Testes em tests/aviso-jornada-executor.cjs com dados simulados. Para recuperar, restaure as telas da revisão 836c6cb antes de retornar a função à versão 3. Homologado pelo Proprietário no commit `e9a2883`.

## Aprovação por período no celular — 20261218-aprovar-periodos-02

Na tela Concluídas do Proprietário e em Tarefas em Execução, Concluídas por período, do Gestor, as tarefas periódicas não diárias usam o número da primeira ocorrência vinculada e as datas de início e fim. O sistema percorre ocorrencia_anterior_id, inclusive se a primeira ocorrência estiver arquivada. Não usa a descrição para agrupar tarefas. Considera o dia previsto da conclusão ou, na ausência dele, a data do registro em Recife. Havendo mais de uma confirmação válida para a mesma série e período, exibe a mais recente.

Abra a pendência e toque em qualquer dia destacado no calendário. Confira número e intervalo antes de confirmar. A aprovação registra o responsável pela decisão e a data no histórico do período. Ela retira somente o intervalo aprovado da fila. No calendário do Executor, os dias aprovados ficam bloqueados e marcados como Aprovado. O número dos registros antigos permanece disponível para auditoria. As tarefas diárias e pontuais continuam no fluxo anterior.

A função fsj-aprovar-periodos v2 verifica titularidade ou perfil Gestor ativo e escopo de funcionários. Por determinação do Proprietário, o Gestor autorizado a consultar Tarefas em Execução pode aprovar um período concluído nesse escopo, mesmo sem edição geral. Essa operação específica não permite editar nem arquivar a tarefa inteira. A numeração original acompanha a consulta, o quadro, o espelho e o calendário. O Executor consulta suas aprovações pelo vínculo individual. A gravação utiliza o arquivamento de fsj_evolucao_periodica. Nenhuma alteração de esquema é necessária.

Publicação web pelo fluxo habitual. Testar com tests/aprovacao-periodos.cjs e o contrato automático. Referência anterior 2dce604. Para recuperação, reverter a interface antes de desativar a função, preservando os registros. Aguardando validação do Proprietário.

## Calendário de aprovação — 20261218-calendario-domingo-01

O período semanal vai de domingo a sábado no horário de Recife. O primeiro ciclo obrigatório começa no domingo posterior ao cadastro. O dia de referência determina a qual período pertence uma conclusão registrada depois. As outras periodicidades mantêm o cálculo vigente. Os serviços de consulta e de gravação seguem o mesmo limite semanal.

Na consulta do Proprietário e do Gestor, os botões mostram a execução em verde-escuro e os demais dias cumpridos em azul. A legenda identifica cadastro e interrupção em preto, atraso em vermelho, período em andamento em verde-claro e dias fora do período em cinza. A escala oficial identifica folgas em verde-claro, feriados em amarelo e férias em azul-claro. Quando as indicações coincidem, a identificação textual complementa a cor. O Executor mantém o rótulo Aprovado. Feriados trabalhados continuam identificados sem alterar a autorização para trabalhar. Aprovar continua restrito ao período concluído e aos perfis autorizados.

Atualização web automática. Validar no celular a virada de sábado para domingo e a consulta de folgas em um período que atravessa dois meses. Testes automatizados em tests/aprovacao-periodos.cjs e tests/periodos-vencimentos.cjs. Para recuperação coordenada, usar a interface 1ee3e2e, as versões anteriores dos serviços e o procedimento privado de reversão do cálculo. Sem alteração de registros históricos ou permissões. Aguardando validação do Proprietário.

### 20261218-acompanhamento-aprovado-01 — aguardando validação do Proprietário

Em Tarefas em Execução, abra uma tarefa periódica não diária. Proprietário e Gestor autorizado veem APROVADO nos dias do intervalo arquivado da tarefa original, inclusive ao mudar de mês. Folgas, férias e feriados mantêm a identificação. A consulta não aprova tarefas. Se as aprovações estiverem indisponíveis, consulte a legenda e reabra a tela com a sessão ativa.

A atualização Web é automática ao abrir ou retomar em condição segura. Verifique uma semana aprovada e outra apenas concluída. Testes de aprovação, autorização, períodos, espelho e atualização passaram. A suíte geral mantém três falhas anteriores em rodapé, seletores e datas semanais. Para recuperação, restaure os arquivos Web de 2ab313d antes de retornar o serviço de períodos à versão 3. Preserve os registros e a cópia de segurança.

### 20261218-acompanhamento-aprovada-02 — aguardando validação

Esta regra substitui a orientação anterior. Após aprovação pelo Gestor ou Proprietário, só os dias de execução de tarefas periódicas não diárias passam de CONCLUÍDA a APROVADA. Os demais mantêm CUMPRIDA, FOLGA, FÉRIAS ou FERIADO. O período inteiro permanece bloqueado para nova conclusão. Conferir nos três perfis uma conclusão aprovada e outra pendente em períodos distintos. Testes de aprovação e atualização automática passaram. A Web atualiza ao abrir ou retomar com segurança. Recuperação pelos commits 7c298c2 na Web e e0e3413 na área privada, sem alterar dados ou permissões.


## 20261218-home-desktop-avisos-01 — Página inicial Desktop Proprietário

Solicitação de 18/12/2026: manter **Tarefas em Execução** e **Avisos de devolução** na última linha, lado a lado, com a mesma largura e altura. O botão duplicado com contador deixa de ser exibido; o botão sem contador continua acionando a consulta real existente. Alteração exclusivamente visual em `index.html`, condicionada à plataforma Desktop e à disponibilidade do botão de consulta exclusivo do Proprietário. O layout Celular, os demais perfis, a operação dos botões, os registros e as permissões não são modificados.

Teste: contrato de atualização automática passou; cenário de geometria e clique foi acrescentado a `tests/desktop-proprietario-regressao.cjs` com dados fictícios. A execução local da suíte visual foi impedida pela ausência do binário Chromium; conferir resultado do GitHub Actions. Atualização Web pelo mecanismo habitual ao abrir/retomar com segurança. Referência de recuperação: `f8f3888c0ada1b62d38b1a699f2b9899520442b7` (reverter somente este patch, sem restaurar dados ou modificar a VM). Aguardando publicação e validação do Proprietário na sessão real.


### 20261218-home-desktop-avisos-02 — correção da estrutura efetiva

A versão -01 não produziu o efeito na sessão real relatada pelo Proprietário. Inspeção do site publicado confirmou que mobile-pages.js envolve os elementos do painel em `.fsj-page-flow.grid` mesmo no Desktop. O seletor anterior somente atingia filhos diretos de #dashboard. A versão -02 cobre ambos os contêineres, mantendo o escopo Desktop e a condição de visibilidade do botão de consulta exclusivo do Proprietário. Não altera a lógica de consulta, registros, permissões ou layouts de outros perfis. O teste de regressão agora inclui o contêiner que existe após o carregamento, além da estrutura de origem, e verifica geometria, clique e isolamento do Celular. O contrato de atualização automática passou localmente; a verificação visual depende do GitHub Actions (Chromium não disponível localmente). Recuperação: commit `28b1210944ce13fe2f840a81106d19594cc3b259`. Publicação e homologação serão verificadas separadamente; aguarda conferência do Proprietário.

## 20261218-aprovacao-periodos-01 — Aprovação da competência concluída

Decisão expressa do Proprietário de 18/12/2026, em complemento ao fluxo de conclusão (não equivale ao arquivamento da tarefa inteira). Semanal, quinzenal, mensal e trimestral, individuais ou coletivas. Aplicação funcional Desktop/Celular para o Proprietário e Gestor com **Consulta e Edição → Tarefas em Execução** expressamente admitidas no Cadastro Central de Pessoas. Consulta isolada não autoriza aprovação; os cadastros atuais não foram alterados. A diária, a pontual e os demais intervalos não entram na nova aprovação.

1. Abra Tarefas em Execução ou a consulta Concluídas, escolha a tarefa/período e visualize seu calendário. No Gestor, a consulta Concluídas por período também abre o calendário.
2. Acione a célula **CONCLUÍDA** e confirme o intervalo indicado. Cancelar não grava. Após resposta positiva da armazenagem central, atualizar calendário e fila.
3. Todos os dias de trabalho do intervalo passam a **APROVADA**, branco sobre fundo roxo `#6B21A8`. Folga, feriado e férias conservam a cor e identificação; cadastro e interrupção conservam a marcação própria. Consulta consolidada de grupo considera a disponibilidade dos responsáveis, respeitando o calendário individual quando uma pessoa está selecionada.
4. A competência aprovada sai da lista de concluídas por período. O cadastro da tarefa, número original, responsáveis, históricos, respostas e ocorrência seguinte não são arquivados ou renumerados. Para consultar o histórico, abra o calendário da tarefa pelo número original.

Técnica: `period-review.js`, `index.html`, `celular/layouts/gestor/index.html` (rota comum do Gestor), `responder.html` (somente exibição), função Edge `fsj-aprovar-periodos` e migração `20261218213927_fsj_aprovar_periodo_confirmado.sql`. Chave única de aprovação: raiz da série + início + fim. A função SQL invoker é executável apenas pelo serviço, reconfirma ator, delegação vigente, vínculo, periodicidade, conclusão e intervalo na transação; grava exclusivamente `fsj_evolucao_periodica`, com autor, data e evidência. Não altera a situação central de `tarefas`. O endpoint conserva identidade validada por JWT titular ou link individual do Gestor, sem privilégio de proprietário por parâmetros de interface.

Testes de serviço e renderização compartilhada: 11 aprovados com dados fictícios (quatro frequências × individual/grupo, diário/pontual excluídos, autorização, cancelamento, cor e dispensas); 7 testes existentes de limites de períodos e contrato de versão passaram. Teste transacional no Supabase aprovado e revertido, incluindo negativa a Gestor sem edição, intervalo inválido, duplicidade e invariância de tarefa/retorno. Ao fim: 500 registros de evolução, 8 aprovações anteriores preservadas. Não houve conclusão nem aprovação operacional de teste persistida. Cobertura visual no navegador depende do Chromium; verificar os resultados do CI separadamente. Estado da homologação: pendente de uso real pelo Proprietário.

Recuperação de código: branch `backup/pre-aprovacao-periodos-20261218-991ced0` contém a árvore anterior (main `991ced029a4696cb09e668087cc2a3e836716d9a`) e fonte anterior da Edge Function v4 em `e08e3bb20782b5830182a5d8113398e5a0e7a966`. Para recuperação, reverter somente esta entrega, redeploy da fonte anterior se necessário; conservar a tabela de evolução e as aprovações já gravadas. Não restaurar base antiga ou reiniciar VM. A publicação Web não comprova atualização de VM/APK nem homologação pelo titular.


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

## 26/12/2026 — FSJ-LEGADO-SUPABASE-001: fluxo Supabase externo marcado para descarte futuro

O acesso foi migrado para a VM. O Proprietário validou em 26/12 o Disparo Emergencial manual com domínio GitHub Pages e entrada individual nativa. O timer Debian das 7h permanece ativo conforme log apresentado; primeiro envio real ainda pendente de confirmação. Por decisão do Proprietário, processos exclusivos do Supabase externo são legado marcado para descarte futuro, **sem apagar ou alterar execução atual**. O catálogo `docs/decisoes/descarte-fluxo-supabase.md` identifica componentes, estados e dependências protegidas. Preservar API local compatível, PostgreSQL, dados, links, perfis, TV, backups e histórico. GitHub Pages serve como porta de entrada; os nomes históricos de APIs não determinam acesso externo. A retirada exige autorização expressa, inventário real da VM/Windows, validação de dependências e backup recuperável. Nenhum envio, serviço, permissão ou banco foi modificado nesta entrega documental.
