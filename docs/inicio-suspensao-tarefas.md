# Início, suspensão e retomada

## Correção operacional de 29/10/2026

Tela 20261029-acoes-tarefas-13: SIM chama diretamente o envio validado, sem tentar clicar no botão de justificativa desabilitado. NÃO abre a justificativa obrigatória, preserva o texto em caso de erro e permite nova tentativa. Enquanto uma resposta está em envio, os controles de conclusão permanecem bloqueados contra duplicação.

Uma sessão administrativa antiga ou que não foi reconhecida como Proprietário não bloqueia mais os botões do token individual: a API continua validando pessoa, responsabilidade, vigência, perfil e expediente. Proprietário reconhecido permanece em diagnóstico até Desbloquear ações. Visitante não grava.

Suspender tarefa tem botão explícito e RPC fsj_suspender_tarefa, restrito a service_role e chamado pelo servidor com o token validado. A suspensão valida tarefa em andamento, vínculo, cadastro ativo e link vigente; preserva o início e registra histórico transacional. Retomar usa o fluxo de início existente. Folga pendente tem mensagem específica também no envio de SIM/NÃO; a exigência não é removida.

Validação desta correção: tests/task-controls-regression.cjs (DOM com dados fictícios), tests/task-controls-edge.mjs (API com banco simulado) e contrato de atualização automática. Nenhuma tarefa real é usada nos testes de gravação. Atualização da tela preserva token e parâmetros de retorno, adia recarga com justificativa/anexos e evita ciclos por versão. Instalações isoladas da VM não são atualizadas por esta publicação.

Banco: aplicar database/suspender-tarefa.sql antes de publicar a função resposta-tarefa e a tela. Recuperação: reverter os arquivos da entrega e a função de servidor; a RPC adicional pode permanecer sem chamadas, sem excluir execuções/histórico. Esta correção não cria backup parcial nem promove uma versão a backup antes do período de observação aprovado.

## Fluxo anterior preservado

O formulário individual oferece Iniciar tarefa. A chamada usa apenas o token vigente, não aceita pessoa/tarefa do cliente. O servidor verifica cadastro ativo, responsabilidade e disponibilidade da tarefa. Um lock transacional por empregado e um índice único parcial garantem no máximo uma execução em andamento por empregado. Pessoas distintas podem trabalhar simultaneamente.

Iniciar outra tarefa suspende a anterior com data/hora; retomar preserva o primeiro início e registra novo horário de retomada. Eventos iniciar/retomar/suspender/concluir ficam em execucoes_historico. Resposta SIM conclui a execução; NÃO suspende uma execução ainda em andamento e preserva a justificativa. Não se exige início para gravar respostas já suportadas pelo sistema. Uma tarefa respondida não pode ser reiniciada pelo mesmo link.

A aba Demandas mostra o estado da execução por responsável junto da situação geral da tarefa. Supervisores veem somente as execuções dos integrantes autorizados. O empregado atualiza o estado ao voltar ao formulário e a cada 15 segundos; o Proprietário e o supervisor usam suas consultas automáticas existentes. A ação não envia WhatsApp nem altera a rotina das 7h.

O banco mantém todas as datas em timestamptz e a interface apresenta America/Recife. A atividade só é conhecida quando o empregado pressiona o botão; não é rastreamento automático. Os registros ficam preservados ao apagar mensagens do WhatsApp.

Validação: testes SQL em transações revertidas para idempotência, alternância, retomada, limite único, independência entre empregados e conclusão/NAO; testes de formulário/painel/serviço; regressões de respostas, itens faltantes, supervisão, folgas e férias. Nenhuma tarefa real foi iniciada por teste.



## Titularidade nas tarefas próprias — 29/10/2026

Correção 20261029-titular-executor-14: o servidor identifica o Proprietário pela fsj_titularidade e pelo token vigente da própria pessoa antes de aplicar a limitação demonstrativa de Visitante. O cadastro de Urbano estava como Visitante; desbloquear o diagnóstico não removia essa limitação. A exceção vale somente para a pessoa titular vinculada ao token, sem usar nome ou dados enviados pelo navegador como prova de titularidade. Não altera categorias de pessoas nem libera outros visitantes. A inspeção de tarefas de terceiros continua exigindo desbloqueio; vigência, responsabilidade, folga e demais validações são preservadas.

A RPC de suspensão aplica a mesma precedência da titularidade. A tela remove a demonstração anterior quando a consulta seguinte reconhece execução autorizada. Testes de API incluem titular cadastrado como Visitante e tentativa com token de outra pessoa; a verificação de produção usa apenas consulta, sem iniciar/concluir tarefas reais. Publicação web/API não instala versões na VM. Recuperação por reversão desta entrega, sem apagar tarefas nem auditoria.


Menu e entrada do Proprietário, versão 20261029-proprietario-acesso-15: proprietario.js reconhece a sessão pela consulta fsj_titularidade, cuja RLS exige auth.uid()=auth_user_id. Após validação, o menu mantém todas as opções originais em qualquer aba e tamanho de tela, sem reduzi-las ao módulo atual. Outros perfis não recebem essa ampliação. A entrada inicio-usuario.html encaminha automaticamente a sessão validada do titular para index.html; token individual, nome Urbano ou parâmetro de URL não concedem administração. Sem sessão válida, permanece o acesso individual; a recuperação usa apenas o refresh token já salvo. A interface continua sujeita às autorizações de servidor e às restrições técnicas de serviços externos/VPN.


