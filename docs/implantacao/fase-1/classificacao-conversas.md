# Classificação explícita do histórico de conversas

A P1-02 permanece em implementação. O serviço e o ledger de classificação estão
preparados, sem composição ou rota pública. Não foram usados em dados operacionais.
A classificação registra uma revisão; o importador ainda precisa copiar e conferir
o histórico antes do corte conjunto dos consumidores.

O operador informa o item capturado, os hashes da coorte, da conversa e dos fatos
Auth, uma justificativa e a decisão. O serviço consulta o Auth privado com a
conta e a sessão próprias do operador antes de abrir a transação Members.
Autoridade, versão, SID e origem não são aceitos no corpo enviado pelo navegador.

`needs_review` registra evidência insuficiente ou conflitante, sem namespace,
criador ou escopo e sem criar identidade canônica. `classified` exige a escolha
expressa de conta adulta ou perfil infantil e a confirmação de histórico pessoal
revisado. UUID compartilhado, vitrine Kids ou existência de perfil não escolhem
o namespace. Contexto institucional ou de oficina sem comprovação permanece em
revisão. A leitura administrativa preparada do caso mostra o conteúdo real e as
fontes necessárias para essa decisão; integração e UI precedem a exposição da
mutação. Detalhes em [leitura-caso-historico.md](leitura-caso-historico.md).

A origem infantil vem do perfil Auth e deve concordar com o pedido original,
quando presente. Não vem do guardião atual ou do pagador. O perfil precisa estar
ativo, existir antes da conversa e não conflitar com identidade ou ganhos já
registrados. A comparação temporal usa microssegundos no PostgreSQL. A cerca de
exclusão do login do criador não exclui a criança; a cerca do operador bloqueia
a operação. Conta adulta deve ser real, ativa, sem remoção e compatível com a
origem legada. Contexto ou workflow incompatíveis com o destino exigem revisão.

A migration oficial `0192_cooing_master_chief` cria somente duas tabelas. As
decisões guardam referências, hashes, fatos mínimos Auth, justificativa e a prova
real do operador. Não guardam mensagens privadas. Uma cabeça global por conversa,
compartilhada entre coortes, aponta para a revisão atual. A substituição exige
informar exatamente a revisão anterior. Uma FK composta impede apontar para a
decisão de outra conversa. O ledger não substitui o backup durável da fonte.

O nonce correlaciona o comando inteiro e a conta revisora. Uma nova sessão pode
repetir a operação aceita, conservando o recibo original mesmo após mudanças nos
fatos ou na fonte. A repetição não restaura uma revisão substituída nem cria perfil
novamente. Autoridade administrativa atual continua obrigatória. ID já presente
no destino canônico exige reconciliação explícita.

A transação trava as contas em ordem, o nonce, a identidade infantil quando
necessário e a conversa revisada. Confere o hash da fonte no próprio `INSERT
SELECT` e novamente em outra instrução após a inserção, para detectar edição
enquanto o banco aguardava. Decisão, cabeça e eventual materialização da criança
são atômicas. Prazo vencido, conflito ou fonte alterada desfazem tudo. Não há
concessão de curso, licença ou importação nesse efeito.

Verificação local:181 testes SQL/860 asserções, incluindo12 cenários novos;
serviço, gateway e journal12/49 em três arquivos. O CHECK que aceitava namespace
parcial com `NULL` foi reproduzido e corrigido no schema, com regeneração oficial
somente da migration inédita. Referência vazia incompatível com o destino também
foi reproduzida e corrigida. Revisão independente confirmou a segunda falha e a
correção, sem outro achado comprovado. Comparação191→192: duas tabelas novas,
nenhuma alteração nas existentes ou nas outras estruturas.

Tipos, SQL e CI do novo commit ficam sujeitos ao GitHub. O consumidor anterior
240875b2b teve tipos46622793750, SQL46622793751 e diagnóstico SSH46622793818
aprovados; seu CI global46622793740 foi cancelado por publicação posterior.
Isso não confirma o contrato implantado do Auth. Integração da leitura, UI, backup,
importação, freeze/drain, jobs, remoção V2 e corte completo continuam obrigatórios.
O gate de reconciliação do journal de produção permanece separado em P1-20.
