# Permissões bilaterais e troca de versões

O PATCH antigo do Auth alterava permissões imediatamente. Validar um recibo bilateral
depois de chamar esse caminho não impedia o efeito: um BFF novo com Auth antigo
alteraria o vínculo antes de recusar a resposta. A equivalência dos responsáveis
exige impedir essa escrita também durante a implantação.

O BFF conserva seu PATCH público, mas envia somente POST para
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

Nenhuma nova tabela, migração ou cópia de lógica de governança foi acrescentada.
