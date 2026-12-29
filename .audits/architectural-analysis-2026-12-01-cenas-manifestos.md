# Cenas e manifestos previstos — conferência e execução

Escopo: todos os84 manifestos previstos na staging, considerando as oito cenas novas de Meu Jeito e suas24 previsões. A análise inicial e seu inventário histórico ficam preservados abaixo.

Execução concluída em produção em02/12/2026, fonte 01ef34e39fa68cef78212fd37acbef079156cbd6, PR312. Retiradas29 cenas e três quizzes sem uso,50 comandos e seis conexões exclusivos; mantidos52 cenas/67 previsões e copy-vs-original/lives por uso real. Fontes/derivados atuais e repertório sincronizados; autoria/geradores/prévia antigos retirados. Corpus produtivo63, dez manifestos atualizados; nenhum curso cadastrado importado, editado ou publicado.

CI oficial46801183949 aprovado nos17 grupos, plano46801183956 vazio e ondas46807806621/46808824002 aprovadas. Sete serviços saudáveis e Jornada4. Aceite normal Comunidade/Construir → Kids/Meu quarto: zero erros de console, modelos/vitrine/texturas visíveis e46/82 GET R2 todos200. Probes readonly finais:10 casas/218 instâncias preservadas,297/304 cursos, zero referências aos32 IDs retirados, zero alterações de cargas/metadados ou escrita pelos probes.

Código presente na staging antes da promoção; fechamento de histórico/recibos no PR317, sem alterar seu código funcional ou sobrescrever Famílias. Deploy staging segue seu CI. Próxima integração local pelo checkout limpo sistema-zero-staging-parity; checkout compartilhado54/WIP preservado. Testes e geração pesados somente no GitHub. [Plano e recibos atuais](../docs/plans/2026-12-01-quarto-cenas-staging.md).

As constatações, contagens e pendências nas seções seguintes descrevem o levantamento inicial de01/12, anterior à execução.

## Fonte correta e defasagem local

A staging remota consultada é `984273efaa1263ad73eaf4e70f57b0405e0b43aa`. O checkout compartilhado está em `da7d0d3f45f330ce7709d22ae238bef4b41abe53`. A comparação de história encontrou54 commits exclusivos locais e297 exclusivos remotos; essas contagens identificam commits, não funcionalidades. Existem alterações locais de certificados, documentação, testes e outra frente. Portanto, a atualização integral exige reconciliação; não é um simples fast-forward. Nenhum reset/stash/merge foi feito.

O local tem80 manifestos em21 pastas de cursos. A staging remota tem**84 manifestos em23 pastas**. O inventário abaixo usa a revisão remota por Git, sem substituir trabalho local.

Quatro manifestos previstos estão ausentes do checkout local:

- [docs/aulas-interativas/construtor/a-tartaruga/tartaruga-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/a-tartaruga/tartaruga-aula-1.manifesto.json)
- [docs/aulas-interativas/construtor/a-tartaruga/tartaruga-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/a-tartaruga/tartaruga-aula-2.manifesto.json)
- [docs/aulas-interativas/construtor/minha-primeira-peca/minha-peca-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/minha-primeira-peca/minha-peca-aula-1.manifesto.json)
- [docs/aulas-interativas/construtor/minha-primeira-peca/minha-peca-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/minha-primeira-peca/minha-peca-aula-2.manifesto.json)

Além deles, os oito manifestos de Meu Jeito têm revisão posterior na staging. O local conserva14 referências a cenas genéricas antigas; a revisão adotada usa **oito cenas novas `jeito-*` e24 cenas de previsão**. As oito cenas novas estão vinculadas a manifestos e ficam fora da lista de candidatas à remoção. A revisão editorial644806e7 usada na promoção de código tem os mesmos vínculos novos.

## Resultado do cruzamento

O catálogo de código comparado é o de produção `a530e0482`, cuja árvore foi promovida em `d31741126`. Foram expandidos tanto `JEITO_SCENE_IDS` quanto o catálogo compartilhado `JEITO_PREDICTION_SCENES`; contar só os literais de ManifestQuiz excluiria incorretamente as24 previsões de Meu Jeito.

| Categoria | Registradas no código | Usadas nos manifestos remotos | Sem referência direta |
| --- | ---: | ---: | ---: |
| Cenas de atividade/experiência |81|50|31|
| Cenas de previsão dos quizzes |70|67|3|

