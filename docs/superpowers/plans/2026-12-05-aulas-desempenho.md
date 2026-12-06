# Desempenho das aulas — investigação e entrega

**Objetivo:** tornar as aulas rápidas e previsíveis, preservando projetos, regras de acesso e os
resultados reais dos objetivos. Requisito da Helena em 05/12/2026, válido em staging e produção.

**Execução:** inline, com investigação sistemática, medição antes/depois e uma causa por alteração.
Testes, builds, navegação automatizada e processamento pesado somente no GitHub ou serviços remotos.

## Prioridade e estado

1. **Salvamento adiado até concluir objetivos e desempenho, por decisão da Helena em 05/12:**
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

- [x] Capturar a versão publicada de cada serviço/runtime antes de otimizar; recibos privados preservados.
- [x] Perfil inicial executado no GitHub com projeto oficial sem dados do aluno, separando
  navegador, documento, jogo pronto e passos. Evidência:
  [47550560264](https://github.com/informach/sistema-zero/actions/runs/47550560264).
  O workflow temporário `Aulas — perfil de desempenho` e `jardim-perfil.ts` estão no ramo
  `diagnose/jardim-saida-20261205`, não em main. Para uma nova candidata, portar o ensaio para
  o ramo dessa candidata e executá-lo lá; não presumir um comando disponível em main.
  A qualificação exata da imagem foi integrada na PR 331 e publicada; ver o registro final abaixo.
- [ ] Medir frio/quente e repetir o antes/depois no mesmo ambiente e cenário. Três amostras
  identificam fases; percentis de aceite precisam de amostra maior, no mínimo 20 execuções.
- [ ] Medir clique → feedback, clique → editor/página utilizável, verificar → resposta e resposta
  → próxima ação disponível. Não usar apenas healthcheck, tempo de API ou carregamento do chunk.
- [ ] Para cada alteração, registrar fonte, cenário, fase dominante, resultado anterior/posterior,
  bytes, memória, tentativas/falhas e preservação de veredictos/arquivos. Uma causa por commit.
- [ ] Incluir rede/CPU limitadas nos testes remotos, identificando a simulação; conferir com
  aparelhos atendidos quando disponíveis, sem apresentar emulação como prova de hardware real.
- [x] Publicar esta entrega independente após a qualificação; conferir recibos, objetivos e latência.
  Acompanhar desempenho contínuo e os limites de primeira execução/abertura ainda abertos.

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

## Primeira entrega publicada — histórico de 05/12/2026

- Relato veio do computador de uma criança: limpeza de processos locais não explica a lentidão remota.
- PR 331 integrada; fonte de produção `c2daf84abfe12b1d2a76958e01c0cf344b55c596`. CI final
  `47565720937`, imagem `47565222167`, livro `47565736087`, todos aprovados.
- Onda `47571187667`: Members/Auth/Admin/Kids/Comunidade publicados e predecessores retirados.
  Executor publicado primeiro em staging (`47571208371`) e depois produção (`47572211744`), mesma
  imagem imutável e configurações Python/bindings preservados. Credencial temporária removida.
- Objetivos em produção: Gamerzinho **6/6** duas vezes pela rota normal; Jeffrey **9/9**. Ensaios
  administrativos não persistentes, sem substituir projetos ou conceder progresso/recompensas.
- Cache: apenas salvar novamente causava outra execução. Antes, **55.811/50.242 ms**; depois,
  **50.705/185 ms**, 6/6 em ambas. No projeto 2D de Jeffrey, **29.214/328 ms**, 9/9 em ambas.
  Compilação validada e cópia capturada determinam a identidade;
  código/regras/perfil continuam invalidando o resultado. Prazo de dez minutos, até 200 resultados.
- Executor: uma cena por vez. Comparação final alternada, quatro pares: **48.028 → 44.851 ms**.
  Vinte candidatas corretas: mediana **44.654,5 ms**, p95 **45.619 ms**. Concorrência de mundos foi
  recusada; o caso `sem-guarda` já passa na régua anterior e permanece uma limitação separada.
- Livro: base mais leve, alta resolução mantida; 18 leituras/viradas/tela cheia aprovadas nas três
  simulações, incluindo as duas páginas novas a 3072 px em retina. Não é prova em aparelhos reais.
- Navegação publicada: usa progresso já persistido da resposta, associado às props confirmadas pelo
  React e à revisão/sequência atuais. A leitura posterior continua autoritativa e a professora
  mantém a abertura das partes ao vivo.
- Código nas duas stagings. A implantação dos aplicativos da staging segue dependente do CI da
  outra frente; o backend ainda `61c448e4…` não recebeu esta entrega. Na rota da aula, o ensaio
  privilegiado respondeu 500 antes da execução. O componente remoto foi conferido separadamente
  com as regras publicadas e o projeto preservado: cinco objetivos nativos aprovados. Não confundir
  essa prova com aceite integral do aplicativo da staging.

## Segunda entrega publicada — estado atual

- [x] PR 333 integrada em main `1425773742b0b7d21ace6f3e4cbb95f06803ac14`, árvore idêntica ao
  head qualificado `8f64ea6e…`; CI completo `47582687355` e plano `47582687363` aprovados.
- [x] Dois processos isolados somente no clássico sem captura com navegação 3D. Mesmos objetivos,
  relógios e observações. Imagem `47580191294`: 20 corretos, três renomeados, nove negativos;
  quatro pares, mediana **45.198 → 29.887,5 ms**. Outras doze execuções de Ilha/Moedas 3D passaram
  em `47586937002`. O executor menor, 2D, Pro e capturas conservam suas políticas.
- [x] Livro desenha sob demanda e repousa depois das animações. Edge/Windows remoto, duas escalas:
  seis leituras completas e zero quadros em repouso na candidata (`47582682205`); cinco testemunhas
  antigas completas e uma falha preservada. Câmera, luzes e virada reais conferidas em `47584295043`.
- [x] Runtime qualificado publicado staging→produção (`47587767486`/`47588590129`), mesma imagem
  imutável nas duas classes, rollout/variáveis/bindings conferidos. Credencial temporária removida.
- [x] Admin/Kids/Comunidade publicados (`47589631694`), SUCCESS em `1425773742…`, predecessores
  REMOVED. Members/Auth permanecem em `c2daf84a…`; esta segunda onda não mudou o backend.
- [x] Rota normal de produção, ensaio administrativo sem persistência: Jardim **6/6**, primeira
  **31.637 ms**, repetição **181 ms**; Jeffrey **9/9**, primeira **29.304 ms**, repetição **231 ms**.
  Projetos preservados; nenhum progresso ou recompensa concedido pelo ensaio.
- [x] Código integrado nas duas stagings preservando outras frentes: runtime `f7cac71985` local /
  `eeb80f25ed` remota; livro `35cb8e0f37` local / `f519fa2b30` remota. Main é ancestral da remota
  após `51b87d8aba`. Não confundir integração de código e runtime com implantação dos aplicativos
  de staging da outra frente. Prova de componente de staging: **5/5**, **35.260 ms**.
- [x] Documentação atualizada com medições e limites. Meta de primeira verificação, abertura
  utilizável real e p95 continuam em aberto. Salvamento permanece adiado por decisão da Helena.

## Próximas pendências de desempenho

1. Reduzir as primeiras verificações: **31,6 s no 3D** ainda não atende à meta de 15 s;
   a primeira conferência 2D de Moedas também custou **29,3 s**. Reaproveitamento não resolve esse custo.
2. Medir e otimizar abertura utilizável do Estúdio, livro e interações com condições de rede/CPU
   identificadas. Metas de 5/2 s e feedback de 150/300 ms ainda não estão comprovadas integralmente.
3. Acompanhar p95 e falhas reais; manter a exigência de desempenho a cada promoção. Não extrapolar
   amostras sintéticas pequenas para todos os aparelhos e redes das famílias.
4. Retomar o salvamento somente na próxima avaliação combinada: a lentidão é hipótese contributiva,
   não causa comprovada. Registro específico em `docs/qa/2026-12-05-jardim-3d.md`.

Detalhes, limites e recibos em `docs/qa/2026-12-05-aulas-desempenho.md`. Os itens de medição acima
continuam abertos deliberadamente; esta publicação não encerra toda a investigação de desempenho.
