# Chamadas web para homologação

A versão usa o botão TV FSJ já existente. A seção recolhida **Chamadas de vídeo e voz** aparece acima de **Selecione uma pasta** no celular e abaixo da biblioteca no desktop. A posição é comum aos perfis autorizados da tela Espectador, inclusive Executor e Gestor. O modo celular considera a identificação móvel do navegador ou largura de até 850 px. Mantenha a TV aberta para receber convites. A captura só começa após iniciar ou atender. O painel reaproveita o formulário e o WebRTC do Proprietário. O gravador e o envio de gravações ficam fora do código gerado para os demais perfis.

O gerador confere o manifesto e os 13 arquivos de 20/12/2026. Produz cinco arquivos modificados. Permanecem intactos o código do painel do Proprietário, o CallHub, o proxy do Proprietário, os cadastros, os serviços de tarefas e as configurações de rede. O servidor recebe ações delimitadas pelo canal local assinado, com a identidade da sessão, verifica o cadastro ativo e a autorização videos_chamadas e compartilha as salas existentes. A permissão de câmera e microfone fica limitada à própria origem da página /espectador.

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

Entre novamente pelo botão TV FSJ. Os arquivos da tela são servidos sem cache. Nenhum APK é necessário. Para reverter na mesma janela, restaure os cinco arquivos e reinicie as mesmas unidades. A chave local fica inativa após a reversão.

    python3 integrar.py reverter "${RESERVA:?}" "${ESPECTADOR:?}" &&
    sudo systemctl restart "${UNIDADE_RESERVA:?}" "${UNIDADE_ESPECTADOR:?}"

## Testes

Em ambiente de desenvolvimento com Chromium, Playwright, openssl e Python, execute python3 teste.py CAMINHO_DO_BACKUP. O teste usa SQLite e sessões fictícias, câmera e microfone simulados, HTTPS local e transporte HTTP na conexão interna de teste. Substitui os módulos externos library_videos, tv_library_form e maria_bridge ausentes do backup por funções vazias. Não testa o login central, certificados da VM, cartaz ou integrações externas. PARCIAL significa que a mídia remota continua pendente.

Na VM, use duas contas e aparelhos separados. Verifique a biblioteca, o cartaz, reprodução e retorno antes e depois das chamadas. Teste Proprietário e cada perfil autorizado nos dois sentidos, chamada entre perfis, voz, vídeo, recusa, alternância de câmera e microfone, finalização, revogação e conta sem autorização. Confirme áudio e imagem nos dois aparelhos na rede interna e depois em redes distintas. A conexão direta existente não possui servidor TURN. Verifique a gravação do Proprietário com consentimento em sala criada por ele e o aviso nos convidados. Confira que o gravador não aparece nos demais perfis e que tarefas e navegação continuam iguais. Registre os resultados antes de aprovar.
