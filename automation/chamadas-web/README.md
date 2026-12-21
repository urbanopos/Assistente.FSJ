# Chamadas web para homologação

A versão usa o botão TV FSJ já existente. O botão verde **Chamadas de vídeo e voz** aparece acima de **Selecione uma pasta** no celular e abaixo da biblioteca no desktop. A posição é comum aos perfis autorizados da tela Espectador, inclusive Executor e Gestor. O modo celular considera a identificação móvel do navegador ou largura de até 850 px. Com a TV aberta, o som depende das permissões de reprodução do navegador. A captura só começa após iniciar ou atender. O painel reaproveita o formulário e o WebRTC do Proprietário. O gravador e o envio de gravações ficam fora do código gerado para os demais perfis.

O gerador confere o manifesto e os 13 arquivos de 20/12/2026. Produz seis arquivos modificados. Permanecem intactos o código do painel do Proprietário, o proxy do Proprietário, os cadastros, os serviços de tarefas e as configurações de rede. O servidor recebe ações delimitadas pelo canal local assinado, com a identidade da sessão, verifica o cadastro ativo e a autorização videos_chamadas e compartilha as salas existentes. A permissão de câmera e microfone fica limitada à própria origem da página /espectador.

## Atualização para Chrome no Android

Sobre 0864e2e ou 96e5e21, como urbano, feche as chamadas e a TV. O comando confere o backup, testa a geração de chave e a assinatura ES256 pelo OpenSSL do Debian (sem o pacote Python cryptography) e substitui apenas server.py, espectador.py, tv.js e tv.css. A reinicialização encerra as sessões em memória. A aplicação e a reversão foram testadas com as duas versões.

    python3 avisos.py avisos &&
    systemctl --user restart fsj-reserva.service fsj-tv-espectador.service

Para voltar à versão anterior, use `python3 avisos.py desfazer-avisos && systemctl --user restart fsj-reserva.service fsj-tv-espectador.service`. Desative os avisos no navegador antes da reversão. A reversão mantém a chave privada e o banco de inscrições no diretório dados. Não publique esses arquivos.

Na TV do espectador, apenas o botão **Chamadas de vídeo e voz** dá acesso à área de chamadas. A preparação, o convite recebido e a conversa ocultam a biblioteca. **Finalizar** retorna à preparação enquanto a sessão permanece autorizada. Use **Voltar à TV FSJ** para acessar a biblioteca. Selecione pelo nome até três pessoas autorizadas. Toque no nome seguido de × para retirar o convite antes de ligar. Em celulares, a tela ao vivo usa duas colunas, controles de microfone e câmera lado a lado e Finalizar na linha seguinte. O botão de teste de toque foi removido. O aviso de bloqueio do som aparece apenas se o navegador não permitir reproduzir o toque na página.

### Avisos com a TV fechada

Em cada aparelho pessoal, selecione **Avisar neste aparelho com a TV fechada (30 dias)** e permita notificações no Chrome. O vínculo expira após 30 dias e não prorroga o login. Para desativar, desmarque a opção ou use Sair da TV. Fechar uma aba mantém a inscrição. Se a sessão expirar, reabra a TV pelo Assistente para atender.

O servidor usa a inscrição do Chrome e o serviço Google FCM. Três segundos após a entrada do iniciador, verifica a autorização atual e tenta um único aviso para cada dispositivo inscrito de quem ainda não recebeu o convite na página. O corpo enviado é vazio. A notificação genérica é criada pelo navegador e não traz nomes. Ela pode chegar depois de uma chamada curta. Não envia WhatsApp nem mensagens agendadas.

A entrega depende de HTTPS confiável, permissão, conexão do servidor e do aparelho com o serviço de notificações e execução em segundo plano do Chrome. O Android define som e vibração. O navegador não seleciona o toque telefônico do Android. O modo silencioso, Não perturbe, restrições de bateria e parada forçada podem impedir o aviso audível.

Os testes simulam o envio HTTP e a entrega local ao navegador após fechar a página. Ainda é necessário testar a entrega real e o som no aparelho com a aba fechada e com a tela bloqueada.

## Histórico das versões anteriores

## Tela de preparação das chamadas

Sobre a versão 0864e2e, execute `python3 tela.py tela` como urbano para atualizar apenas tv.js. Para desfazer execute `python3 tela.py desfazer-tela`. Nenhum serviço precisa reiniciar. Abra a TV novamente após terminar a chamada atual.

O botão abre #chamadas na mesma aba. A biblioteca fica oculta enquanto o usuário escolhe os participantes e o tipo de chamada. **Voltar à TV FSJ** e o comando Voltar do navegador preservam o formulário na sessão. Iniciar ou atender abre #chamada e, ao encerrar, a TV reaparece.

## Toque de mídia e botão verde

Na versão dc4c662, com a TV e as chamadas fechadas, execute como urbano após conferir o hash do script salvo como som.py.

    python3 som.py som && systemctl --user restart fsj-tv-espectador.service

Para reverter apenas esta atualização, use `python3 som.py desfazer-som && systemctl --user restart fsj-tv-espectador.service`. O serviço de TV perde as sessões em memória ao reiniciar. Abra a TV pelo Assistente novamente.