Os84 JSONs foram conferidos:72 são iguais aos arquivos locais lidos, e12 arquivos novos/modificados foram lidos diretamente da revisão remota. Não houve erro de JSON nem ID de cena desconhecido. A leitura estruturada e o cruzamento textual independente do Git coincidiram:71 referências a cenas de atividade e67 referências de quiz. Os36 READMEs locais tiveram seus60 links para manifestos conferidos, sem destino ausente; essa conferência não transforma a versão local antiga na fonte editorial vigente.

| Posto/público | Manifestos na revisão remota |
| --- | ---: |
| Faísca |21|
| Construtor |38|
| Inventor |13|
| Pais |12|
| Total |84|

## Candidatas sem referência direta nos manifestos vigentes

**Ausência de referência nos manifestos: confirmada. Código morto no produto inteiro: ainda não confirmado.** O cadastro do Admin pode conter aulas sem manifesto ou uma revisão anterior; estados salvos e caminhos compartilhados também precisam ser conferidos antes da remoção. Esta análise não consultou os dados de aulas/progresso dos ambientes.

### Treze cenas que deixam de ser referenciadas com o Meu Jeito novo

- `copy-vs-original`
- `fill-stroke`
- `frames`
- `motion-amount`
- `onion-skin`
- `pixel-vector`
- `published-copy`
- `same-rules-new-skin`
- `shading`
- `sheet-vs-sprite`
- `symmetry`
- `two-clocks`
- `unique-names`

Essas cenas apareciam no Meu Jeito local antigo e não aparecem em nenhum dos84 manifestos remotos. Isso não permite retirar seus leitores/execução de um curso antigo ainda publicado sem antes reconciliar esse curso. `layers`, também usado pelo Meu Jeito antigo, continua referenciado por outro curso e **não** é candidata por esse critério.

### Dezoito cenas sem referência nos manifestos locais ou remotos

- `aim`
- `axis-z`
- `camera`
- `camera-3d`
- `circle-collision`
- `contact`
- `cooldown`
- `delta-time`
- `diagonal`
- `enemy-type`
- `entity-state`
- `group-loop`
- `hold-vs-press`
- `lives`
- `mesh`
- `pick-ray`
- `pool`
- `tilemap`

### Três cenas de quiz sem referência

- `jardim-height`
- `jardim-memory`
- `jardim-view`

### O que a limpeza precisa conferir

1. Usar os84 manifestos remotos como base editorial, mantendo Meu Jeito somente com as cenas novas; reconciliar a atualização local sem perder os commits/alterações existentes.
2. Cruzar as34 candidatas com aulas e revisões realmente cadastradas em produção/staging, inclusive rascunhos e retomadas. Registrar dependências concretas de conteúdo antes de remover.
3. Para os casos comprovadamente sem uso, remover registro, seleção no Admin, validação/DTO, despacho do player, motor/perguntas e assets exclusivos. Arquivos compartilhados com cenas em uso precisam de remoção por caso, não exclusão integral. Testes por si só não provam uso de produto, mas componentes, quizzes e imports dinâmicos podem provar dependência.
4. Acrescentar uma guarda de correspondência entre manifestos previstos e catálogos, com tratamento explícito dos casos em preparação/compatibilidade. Qualificar qualquer mudança em workflows do GitHub; nenhuma suíte/build/processo pesado local.
5. Manter publicação/editorial separada da limpeza de código. Uma cena necessária a uma aula publicada só pode sair após sua migração, preservando identidade e progresso.

## Cobertura por curso

