# Quarto, troféus e cenas — promoção e estado atual

A staging avançou para 65b216fb7 com o acompanhamento parental da outra frente. A inconsistência [profileId]/[id] que impedia iniciar o Next foi corrigida por essa própria frente; nenhuma correção duplicada foi publicada. Paridade novamente aprovada. Foi preservado o orçamento de 120s exclusivamente no beforeAll de migração do fixture avatar da staging, necessário ao histórico adicional dela; asserções, proteção de clientes e runtime permanecem iguais. Essa adaptação de staging foi revisada e congelada no verificador, sem alterar a candidata de produção.

## Estado

A candidata final do PR312 é b9e8dd2bc5402f82765064cdba61e8d4bbba98cc. CI oficial [46801183949](https://github.com/informach/sistema-zero/actions/runs/46801183949) aprovado nos 17 grupos; plano Railway [46801183956](https://github.com/informach/sistema-zero/actions/runs/46801183956) aprovado, vazio e sem alterações destrutivas. A limpeza e a correção CORS ainda não foram publicadas.

Todo o código funcional correspondente já está na staging. A correção dos três fixtures de banco foi integrada pelo PR316, merge 21589713cf5025287d6db9eb66d66b6e3666fd05, preservando os fixtures adicionais da frente de Famílias. A implantação da staging ainda pode estar atrás de sua branch. O checkout limpo de integração é C:/Users/tocha/projects/sistema-zero-staging-parity; os 54 commits e o WIP do checkout compartilhado permanecem preservados.

A candidata foi integrada por merge normal em 01ef34e39fa68cef78212fd37acbef079156cbd6, com a árvore exata aprovada. A onda canônica Members/Auth [46807806621](https://github.com/informach/sistema-zero/actions/runs/46807806621) passou: serviços saudáveis, predecessores retirados e Jornada4. O aceite readonly preservou 10 casas/218 instâncias, sem perdas, alterações, rejeições indevidas ou escritas. A onda dos aplicativos [46808824002](https://github.com/informach/sistema-zero/actions/runs/46808824002) está em andamento. A paridade foi novamente conferida contra a staging 5547762a48b6ce1e3629e3447a2878e9ced41b3e, preservando seus avanços concorrentes. Ainda não considerar esta segunda promoção concluída antes das duas ondas e do aceite publicado.

## Já publicado

Quarto e Construir existentes, Lotes A–F e catálogo estão em produção na fonte 63db485727d292951e28558aabe705788960b3ce, PR310. CI integral 46741231348: 17 grupos aprovados. Ondas canônicas 46753133796 (Members/Auth) e 46755049086 (Arquipélago API, Kids, Comunidade e Admin) aprovadas, serviços saudáveis e predecessores retirados. Jornada publicada permanece4.

O aceite readonly encontrou 10 casas e 218 instâncias preservadas: zero casas inválidas, perdas, alterações de atributos preenchidos ou rejeições ao salvar sem mudança; nenhuma escrita. Há 18 mapas vazios de materiais omitidos pelo leitor, comportamento anterior comprovadamente idêntico. O Construir da Comunidade abriu a vitrine nova sem erros de console. O Kids revelou cache CORS compartilhado entre aplicativos; seu aceite permanece pendente da correção abaixo.

## R2 e arte concluídos

6.693 arquivos conferidos em cada bucket privado, testes-privado e comunidade-sistema-zero-privado: 6.683 já existentes e dez novos enviados por bucket (9GLB e 1WebP), sem sobrescrita ou exclusão. Catálogo fonte 2ef1fcd8857938b4a82e75e32626a77a91fc72fb, SHA-256 ce7fa06ccdd919addd692a1b288fb654504251c5782f7a9b51e6a3f873c0c63d.

Artes-3D integrado à main pelo PR1, merge 3f9f28ce47ad8220c1f233e22b8c01e6605fac54, preservando a origem 3b870ed773f71399ddcf5796cb588453f18a47bb. Oito troféus em escala menor, vitrine vazia e metadados de apoio revisados. Secrets e chave de deploy temporários removidos; credenciais permanentes preservadas.

## Candidata que falta publicar

A correção CORS inclui a origem na query antes da assinatura R2 e usa a revisão cors=1 nos endereços autenticados para invalidar os redirecionamentos antigos. Mantém buckets privados, autorização e TTL. Não usa limpeza de cache ou no-store como solução.

A limpeza retira 29 cenas, três quizzes, 50 comandos e seis conexões exclusivos comprovadamente sem uso. Mantém 52 cenas e 67 previsões, incluindo as oito cenas novas de Meu Jeito e suas 24 previsões. copy-vs-original e lives ficam por uso real. Leitores de estados guardados permanecem compatíveis; não há interface/autoria alternativa antiga, aliases ou stubs.

Fontes, roteiros e derivados atuais de Meu Jeito e Jardim foram sincronizados, com geradores e prévia antigos retirados. O corpus produtivo continua com 63 manifestos, dez atualizados (oito Meu Jeito e duas aulas Jardim); os 21 manifestos adicionais da staging não entram nesta promoção. Nenhum curso cadastrado foi importado, editado ou publicado.

## Evidências

- R2: [46705622416](https://github.com/informach/sistema-zero/actions/runs/46705622416), catálogo idêntico e hashes dos arquivos novos verificados.
- Quarto: [46720918526](https://github.com/informach/sistema-zero/actions/runs/46720918526), 178 testes, seis consumidores tipados e build; [46725290978](https://github.com/informach/sistema-zero/actions/runs/46725290978), cinco percursos e 120 assets privados, sem escrita.
- Kids: [46768137826](https://github.com/informach/sistema-zero/actions/runs/46768137826), tipos, 1.723 testes e estilo.
- Autoria: [46788204728](https://github.com/informach/sistema-zero/actions/runs/46788204728), 1.022 testes Docs, 3.545 Core, 1.369 Blockly, tipos Studio, 51 manifestos sem avisos, 305 clipes/63 aulas sem erro e estilo integral.
- Staging/autoria: [46787666381](https://github.com/informach/sistema-zero/actions/runs/46787666381), 1.232 testes; prévia antiga Jardim retirada pelo PR315.
- Repertório: [46789418710](https://github.com/informach/sistema-zero/actions/runs/46789418710), 2.870 testes Arquipélago, tipos/build e navegador com IndexedDB, conflito, duas abas, física e construção. Somente a fonte Meu Jeito mudou; 128 atividades preservadas.
- CORS: [46764390386](https://github.com/informach/sistema-zero/actions/runs/46764390386), Comunidade → Kids → Comunidade → Kids com cache normal e R2 real: quatro GET200, conteúdo idêntico, origem correta, URLs distintas entre aplicativos e estáveis dentro de cada aplicativo; nenhuma escrita.
- Banco Members: [46799385324](https://github.com/informach/sistema-zero/actions/runs/46799385324), estilo/tipos e 572 testes reais aprovados. Três suítes agora possuem bancos descartáveis separados; restauração usa a posição livre5 com índice único real. Proteção contra clientes conectados e asserções preservadas; nenhum runtime alterado. A prova complementar [46801182652](https://github.com/informach/sistema-zero/actions/runs/46801182652) passou em toda a seção SQL canônica: Fiscal, Payments, Messaging, entregas Python, Members, Pensa, Referrals, preço anual, separação comercial, Helpdesk, Marketing e Auth; zero falhas. Todos os pré-requisitos foram conservados e o Chromium exato do Pensa foi instalado no runner. Não substitui o CI oficial.

As rodadas anteriores que falharam em fixtures, inventários ou preparo do ambiente não contam como aprovação integral. O workflow oficial, seus 17 grupos, asserções e proteções de banco continuam obrigatórios. A paridade cobre 188 arquivos de autoria, repertório, cenas, CORS e fixtures; preserva o corpus maior e as asserções adicionais da staging.

Última consulta readonly registrada: 297 cursos em produção e 304 na staging, zero referências aos 32 IDs retirados e zero alterações de cargas/metadados, cursos adicionados/removidos ou escritas. Repetir antes da promoção. Recibos privados e scripts em .cache/morada-trofeus-20261201 e .cache/scene-cleanup-20261201; não publicar URLs assinadas ou credenciais.

## Próximos passos

1. Exigir o CI oficial integral na candidata exata; prova SQL complementar já aprovada; conferir paridade com a staging atual e repetir as consultas readonly de uso.
2. Fazer merge normal do PR312, exigindo a árvore aprovada. Publicar Members/Auth pelo controlador canônico e conferir Jornada4 e preservação das casas, sem escrever dados.
3. Publicar Arquipélago API, Gateway, Kids, Comunidade e Admin pelo mesmo controlador; aguardar saúde e retirada dos predecessores.
4. Repetir o aceite publicado Comunidade/Construir e Kids/Meu quarto com cache normal, sem comprar, posicionar ou salvar peças; verificar modelos carregados e erros de console.
5. Registrar os recibos finais e sincronizar estes documentos com a staging por integração normal, preservando as frentes concorrentes. Não considerar o aceite Kids concluído antes dessa repetição.

## Regras preservadas

Testes, instalações, compiladores, geração, Blender e renderização somente no GitHub. Localmente: edição, Git, consultas readonly limitadas e aceite breve de uso normal. Campanhas, certificados, famílias/escolas, distribuição Python e Jornada preservados. Produção pode ter deploy à frente, mas seu código precisa estar na staging. LG03, LG10 e Arquipélago V2 dependem de conteúdo e ficam ao final; esta entrega não os publica.
