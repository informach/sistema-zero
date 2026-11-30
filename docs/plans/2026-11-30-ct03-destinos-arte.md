# CT03 — destinos da arte no JavaScript e Python

Escopo autorizado: concluir as funcionalidades técnicas antes do conteúdo. Testes, builds, rasterização e navegador de qualificação somente no GitHub. Preservar a aba original do Pinta e as campanhas; não alterar aulas reais. Autoria, publicação e cópia do modelo: [plano do modelo](2026-11-30-ct03-modelo-do-professor.md).

## Evidência confirmada

Fonte 16ce8303930e6a2135c70325063b01f21e441c4b; workflow 46390848494, oito jobs concluídos com sucesso, conferidos em 30/11/2026 às 09:45 UTC. Inclui autoria integral do professor, recuperação local, salvamento privado, publicação, cópia canônica entre ambientes e leitura/exportação integral da arte. Nenhuma implantação CT03 realizada.

O consumidor confere o perfil, a origem e o arquivo inteiro pelo mesmo leitor autorizado da entrega. O exportador admite o envelope nativo e usa o fechamento completo sem consultar a galeria pessoal. Processa um arquivo por vez e respeita o cancelamento da abertura. As 24 provas do exportador e as 17 do consumidor passaram, junto das regressões, SQL e tipos. Esse resultado ainda não qualifica todos os destinos.

## Destinos comuns qualificados; integração regional pendente

A montagem dos materiais fica em Studio/core/lessonArt.ts; o host reexporta essa mesma implementação. A preparação assíncrona admite o projeto inteiro com prepareEditableStudioProject e, em Python, prepara o snapshot de execução antes de aceitar a mudança. Abertura, retomada e recomeço aguardam a mesma preparação. Preserva programa, identidade, linhagem local, caminhos existentes e materiais próprios da criança. Atualiza pela identidade da vaga sem duplicar após normalização de nomes. Falhas, formatos futuros, conflitos ou cancelamento conservam o jogo anterior.

O host lê cedo apenas a lista de vagas. Converte os arquivos depois de escolher o projeto salvo que será aberto: o orçamento da imagem considera esse projeto, as vagas já convertidas e o espaço da imagem substituída. Não usa um orçamento fixo independente do destino. Caminhos Python usam os posicionadores existentes de Pygame Zero/Raylib e são conferidos no snapshot com os bytes reais.

Para Python, o exportador reutiliza deriveLoadedPintaImage e suas seleções spritesheet, tileset, background e map-world. O PNG portátil conserva os metadados de animações, peças, cenas e destinos de portas. map-world incorpora os mapas vinculados no arquivo pelo contrato existente; não depende de uma miniatura. PNG regional já estruturado mantém seus bytes. Arquivo incompatível, falta de limites ou rasterização inválida não retornam sucesso com SVG. O modo regional e a raiz map-set ainda dependem da integração descrita abaixo.

Fonte 4bf24f9cddadfb5046408099ec9e099a181f6a9c, rodada 46394890514: nove jobs SUCCESS, conferidos em 30/11/2026 às 09:59 UTC. Oito provas de destino e sete de PNG portátil passaram. A qualificação inclui nove jobs: funcional, dois SQL e tipos de seis pacotes, incluindo Studio. Acrescenta provas reais de rasterização no runner com NativeCanvas: equivalência de pixels/bytes com a derivação existente, metadados de animações e portas conferidos pelo leitor de PNG do Studio, sem leitura da galeria. Inclui projetos JavaScript/Python Classic/Pro, colisões de caminhos, identidade, código e bytes do snapshot. Essas provas não equivalem à execução dos programas em navegador.

A revisão posterior acrescenta vínculo explícito à abertura no host para retomada/recomeço assíncronos, descarte do resultado de uma abertura aposentada e aviso de orçamento. Novas provas de cancelamento em voo e orçamento dos pixels reais do projeto escolhido seguem para a próxima rodada.

