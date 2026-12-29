# Integração do remoto f005 com o Multiplayer

## Árvore e alcance

Lote congelado de `13233ec91` com `f005b6a8b1c8cd1d9b5fc2653615f7a8ca2bcbe5`. Nenhum deploy ou banco compartilhado. O objetivo é manter a implementação do Multiplayer compatível com a proposta Família/Kids/Escola atual, preservando contratos e dados publicados.

Entraram do remoto o marcador privado de cursos do sujeito, a prova de equivalência das cópias históricas da Jornada, a evolução das telas do Família e a proteção do Blockly contra o despacho de um canvas já descartado. A revisão desta frente concentrou-se na composição, fronteiras de identidade, persistência e compatibilidade do Multiplayer; não é uma revisão editorial das imagens e apostilas de cursos que também vieram do remoto.

## Resolução e histórico

- Duas notas de CLAUDE foram unidas, preservando tanto a autoridade financeira interna quanto a lista privada do aluno.
- O lock incorporou a dependência de testes declarada pelo Família, com instalação congelada no CI.
- A prova de Helpdesk passou a usar a fixture que pertence ao Auth. Ela substitui corretamente a correção anterior de mistura de versões do Drizzle: operações, colunas e migrador do Auth permanecem no pacote proprietário.
- O teste dos recados dos responsáveis mudou de Kids para Família. Foi preservada no caminho novo a correção que responde 404 nos dois leitores concorrentes de um filho sem permissão, evitando que um 503 acidental concorra com o resultado esperado.
- O schema Members recebeu somente as duas tabelas publicadas novas além do delta local já revisto. Guardar um curso não concede matrícula, progresso ou hospedagem. A equivalência exige prova `contentMirror`, recusa ambiguidade e não infere direitos por nome/slug.

O histórico publicado tem **241 entradas**. Os SQL e o journal foram preservados exatamente. Num checkout próprio do CI, o script oficial `db:generate` gerou novamente as 21 tabelas locais, seguido das 17 migrations customizadas, emitidas pelo gerador na ordem anterior e com seus corpos SQL idênticos. Os snapshots e horários não foram escritos à mão.

Resultado: **259 migrations de Members**, com delta `0241` e guardas `0242` a `0258`. Payments conserva suas 45 entradas. As fronteiras dos ensaios foram deslocadas pelas duas entradas publicadas, conservando seu significado: 241 antes do hosting, 256 antes do ponto de acesso e 257 antes das notificações financeiras. A contagem revisada continua falhando fechado se outra migration for acrescentada sem revisão.

Geração oficial: árvore `c21777915da7853445d727f0b7d78c30173344f2`, [run 47334165822](https://github.com/informach/sistema-zero/actions/runs/47334165822), aprovado. O patch de 42 arquivos foi recebido como artefato, conferido por SHA-256 e restrito aos caminhos de migrations/manifesto/arquivo de fontes antes de aplicar. Digest: `90889b88a9e3e1be790dbf765ce2662a05329335a084b6f3e74e9f650079c5f7`.

## Evidências e limites

1. **Histórico estático:** oito casos aprovados, 538 asserções, conferindo cada SQL publicado, cada guarda reemitido e a ordenação dos quatro donos inventariados.
2. **Banco real descartável:** o recibo aplicou as 259 entradas Members e as cinco Multiplayer. A frente principal comparou todos os hashes e horários com os arquivos atuais. [Recibo da execução](MP-09-banco-familia-20261204-f005.json).
3. **Fundação e regressões:** na árvore `3506cbd322655ff4f193883a9f20893fd9675244`, [run 47335966841](https://github.com/informach/sistema-zero/actions/runs/47335966841), 618 testes aprovados, sem skips, incluindo kernel, cliente, SQL, primeira concessão financeira, Auth/Helpdesk, cursos salvos e equivalências. O job terminou reprovado porque um caso estático não encontrou `docs/superpowers` na cópia reduzida de QA; nenhum dos 618 casos falhou. O mesmo caso foi executado isoladamente sobre os planos completos e passou: uma prova, quatro asserções, saída 0. Não se apresenta esse job como integralmente verde.
4. **Geração e tipos do dono:** nessa mesma árvore, os oito checks oficiais de geração e o typecheck completo de Multiplayer passaram. Nada precisou ser regenerado fora do histórico Members.
5. **Navegador dos recados:** na árvore `51e20e5e9c2c5f37ab094ac70f850525e46280fe`, [run 47335132436](https://github.com/informach/sistema-zero/actions/runs/47335132436), o job das duas telas Kids/Família passou com fontes e CSS reais em cinco larguras. Seu transporte é controlado e não é prova de autorização Auth/SQL, que tem bateria separada.
6. **Tipos globais:** árvore `ac8d1cbae712cb54c6be8e2dfc69a4b3d8c3c474`, [run 47337109497](https://github.com/informach/sistema-zero/actions/runs/47337109497). Os quatro grupos passaram, cobrindo todos os workspaces descobertos. Não foi removido nenhum pacote para obter esse resultado.

As rodadas iniciais identificaram lacunas do checkout reduzido do QA: patch de dependência, provas de jogos Python, planos e manifestos usados pelo typecheck. Os arquivos exigidos foram restaurados; não se suprimiu teste, não se relaxou tipo e não se retirou validação do CI normal. A redução só elimina material comercial sem participação nas verificações selecionadas. O workflow temporário não será promovido ao produto.

O ensaio de banco é mais amplo que o teste estático isolado. Os 618 resultados positivos e a correção da ausência do plano são apresentados separadamente para preservar os limites da evidência. Este lote também não substitui um CI geral final da release nem o aceite online das MP-30 à MP-38.

## Continuidade

As MP-30 à MP-38 permanecem abertas. A ligação real do SDK ao Jogo 2D está em uma worktree distinta, com capacidade nativa privada e testes do motor; não faz parte das evidências acima. A MP-41 recém-recebida está pendente de revisão. O achado de concorrência na coleta exige reprodução no kernel; a marca na fixture não é tratada como correção do kernel.
