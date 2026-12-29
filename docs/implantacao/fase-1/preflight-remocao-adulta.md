# Inventário Auth da remoção adulta V2

O novo produtor privado prepara a análise de remoção da identidade adulta. Ele
não bloqueia a conta, encerra guarda/sessão, solta FK financeira, apaga dados ou
confirma uma operação. O inventário não é licença, classificação de histórico
nem autorização de executar uma remoção. O protocolo V2 continua em construção.

`POST /auth/internal/adult-removal-preflight` exige token interno configurado e
recusa Bearer e headers `x-auth-*`. Sua DI está registrada no Auth e foi testada
no servidor. A consulta usa a própria sessão regular atual de superadmin no
banco; não aceita papel alegado no corpo, sessão de outra pessoa, Kids, desktop,
impersonação, revogação ou conta em remoção. O request informa explicitamente
`target.kind=adult_account`. A resposta tem `private, no-store`.

No mesmo snapshot `REPEATABLE READ READ ONLY`, com janela de até dois segundos
reduzida à expiração da sessão, são lidas a conta adulta, existência de preparo/
recibo legado e cinco coleções independentes:

- Perfis a preservar, encontrados por origem histórica ou por histórico de
  guarda do adulto. O `OR` serve exclusivamente ao inventário de preservação;
  não é predicado de purga. Inclui ativos, arquivados, pendentes e custódia NULL.
- Guardas do adulto, com estado, papel, permissões, versão e referência de
  evidência. A consulta não concede autoridade ou a transmite a outro guardião.
- Famílias que ainda referenciam o adulto como principal, inclusive fechadas.
  A FK exige resolução explícita; o inventário não escolhe um substituto.
- Associações familiares do adulto, distintas das guardas por perfil.
- Vínculos institucionais com `subject_kind=account`. O vínculo de um perfil com
  o mesmo UUID é preservado e não aparece como vínculo adulto a encerrar.

Cada coleção tem cursor UUID próprio, limite de até 200, total antes do cursor
e `nextCursor` derivado de uma linha adicional. Mudar o cursor dos perfis não
avança as outras coleções. A primeira página incompleta não pode ser apresentada
como inventário inteiro: o contrato exige o cursor quando o total excede a
página. Uma cauda vazia conserva o total original. Cada consulta é um diagnóstico
datado; combinar páginas de momentos diferentes não confirma um conjunto durável.
O futuro comando precisa capturar/revalidar o escopo integral sob seu protocolo.

O Core valida source, pedido ecoado, namespace, operador e relações, páginas,
datas SQL com seis dígitos e janela. O hash versionado cobre pedido e fatos.
Origem e existência de perfil não dependem do usuário criador continuar no
banco. A conta pode estar ausente e ainda existir perfil com aquela origem.
Não são retornados nomes, email, telefone, data de nascimento ou conteúdo de
consentimentos/declarações; referências e permissões não substituem decisões
atuais de autoridade ou uma análise de retenção.

Foi compartilhado somente o guard privado literal dos quatro produtores
factuais anteriores: `requireInternalFactSource` preserva a exigência de token
configurado e a rejeição de identidade de navegador. O helper da sessão passou
a declarar apenas `actor`, que é o único dado que seu SQL já utilizava. A
consulta de remoção não fabrica uma finalidade de conversa para obter fatos de
sessão. A projeção e os hashes dos produtores anteriores não mudam.

Verificações locais: Core4/22; regressão de cinco contratos16/92. SQL Auth218/
1.099, incluindo seis novos casos/53 asserções. Os casos novos cobrem origemA e
guardaB, A como acompanhante de perfil criado por outra pessoa, UUID adulto igual
ao perfil, família principal fechada, vínculo institucional adulto/perfil,
ausência do criador, arquivamento/admissão pendente, precisão de microssegundos,
201 perfis em200+1, cursores independentes, total antes do cursor, autoridade
atual, expiração após projeção e timeout PostgreSQL real. Não houve materialização
ou mudança de estados na leitura.

HTTP138/543: teste positivo usa repositório SQL real e a rota privada; o teste
de registro no servidor comprova que token/schema antecedem o caso de uso e que
a indisponibilidade própria retorna503. Revisão independente sem novos achados;
Biome em20 arquivos e diffcheck. Nenhum DDL ou migration foi criado/modificado.

O commit anteriore33414ddd passou as quatro lanes de tipos46669436952 e
SQL46669436817. O novo conjunto precisa de seus próprios checks e implantação.
Nenhuma rota Gateway, consumidor público, purga externa, remoção operacional ou
operação em produção foi ativada. P1-02,021001, V2, consumidores e corte conjunto
continuam abertos; o gate de promoção do journal Members permanece obrigatório.
