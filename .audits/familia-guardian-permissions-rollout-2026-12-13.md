# Permissões bilaterais e troca de versões

O PATCH antigo do Auth alterava permissões imediatamente. Validar um recibo bilateral
depois de chamar esse caminho não impedia o efeito: um BFF novo com Auth antigo
alteraria o vínculo antes de recusar a resposta. A equivalência dos responsáveis
exige impedir essa escrita também durante a implantação.

O BFF usa POST público e envia somente POST para
`/auth/profiles/:id/guardian-permission-changes`. O Auth novo usa a mesma governança
transacional existente para registrar a proposta; o destinatário confirma por sua
própria sessão. O PATCH antigo passa a recusar sem escrita com
`GUARDIAN_AGREEMENT_REQUIRED`, assim como o DELETE antigo. Não há fallback.

| BFF | Auth | Resultado |
| --- | --- | --- |
| novo | antigo | POST desconhecido; indisponibilidade privada, sem escrita |
| antigo | novo | PATCH recusado; sem alteração ou proposta |
| novo | novo | proposta pendente; alteração somente após concordância |

Os dois serviços antigos juntos ainda têm o comportamento antigo até a troca;
a implantação deve atualizar Auth e Gateway antes da Família. Não realizar rollback
do Auth para o escritor unilateral depois de publicar o consumidor bilateral.

Prova focal local: os novos testes do BFF e da rota Gateway falharam antes da
correção (caminho PATCH e ausência da nova rota); depois passaram 17 casos/106
asserções de BFF e 5 casos/237 asserções de borda. O teste SQL/HTTP usa sessões
persistidas reais para comprovar PATCH sem efeitos, proposta sem mudança, recusa
da confirmação pelo proponente, aceite pelo afetado e replay sem nova alteração.
A execução SQL e os tipos ficam no GitHub; este registro não os declara aprovados.

Proteção também entre navegador e BFF: novo POST
`/api/familia/children/:id/guardian-permission-changes`, com contrato estrito do
Core e ID do perfil no caminho. O PATCH público legado recusa antes de chamar
Auth. Navegador novo com BFF antigo recebe404 sem efeito; navegador antigo com
BFF novo recebe409 sem criar uma proposta que ele não sabe apresentar. O formulário
congela as escolhas enquanto envia. A prova nativa passa a criar uma proposta,
conferir campos bloqueados, vínculo/permissões/versão intactos, retirar o pedido
e verificar a fila vazia antes dos cenários de retirada anteriores. BFF18/109
e DOM5/25 passaram localmente; navegador/tipos desta extensão ficam no GitHub.

Atualização: QA49064531635 na fontefa4758e809 concluiu os20grupos com sucesso,
incluindo o caso HTTP/SQL acima em PostgreSQL16/18, tipos de todos os12pacotes
e interface. Inclui também a correção do contrato Bun fetch das fixtures e os
testes de concorrência da anotação; não é prova de implantação privada.

Nenhuma nova tabela, migração ou cópia de lógica de governança foi acrescentada.
