# CT03 — leitores de revisão e evidência

**Concluído em produção — 30/11/2026.** Este subplano integra a PR307/main `d726d4cd4b6d3e379eab9fb0557f6d479922dfb7`, com árvore da candidata51b qualificada em [11/11 grupos dirigidos](https://github.com/informach/sistema-zero/actions/runs/46499237520), [13/13 oficiais](https://github.com/informach/sistema-zero/actions/runs/46499252151), configuração e equivalência. As três ondas canônicas concluíram, os seis serviços novos estão saudáveis e os seis predecessores foram retirados. O escritor novo é o único ativo; leitores e recuperação históricos permanecem. [Recibo de fechamento](../qa/levantamento-tecnico-2026-11-30/fechamento-codigo-producao.json).

Os relatos intermediários abaixo são históricos da implementação; expressões como WIP, pendente ou sem implantação descrevem a rodada datada, não uma pendência atual deste subplano. Conteúdo de aulas continua na LG03 e Arquipélago/LG10 por último.

Baseline do host completo: ab711e4aa, sete jobs aprovados em 46359696355 (funcional, SQL e cinco tipos). Nenhuma ativação em produção. Esta etapa acrescenta uma segunda prova SQL, portanto a qualificação seguinte tem oito jobs.

Os leitores de entrega própria/cadeia e revisão do professor usam a mesma forma de download, após autorização do registro pelo Members. Atual/anterior é selecionado por bloco e aluno; maestria pelo ID da submissão; evidência pelo ID imutável, aula e proprietário. A requisição liga requestId e copyGeneration da versão exibida. Nenhuma chave de armazenamento é escolhida por query. Negação, referência futura, dono/bloco trocado ou cancelamento não assinam arquivos.

A revisão abre o mesmo PintaLesson com documento completo e memória isolada. Experimentos do professor não alteram a entrega. O download reautoriza e usa o original, com o arquivo portátil canônico. Identidade da versão acompanha o estado de carregamento para impedir um frame do aluno/registro anterior.

No histórico, a lista recebe só a referência Pinta pequena, mantendo projeto e avaliação completos no detalhe autorizado. Arquivos são carregados somente ao abrir a evidência; não iniciar cem downloads em details fechados. A prova usa Postgres descartável próprio no GitHub, além das recusas da rota de leitura.

Modelos iniciais, prévias de autoria/aula ao vivo e os destinos de arte JavaScript/Python continuam na fila. O fim da implementação exige um único escritor novo, compatibilidade de leitura histórica e recusa clara a páginas antigas. A promoção do piso do backend precisa ocorrer após os aplicativos compatíveis para evitar antecipar a retirada do escritor antigo.

Estado: implementação candidata, ainda não qualificada. Sem alterar aulas, aprovações, progresso ou dados reais.

Rodada a6b9f1297 / 46361215542: provas funcionais, SQL de retenção e SQL de histórico passaram; quatro tipos passaram. Admin apontou chamada de apiGet incompatível, projeto desconhecido ainda passado ao embed e fixtures sem o dono explícito. Corrigidos na candidata seguinte, com preparação canônica do Estúdio antes da montagem e duas provas de componente sobre dono/futuro. Formatação do runner aplicada. Ainda sem ativação.

Continuidade: os serviços de cadeia e vagas de arte precisam vincular a referência nativa ao perfil e ao bloco anterior/preenchedor selecionado pelo servidor antes de devolvê-la. Adicionadas contraprovas com a implementação opaca anterior, leitura BFF das vagas pelo mesmo assinador e restauração dupla de atual/anterior no Postgres, preservando evidências, recado, visto e retenção. Consumidor de imagem/JS/Python ainda pendente; assinar a leitura não encerra a integração.
