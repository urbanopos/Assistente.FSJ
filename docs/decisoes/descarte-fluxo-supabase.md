# FSJ-LEGADO-SUPABASE-001 — Registro técnico de retirada

Em 26/12/2026 o Proprietário substituiu a marcação preventiva por autorização de eliminar os processos e arquivos exclusivamente vinculados ao fluxo hospedado. O PostgreSQL da VM é a única base operacional. Este documento é controle de retirada, não orientação para operação do fluxo anterior.

## Escopo da retirada no repositório

Base de recuperação Git: `fcee1512c375aa8466e417eb806012f6b76bbeb2`. Leitura de 479 arquivos de código/configuração/documentação legíveis, sem erro de leitura, para verificar referências. Tratam-se de fontes e agendamentos da árvore corrente; o histórico Git não é reescrito. Os seguintes arquivos deixam a árvore corrente nesta alteração:

- `automation/emergency-agent/README.md`
- `automation/emergency-agent/component.mjs`
- `automation/emergency-agent/diagnosticar-identidade.mjs`
- `automation/emergency-agent/github-state.py`
- `automation/emergency-agent/worker.mjs`
- `automation/whatsapp-caption-v2/Instalar-FSJ-Legenda-Web.ps1`
- `automation/whatsapp-caption-v2/LEIA-ME.txt`
- `automation/whatsapp-caption-v2/card-bundle.mjs`
- `automation/whatsapp-caption-v2/fsj-access-caption.mjs`
- `automation/whatsapp-caption-v2/fsj-emergencia-legenda.mjs`
- `automation/whatsapp-caption-v2/test-caption.mjs`
- `automation/whatsapp-caption-v2/test-emergency.mjs`
- `automation/whatsapp-delivery-policy-v3/Instalar-FSJ-Continuidade.ps1`
- `automation/whatsapp-delivery-policy-v3/LEIA-ME.txt`
- `automation/whatsapp-delivery-policy-v3/core-cycle.txt`
- `automation/whatsapp-delivery-policy-v3/fsj-delivery-policy.mjs`
- `automation/whatsapp-delivery-policy-v3/fsj-emergencia-legenda.mjs`
- `automation/whatsapp-delivery-policy-v3/fsj-send-daily.mjs`
- `automation/whatsapp-delivery-policy-v3/test-emergency.mjs`
- `automation/whatsapp-delivery-policy-v3/test-policy.mjs`
- `automation/whatsapp-delivery-policy-v3/test-send-daily.mjs`
- `automation/whatsapp-web-only/Atualizar-Backups-FSJ-Web.ps1`
- `automation/whatsapp-web-only/Instalar-FSJ-Retorno-Web.ps1`
- `automation/whatsapp-web-only/LEIA-ME.txt`
- `automation/whatsapp-web-only/core-cycle.txt`
- `automation/whatsapp-web-only/fsj-access-caption.mjs`
- `automation/whatsapp-web-only/fsj-delivery-policy.mjs`
- `automation/whatsapp-web-only/fsj-emergencia-legenda.mjs`
- `automation/whatsapp-web-only/fsj-send-daily.mjs`
- `automation/whatsapp-web-only/test-emergency.mjs`
- `automation/whatsapp-web-only/test-send-daily.mjs`
- `.github/workflows/tarefas-7h.yml`
- `.github/workflows/disparo-emergencial.yml`
- `.github/workflows/disparo-automatico.yml`
- `automation/autocheck.mjs`
- `automation/diagnose-today.mjs`
- `automation/emergency-worker.mjs`
- `automation/install-autocheck.ps1`
- `automation/install-emergency.ps1`
- `automation/run.mjs`
- `automation/run-retries.mjs`
- `automation/install-five-retries.cjs`
- `automation/install-send-repair.cjs`
- `automation/send-repair.test.cjs`
- `tests/emergency-action.test.mjs`

Foram ajustados o pacote de testes e os testes ligados exclusivamente ao executor retirado; as verificações de interface e autorização com dados fictícios permanecem. O GitHub Pages e suas entradas individuais, os módulos comuns, a lógica SQL reutilizável, funções portadas, testes e fontes mistas ficam protegidos. Os nomes históricos de variáveis e rotas não são, sozinhos, indício de uso externo. A execução do timer Debian e a aplicação da retirada na VM e no Windows não são comprovadas por alteração do GitHub. Nenhuma exclusão de registros, banco, objetos, segredos ou histórico. Nenhuma mensagem enviada.

## Pendente nos equipamentos

A VM e o Windows exigem inventário de instalações, processos, dependências e caminhos reais. Confirmar que nem serviços ativos, nem timers, tarefas ou clientes usam o arquivo antes de apagá-lo. A tarefa Windows FSJ-Tarefas-07h tinha estado Disabled em 25/12; conferir novamente antes de removê-la. O primeiro envio real pelo timer nativo está pendente de evidência. Não modificar a configuração de operação atual, TV, permissões, dados ou rotina nativa. Não remover backups recuperáveis nem fontes necessárias a reconstruir a instalação.

A triagem detalhada anterior está no histórico deste arquivo (commit de base acima). Referências mistas e instalações cuja classificação não foi comprovada ficam em inspeção, sem eliminação por nome ou extensão.
