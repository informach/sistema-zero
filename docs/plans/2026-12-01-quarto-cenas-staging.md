# Quarto, troféus e cenas — entrega em produção

## Estado em 02/12/2026

Concluído e aceito em produção na fonte 01ef34e39fa68cef78212fd37acbef079156cbd6, PR312. O CI oficial [46801183949](https://github.com/informach/sistema-zero/actions/runs/46801183949) passou nos 17 grupos; plano Railway [46801183956](https://github.com/informach/sistema-zero/actions/runs/46801183956) aprovado, vazio e sem alteração destrutiva. As duas ondas canônicas passaram: [46807806621](https://github.com/informach/sistema-zero/actions/runs/46807806621) (Members/Auth) e [46808824002](https://github.com/informach/sistema-zero/actions/runs/46808824002) (Arquipélago API, Gateway, Kids, Comunidade e Admin). Sete deployments esperados saudáveis, sem operação pendente, com predecessores retirados e Jornada4 preservada.

O código já estava na staging antes da promoção. O fechamento de histórico e recibos está no [PR317](https://github.com/informach/sistema-zero/pull/317), com a fonte produtiva como ancestral e nenhuma alteração funcional diante da staging atual. A publicação da staging segue seu CI concorrente; a última fonte implantada observada é d560c24ac392defef16cc81b2cf37235bad954d2. Aceite publicado desta entrega: produção. Aceite na staging atualizada: após o CI e seu deploy.

## Entregas

- Quarto e Construir existentes, Lotes A–F, catálogo dos troféus e vitrine revisados e publicados. A primeira onda foi a fonte63db485727; esta promoção conclui a correção CORS e a limpeza.
- Revisados arraste e referencial das peças, câmera com dois toques, retirada de listeners, cancelamento de troféu pendente, troca de área/peça, limite de parede, altura de apoio, escolha do troféu no quarto atual e desfazer vitrine+troféu em um gesto. Instâncias existentes, inclusive repetições antigas de troféus, preservadas; novas cópias seguem a revisão persistida.
- R2 privado carregado e verificado: 6.693 arquivos em cada bucket, testes-privado e comunidade-sistema-zero-privado; 6.683 já existentes e dez novos por bucket (9GLB e 1WebP), sem sobrescrita ou exclusão. Oito troféus menores, vitrine vazia e metadados de apoio revisados.
- Limpeza concluída: 29 cenas, três quizzes, 50 comandos e seis conexões exclusivos sem uso retirados. Mantidos 52 cenas e 67 previsões, incluindo as oito cenas novas de Meu Jeito e suas 24 previsões. copy-vs-original e lives ficam por uso real. Leitores de estados guardados permanecem compatíveis; a autoria antiga substituída foi retirada.
- Fontes, roteiros e derivados atuais de Meu Jeito e Jardim sincronizados, com geradores e prévia antigos removidos. Corpus produtivo de 63 manifestos, dez atualizados; os 21 adicionais da staging permanecem fora desta promoção de código. Nenhum curso cadastrado foi importado, editado ou publicado.

## Cache e aceite publicado

A origem integra a query antes da assinatura R2; a revisão cors=1 nos endereços autenticados invalida os redirecionamentos antigos. Autorização, buckets privados e TTL preservados. A assinatura é estável no mesmo aplicativo e distinta entre origens.

Aceite normal Comunidade → Kids, sem limpar cache ou usar no-store: Construir mostra a vitrine nova e Casa guardada; Meu quarto mostra Salvo, 17 itens existentes, modelos e texturas carregados. Zero erros de console nos dois; 46 GET do R2 na Comunidade e 82 no Kids, todos200, sem requisição falhada na captura filtrada de modelos/avatar. Vitrine apenas selecionada na Comunidade; nenhuma compra, colocação de peça ou salvamento manual. Abas próprias de teste 3D fechadas; a aba original do Pinta permanece intocada. Avisos de console registrados:14 na Comunidade e1 no Kids, sem erro; não constituem qualificação de desempenho em outros aparelhos.

Prova anterior de cache com R2 real [46764390386](https://github.com/informach/sistema-zero/actions/runs/46764390386): Comunidade → Kids → Comunidade → Kids, quatro GET200 com bytes/hash iguais e origens corretas, nenhuma escrita. O aceite acima confirma a correção na versão publicada.

## Dados preservados

Consulta final após o navegador em 2026-12-02T04:40:04.671Z: 10 casas/218 instâncias, mesmo fingerprint01c89f3c16839764682bf2308f49a93d; zero casas inválidas, perdas, alterações de atributos preenchidos ou rejeições ao salvar sem mudança. O leitor é byte a byte idêntico à versão anterior; os 18 mapas vazios de materiais omitidos já eram normalização existente. Nenhuma escrita pelos probes readonly.

Consulta final de uso:297 cursos em produção/304 na staging, zero referências aos32 IDs retirados, nenhuma truncagem, curso adicionado/removido, alteração de carga/metadados ou escrita. Consultadas aulas inclusive arquivadas, rascunhos/revisões, tentativas/progresso e snapshots; sem leitura de identidade de alunos.

## Provas de qualificação

- Quarto: [46720918526](https://github.com/informach/sistema-zero/actions/runs/46720918526),178 testes, seis consumidores tipados e build; [46725290978](https://github.com/informach/sistema-zero/actions/runs/46725290978),cinco percursos e120 assets privados, sem escrita no R2.
- Kids: [46768137826](https://github.com/informach/sistema-zero/actions/runs/46768137826),tipos,1.723 testes e estilo.
- Autoria: [46788204728](https://github.com/informach/sistema-zero/actions/runs/46788204728),1.022 testes Docs,3.545 Core,1.369 Blockly, tipos Studio,51 manifestos sem avisos,305 clipes/63 aulas sem erro e estilo integral. Staging: [46787666381](https://github.com/informach/sistema-zero/actions/runs/46787666381),1.232 testes; prévia Jardim retirada pelo PR315.
- Repertório: [46789418710](https://github.com/informach/sistema-zero/actions/runs/46789418710),2.870 testes Arquipélago, tipos/build e navegador com IndexedDB, conflito, duas abas, física e construção. Somente a fonte Meu Jeito mudou;128 atividades preservadas.
- SQL: [46801182652](https://github.com/informach/sistema-zero/actions/runs/46801182652),sequência canônica integral aprovada, incluindo572 testes Members, Pensa real e Auth. Três suítes possuem bancos descartáveis separados; restauração usa posição livre5 e unicidade real. Asserções e proteção contra clientes conectados preservadas, sem mudança de runtime. O CI oficial integral também passou; a prova complementar não o substituiu.

Rodadas anteriores com falha/cancelamento não foram usadas como aprovação. Detalhes estruturados: ../qa/scene-cleanup-20261201/candidate-qualification.json. Recibos privados e capturas em .cache/morada-trofeus-20261201 e .cache/scene-cleanup-20261201; URLs assinadas e credenciais ficam fora dos documentos públicos.

## Arte, integração e próximos passos

Catálogo fonte2ef1fcd8857938b4a82e75e32626a77a91fc72fb, byte idêntico, SHA-256ce7fa06ccdd919addd692a1b288fb654504251c5782f7a9b51e6a3f873c0c63d. Upload [46705622416](https://github.com/informach/sistema-zero/actions/runs/46705622416), hashes dos novos arquivos verificados. Artes-3D integrado à main pelo PR1, merge3f9f28ce47ad8220c1f233e22b8c01e6605fac54, origem3b870ed773f71399ddcf5796cb588453f18a47bb. Secrets/chave de deploy temporários removidos; credenciais permanentes preservadas.

Checkout limpo para a próxima integração de staging: C:/Users/tocha/projects/sistema-zero-staging-parity. Os54 commits e o WIP editorial/certificados do checkout compartilhado continuam preservados. A paridade conferiu188 arquivos de autoria, cenas, CORS, repertório e fixtures, mantendo corpus maior e asserções adicionais da staging. A correção parental [profileId]/[id] foi integrada pela própria outra frente, sem patch duplicado. O beforeAll de migração avatar da staging conserva seu orçamento120s para o histórico adicional dela; isso não alterou a candidata de produção.

Testes, instalações, compiladores, geração, Blender e renderização somente no GitHub. Localmente: edição/Git, consultas readonly limitadas e aceite breve de uso normal. Campanhas, certificados, Famílias/Escolas, distribuição Python e Jornada preservados. LG03, LG10 e Arquipélago V2 permanecem ao final por dependerem de conteúdo; esta entrega não os publica. Acompanhar o CI de staging e repetir seu aceite quando a fonte atual estiver implantada.
