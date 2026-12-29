# Recuperação dos pedidos de perfil e famílias administráveis

Correção044001/003 pela coordenação. Não é aceite final da P1-02.

Atualização02/12: a0049 original nunca foi aplicada em staging/produção. O trecho
não aplicado0049/0050 foi regenerado oficialmente; ACK/ledger agora entram pela
0049_family_requests_and_removal_schedule e índices são operacionaisCONCURRENTLY.
Originais arquivados, hashes recusados pelo runner e prefixo0000–0048 intacto.
Seguir o [guia vigente](migracao-auth-indices-operacionais.md).

Auth reutiliza os recibos de criação/troca. GET e listas privadas não reconhecem
pedidos nem acionam workers. Resultado histórico sem autorização atual informa
somente que houve registro, sem detalhes da criança. Rótulo corrente e família
exigem sessão parental, gestão, custódia e guarda atuais, com janela/finalguard.

Auth0049 foi gerada pelo comando oficial: ACK nullable nas duas tabelas,
índices parciais por ator/nonce e pequeno ledger de fechamento negativo. Sem
alterar migrations publicadas. Fechamento divide a mesma cerca do ator com os
POSTs: commit anterior é recuperado; encerramento anterior recusa POST tardio.
`not_observed` sozinho nunca autoriza outro nonce. Nenhuma concessão comercial
ou retomada de perfil é produzida pelo encerramento/ACK.

O cliente congela corpo/nonce em memória; armazenamento recebe só versão,
tipo e nonce, isolados por conta e por chave, sem dados infantis ou credenciais.
Web Locks cobre consulta+registro entre abas. Indisponibilidade/corrupção não
vira ausência e impede novo envio. Recarga consulta listas completas e cada
referência local; recibos somente do servidor são lembrados antes de ACK.
Retry usa corpo original; sem corpo, há consulta ou fechamento explícito.
ACK perdido é repetível. Cancelamento tem reconhecimento explícito e retorno
à Família, sem novo perfil automático.

Diretório próprio de criação filtra gestão, família ativa e vigência antes do
limite SQL. A UI percorre todas as páginas e exige escolha entre múltiplas
famílias. O inventário financeiro anterior não foi alterado nem usado como
autoridade de criação. A área mantém ParentShell, fontes, cartões e ações
da identidade dos responsáveis. Atualizar fontes invalida a seleção anterior.

Provas locais: AuthSQL62/298, helpers11/39, BFF+Gateway13/196 e Biome
dirigido. Revisões independentes somente leitura do backend/diretório limpas;
quatro resíduos da UI corrigidos pela coordenação e delta novamente revisado.
Browser ampliado no GitHub cobre commits com resposta perdida, recarga, ACK
perdido sem journal inicial, duas abas enfileiradas no lock real, versão de
fonte atualizada, fechamento e cancelamento. O primeiro browser encontrou uma
projeção ausente no journal: recibo completo não é referência estrita. Root
corrigiu a projeção e adicionou regressão que também proíbe persistir rótulos.
AuthSQLdirigido3/31 passou após fixtures precisas para a checagem de tipos.

Browser46766129843/SHAec2d05dba passou todos os cenários ampliados. Os quatro
artefatos foram inspecionados em tablet/mobile/desktop; identidade preservada,
sem overflow horizontal móvel. A fixture foi ajustada para capturar do topo,
pois a imagem do pedido incerto reteve scroll anterior. SQL46766129668 passou
os sete serviços. Tipos identidade, aprendizagem e financeiro passaram; Admin
continua sob diagnóstico/medição isolada. Os cinco achados044 estão resolvidos
no código e na prova funcional; isso não é aceite integrado ou operacional da
P1-02. RailwayAuth ainda estava emd560c24/97526526 SUCCESS na consulta atual.
Ofertas/worker destrutivo não foram habilitados; nenhum dado produtivo alterado.