Nas tarefas da própria pessoa titular, o diagnóstico autenticado informa propria_tarefa e habilita as ações automaticamente após verificar identidade e vínculo no servidor. A inspeção de tarefas de terceiros conserva o modo diagnóstico com desbloqueio explícito. Não se decide titularidade apenas pelo token ou pelo nome no navegador.

## 29/11/2026 — Bloqueio por folga ao abrir links do WhatsApp

O Assistente FSJ usa o link individual das mensagens emergenciais preparadas pelo Proprietário ou Gestor. Um link de data anterior continua utilizável para a pessoa vinculada. Ao abrir tarefas pelo quadro, pela ficha ou pela consulta de supervisão, o serviço confere o calendário oficial da pessoa para a data do acesso em America/Recife. Folga semanal ou registrada, folga compensatória, férias e feriado sem autorização de trabalho bloqueiam as tarefas. A consulta do próprio calendário continua disponível. O titular e o Gestor seguem as permissões vigentes dos respectivos perfis.

A alteração está nos serviços resposta-tarefa v52, supervisao v22 e executor-consulta v3. A instalação é no servidor e vale para links já recebidos. A rotina automática permanece desativada. A validação simulou um link de 25/10 aberto em 29/11, incluindo dia com e sem dispensa, ficha, supervisão, consulta de folgas e indisponibilidade do calendário. Nenhuma mensagem foi enviada. A conferência no aparelho do usuário permanece pendente. Para recuperação, retirar apenas as verificações desta entrega ou restaurar as versões imediatamente anteriores dos serviços (v51, v21 e v2), preservando o calendário e os registros de mensagens.

## 29/11/2026 — Espelho do executor para Proprietário e Gestor

No link individual de um executor, use **Consultar espelho do executor**. O Proprietário usa sua sessão do Assistente FSJ no mesmo navegador. O Gestor pode iniciar pela própria tela, acionar **Consultar espelho do executor** e colar o link do funcionário. Em outra aba, se solicitado, informa também seu próprio link de Gestor. O servidor verifica o titular autenticado ou o Gestor ativo com permissão de consulta **Tarefas em Execução** e valida separadamente o destinatário do link do executor. Links de datas anteriores continuam aceitos desde que o vínculo esteja ativo.

Durante folgas e feriados do executor, o espelho permite consultar suas tarefas em aberto. A consulta é somente leitura. O fluxo normal do executor segue o calendário oficial, e a autorização de Gestor permanece no escopo de consulta de funcionários. A publicação inclui a página web e a ação espelho no serviço resposta-tarefa. A recuperação usa como referência a versão v52 do serviço e o commit d104c9e anterior a esta entrega. Os testes usam dados fictícios e verificam autorização, folga, vínculo removido e ausência de gravações. A validação no aparelho do Proprietário e do Gestor fica pendente.

### Apresentação do espelho sem rolagem vertical

Depois da consulta, o formulário sai da tela e o espelho mostra apenas a identificação do executor e as tarefas. As setas e o número da página permanecem no rodapé. A quantidade de tarefas se ajusta à altura disponível. Toque em uma tarefa para ler o detalhe pelas mesmas setas e use **Voltar à lista** para retomar a página anterior. **Nova consulta** reabre os campos de acesso.

Versão web `20261129-02` do espelho. O teste no navegador percorreu 23 tarefas e uma descrição longa em três tamanhos de tela, com perfis fictícios de Proprietário e Gestor. A edição abrange a página do espelho e seu JavaScript. A referência de recuperação é o commit `6c416dc`.

### Renovação da sessão ao consultar o espelho

Na versão web `20261129-03`, quando o servidor recusa a credencial vencida do Proprietário, a página tenta renovar a sessão salva e repete a consulta uma vez. Se a sessão tiver sido encerrada, o atalho **Reabrir sessão do Proprietário** abre o painel em outra aba, com o link do executor preservado na consulta. O acesso de Gestor segue sua credencial própria. A paginação e a verificação de permissões no servidor continuam em vigor.

Testes de navegador com credenciais fictícias cobriram sessão vencida, somente credencial de renovação, sessão revogada, renovação concorrente em outra aba e consulta de Gestor. A referência de recuperação web é `9873aba`. A validação no aparelho do Proprietário fica pendente.

### Reabertura do espelho após autenticação recusada

A versão web `20261129-04` usa um endereço versionado nos atalhos do espelho para reduzir a reutilização de cópias antigas pelo navegador. Se a renovação não puder recuperar a sessão do Proprietário, **Reabrir sessão do Proprietário** abre o painel em outra aba. Ao voltar ao espelho depois de autenticar, a consulta é retomada com o link do executor que ficou preenchido. Os testes com credenciais fictícias cobriram a resposta HTTP 401, a renovação, a reabertura em outra aba e a consulta de Gestor. O ponto de recuperação web é `9835095`. A conferência no aparelho do Proprietário fica pendente.

### Tela Minhas Tarefas no espelho

Na versão web `20261129-05`, o espelho abre o próprio quadro **Minhas Tarefas** do executor escolhido. Ele usa as mesmas categorias **Tarefas Periódicas**, **Tarefas Pontuais** e **Tarefas de Grupo**, o rótulo com código e trecho da descrição, as cores e a prioridade da lista do executor. O quadro recebe as tarefas que o servidor autorizou ao Proprietário ou Gestor e encaminha os cliques para os detalhes somente leitura. O acesso espelho conserva **Nova consulta** e o rodapé paginado.

O teste no navegador, com dados fictícios, verificou o quadro original no espelho, filtros, rótulos, cores e paginação em três tamanhos de tela. A recuperação web usa a referência `ad5c633`. Urbano confirmou a validação da alteração em 29/11/2026 na versão web `20261129-05`, commit `9339145`.
