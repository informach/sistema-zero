# CT03 — destinos da arte no JavaScript e Python

Escopo autorizado: concluir os percursos técnicos antes de conteúdo. Processos pesados e navegador de qualificação somente no GitHub. Não tocar a aba Pinta original nem alterar aulas reais. A autoria/modelo/publicação/cópia segue no plano 2026-11-30-ct03-modelo-do-professor.md.

## Evidências e integração necessária

- A leitura autorizada art-slots já devolve a entrega nativa inteira e document.snapshot/downloadUrl, derivada do perfil e do bloco de origem. O consumidor lesson-art-load.ts ainda lê apenas asset legado e ignora document. Deve usar loadPintaLessonDelivery com o viewerId da abertura, mesma validação gzip/codec/chave, sem consultar a galeria ou aceitar chave do cliente. Falhas preservam o projeto do jogo.
- Pinta/studioLibrary.ts já tem exportResolvedForStudio/buildStudioMapBundle para raiz e fechamento completo. Expor uma entrada que admite o envelope nativo pelo codec existente e entrega esse grafo ao mesmo exportador; não reconstruir um mapa como imagem da miniatura nem buscar peças de outro perfil. Provas de pixels/exportação em Chromium remoto; vetores e entrada incompleta podem ser qualificados sem canvas nos runners.
- lesson-art-slots.ts preserva atualmente só PNG/dimensões/sprite e recusa Python/Pro. A integração deve conservar os metadados nativos e validar o projeto candidato pelo leitor de destino antes de gravar. Atualizar por id/nome da vaga; manter nomes/caminhos já usados pelo código, imagens próprias da criança, cotas, mesmas identidades e progresso. Falha não pode sobrescrever o jogo anterior.
- Python exige mídia portátil e arquivos reais no bundle. Usar a rasterização/derivação existente para as seleções aplicáveis, preservando folha/animações e representação estruturada de mapas; não remover simplesmente a guarda Python. Conferir manifest, caminhos, hashes, colisões, catálogo e execução real do snapshot no workflow.
- Regional tem runtime JavaScript e Python existentes, mas a admissão de ProjectAsset ainda aceita source upload/library, e prepareRegionalPintaImport recusa aulas/Python. Não remover essas guardas sem fechar importação, salvamento e execução. Material da aula não deve receber vínculo de atualização de uma biblioteca pessoal alheia.
- Aulas usam hoje namespace vazio, com ids por perfil, em lesson-studio-draft.ts e StudioBlock. Materiais regionais exigem scope não vazio. Qualquer migração precisa ler explicitamente o armazenamento anterior, conferir a versão/owner/projeto inteiro, preservar cópia de recuperação e instalar o destino antes de confirmar/remover a origem ativa; outra aba, perfil, formato futuro ou erro de quota não pode virar projeto vazio. Não trocar apenas setStudioStorageNamespace e ocultar os projetos antigos. Reusar as autoridades e migrações locais existentes.
- Conferir nuvem/entrega/reabertura do Studio com esses materiais e o mesmo ambiente de aula. Nenhuma etapa pode ampliar formato ou retirar validação por aceitar o objeto em memória.

## Sequência

1. Leitor/exportador de documento Pinta completo, com provas de perfil, arquivo ausente/corrompido, raiz/dependências e nenhuma consulta à galeria.
2. Projeto candidato e imagem portátil nos destinos JavaScript/Python, preservando arquivos/metadados e limites; repetir abertura/reenvio sem duplicação.
3. Scope e migração da aula regional; nuvem, entrega e reabertura em contexto vazio com revisão e progresso conservados.
4. Chromium remoto ponta a ponta em ambos os destinos; testes negativos antes de remover bloqueios; 13 grupos de CI e configuração na fonte exata antes da implantação compatível.

Estado: leitor/exportador completo em implementação candidata. loadLessonArt recebe viewerId/sinal da mesma abertura e usa o leitor de entrega nativa; exportLessonDocumentForStudio admite o envelope pelo codec existente e exporta o fechamento completo sem consultar a galeria. Três provas de consumidor e duas de exportador foram preparadas, ainda não executadas. A aplicação do material e o armazenamento/runtime regional dos destinos seguem pendentes. Não marcar CT03 concluída por aprovar apenas a autoria/modelo.

A leitura candidata processa um documento por vez, para não acumular vários fechamentos de até 32 MiB e suas rasterizações simultaneamente. O sinal da abertura é conferido antes/depois da leitura e da conversão; resposta de vagas inválida conserva o jogo com falha de leitura. A aplicação dos metadados no destino ainda não foi trocada.
