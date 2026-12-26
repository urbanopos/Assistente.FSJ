# Envio diário e Disparo Emergencial — arquitetura operacional

O envio automático às 7h (America/Recife) está instalado na VM Debian, com o timer `fsj-whatsapp-07h-vm.timer` e o serviço `fsj-whatsapp-07h-vm.service`. Código instalado em `/opt/fsj-whatsapp-operacional`, estado privado em `/var/lib/fsj-whatsapp-operacional`, configuração privada fora do código. O banco `fsj_operacional_vm` é consultado pela API local. O timer estava ativo no retorno de 26/12/2026; a próxima execução indicada foi 27/12 às 7h. Entrega real, registro, destinatários e ausência de duplicidade ainda precisam de confirmação.

Inclua funcionários ativos e os demais participantes habilitados no cadastro, respeitando o calendário e as regras autorizadas de elegibilidade. Preserve a sessão vinculada, estado e recibos. Mensagens contêm links Web individuais convencionais pelo endereço oficial; a entrada encaminha à VM. Um cartão PDF, se expressamente autorizado, é somente a porta inicial; interações ocorrem nos formulários Web. O Disparo Emergencial manual permanece no Assistente; conferir destinatário e mensagem antes de concluir o envio.

## Diagnóstico somente leitura
- `systemctl is-enabled fsj-whatsapp-07h-vm.timer`
- `systemctl is-active fsj-whatsapp-07h-vm.timer`
- `systemctl list-timers fsj-whatsapp-07h-vm.timer --all --no-pager`
- `journalctl -u fsj-whatsapp-07h-vm.service --since today --no-pager` (conferir localmente; nunca compartilhar credenciais, links privados ou dados pessoais).

Não iniciar o serviço de envio como teste, não limpar o diário nem repetir um envio incerto. Conferir a conversa e o registro por destinatário. Não reinstalar executores descartados. Módulos comuns desta pasta e testes fictícios permanecem como fonte de regras; o código aplicado na VM é independente e não deve ser sobrescrito por uma cópia do repositório sem comparação e homologação.