## Trabalho restante, em ordem

1. Qualificar a proteção adicional de abertura/cancelamento e o orçamento no GitHub. A base dos destinos comuns já passou nos nove jobs da fonte 4bf24f9c; o regional e a execução em navegador continuam pendentes.
2. Integrar os materiais regionais: ProjectAsset admite hoje apenas source upload/library para regional; prepareRegionalPintaImport recusa aulas/Python. Não retirar guardas sem fechar salvamento, admissão e execução. Materiais da aula não podem receber vínculo de atualização de uma biblioteca pessoal alheia. Integrar fechamento de mapas e raiz map-set sem achatamento que perca dados.
3. Migrar o armazenamento regional da aula. lesson-studio-draft.ts e StudioBlock usam namespace vazio; o scope regional exige namespace não vazio. Ler explicitamente o projeto anterior pertencente ao perfil, conferir formato/owner/identidade, preservar recuperação e instalar/conferir o destino antes de confirmar ou remover a origem ativa. Outra aba, outro perfil, formato futuro e quota devem preservar os dados. Reusar as autoridades e migrações existentes; não apenas trocar o namespace e ocultar o projeto anterior.
4. Conferir nuvem, entrega, reabertura em contexto vazio, revisão e progresso com esses materiais. Manter a distribuição Python exata e o anúncio da capacidade regional exigido pelo runtime existente.
5. Qualificar o percurso em Chromium remoto com execução JavaScript e Python. Auditar importação, restauração e os escritores históricos; manter leitores/recuperação compatíveis, com uma única implementação ativa nova.
6. Incorporar main e campanhas atuais, exigir os 13 grupos de CI e plano de configuração na fonte/árvore exatas e promover pelo workflow canônico. Implantar leitores compatíveis antes da ativação do escritor. Members/Auth juntos quando houver backend; conferir serviços e SHAs. LG03 depende de conteúdo e fica no final; LG10/Arquipélago fica por último.

## Preparação do armazenamento por abertura

O helper único lesson-studio-draft.ts recebe o armazenamento capturado da abertura. Produtor, preparação offline/nuvem, cópia da conta, troca de versões e resolução de conflito conservam esse namespace, sem consultar o namespace global do Estúdio. O produtor copia o namespace antes de ser enfileirado. O contrato histórico sem argumento mantém o banco padrão até o host migrar os dados; não há seletor de implementação na interface.

Duas provas novas usam IndexedDB real emulado com bancos distintos e o mesmo id de projeto: trocar o perfil global não muda o produtor pendente; cópia da conta, recuperação offline e troca/conflito escrevem apenas no banco capturado. As regressões da fila e dos documentos antigos acompanham a rodada. Esta alteração prepara o contrato, ainda não troca o banco usado pelo host nem migra dados reais.

Integração regional — próxima etapa: admitir material com origem lesson-art somente após conferir PNG inteiro, marcador e orçamento conjunto, sem libId/libOrigin pessoal. Preservar as guardas de motor JavaScript e cópia Pro; para Python, passar o namespace capturado ao snapshot/execução e conferir o recurso do catálogo. O banco da aula já tem protocolo próprio de migração/recuperação; o corte no host ainda exige aceite completo. Não retirar as recusas do importador pessoal antes de substituir suas obrigações por admissão/posicionamento equivalentes. Mapas clássicos vinculados precisam entrar pela mesma composição de conjunto, com vínculos da aula; não se deve inventar associação à biblioteca pessoal nem reduzir o mundo a uma imagem de prévia.

Retenção atômica regional: 198f254bf0c655928ac906c65eb4c78010587d6d / 46414786332 aprovou quatro provas com PNG real, mistura comum/regional, placar, quota na segunda cabeça e PNG adulterado; regressões nativas e da aula também aprovadas. Tipos ainda em andamento; ajuste exato do formatador aplicado na candidata seguinte. Sem execução real no navegador ou implantação desta etapa.
