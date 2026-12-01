# Sessão própria da equipe e administração dos direitos

Fecha reviews039/issue_002 no fluxo real, dentro da P1-02 e integração da P1-03.
P1-05 pode ser adiantada pela outra sessão conforme recomendação encaminhada à
direção, sem editar estes contratos/arquivos ou presumir aceite da P1-03.

## Desenho

O Auth inclui sid no JWT regular a partir do ID real da família de refresh.
Login e rotação usam a mesma identidade persistida da sessão; não gerar outro ID,
inferir por usuário ou aproveitar SID Kids/desktop. Token de suporte/perfil/Kids/
desktop não leva sid regular. Emissão avulsa sem família de refresh não ganha sid.
Tokens antigos continuam seus usos anteriores, mas direitos administrativos sem
SID exigem novo login. Nenhum token antigo é inventariado como sessão atual.

Gateway injeta x-auth-regular-session-id apenas de claim válida e contexto regular,
remove qualquer entrada forjada e redige a identidade como os outros headers.
Admin BFF já transporta seu JWT pelo Gateway; não transmitir refresh ao Members.

Nova finalidade privada access_rights_admin no Auth, com ator userId/sessionId e
ação read/grant_manual/revoke_manual. Fonte consulta em SQL a conta e família
atuais: active, sem cerca/recibo de exclusão, senha estabelecida, sessão vigente,
própria e regular, sem suporte/perfil/Kids/desktop. Leitura aceita equipe global;
escrita somente admin/superadmin atuais. Janela máxima2s desde antes da TX,
reduzida ao prazo da sessão, timeout SQL e guarda final. Resposta mínima, sem
tokens, emails, nomes ou reutilização do contrato de conversa como autoridade.
O helper SQL estrutural de sessão pode ser compartilhado; propósito é independente.

Members valida propósito/ator/ação/checkedAt/deadline na resposta. Todas as
leituras administrativas conferem prazo após projeção; comandos recebem janela
efêmera obrigatória na porta e conferem antes/depois das escritas, timeout SQL
e rollback se vencer. Hash/nonce/ACK não incluem a atestação efêmera. Repetição
histórica continua exigindo uma sessão administrativa atual para consultar o ACK.
Dependência ausente ou resposta não correlacionada recusa, sem fallback de papel
do JWT. Sessão de suporte é negada também antes da chamada interna.

## Entrega e provas

- [x] Core: sid regular e contratos privados de finalidade/ator/ação/lease.
- [x] Auth: emissão/rotação real, SQL e DI da nova fonte privada, sem DDL.
- [x] Gateway: propagação, anti-spoof, contexto e sigilo.
- [x] SQL Auth: sessão correta, encerrada, papel alterado, cerca, expiração,
  suporte/Kids/desktop/perfil, prazo e falhas. JWT/SID reais no teste integrado.
- [ ] Publicar produtor/contratos/borda e confirmar SHA do Auth implantado pelo
  fluxo canônico antes de ativar o consumidor.
- [ ] Members: authority gateway próprio, serviço/rotas com ator real, porta e
  repositório com janela até o commit; sem alterar o WIP learning preservado.
- [ ] Provas de revogação de sessão/papel com JWT antigo, indisponibilidade,
  expiração em espera de lock, rollback sem fonte/recibo, ACK com nova sessão e
  troca de comando negada. Teste de banco real e HTTP; UI não ganha campos técnicos.
- [ ] Revisão independente, correções, tipos no GitHub e aceite integrado.

Nenhum typecheck/build/browser pesado local. Nenhuma cobrança, contato ou conta
real alterada. Não fechar P1-02/P1-03 por contratos ou dublês isolados.

Produtor preparado/revisado: SQL282/1489; HTTP/token/borda190/742. Review040
corrigiu contexto legado de perfil e intervalo de rotação com prova positiva do
refresh atual, além de impedir propagação de sid misturado com outros contextos.
Prova real de JWT, hash de refresh e papel/revogação correntes. Nenhuma DDL.
Contratos não autorizam ativar consumidor antes do produtor realmente implantado.
