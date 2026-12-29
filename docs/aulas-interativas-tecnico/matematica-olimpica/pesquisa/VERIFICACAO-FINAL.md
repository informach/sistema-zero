# Verificação local da preparação matemática

Registro da revisão anterior. A revisão completa posterior está em [revisão e integração](../REVISAO-E-INTEGRACAO.md), com novos testes e simulados reorganizados. Os números e limites abaixo descrevem o estado anterior às correções dessa revisão.

Estado conferido em 12/12/2026. Os materiais permanecem locais; os manifestos não significam publicação nem vídeos já gravados.

## Correção da função visual

As propostas de enfileirar apresentam peças espalhadas e suas resoluções apresentam uma única fila horizontal, inclusive com cinco e seis peças. O tamanho e o espaçamento são calculados pela quantidade. As sequências mantêm o bloco e a ordem na mesma linha. As coleções finais de juntar/retirar preservam a quantidade resultante.

O verificador editorial inclui 17 verificações dessas relações: quatro propostas espalhadas com resolução em fila única, oito coleções finais e cinco sequências. No computador, 12 atividades do Faísca usam uma etapa de organização com peças antes de contar. O painel de representação tem 12 colunas; atingir a borda não muda a peça automaticamente para outra fila. Um teste conserva nove símbolos numa única linha.

## Documentos

- 33 PDFs e 33 arquivos Word renderizados no Microsoft Word: 4346 páginas em cada conjunto, sem diferenças de paginação.
- Medição em todas as páginas de conteúdo: zero elementos fora da folha, zero páginas vazias além da capa ilustrada, zero caracteres de substituição e zero invasões de rodapé detectadas. O relatório inclui imagens e texto; a medição não substitui a inspeção visual.
- Inspeção visual de amostras: nove capas, aberturas/seções, primeiras aulas das sete faixas, casos das formações adultas, proposta e solução com cinco peças, solução com seis peças e mapa de estudo do Word Explorador. As amostras ficam em `tmp/matematica-olimpica/inspecao-documentos/`.
- Corrigida uma página vazia na apostila Word Explorador: a quebra de página passou a pertencer ao primeiro parágrafo da próxima seção, sem um parágrafo de quebra que pudesse transbordar.

[Medições dos documentos](verificacao-documentos.json), [limites no navegador](auditoria-layout.json), [renderização no Word](renderizacao-word.json).

## Conteúdo e integração

- Cursos: 253 aulas e 1214 partes de vídeo planejadas; zero erros no validador V5.
- Importações de atividades: 128 arquivos, 3139 entradas verificadas e 54 casos de peças, sem erros. As entradas incluem as mesmas oficinas avulsas e em bibliotecas; não representam 3139 atividades distintas.
- Questões autorais de prática: 2169, sendo 1618 fechadas e 551 abertas. Referência independente recalcula 750; as demais têm revisão editorial, sem alegação de recálculo independente de cada variante.
- Simulados: 16, com 306 questões; 288 itens de alternativas conferidos quanto a unicidade e resposta. Os discursivos têm rubricas autorais para revisão humana.
- Programa cumulativo: 537 vínculos para aulas na própria faixa, sem lacunas registradas na matriz de prática. Isso demonstra presença editorial, não domínio do aluno nem calibração de dificuldade.

## Código e experiências

- Testes de ilustrações, interações e estado do painel: 16 passaram, zero falhas.
- QA dos módulos e do curso de pais desta frente: 29 passaram, zero falhas.
- Biome: nove arquivos de código/teste conferidos, sem correções pendentes.
- TypeScript do Admin e Community Kids: ambos concluíram com código de saída zero.
- Testes em navegador dos quatro laboratórios locais e do painel de representação: passaram. No painel foram conferidos fila única, mover/girar/desfazer, arrasto e teclado, retomada local, descrição anexada à resposta e visualização de 390 px com ampliação sem transbordar a página.

Comandos e evidências de dados estão em [produção e validação](../PRODUCAO-E-VALIDACAO.md). A prévia do painel usa o mesmo componente React integrado ao player; o rascunho auxiliar permanece no aparelho. A montagem nativa e as respostas seguem o fluxo persistido da plataforma.

## Resultado da suíte geral do repositório

`bun test docs/aulas-interativas-tecnico/qa`: **1584 passaram e três falharam**, em 1587 testes de 56 arquivos. As três falhas pertencem a outras frentes:

- Curso de pais `educacao-financeira`: estrutura de arquivos exigida pelo teste.
- Curso de pais `educacao-financeira`: referência de autoria/palestra no texto público.
- `A Tartaruga`: arquivos gerados não correspondem ao gerador atual.

Registro: `tmp/matematica-olimpica/qa-final.log`. Esses materiais foram preservados, inclusive a frente OLITEF em andamento. Não declarar que a suíte geral está inteiramente verde.

## Etapas de produção ainda pendentes

Escolha entre Helena e Júlio, gravação dos vídeos, síntese com a voz do Zap no ElevenLabs e associação dos áudios, hospedagem/integração persistida dos quatro laboratórios HTML, ensaio com alunos, importação remota e publicação. Os PDFs são apoios opcionais. A preparação principal é vídeo e prática interativa no computador.
