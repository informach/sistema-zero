# CT03 — editor e captura completa no bloco

**Concluído em produção — 30/11/2026.** Este subplano integra a PR307/main `d726d4cd4b6d3e379eab9fb0557f6d479922dfb7`, com árvore da candidata51b qualificada em [11/11 grupos dirigidos](https://github.com/informach/sistema-zero/actions/runs/46499237520), [13/13 oficiais](https://github.com/informach/sistema-zero/actions/runs/46499252151), configuração e equivalência. As três ondas canônicas concluíram, os seis serviços novos estão saudáveis e os seis predecessores foram retirados. O escritor novo é o único ativo; leitores e recuperação históricos permanecem. [Recibo de fechamento](../qa/levantamento-tecnico-2026-11-30/fechamento-codigo-producao.json).

Os relatos intermediários abaixo são históricos da implementação; expressões como WIP, pendente ou sem implantação descrevem a rodada datada, não uma pendência atual deste subplano. Conteúdo de aulas continua na LG03 e Arquipélago/LG10 por último.

Continuação da raiz transacional. Base funcional anterior: 1b0f06b59, 19 testes/tipos/Biome. A prova adicional 46331045550 reproduziu regravação indevida de membros inalterados; a correção 6ea976348 está em qualificação.

## Decisões do host

Usar o EditorScreen existente em sua forma completa, como já ocorre nas missões. PintaApp desativa a janela focal quando há onChange/curadoria/controle de conclusão e pede o documento inteiro; a aula segue essa política. Não criar outro editor regional. O quadro continua sem galeria pessoal, clipboard global ou biblioteca pessoal de paletas.

PintaLesson admite initialDocument (JSON do envelope puro) além da entrada histórica initialAsset. A forma nova é lida por readPintaLessonDocument antes de montar o editor. O modo none continua estritamente em memória; o adaptador de memória passa a conservar PintaWorkshopAsset e anunciar a capacidade nativa adequada. O bloco persistente usa createWorkshopPintaPersistence com namespace explícito e lessonDocument=true. Banco legado não vazio exige adoção explícita da raiz conhecida.

O handle ganha captura assíncrona do documento completo, após flush confirmado. A captura do adaptador persistente usa lessonDocument.capture; a de memória usa a raiz explícita da montagem e suas dependências. Sem editor pronto, sem confirmação, com raiz diferente da que está na tela ou com referência incompatível, não há documento confirmado nem submissão. getAsset/replaceAsset históricos conservam somente sua compatibilidade legada; nenhum consumidor de formatos novos pode serializar por eles.

A revisão confirmada deve avisar o host também nos ramos regional e projetado. O atual AssetChangeReporter roda apenas no contexto legado. Acrescentar um único aviso de documento salvo baseado na identidade de savedAsset, sem evento de abertura/StrictMode. O novo host usa esse aviso; o callback legado permanece como fachada para consumidores antigos.

## Conflito local e continuidade

A recuperação de cópias do EditorScreen não pode trocar silenciosamente a raiz de saída do bloco. O novo host precisa perceber a cópia criada pela autoridade e resolver o documento inteiro pela regra existente da aula: conservar as duas edições, escolher a atual conforme a política de conflito e confirmar a cópia de recuperação antes da troca da raiz. Se uma etapa falhar, o handle não confirma a conta, o envio ou o avanço. Edições feitas enquanto uma gravação falhava continuam na tela e precisam entrar na captura de recuperação.

Não atualizar a base da edição apenas por uma leitura de fundo. A troca da raiz usa a base observada da porta local; reconhecer membros já iguais conserva suas revisões nativas. Uma raiz antiga ainda aberta não pode fazer o produtor subir outro documento sem perceber. A regra precisa ser provada com duas instâncias e, depois, IndexedDB real em navegador no GitHub.

## Ordem

- [x] Ler os testes públicos existentes de PintaLesson e manter seu contrato de memória, isolamento, semeadura, handle, erro e StrictMode.
- [x] Estender a persistência de memória tipada e o boot para o documento completo, com recusa inteira de entrada inválida.
- [x] Acrescentar handle de captura completa e aviso de revisão confirmada para todos os ramos do EditorScreen.
- [x] Conservar o limite antigo enquanto o escritor novo não estiver qualificado. O leitor de rollback precisa saber abrir o documento regional antes da promoção do escritor.
- [x] Provar fonte inicial com peças, regiões/regras e projeção, flush falho, semeadura que preserva rascunho e captura cuja raiz não é a dependência mais recente.
- [x] Integrar conflito e captura da edição viva sem perder o que foi desenhado durante uma gravação.
- [x] Rodar testes e tipos no GitHub e qualificar a montagem do editor em navegador remoto.

## Transporte que deve acompanhar o host

LessonDraftRemote deve repassar formatVersion da conta. O novo envelope requer capacidade de nuvem 8 própria de lesson-pinta, sem elevar a constante legada global do Pinta livre. Publicar primeiro os leitores; só a promoção seguinte muda o escritor. Ao final, remover a escrita histórica da execução ativa e manter apenas sua leitura compatível.

O transporte deve receber o JSON canônico já produzido, sem stringificar uma string ou reconstruir arrays de pixels. A impressão precisa cobrir raiz e dependências. Uma edição de peça não pode ser ignorada porque updatedAt continua igual ao máximo anterior. A fila só pode deduplicar quando relógio e impressão confirmados coincidirem.

Documentos legados de um asset conservam sua impressão v1 calculada pelo mesmo pintaAssetToWire, para não invalidar entregas históricas. Documentos completos novos usam uma regra versionada que cobre o grafo; nomes e relógios de assets são metadados, enquanto nomes/propriedades de objetos, IDs/referências, regras, projeção e conteúdo são autoria. Não remover genericamente todo campo name ou id em profundidade.

A entrega e o modelo inicial continuam exigindo cópia imutável, validação do arquivo e autorização próprias do bloco; uma referência de criação sozinha não prova que o documento é válido. Inspecionar os contratos existentes de GalleryDelivery/Creations e suas provas de armazenamento antes de reutilizá-los. Não confiar em chaves R2 ou alegações de formato fornecidas pelo cliente.

Base de editor qualificada em 878b1f00b / 46334782606 e 43890a3ba / 46337450756. Captura completa, StrictMode, regras/regiões, projeções e falhas locais passaram. Recuperação integral e navegador do fluxo completo continuam pendentes. Não há ativação do escritor 8.
