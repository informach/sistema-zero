# Desempenho das aulas — investigação e entrega

**Objetivo:** tornar as aulas rápidas e previsíveis, preservando projetos, regras de acesso e os
resultados reais dos objetivos. Requisito da Helena em 05/12/2026, válido em staging e produção.

**Execução:** inline, com investigação sistemática, medição antes/depois e uma causa por alteração.
Testes, builds, navegação automatizada e processamento pesado somente no GitHub ou serviços remotos.

## Prioridade e estado

1. **Salvamento adiado até concluir objetivos e desempenho, por decisão da dona em 05/12:**
   a saída pelo menu perdeu animação/mensagem e renomeação; a família já refez. Projeto atual e
   evidências preservados privadamente. Retomar a reprodução depois desta entrega. Lentidão
   contribuir para sair antes de salvar continua sendo hipótese, não causa confirmada.
2. **P0 — objetivo de memória:** causa identificada em `core/learning/collection-memory.ts`.
   Guarda independente dentro da decisão era ignorada. Candidata com 34 testes específicos
   aprovados, integrada em staging local/remoto; PR 329 integrada em main e implantada; ensaio oficial não persistente em produção: 6/6.
3. **P0 — verificar e continuar:** medir fila/aquecimento, preparação de modelos, navegador,
   carregamento do jogo, ações dos objetivos, gravação da evidência e atualização da navegação.
   Não diminuir verificações, pular critérios ou concluir em nome do aluno para aparentar rapidez.
4. **P1 — abrir Estúdio e partes:** separar tempo de API, bytes recebidos, chunks, admissão,
   armazenamento/hidratação, Blockly, modelos e primeira prévia utilizável. Conservar o mesmo
   editor quando a parte usa o mesmo trabalho, sem escritores atrasados nem cópias divergentes.
5. **P1 — livro 3D:** separar autorização/R2/cache da marca d'água, download, pdf.js, primeira
   textura e primeira página legível. Preservar privacidade, marca d'água e as opções de leitura.
6. **P1 — impedir recorrência:** incluir evidências de desempenho na promoção e regressão remota
   nos fluxos afetados. Conferir a candidata exata e o artefato efetivamente implantado.

## Linha de base observada em produção

- Telemetria Railway da rota do Jardim 3D: p95 reportado de 30.000 ms nos buckets consultados.
  Esse valor é agregado; não o tratar como teto de duração ou estatística de todas as aulas.
- Log HTTP individual: verificação devolveu **424 após 69.848 ms**, em 05/12 às 17:32:53 UTC.
- Ensaio oficial não persistente com o projeto preservado: **57.164 ms**, status 200; cinco dos
  seis objetivos aprovados. O ensaio de autoria inclui capturas e não equivale à rota do aluno.
- Members: CPU máximo 0,0462 núcleo e memória máxima 0,4242 GB na amostra de três horas.
  Kids: CPU máximo 0,0396 núcleo e memória máxima 0,7294 GB. Isso não mostra saturação desses
  dois serviços; não exclui espera de dependências, executor ou bloqueio na página.
- Sentry não retornou spans de Members na janela consultada. Ausência de spans não demonstra
  ausência de lentidão; usar timings explícitos e logs HTTP.
- Conteúdo persistido do bloco Estúdio do Jardim: aproximadamente 68 kB no 3D e 290 kB no 2D.
  Não confundir esses bytes com tamanho de chunks, modelos resolvidos ou resposta final da aula.

## Método e provas

