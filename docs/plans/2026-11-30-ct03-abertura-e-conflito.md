# CT03 — abertura e conflito do documento da aula

Continuação do desenho aprovado em 2026-11-29-ct03-pinta-aulas-design.md. A tela usará a autoridade existente do bloco, com raiz explícita e uma recuperação atômica no mesmo banco. A decisão entre aparelho, conta e entrega continua em decideLessonDraftSeed; não há um segundo algoritmo de prioridade ou fila de upload.

1. Preparar um adaptador de documento completo sobre lessonDocument. Adotar histórico somente por ID conhecido ou quando houver um único desenho; nunca escolher por data. Falha na leitura não significa banco vazio.
2. Ler o rascunho remoto com o transporte já qualificado. Conferir formato e protocolo antes do download. Capturar a base local antes da espera remota e exigir CAS ao substituir ou guardar a recuperação. Só reconhecer a revisão da conta depois da confirmação local.
3. Conservar a versão substituída em replaceRemembering e a alternativa remota em rememberRecovery. A troca usa swapRecovery, sem o segundo banco legado. O banco antigo fica apenas como fonte histórica de migração; nunca recebe novas escritas.
4. No conflito com editor montado, exigir save=true antes de qualquer leitura/troca/marca. Se falhar, manter a instância e sua edição viva. Após gravação confirmada, preservar a alternativa e aplicar a regra existente de primeiro contato. Nunca engolir a falha e remontar por cima.
5. Provar abertura a frio, raiz com peça mais recente, migração ambígua recusada, versões futuras sem download, troca atômica, erro de disco e edição de outra aba durante o download. Usar a persistência e o codec reais; todos os testes e tipos no GitHub.

Esta etapa prepara a ligação do host. Modelo inicial imutável, todos os consumidores e captura de arquivo da edição viva continuam requisitos da CT03 antes da ativação única final.

Implementação inicial 8ab3164ab / 46355994936: quatro dos nove novos casos passaram; cinco falharam somente porque a asserção incluiu o símbolo de proveniência local, que é exclusivo da sessão e não pertence ao conteúdo. Conferido o diff completo das falhas; as novas comparações usam structuredClone, mantendo todos os campos/buffers de conteúdo. Aplicado o patch de formatação exato do runner.

Arquivo da edição viva em implementação: o handle captura raiz e mapas ligados da memória, com dependências imutáveis admitidas antes da montagem; não consulta o catálogo mais recente nem confirma salvamento. Novo teste troca a peça em outra aba, edita regras, exige recusa do salvar e verifica que o arquivo preserva regra viva + peça observada. Referência nova sem dependência admitida é recusada inteira, conservando a instância. Ainda não qualificado nem conectado ao download do host.

A rodada 46355994936 terminou: SQL e os cinco tipos aprovados. Nova contraprova para a seleção de recuperação durante o download ainda exige falha vermelha: o host precisa ligar também a revisão da posição de recuperação observada antes de buscar bytes, não apenas a base ativa. Não declarar resolvido antes dessa prova e da correção da porta existente.

Contraprova 57b980b8d / 46356591697: os nove casos de abertura/conflito passaram; as duas provas novas de seleção da recuperação falharam com promessa resolvida em vez de recusa. No editor, a nova prova também confirmou um problema real: o autosave local de um asset não verificava a base completa das dependências e confirmou a raiz após a peça mudar. A correção candidata liga o autosave da aula ao replace da autoridade completa, mantendo base confirmada por instância e impedindo mistura/fork silencioso. O arquivo da edição viva permanece separado de confirmação.

A recuperação passa a aceitar a base opcional da posição alternativa, capturada antes do download. O mesmo guard da porta exige essa revisão no início e no commit; null significa posição observada vazia. Os chamadores históricos continuam com seu contrato anterior; o host completo sempre passa a observação. Corrigida também a asserção readonly do novo teste de arquivo portátil e aplicada a formatação exata da rodada. Nova qualificação integral obrigatória.

Migração histórica candidata usa apenas listAllAssets/getReadIssues na fonte antiga, identifica raiz por ID ou único desenho, e confirma a recuperação nova com expectativa de posição vazia. Não cria outro gravador nem apaga a fonte antiga. Provas novas cobrem migração única, leitura concorrente com nova recuperação e recusa de múltiplas raízes por relógio.

Rodada 62a2ba253 / 46357463789: produtor/abertura/conflito/migração 46/46, SQL 17/17 e os cinco tipos passaram. As duas contraprovas de recuperação agora recusam a troca concorrente. As duas falhas restantes do editor incluíam somente símbolos de proveniência de sessão nas asserções de conteúdo; as comparações completas foram ajustadas. Formatação remota aplicada; a rodada inteira ainda não é verde.

Próxima candidata substitui no host o fluxo de asset por documento completo: usa a autoridade da aula, recuperação atômica, rascunho selado, revisão publicada explícita, pedido idempotente pequeno e confirmação da conta antes da entrega. O download usa a captura viva e o arquivo portátil existente; reload não ocorre após falha ao salvar. O leitor compartilhado da própria entrega/cadeia acompanha o BFF já implementado. Não há ativação em produção; modelo do professor, consumidores/arte JS/Python e navegador real continuam pendentes.

A porta ganhou confirm(basis) para revalidar raiz e todas as dependências após o codec, sem escrever outra revisão. Produtor e captura confirmada usam essa prova; a nova contraprova executa o produtor anterior 62a2ba253 no GitHub para exigir a falha com peça alterada e raiz igual.

O ensaio de UI reutiliza a única fixture HTTP e os serviços/BFF reais. Exercita editar regras, salvar, entregar referência pequena, continuar sem alterar a cópia entregue, esvaziar o contexto local e reabrir a continuação. Usa DOM descartável no GitHub; não substitui o ensaio posterior de Chromium, arte ou linguagens. Abertura offline preserva o local sem nova leitura de entrega; cancelamento não vira ausência de rascunho. Ainda não executado.

Fonte dd67661a8 / 46359039732: o percurso da tela real passou (editor + nuvem + entrega + continuação + contexto local vazio), assim como produtor/abertura/conflito 49/49, editor 24/24 e HTTP da nuvem 4/4. A contraprova do produtor 62a2ba253 falhou exatamente por aceitar JSON antigo após a peça mudar; o novo caso passou na candidata. Demais provas funcionais e SQL passaram; tipos em andamento. A falha do job funcional ficou somente na formatação; aplicado o patch exato em arquivos desta integração. Não declarar o workflow inteiro verde antes da fonte formatada e de todos os tipos.

Fechamento de 46359039732: SQL e os cinco tipos aprovados. A única falha foi a formatação do job funcional; patch aplicado. A fonte formatada seguinte precisa dos sete jobs integrais, antes de tornar-se baseline.
