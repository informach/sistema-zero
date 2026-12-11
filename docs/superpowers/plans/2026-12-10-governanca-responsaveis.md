# Gestão equivalente dos responsáveis — decisão confirmada

Para perfis menores de18 anos, a retirada de outro responsável exige concordância dos dois. A equipe intervém somente em disputa ou recuperação. A saída própria é permitida quando outro responsável permanecer. Decisão expressamente confirmada pelo usuário em10/12/2026.

O pagamento e a posição histórica de primeiro responsável não conferem poder unilateral para retirar o outro. Permanecem obrigatórias a sessão regular, a prova nominal vigente, a revalidação na escrita e no replay, o controle de concorrência e o registro de quem concordou com qual alteração. Nenhuma concordância pode ser inferida de silêncio ou fabricada pela aplicação.

A implementação deve revisar também a cadeia de convites: a autorização não pode sobreviver à retirada da prova que a sustenta, nem introduzir ciclos ou depender de consulta ilimitada. A saída voluntária de um vínculo e a revogação de prova por fraude são eventos distintos.

O titular tem autonomia a partir dos18 anos conforme o plano de continuidade. A regra de concordância parental não permite veto à autonomia do titular adulto. Esta decisão resolve a dúvida de produto de F17; não representa implementação ou qualificação concluída.

## Preparação em11/12, ainda isolada

- A cadeia nominal agora confere todos os antecessores, recibos de convite aceito,
  permissões, finalidade, revogação, prazo e política inicial. Caminhada por PK,
  sem ciclos, até8 convites; emissão/aceite reservam um nível para o destinatário.
  A saída voluntária do vínculo conserva a prova; revogação da prova por fraude
  invalida os descendentes. Não retirar as restrições de função antes dessa base.
- RED479599/48702821777: três negativas SQL reproduzidas. A regressão completa
  encontrou fixtures sem recibo real; `companion` passou a usar emissão e aceite
  reais. A única diferença remanescente foi a ordem canônica das permissões.
  GREEN4f89788a1e/48705167218: família durável e tipos Core/Auth aprovados.
- RED e59305/48706063005:355 casos aprovados e um recusou prazo incorreto:
  origem termina em500ms, resposta terminava em2036. O prazo efetivo foi
  compartilhado por todos os leitores identificados. A âncora SQL é qualificada
  para não perder a correlação em SELECT de tabela única. GREEN379953a414/
  48706585925 aprovado em seis arquivos SQL e tipos Core/Auth; recolher contagens
  do job149719194013. Nenhum desses recibos publica F17.
- Contratos `family-identity/guardian-governance`, porta e serviço preparados.
  O comando não aceita ator, sessão, autorização ou concordância no corpo.
  A saída própria não seleciona outra pessoa. Focais6/22 aprovados; o repositório
  deverá reconferir a autenticação recente real, independentemente do booleano
  da borda. Ainda sem DI, rotas ou telas públicas.
- Schema aditivo `guardian_changes` preparado. Migration0064 foi gerada pelo
  comando oficial, sem editar SQL/journal/snapshot. Tem prova nominal composta
  para cada pessoa, versões, SID de quem assinou, hashes de comando/resposta,
  conclusão e CAS. Não contém nome civil, contato ou texto livre. A exclusão
  definitiva do perfil remove essas linhas antes das provas e do perfil.

## Próximas escritas e integração

1. Compartilhar as cercas ordenadas de contas e permitir orçamento SQL antes de
   cada trava/consulta, sem acrescentar consultas aos chamadores existentes.
   O novo fluxo precisa travar também as contas dos possíveis responsáveis que
   permanecem. Ler candidatos antes de travar o perfil e reconferir a lista
   depois: mudança de conjunto pede nova tentativa, sem inverter a ordem.
2. O comando começa uma `createAuthorityWindow` de2s antes da transação; renova
   somente os timeouts SQL com o restante, sem renovar a janela. Travas de contas
   → perfil → sessão regular → pedido. Usar `readCurrentRegularSession`, recusar
   suporte, desktop e Escola, exigir autenticação recente real e estreitar pelos
   vencimentos nominais. Conferir antes e depois do commit; traduzir timeouts só
   depois do rollback. Não fazer HTTP dentro das travas.
3. Pedido de retirada: iniciador com `manage_consents`, destinatário com prova
   nominal atual, outra pessoa, menor de18. Guardar as duas versões e provas;
   prazo máximo7 dias, limitado pelos vencimentos das provas e pela autonomia.
   Não alterar a guarda nessa etapa. O consentimento durável do iniciador não
   depende de ele manter a sessão aberta até a outra pessoa responder, mas a
   sua prova nominal e sua versão precisam continuar válidas na conclusão.
4. Só o destinatário confirma ou recusa com sua sessão atual; só o iniciador
   retira o pedido. Conferir hash, versão e estado. Na confirmação, ambas as
   provas e versões devem coincidir e outro responsável válido deve permanecer.
   Remover apenas o vínculo e os acessos de estudo emitidos por essa pessoa para
   este perfil; conservar conta, financeiro, criador, histórico e prova nominal.
   O helper de revogação de estudo também recebe orçamento antes de cada SQL.
5. Saída própria: um comando separado, com consentimento do próprio ator e outro
   responsável válido presente. Serializar saídas concorrentes para impedir
   deixar a criança sem responsável. A posição técnica `principal` pode passar
   ao remanescente; não muda pagador ou criador. Revisar todos os usos da função
   de perfil para que ela não dê autoridade adicional: a autoridade vem das
   permissões e da prova. Não alterar `familyAccounts.principalUserId` como
   consequência de sair da guarda de uma criança.
6. Replay devolve somente o recibo exato do comando assinado e com sessão própria
   atual. Não executa de novo nem retira vínculo reativado depois. Conferir as
   versões resultantes e a prova nominal preservada; revogação por fraude e
   substituição incompatível continuam recusando. Guardar hash da resposta e
   nonce do ator para impedir trocar aprovação por recusa ou por outra pessoa.
7. View paginada, com capacidades derivadas no servidor. Adaptar gestão/convites
   equivalentes, rotas Auth/Gateway/BFF e interface. O DELETE unilateral antigo
   precisa recusar; não deve fingir retornar sucesso ao criar um pedido pendente.
   Não acrescentar campos incompatíveis ao DTO antigo durante ondas mistas.
8. Equipe somente em disputa/recuperação, com sessão de operador atual, caso e
   auditoria próprios; não fabricar aprovação dos pais ou prova nominal. Completar
   esse caminho e as regressões de migração, concorrência, rollback e exclusão,
   depois CI completo, navegação real e rollout. Não ativar uma entrega parcial.