| Pasta do curso | Manifestos | Referências de atividade | Referências de quiz |
| --- | ---: | ---: | ---: |
| [construtor/a-tartaruga](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/a-tartaruga) | 2 | 0 | 0 |
| [construtor/estacao-de-reciclagem](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/estacao-de-reciclagem) | 2 | 0 | 0 |
| [construtor/minha-primeira-peca](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/minha-primeira-peca) | 2 | 0 | 0 |
| [construtor/nave-contra-asteroides](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides) | 9 | 15 | 0 |
| [construtor/o-jogo-do-meu-jeito](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/o-jogo-do-meu-jeito) | 8 | 8 | 24 |
| [construtor/patrulha-espacial](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/patrulha-espacial) | 5 | 4 | 0 |
| [construtor/poder-chefao-com-resistencia](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-chefao-com-resistencia) | 2 | 1 | 4 |
| [construtor/poder-escudo-temporario](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-escudo-temporario) | 2 | 1 | 4 |
| [construtor/poder-inimigo-que-atira](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-inimigo-que-atira) | 2 | 1 | 4 |
| [construtor/poder-tiro-triplo](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-tiro-triplo) | 2 | 1 | 4 |
| [construtor/poder-troca-de-arma](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-troca-de-arma) | 2 | 1 | 4 |
| [faisca/a-ilha-do-farol](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/a-ilha-do-farol) | 3 | 4 | 4 |
| [faisca/cade-todo-mundo](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/cade-todo-mundo) | 3 | 2 | 3 |
| [faisca/desafio-primeiro-jogo](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/desafio-primeiro-jogo) | 4 | 5 | 4 |
| [faisca/meu-primeiro-desenho-no-pinta](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/meu-primeiro-desenho-no-pinta) | 1 | 0 | 0 |
| [faisca/o-jardim-secreto](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/o-jardim-secreto) | 2 | 0 | 0 |
| [faisca/poder-a-ponte-apressada](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-a-ponte-apressada) | 2 | 1 | 3 |
| [faisca/poder-moedas-no-caminho](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-moedas-no-caminho) | 2 | 1 | 3 |
| [faisca/poder-o-bau-dos-simbolos](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-o-bau-dos-simbolos) | 2 | 1 | 3 |
| [faisca/poder-o-segredo-da-cabana](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-o-segredo-da-cabana) | 2 | 1 | 3 |
| [inventor/corre-dino](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino) | 13 | 24 | 0 |
| [pais/como-ajudar-seu-filho-autista-nas-frustracoes](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/como-ajudar-seu-filho-autista-nas-frustracoes) | 5 | 0 | 0 |
| [pais/transformando-o-vilao-em-aliado](https://github.com/informach/sistema-zero/tree/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/transformando-o-vilao-em-aliado) | 7 | 0 | 0 |

## Lista completa dos84 manifestos

Os links apontam para o commit remoto auditado, pois o checkout local ainda está na revisão anterior.

| Curso e aula | Manifesto | Atividades | Quizzes |
| --- | --- | ---: | ---: |
| jornada-construtor-extra-2 / aula-1 | [tartaruga-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/a-tartaruga/tartaruga-aula-1.manifesto.json) | 0 | 0 |
| jornada-construtor-extra-2 / aula-2 | [tartaruga-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/a-tartaruga/tartaruga-aula-2.manifesto.json) | 0 | 0 |
| jornada-construtor-missao / aula-1 | [aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/estacao-de-reciclagem/aula-1.manifesto.json) | 0 | 0 |
| jornada-construtor-missao / aula-2 | [aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/estacao-de-reciclagem/aula-2.manifesto.json) | 0 | 0 |
| jornada-construtor-extra-3 / aula-1 | [minha-peca-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/minha-primeira-peca/minha-peca-aula-1.manifesto.json) | 0 | 0 |
| jornada-construtor-extra-3 / aula-2 | [minha-peca-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/minha-primeira-peca/minha-peca-aula-2.manifesto.json) | 0 | 0 |
| nave-contra-asteroides / chuva-de-asteroides | [nave-contra-asteroides-chuva-de-asteroides.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides/nave-contra-asteroides-chuva-de-asteroides.manifesto.json) | 2 | 0 |
| nave-contra-asteroides / comecar-partida | [nave-contra-asteroides-comecar-partida.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides/nave-contra-asteroides-comecar-partida.manifesto.json) | 1 | 0 |
| nave-contra-asteroides / dia-1 | [nave-contra-asteroides-dia-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides/nave-contra-asteroides-dia-1.manifesto.json) | 3 | 0 |
| nave-contra-asteroides / dia-2 | [nave-contra-asteroides-dia-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides/nave-contra-asteroides-dia-2.manifesto.json) | 1 | 0 |
| nave-contra-asteroides / dia-3 | [nave-contra-asteroides-dia-3.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides/nave-contra-asteroides-dia-3.manifesto.json) | 1 | 0 |
| nave-contra-asteroides / dia-4 | [nave-contra-asteroides-dia-4.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides/nave-contra-asteroides-dia-4.manifesto.json) | 2 | 0 |
| nave-contra-asteroides / dia-5 | [nave-contra-asteroides-dia-5.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides/nave-contra-asteroides-dia-5.manifesto.json) | 2 | 0 |
| nave-contra-asteroides / pontos | [nave-contra-asteroides-pontos.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides/nave-contra-asteroides-pontos.manifesto.json) | 1 | 0 |
| nave-contra-asteroides / primeira-nave | [nave-contra-asteroides-primeira-nave.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/nave-contra-asteroides/nave-contra-asteroides-primeira-nave.manifesto.json) | 2 | 0 |
| o-jogo-do-meu-jeito / aula-01 | [meu-jeito-aula-01.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-01.manifesto.json) | 1 | 3 |
| o-jogo-do-meu-jeito / aula-02 | [meu-jeito-aula-02.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-02.manifesto.json) | 1 | 3 |
| o-jogo-do-meu-jeito / aula-03 | [meu-jeito-aula-03.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-03.manifesto.json) | 1 | 3 |
| o-jogo-do-meu-jeito / aula-04 | [meu-jeito-aula-04.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-04.manifesto.json) | 1 | 3 |
| o-jogo-do-meu-jeito / aula-05 | [meu-jeito-aula-05.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-05.manifesto.json) | 1 | 3 |
| o-jogo-do-meu-jeito / aula-06 | [meu-jeito-aula-06.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-06.manifesto.json) | 1 | 3 |
| o-jogo-do-meu-jeito / aula-07 | [meu-jeito-aula-07.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-07.manifesto.json) | 1 | 3 |
| o-jogo-do-meu-jeito / aula-08 | [meu-jeito-aula-08.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-08.manifesto.json) | 1 | 3 |
| jornada-construtor-base-3d / aula-1 | [patrulha-espacial-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/patrulha-espacial/patrulha-espacial-aula-1.manifesto.json) | 1 | 0 |
| jornada-construtor-base-3d / aula-2 | [patrulha-espacial-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/patrulha-espacial/patrulha-espacial-aula-2.manifesto.json) | 1 | 0 |
| jornada-construtor-base-3d / aula-3 | [patrulha-espacial-aula-3.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/patrulha-espacial/patrulha-espacial-aula-3.manifesto.json) | 1 | 0 |
| jornada-construtor-base-3d / aula-4 | [patrulha-espacial-aula-4.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/patrulha-espacial/patrulha-espacial-aula-4.manifesto.json) | 1 | 0 |
| jornada-construtor-base-3d / aula-5 | [patrulha-espacial-aula-5.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/patrulha-espacial/patrulha-espacial-aula-5.manifesto.json) | 0 | 0 |
| jornada-construtor-poder-4 / aula-1 | [chefao-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-chefao-com-resistencia/chefao-aula-1.manifesto.json) | 1 | 3 |
| jornada-construtor-poder-4 / aula-2 | [chefao-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-chefao-com-resistencia/chefao-aula-2.manifesto.json) | 0 | 1 |
| jornada-construtor-poder-1 / aula-1 | [escudo-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-escudo-temporario/escudo-aula-1.manifesto.json) | 1 | 3 |
| jornada-construtor-poder-1 / aula-2 | [escudo-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-escudo-temporario/escudo-aula-2.manifesto.json) | 0 | 1 |
| jornada-construtor-poder-3 / aula-1 | [inimigo-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-inimigo-que-atira/inimigo-aula-1.manifesto.json) | 1 | 3 |
| jornada-construtor-poder-3 / aula-2 | [inimigo-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-inimigo-que-atira/inimigo-aula-2.manifesto.json) | 0 | 1 |
| jornada-construtor-poder-2 / aula-1 | [triplo-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-tiro-triplo/triplo-aula-1.manifesto.json) | 1 | 3 |
| jornada-construtor-poder-2 / aula-2 | [triplo-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-tiro-triplo/triplo-aula-2.manifesto.json) | 0 | 1 |
| jornada-construtor-poder-5 / aula-1 | [arma-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-troca-de-arma/arma-aula-1.manifesto.json) | 1 | 3 |
| jornada-construtor-poder-5 / aula-2 | [arma-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/construtor/poder-troca-de-arma/arma-aula-2.manifesto.json) | 0 | 1 |
| jornada-faisca-base-3d / ilha-aula-1 | [ilha-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/a-ilha-do-farol/ilha-aula-1.manifesto.json) | 1 | 0 |
| jornada-faisca-base-3d / ilha-aula-2 | [ilha-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/a-ilha-do-farol/ilha-aula-2.manifesto.json) | 2 | 0 |
| jornada-faisca-base-3d / ilha-aula-3 | [ilha-aula-3.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/a-ilha-do-farol/ilha-aula-3.manifesto.json) | 1 | 4 |
| cade-todo-mundo / aula-1 | [cade-todo-mundo-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/cade-todo-mundo/cade-todo-mundo-aula-1.manifesto.json) | 1 | 0 |
| cade-todo-mundo / aula-2 | [cade-todo-mundo-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/cade-todo-mundo/cade-todo-mundo-aula-2.manifesto.json) | 1 | 0 |
| cade-todo-mundo / certificado | [cade-todo-mundo-certificado.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/cade-todo-mundo/cade-todo-mundo-certificado.manifesto.json) | 0 | 3 |
| desafio-primeiro-jogo / certificado | [desafio-certificado.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/desafio-primeiro-jogo/desafio-certificado.manifesto.json) | 0 | 4 |
| desafio-primeiro-jogo / dia-1 | [desafio-dia-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/desafio-primeiro-jogo/desafio-dia-1.manifesto.json) | 2 | 0 |
| desafio-primeiro-jogo / dia-2 | [desafio-dia-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/desafio-primeiro-jogo/desafio-dia-2.manifesto.json) | 1 | 0 |
| desafio-primeiro-jogo / dia-3 | [desafio-dia-3.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/desafio-primeiro-jogo/desafio-dia-3.manifesto.json) | 2 | 0 |
| jornada-faisca-extra-2 / aula-1 | [meu-desenho-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/meu-primeiro-desenho-no-pinta/meu-desenho-aula-1.manifesto.json) | 0 | 0 |
| jornada-faisca-missao / aula-1 | [aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/o-jardim-secreto/aula-1.manifesto.json) | 0 | 0 |
| jornada-faisca-missao / aula-2 | [aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/o-jardim-secreto/aula-2.manifesto.json) | 0 | 0 |
| jornada-faisca-poder-3 / aula-1 | [ponte-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-a-ponte-apressada/ponte-aula-1.manifesto.json) | 1 | 2 |
| jornada-faisca-poder-3 / aula-2 | [ponte-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-a-ponte-apressada/ponte-aula-2.manifesto.json) | 0 | 1 |
| jornada-faisca-poder-1 / aula-1 | [moedas-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-moedas-no-caminho/moedas-aula-1.manifesto.json) | 1 | 2 |
| jornada-faisca-poder-1 / aula-2 | [moedas-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-moedas-no-caminho/moedas-aula-2.manifesto.json) | 0 | 1 |
| jornada-faisca-poder-4 / aula-1 | [simbolos-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-o-bau-dos-simbolos/simbolos-aula-1.manifesto.json) | 1 | 2 |
| jornada-faisca-poder-4 / aula-2 | [simbolos-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-o-bau-dos-simbolos/simbolos-aula-2.manifesto.json) | 0 | 1 |
| jornada-faisca-poder-2 / aula-1 | [cabana-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-o-segredo-da-cabana/cabana-aula-1.manifesto.json) | 1 | 2 |
| jornada-faisca-poder-2 / aula-2 | [cabana-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/arquivados/poder-o-segredo-da-cabana/cabana-aula-2.manifesto.json) | 0 | 1 |
| corre-dino / aula-01 | [corre-dino-aula-01.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-01.manifesto.json) | 4 | 0 |
| corre-dino / aula-02 | [corre-dino-aula-02.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-02.manifesto.json) | 3 | 0 |
| corre-dino / aula-03 | [corre-dino-aula-03.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-03.manifesto.json) | 2 | 0 |
| corre-dino / aula-04 | [corre-dino-aula-04.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-04.manifesto.json) | 2 | 0 |
| corre-dino / aula-05 | [corre-dino-aula-05.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-05.manifesto.json) | 2 | 0 |
| corre-dino / aula-06 | [corre-dino-aula-06.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-06.manifesto.json) | 1 | 0 |
| corre-dino / aula-07 | [corre-dino-aula-07.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-07.manifesto.json) | 1 | 0 |
| corre-dino / aula-08 | [corre-dino-aula-08.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-08.manifesto.json) | 1 | 0 |
| corre-dino / aula-09 | [corre-dino-aula-09.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-09.manifesto.json) | 2 | 0 |
| corre-dino / aula-10 | [corre-dino-aula-10.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-10.manifesto.json) | 1 | 0 |
| corre-dino / aula-11 | [corre-dino-aula-11.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-11.manifesto.json) | 2 | 0 |
| corre-dino / aula-12 | [corre-dino-aula-12.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-12.manifesto.json) | 2 | 0 |
| corre-dino / aula-13 | [corre-dino-aula-13.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-13.manifesto.json) | 1 | 0 |
| como-ajudar-seu-filho-autista-nas-frustracoes / como-ajudar-seu-filho-autista-nas-frustracoes-aula-1 | [como-ajudar-seu-filho-autista-nas-frustracoes-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/como-ajudar-seu-filho-autista-nas-frustracoes/como-ajudar-seu-filho-autista-nas-frustracoes-aula-1.manifesto.json) | 0 | 0 |
| como-ajudar-seu-filho-autista-nas-frustracoes / como-ajudar-seu-filho-autista-nas-frustracoes-aula-2 | [como-ajudar-seu-filho-autista-nas-frustracoes-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/como-ajudar-seu-filho-autista-nas-frustracoes/como-ajudar-seu-filho-autista-nas-frustracoes-aula-2.manifesto.json) | 0 | 0 |
| como-ajudar-seu-filho-autista-nas-frustracoes / como-ajudar-seu-filho-autista-nas-frustracoes-aula-3 | [como-ajudar-seu-filho-autista-nas-frustracoes-aula-3.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/como-ajudar-seu-filho-autista-nas-frustracoes/como-ajudar-seu-filho-autista-nas-frustracoes-aula-3.manifesto.json) | 0 | 0 |
| como-ajudar-seu-filho-autista-nas-frustracoes / como-ajudar-seu-filho-autista-nas-frustracoes-aula-4 | [como-ajudar-seu-filho-autista-nas-frustracoes-aula-4.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/como-ajudar-seu-filho-autista-nas-frustracoes/como-ajudar-seu-filho-autista-nas-frustracoes-aula-4.manifesto.json) | 0 | 0 |
| como-ajudar-seu-filho-autista-nas-frustracoes / como-ajudar-seu-filho-autista-nas-frustracoes-aula-5 | [como-ajudar-seu-filho-autista-nas-frustracoes-aula-5.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/como-ajudar-seu-filho-autista-nas-frustracoes/como-ajudar-seu-filho-autista-nas-frustracoes-aula-5.manifesto.json) | 0 | 0 |
| transformando-o-vilao-em-aliado / transformando-o-vilao-em-aliado-aula-1 | [transformando-o-vilao-em-aliado-aula-1.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/transformando-o-vilao-em-aliado-aula-1.manifesto.json) | 0 | 0 |
| transformando-o-vilao-em-aliado / transformando-o-vilao-em-aliado-aula-2 | [transformando-o-vilao-em-aliado-aula-2.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/transformando-o-vilao-em-aliado-aula-2.manifesto.json) | 0 | 0 |
| transformando-o-vilao-em-aliado / transformando-o-vilao-em-aliado-aula-3 | [transformando-o-vilao-em-aliado-aula-3.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/transformando-o-vilao-em-aliado-aula-3.manifesto.json) | 0 | 0 |
| transformando-o-vilao-em-aliado / transformando-o-vilao-em-aliado-aula-4 | [transformando-o-vilao-em-aliado-aula-4.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/transformando-o-vilao-em-aliado-aula-4.manifesto.json) | 0 | 0 |
| transformando-o-vilao-em-aliado / transformando-o-vilao-em-aliado-aula-5 | [transformando-o-vilao-em-aliado-aula-5.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/transformando-o-vilao-em-aliado-aula-5.manifesto.json) | 0 | 0 |
| transformando-o-vilao-em-aliado / transformando-o-vilao-em-aliado-aula-6 | [transformando-o-vilao-em-aliado-aula-6.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/transformando-o-vilao-em-aliado-aula-6.manifesto.json) | 0 | 0 |
| transformando-o-vilao-em-aliado / transformando-o-vilao-em-aliado-aula-7 | [transformando-o-vilao-em-aliado-aula-7.manifesto.json](https://github.com/informach/sistema-zero/blob/984273efaa1263ad73eaf4e70f57b0405e0b43aa/docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/transformando-o-vilao-em-aliado-aula-7.manifesto.json) | 0 | 0 |

Evidências estruturadas locais: `.cache/scene-manifest-audit-20261201/authoritative-metadata.json` e `git-revisions.json`. O plano de comparação local/remoto está em `docs-sync-plan.json`, com estado PREPARED_NOT_APPLIED; inclui uma exclusão remota de projeto antigo e preserva as alterações locais detectadas. Nenhuma sincronização foi executada por esta análise.