- [ ] Capturar a versão publicada de cada serviço/runtime antes de otimizar.
- [x] Perfil inicial executado no GitHub com projeto oficial sem dados do aluno, separando
  navegador, documento, jogo pronto e passos. Evidência:
  [47550560264](https://github.com/informach/sistema-zero/actions/runs/47550560264).
  O workflow temporário `Aulas — perfil de desempenho` e `jardim-perfil.ts` estão no ramo
  `diagnose/jardim-saida-20261205`, não em main. Para uma nova candidata, portar o ensaio para
  o ramo dessa candidata e executá-lo lá; não presumir um comando disponível em main.
  A qualificação permanente da imagem está em preparação na PR 331 e ainda precisa ser integrada.
- [ ] Medir frio/quente e repetir o antes/depois no mesmo ambiente e cenário. Três amostras
  identificam fases; percentis de aceite precisam de amostra maior, no mínimo 20 execuções.
- [ ] Medir clique → feedback, clique → editor/página utilizável, verificar → resposta e resposta
  → próxima ação disponível. Não usar apenas healthcheck, tempo de API ou carregamento do chunk.
- [ ] Para cada alteração, registrar fonte, cenário, fase dominante, resultado anterior/posterior,
  bytes, memória, tentativas/falhas e preservação de veredictos/arquivos. Uma causa por commit.
- [ ] Incluir rede/CPU limitadas nos testes remotos, identificando a simulação; conferir com
  aparelhos atendidos quando disponíveis, sem apresentar emulação como prova de hardware real.
- [ ] Publicar correções independentes após a qualificação; acompanhar logs, erros e latência.

## Critério de aceite permanente

Novos recursos devem apresentar evidência de que não degradam a abertura, edição, salvamento,
retomada e continuidade das aulas já existentes. A comparação usa condições equivalentes e o
SHA candidato, com cold/warm separados. Regressão sem resolução em fluxo afetado impede promoção.

Metas iniciais de engenharia, a validar na linha de base de referência: feedback ao gesto até
150 ms; próxima ação disponível até 300 ms após resposta autoritativa; livro legível/editor
utilizável em até 5 s frio e 2 s quente; verificação 3D completa até 15 s fria e 10 s quente.
São metas para orientar a redução medida, não uma promessa universal de hardware ou rede.
Uma etapa que não atingir a meta fica explicitamente aberta; não apagar validações para caber.

## Arquivos e fronteiras

- `packages/member-shell/src/components/lesson-sections.tsx` e
  `components/studio/section-project-check.tsx`: atualização da navegação com progresso autoritativo.
- `packages/member-shell/src/components/studio/studio-block.tsx`, `packages/studio/src/persistence/`
  e `state/`: abertura, edição, flush e retorno ao mesmo documento.
- `packages/members/src/application/learning/section-progression.service.ts` e
  `infrastructure/gateways/studio-runtime-checker.ts`: avaliação, fila/cache e persistência.
- `packages/studio-runtime/runtime/check-objectives.mjs`: execução isolada e custo de cada fase.
- `packages/member-shell/src/components/ebook/` e `server/private-delivery.ts`: primeira página,
  marca d'água privada e cache por identidade.
- `docs/ambientes-e-fluxo.md`: contrato de promoção com requisito permanente de desempenho.

Nenhuma otimização será declarada concluída apenas por análise estática ou troca de mensagens de
carregamento. Preservação de dados e funcionalidade continua sendo condição do aceite.

## Atualização operacional — 05/12, após a decisão de prioridade

- Relato de lentidão originou-se no computador de uma criança. Processos locais antigos não
  explicam esse relato; sua limpeza não é evidência de correção de desempenho do produto.
- Objetivos: Farol publicado e conferido nos quatro destinos; Jardim 3D publicado com CI completo
  e ensaio oficial preservado 6/6. Nenhum progresso foi concluído pela manutenção.
- Perfil GitHub: execução atual de cinco objetivos 3D leva aproximadamente 53–55 s;
  início de browser quente ~0,12 s, cada mundo pronto ~3,3 s, restante em navegação e ações.
- Experimento com três mundos foi recusado por reprovar projeto correto. Dois mundos com menor
  rasterização mediram ~33–37 s, mas ainda dependem de qualificação exata antes de publicação.
- A matriz identificou um caso `sem-guarda` que também passa no executor anterior. A testemunha
  falha nos dois: não atribuir o comportamento à otimização nem alterar silenciosamente a régua.
- Livro: amostra inicial controlada, PDF oficial de ~1,9 MB, primeira textura 6.516 ms vs. 5.833 ms
  ao reduzir rasterização base; não é medição da rede real de uma família nem aceite de produção.
- Navegação: o cliente descartava `sectionProgress` confirmado na resposta e aguardava refresh.
  A candidata usa o recibo da mesma revisão e mesmas seções, conservando revisão nova, mudança de
  perfil e abertura da professora. Testes específicos antes: falha testemunhada; após: aprovados.
  A implantação dessa candidata ainda está pendente e não acelera por si só o executor 3D.

Salvamento permanece documentado separadamente em `docs/qa/2026-12-05-jardim-3d.md`.
