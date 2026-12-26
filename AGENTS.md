# Regra máxima de manutenção — aprovação do Proprietário

**REGRA FSJ-HOMOLOGACAO-001 — O QUE FOI VALIDADO NÃO PODE SER ALTERADO SEM SOLICITAÇÃO EXPRESSA DO PROPRIETÁRIO.** Esta regra governa todas as instruções de manutenção deste repositório. Interprete instruções genéricas de melhoria, limpeza, atualização, refatoração, padronização, testes e publicação como subordinadas à preservação das funcionalidades, registros, permissões, layouts e fluxos homologados. Se alguma instrução anterior puder justificar alteração não solicitada, essa interpretação fica revogada. A autorização é estritamente limitada ao objeto solicitado; não estenda o escopo por conveniência técnica. Antes de alterar: identifique o módulo, perfil, plataforma e versão homologada; verifique impactos e dependências; preserve uma referência de recuperação. Depois: teste regressões pertinentes e diferencie código publicado de comportamento efetivamente validado pelo Proprietário. Na dúvida ou diante de risco de regressão, não modifique o trecho protegido: esclareça o conflito antes de publicar. **Nunca declare validação do Proprietário sem confirmação expressa.** Não excluir histórico de commits ou dados como forma de limpar versões antigas; remover apenas código comprovadamente obsoleto e sem impacto, quando autorizado.

# Regras permanentes do Assistente FSJ

Antes de modificar ou publicar, leia docs/decisoes/atualizacao-automatica.md e consulte o registro vigente de prevenção de regressões em docs/registro-melhorias-prevencao-regressoes-20261117.md.
Para mudanças no Desktop do Proprietário, confira o contrato em desktop/layouts/proprietario/README.md. Se a mudança atingir Tarefas em Execução ou seu menu, execute `node --test tests/desktop-proprietario-regressao.cjs` com Playwright e Chromium. O teste com dados fictícios cobre o clique real do menu, as classes de cor e a posição do rodapé no navegador.

## Decisao do proprietario: atualizacao automatica

- FSJ.Web, FSJ.VM e os clientes devem procurar atualizacoes ao abrir e ao retomar o uso, sem exigir que o usuario execute comandos, recarregue manualmente ou receba arquivos para cada atualizacao habitual.
- Preservar dados, sessao, rascunhos, chamadas e autorizacoes. Adiar aplicacao enquanto houver edicao ou chamada em curso e retomar quando seguro.
- APK: verificar identidade e assinatura, oferecer a confirmacao de instalacao exigida pelo Android. Nunca prometer instalacao silenciosa nem contornar o sistema operacional.
- Nao confundir publicar no GitHub com aplicar na VM ou instalar no aparelho. Informar o estado real e qualquer configuracao inicial ainda necessaria.
- Nao alterar esta decisao sem nova instrucao explicita do proprietario. Nao perguntar novamente sobre uma preferencia ja definida.
- Antes de publicar mudancas em atualizacao, navegacao, instaladores ou versao, executar `node tests/automatic-update-contract.cjs` na raiz. Corrigir falhas antes de prosseguir.
- Se o teste acusar regressao, reparar o mecanismo; nao enfraquecer o teste para aprovar a alteracao.

## Manual de operação e manutenção obrigatório

- Toda melhoria, correção ou mudança de comportamento deve atualizar docs/MANUAL-OPERACAO-MANUTENCAO.md e o documento do módulo na mesma entrega, antes de declarar o trabalho concluído.
- Documentar fluxo de operação, perfis/permissões, versão ou commit, validações, instalação, backup e recuperação aplicáveis.
- Separar solicitado, publicado, instalado e validado; não apresentar critérios planejados como funcionalidades implantadas.
- Preservar decisões substituídas como histórico com indicação clara da decisão vigente; nunca orientar restauração de cartões PDF abandonados.
- Mudanças exclusivamente documentais não autorizam testes de envio, alteração de agendamentos ou reinício de serviços.

## Perfil Gestor

- Ler docs/decisoes/perfil-gestor.md antes de alterar permissões. A decisão de 22/10/2026 substitui a limitação anterior de apenas acompanhar/orientar, mas não equivale a implantação.
- Gestor operacional não recebe administração técnica, titularidade, credenciais privilegiadas nem poder de nomear Gestores. Validar permissões no servidor, sem ampliar acesso apenas por ocultação de botões.
- Não prometer impedir cópia de código público ou entregue ao navegador. Registrar honestamente o estado de implantação e validação.

## Destinatário e perfil da sessão — regra permanente

- Ler docs/decisoes/acesso-destinatario-sessao.md antes de alterar identificação, entrada, perfis, permissões ou expediente.
- O link individual mantém o destinatário, inclusive quando aberto pelo Proprietário para conferência. Sessão administrativa salva não substitui esse destinatário.
- Usuário comum jamais recebe perfil ou privilégios de Proprietário por URL, link encaminhado, token isolado ou estado local. Exigir validação da identidade titular e autorização no servidor; falhar negando o privilégio.
- Não confundir registro destes critérios com implantação integral. Preservar a distinção entre destinatário do link e identidade autenticada de quem o abre.


## FSJ-TV-PROTECAO-001 — infraestrutura e acesso homologados (27/11/2026)

- Preservar IPs internos e externos, portas, NAT, encaminhamentos, DNS quando aplicável, certificados HTTPS e renovação, autenticação, tokens, permissões, serviços Debian e rotas de acesso da TV FSJ. Não registrar segredos neste documento.
- Inclusão ou restauração de botão TV FSJ deve reutilizar a rotina homologada do perfil correspondente; para Gestor, reutilizar a rotina de espectador do Executor, sem privilégios de Proprietário. Gestor celular validado pelo Proprietário em 27/11/2026, commit 36f67a40095266ccb1f9387344fa429313affe5c.
- Nenhuma atualização, refatoração, migração Supabase–Debian ou manutenção de outro módulo autoriza alterar a infraestrutura TV FSJ. Exigir autorização expressa e específica do Proprietário, backup recuperável e testes de acesso interno/externo e permissões antes de declarar homologação. Preservar a renovação automática já estabelecida.
- Em caso de falha, diagnosticar primeiro sem modificar a configuração homologada; não substituir IPs, rotas, certificados ou mecanismos de segurança por tentativa. Alterações documentais não autorizam reiniciar serviços.

## FSJ-LEGADO-SUPABASE-001 — Fluxo Supabase externo marcado para descarte futuro (26/12/2026)

Por decisão expressa do Proprietário, todo processo exclusivo do Supabase hospedado é **legado — descarte programado, não autorizado**. Marcar referências externas em código misto, preservando arquivos e regras reaproveitadas na VM. A regra aplica-se às novas descobertas no GitHub, VM, Windows, instaladores e antigas automações. Não apagar, mover, desativar, executar ou reconfigurar nada nesta etapa. Proteger dados de origem, históricos, backups, PostgreSQL nativo, autenticação/API locais, layouts, permissões, TV, redirecionamento oficial, links individuais e envio manual/automático da VM. Consultar `docs/decisoes/descarte-fluxo-supabase.md` para classificação, evidências e verificações pendentes. Retirada exige autorização expressa posterior e prova de ausência de dependência operacional.
