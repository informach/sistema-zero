# MP-11: checkpoint da política temporal

Histórico do checkpoint. O [aceite final da MP-11](MP-11.md) registra a revisão e a conferência de 03/12/2026.

Código: `277583ebd`. Core, projeção SQL e consulta financeira interna implementados e revisados. A tarefa permanece aberta até o aceite integrado dos contextos de autorização. Não houve push, deploy ou mudança de catálogo/contrato em produção. MP-12 pode consumir estes contratos de dados; o fluxo financeiro completo ainda depende de MP-12 e MP-13.

## Política e consistência

As capacidades individual e Multiplayer são calculadas separadamente, com união dos períodos efetivamente cobertos. Um período futuro não cobre um buraco atual. Sobreposição e contiguidade estendem a cobertura; o cálculo não usa o maior vencimento de todas as compras. O merge de intervalos conserva origem, versão e benefícios; a união entre fontes ocorre no cálculo de cobertura.

Multiplayer termina em T, inclusive no instante T. Individual termina em T mais doze meses de calendário, pelo utilitário UTC canônico da plataforma, incluindo clamp e ano bissexto. Prazo nulo precisa ser explícito; ausência de dado não vira vitaliciedade. A transição do legado exige uma data absoluta aprovada separadamente. O repositório ainda não atribui essa transição automaticamente.

A projeção usa os locks de conta e perfil existentes. Seleciona a maior versão de cada fonte, preserva fontes independentes e trunca a cobertura na revogação efetiva. **Cada versão normalizada precisa conter o snapshot completo dos períodos/capacidades da fonte; não é um delta parcial.** O produtor de MP-13 deve cumprir esse contrato. Estados/capacidades/fontes desconhecidos falham fechados.

O hash semântico inclui as fontes e a fence, sem usar o instante de cada consulta. Assim rightsEpoch avança quando o direito muda, não a cada renovação do lease. O vencimento conhecido já acompanha a decisão; recheckAt nunca ultrapassa quinze segundos ou a próxima fronteira. O relógio é lido depois da espera por locks. Fence de exclusão é terminal e também bloqueia a graça individual. Uma réplica antiga não sobrescreve uma política de versão futura.

Projeção e outbox são transacionais. A falha na outbox desfaz a projeção. Consultas concorrentes com os mesmos fatos conservam uma época e evento. O índice gerado `0183_studio_hosting_source_snapshot` atende à seleção por perfil, conta, fonte e versão. O histórico do ensaio Members tem 184 migrações; reaplicação preserva o histórico anterior.

## API e limites deste checkpoint

`POST /members/internal/authorize-execution` é privado, exige serviço e credencial configurados e responde com `private, no-store`. Não há rota correspondente no registro real da borda pública. Usa a composição de produção, com Auth, Hub, armazenamento privado e SQL reais; não um serviço de autorização inventado pelo teste. Uma decisão válida pode ter HTTP 200 e `allowed:false`; consumidores precisam conferir a decisão.

O modo solicitado deve corresponder ao armazenado na revisão. O leitor de metadados aceita o envelope versionado de execução; apenas o campo ausente caracteriza uma revisão individual legada. Campo nulo, inválido ou de versão futura não vira individual. O writer de MP-31 deverá derivar e vincular o envelope ao artefato imutável compilado no servidor. Ainda não existe uma publicação Multiplayer completa produzida por esse writer.

A resposta financeira não admite participante nem cria sala. O endpoint atual bloqueia espaços não públicos; MP-14 deve integrar ActorContext e autorização contextual de família/instituição, sem tratar um ID de instituição no body como vínculo provado. MP-17/25 consomem as decisões com fences e limites temporais; MP-26 liga a hibernação aos players. Esses aceites não são substituídos pelo teste financeiro.

## Evidência

- Fundação ampliada: 114 testes e 49.682 asserções, zero falhas, 22 arquivos. Depois dos últimos ajustes do leitor e da renovação, o conjunto HTTP/inventário foi repetido: cinco testes e 27 asserções, zero falhas.
- Política Core e contratos da borda: 76 testes e 648 asserções, zero falhas. Inclui oito casos temporais, validação do envelope e ausência de exposição das duas rotas privadas.
- SQL e HTTP da política: nove testes e 41 asserções, zero falhas. Inclui períodos futuros, revogação independente, data de revogação futura, fonte ilimitada explícita, fence terminal, concorrência, rollback, relógio após lock e proteção de versão futura.
- HTTP usa publicação e autoria reais da infraestrutura descartável. Ao renovar, volta a liberar a mesma publicação/revisão, sem republicar o artefato. Perfil arquivado falha fechado. Não cria matrículas. As fontes financeiras desses testes são fatos normalizados válidos, não pagamentos reais nem uma prova do ciclo financeiro ainda pendente de MP-13.
- Core completo e Multiplayer servidor/testes: typechecks passaram. O typecheck focado Members inclui a composição real da hospedagem e passou. A composição principal apenas chama essa factory e injeta o resultado na rota existente. O typecheck global Members continua com a limitação de heap baseline registrada em MP-09; não é declarado aprovado.
- Biome: 21 arquivos limpos. Geração sem diff e journals/snapshots válidos em Multiplayer, Members e Hub. Kernel C10 e fontes nativas não foram alterados.

## Integração local pendente

MP-10 e este lote estão commitados no worktree isolado. A raiz compartilhada continua em `da7d0d3f4`. A tentativa de integrar MP-10 encontrou o journal Hub da raiz terminando em 0028, enquanto a base publicada deste worktree já contém 0029 e seus leitores de moderação. O cherry-pick foi abortado; os três arquivos modificados e os cem arquivos não rastreados das outras frentes foram preservados.

Não resolver copiando o journal sozinho nem renumerando migrações já publicadas. O alinhamento deve incluir o pré-requisito Hub revisado ou a atualização da base compartilhada. Não incluir o corte institucional Auth `0030_institution_source_authority_cutover` como dependência do Multiplayer. Nenhum patch estrangeiro foi aplicado silenciosamente para contornar a diferença.