O botão **Chamadas de vídeo e voz** mantém a posição anterior com fundo verde e letras brancas. No celular destinatário, pressione **Ativar e testar toque** e confira se ouve dois sinais. Mantenha a mesma página visível. O navegador reproduz o WAV local pelo canal de mídia e tenta Web Audio se houver falha. O teste também está disponível no convite, sem aceitar a chamada. O estado de reprodução do navegador não garante que os sinais sejam audíveis no aparelho.

## Toque, tela da chamada e saída em grupo

Na instalação que já recebeu a posição móvel de 5b41d64, execute como urbano, sem chamadas ou sessões de TV em andamento, usando o novo script salvo como toque.py.

    python3 toque.py toque && systemctl --user restart fsj-reserva.service

A atualização troca apenas tv.js e calls.py. O Espectador lê tv.js a cada abertura. Para voltar à versão 5b41d64 use `python3 toque.py desfazer-toque && systemctl --user restart fsj-reserva.service`. Mantenha a cópia original do backup.

Com a página do espectador aberta e visível, toque em **Ativar e testar toque** se o navegador bloquear o áudio automático. Confira o sinal de teste e o volume de mídia. O toque do convite dura até 45 segundos e para ao atender ou recusar. Não há garantia de toque em segundo plano, com a tela bloqueada ou com a TV fechada.

Ao entrar na chamada, a tela #chamada substitui a TV na mesma aba. Finalizar ou voltar encerra a participação local. Contam apenas participantes conectados. Em dupla a sala fecha para ambos. Em grupo os demais continuam, mesmo se o iniciador sair. A gravação do iniciador cessa quando ele sai. A ação explícita **Finalizar para todos** do Proprietário que iniciou a sala continua distinta de **Finalizar**. Nenhum privilégio é transferido.

## Atualização de posição sobre a versão dfd2a29

Como urbano, execute `python3 integrar.py posicao` para alterar somente tv.js. A operação verifica a versão anterior e o backup. Para restaurar somente a posição anterior execute `python3 integrar.py desfazer-posicao`. Abra a TV novamente após concluir qualquer chamada em andamento. Nenhuma reinicialização é necessária.

## Preparação no Debian

Como urbano, com o backup original no diretório pessoal e Python 3.9 ou superior, execute no diretório que contém integrar.py

    python3 integrar.py

O comando cria uma pasta temporária no diretório pessoal para inspeção. Não altera os serviços. Para identificar os processos da instalação, sem exibir argumentos ou segredos, use

    systemctl list-units --type=service --state=running --no-pager | grep -Ei 'fsj|reserva|espectador'
    find "$HOME" -type f -name owner_proxy.py -print

## Aplicação em ambiente de homologação

Confira os diretórios e as unidades reais antes de aplicar. O processo do espectador precisa executar owner_proxy.py, compartilhar a raiz de dados do Reserva e acessar a chave privada local criada com modo 0600 pelo usuário de execução. O proxy usa a conexão HTTPS já configurada para o Reserva em loopback. Se os serviços usarem usuários diferentes, interrompa a aplicação até ajustar o acesso específico à chave. Nunca torne a chave pública. O instalador precisa de permissão de escrita sobre os arquivos de destino.

Use uma instância separada ou uma janela sem chamadas, sessões de TV, envios ou edições em curso. Reiniciar perde as salas e sessões em memória. Defina RESERVA e ESPECTADOR como os diretórios ativos contendo server.py e owner_proxy.py respectivamente. Defina UNIDADE_RESERVA e UNIDADE_ESPECTADOR com os nomes confirmados pelo administrador. O instalador recusa arquivos divergentes e não reinicia processos.

    python3 integrar.py aplicar "${RESERVA:?}" "${ESPECTADOR:?}" &&
    sudo systemctl restart "${UNIDADE_RESERVA:?}" "${UNIDADE_ESPECTADOR:?}" &&
    systemctl is-active "$UNIDADE_RESERVA" "$UNIDADE_ESPECTADOR"

Entre novamente pelo botão TV FSJ. Os arquivos da tela são servidos sem cache. Nenhum APK é necessário. Para reverter na mesma janela, restaure os seis arquivos e reinicie as mesmas unidades. A chave local fica inativa após a reversão.

    python3 integrar.py reverter "${RESERVA:?}" "${ESPECTADOR:?}" &&
    sudo systemctl restart "${UNIDADE_RESERVA:?}" "${UNIDADE_ESPECTADOR:?}"

## Testes

Em ambiente de desenvolvimento com Chromium, Playwright, openssl e Python, execute python3 teste.py CAMINHO_DO_BACKUP. O teste usa SQLite e sessões fictícias, câmera e microfone simulados, HTTPS local e transporte HTTP na conexão interna de teste. Substitui os módulos externos library_videos, tv_library_form e maria_bridge ausentes do backup por funções vazias. Não testa o login central, certificados da VM, cartaz ou integrações externas. PARCIAL significa que a mídia remota continua pendente.

Na VM, use duas contas e aparelhos separados. Verifique a biblioteca, o cartaz, reprodução e retorno antes e depois das chamadas. Teste Proprietário e cada perfil autorizado nos dois sentidos, chamada entre perfis, voz, vídeo, recusa, alternância de câmera e microfone, finalização, revogação e conta sem autorização. Confirme áudio e imagem nos dois aparelhos na rede interna e depois em redes distintas. A conexão direta existente não possui servidor TURN. Verifique a gravação do Proprietário com consentimento em sala criada por ele e o aviso nos convidados. Confira que o gravador não aparece nos demais perfis e que tarefas e navegação continuam iguais. Registre os resultados antes de aprovar.
