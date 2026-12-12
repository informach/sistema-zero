# Exclusão da fila de idade e prazo dos avisos

O CI completo em `5a32354e2c`, job `150453200361`, apontou a tabela
`family_dependency_dirty_profiles` fora do inventário de exclusão do Members.
A nova prova SQL em `c4fe314bc8`, job `150459397407`, confirmou que o recibo
não contabilizava sua retirada. A fila contém dicas operacionais por perfil,
sem natureza de livro de cobrança: deve sair com a exclusão do perfil.

A tabela foi incluída no inventário e nas etapas reais de apagamento. A política
do par passou a `members-learner-v12`. O consumidor agora adquire as mesmas
travas de perfil do apagamento, em ordem total e em uma instrução limitada,
e só insere dicas na ausência da cerca permanente de exclusão. O INSERT usa
uma nova visão READ COMMITTED depois da espera na trava. Assim, um consumidor
atrasado não pode recriar dados do perfil após a exclusão. A confirmação da
dica pode prosseguir: a cerca prova que ela já não requer reconciliação.

A prova SQL exige a retirada da dica do perfil excluído, preservação da dica
de outro perfil e ausência de reinserção com versão maior após a exclusão.
O inventário estático passou localmente com 115 asserções; a qualificação SQL
da correção ainda está pendente.

Na inspeção dos mesmos fluxos, o prazo dos avisos de retenção ainda usava só
o relógio civil. Uma prova local com prazo de 60 ms, espera real de 80 ms e
relógio civil congelado reproduziu o aceite indevido. `DemoNoticeWindow` agora
usa o relógio compartilhado do Core, incluindo `narrowFrame`, sem renovar o
prazo físico após o RPC. Os cinco testes de aviso passaram, com 15 asserções.
