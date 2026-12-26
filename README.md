# Assistente FSJ

Sistema de gestão de tarefas da Fazenda São José.

**Proprietário identificado: Urbano Possidônio de Carvalho Junior.**

Software proprietário. Não há licença pública ou aberta. Uso externo, cópia integral ou parcial, modificação, distribuição, comercialização e integração do material próprio dependem de autorização prévia e expressa, por escrito, de Urbano, respeitadas as permissões legais e contratuais aplicáveis.

Leia [LICENSE](./LICENSE) e [COPYRIGHT.md](./COPYRIGHT.md). Dependências e serviços de terceiros permanecem sujeitos às suas próprias licenças e contratos. A condição de supervisor concede somente consulta às demandas atribuídas; não transfere administração ou titularidade do software.

## Publicação e acesso ao código

O repositório permanece público para a hospedagem atual. Os termos do GitHub permitem visualizar e fazer fork de repositórios públicos. A licença proprietária não bloqueia tecnicamente downloads nem revoga essas permissões. A conversão do repositório para privado exige verificar a continuidade do GitHub Pages antes de alterar sua visibilidade.

## Operação

A base operacional é o PostgreSQL na VM Debian, acessado pela API nativa. A entrada individual oficial encaminha à VM, e a TV e a rotina das 7h usam serviços locais. O GitHub mantém as fontes, os testes e a documentação; publicação de fontes não equivale à aplicação na VM.

Manual vigente: [Manual de operação e manutenção](./docs/MANUAL-OPERACAO-MANUTENCAO.md). Toda melhoria deve atualizar este manual e a documentação do módulo na mesma entrega, distinguindo publicação, instalação e validação.

- Automação diária: [automation/README.md](./automation/README.md).
- Folgas e feriados: [docs/folgas-semana-feriados.md](./docs/folgas-semana-feriados.md).
- Supervisores: [docs/supervisores-demandas.md](./docs/supervisores-demandas.md).

O Proprietário permanece com o acesso administrativo existente. A identificação de titularidade fica vinculada ao cadastro de Urbano e à sua conta autenticada, em um registro único protegido no banco. Este registro administrativo não equivale a certificado do INPI ou prova conclusiva de direitos sobre componentes de terceiros.

## Regras permanentes e prevenção de regressões

**Referência obrigatória:** [REGRAS_PERMANENTES_FSJ.md](./REGRAS_PERMANENTES_FSJ.md), especialmente a norma **FSJ-ACESSO-001**. Identificação do link, perfil e autorizações atuais precedem a escolha independente do layout Celular/Desktop. Links individuais não são bloqueados pela data de envio; restrições operacionais continuam valendo.

**Verificação automática:** [tests/fsj-acesso.test.mjs](./tests/fsj-acesso.test.mjs) é executado pelo [workflow FSJ — Regras permanentes de acesso](./.github/workflows/fsj-acesso-regressao.yml) em alterações na branch principal e solicitações de integração. Para executar localmente: `node --test tests/fsj-acesso.test.mjs`.

Os testes estáticos não substituem a validação de autorização no PostgreSQL e nas APIs nativas da VM, os testes reais de links antigos, a verificação do APK e os testes com usuários reais. A publicação na branch principal só fica impedida por falhas quando a proteção de branch exigir o status do workflow.
