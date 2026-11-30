# Execução da fase 1 — famílias

A direção autorizou em 29/11/2026 a implementação da fase 1 inteira, seguindo o plano e o levantamento da staging após a revisão dos lotes 1–19. Este é o controle de execução; os documentos de proposta e seus planos continuam fontes de requisitos, sem serem apresentados como funcionalidades prontas.

## Fontes e ordem de decisão

1. Decisões da direção nesta conversa.
2. [Levantamento da staging corrigida](../../familias-e-escolas/revisao-staging-fase1/levantamento-fase1.md).
3. [Plano completo da fase 1](../../superpowers/plans/2026-11-29-fase-1-familias.md), com o adendo do levantamento onde a base histórica era exclusivamente main.
4. [Proposta técnica](../../familias-e-escolas/proposta-tecnica/README.md), comercial e diretrizes visuais referenciadas pelo plano.

O [registro estruturado](execucao.json) acompanha as 21 tarefas, suas dependências e provas. Tarefa implementada, testes aprovados e oferta liberada são estados distintos. Não avançar o estado de uma tarefa por quantidade de arquivos ou pela existência de um schema.

## Regras de execução

- Checkout isolado, sem reset, stash, limpeza ou alteração do índice da árvore compartilhada. Integração somente em staging; produção exige autorização expressa posterior.
- Conservar as correções dos 13 achados da revisão. A [evidência de fechamento](revisao-fechamento.json) registra CI global/rollout aprovados e saúde posterior. Isso não aprova automaticamente a implementação posterior da fase 1.
- Fluxos familiares funcionam com Institutions indisponível. Modelos institucionais existentes são preservados para F2/F3.
- Nenhuma ativação pública da nova oferta antes de P1-21 e dos aceites de conteúdo, preço, fiscal, mídia e UX. A área dos responsáveis permanece no Kids; saída do aluno adulto pertence à fase 2.
- Testes locais leves e focados, um processo por vez. Suítes completas, tipos, builds e E2E rodam no GitHub. SQL exige PostgreSQL real descartável.
- Toda alteração de contrato identifica produtor, consumidores, autorização, erro e retomada. Core não importa documentos, serviços ou frameworks.
- Acompanhamento contínuo, sem pedir nova autorização para cada tarefa já incluída no plano. Registrar bloqueios concretos e continuar os trabalhos independentes.

## Situação do registro

P1-01, P1-02, P1-03 e P1-04 estão em andamento. Há contratos compartilhados, persistência e convites familiares, além da fonte e persistência de preços/cotações e da decisão de direitos positivos/continuidade. O [registro do catálogo](catalogo-cotacoes.md) descreve os endpoints, as provas e as limitações atuais. O [adendo de contratos de continuidade](contratos-continuidade.md) delimita o trabalho próprio sem liberar o editor inteiro. Nenhuma das 21 tarefas está integralmente encerrada: leitores, admissão, exclusão, direitos positivos, cotação/checkout, demais fluxos, interface e homologação continuam no plano. As novas rotas de família ainda não foram registradas na aplicação pública. A implementação integral inclui engenharia, conteúdo e operação; artefatos editoriais sem ensaio não equivalem a publicações vendáveis.


O [catálogo e suas cotações](catalogo-cotacoes.md) registram as ofertas em rascunho, APIs e tela administrativa de famílias. O [roteiro de migração da identidade](migracao-identidade.md) descreve a coorte congelada e a execução retomável. Esses blocos possuem provas próprias e não representam conclusão da fase inteira.
