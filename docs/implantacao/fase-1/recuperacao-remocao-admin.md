# Retomada da análise e da remoção adulta no Admin

Correção da047001, sem encerrar P1-02 ou ativar remoção. Esta tela administra
contas de responsáveis; não é a retirada da área de cursos para adultos.
Os direitos, guardas e a preservação das crianças continuam sujeitos às
demais revisões da fase. A área dos responsáveis permanece na proposta.

## Consulta e privacidade

GET `/auth/admin/adult-removal/targets/:id/recovery` procura a operação
canônica única do alvo; na sua ausência, pagina somente análises não canceladas
do próprio operador. O filtro precede o limite. Só uma sessão própria regular
de superadmin atual pode consultar, com transação read-only, snapshot consistente
e finalguard de até2s, sem renovar autoridade. Motivo só aparece enquanto o
snapshot próprio estiver retido e vigente; a janela também é limitada pelo
vencimento do caso. Dados expirados ou eliminados não retornam motivo.

A consulta funciona depois de o login alvo ter sido removido fisicamente.
Não captura, confirma, cancela ou executa operações. Um resultado vazio retrata
o que está registrado naquele snapshot; não cancela um comando ainda em voo.
Erro404/indisponibilidade não vira lista vazia. DTO e BFF validam alvo, conta do
operador, caso, operação e paginação. Respostas são private,no-store.

## Comportamento da tela

Ao abrir/recarregar, consulta todas as páginas antes de oferecer uma nova análise.
Uma operação retoma o acompanhamento existente; uma análise própria retoma seu
recibo e motivo autorizado. Mais de uma exige escolha explícita. O diálogo usa
componentes, CSS e fontes existentes do Console; nada sensível é persistido no
armazenamento do navegador ou na URL.

Captura, confirmação e cancelamento congelam corpo e IDs em memória enquanto o
resultado é incerto. A equipe pode consultar ou repetir exatamente o comando.
Resposta canônica resolve a pendência; uma consulta vazia não libera nova análise
enquanto há comando incerto em memória. Fechar/reabrir reencontra os registros
duráveis sem criar efeitos automaticamente. Alterar alvo/operador ou fechar
invalida respostas tardias por AbortController.

Conflito409 ADULT_REMOVAL_CASE_CONFLICT é uma recusa atômica do Auth, permite
reler o caso e cancelar análise vencida. Falhas de transporte preservam a
pendência. Cancelamento exige motivo e recibo cancelled correlacionado; depois
relê o inventário e gera novos IDs. O BFF confere a coordenada imutável caso→alvo
antes do POST; o Auth repete autoria, sessão e hashes sob seus locks.

Confirmar bloqueia a conta imediatamente. A tela distingue esse fato da execução
automática pausada/habilitada e da finalização comprovada. Falha na leitura do
acompanhamento não transforma uma confirmação conhecida em recusa. Nenhum prazo
de purga é prometido e nenhum worker é habilitado por esta correção.

## Evidências e limites

- Auth SQL real descartável: regressão296/1572; delta final6/32 inclui nova
  sessão própria, SID alheio/revogado/sobreposto, expiração após projeção e
  recuperação após finalização com login ausente. Não chama serviços implantados.
- BFF8/60, collector5/15 e Gateway3/130. Contrato rejeita motivo não nulo
  expired/purged, além de correlação de alvo/operador e falhas intermediárias.
- Revisão independente encontrou TTL, loop de conflito expirado e lacuna de
  redação no DTO; todos ajustados pela coordenação. Browser/tipos do novo SHA
  ainda precisam qualificar o resultado;047001 continua pending até essa prova.
- Browser no GitHub usa componente/CSS/fontes reais e HTTP explicitamente
  simulado: ACK perdido, reabertura/recarga, cancelamento, novo ID,21 casos,
  troca de alvo, mudança de operador e responsividade320/390/768/1280.
- Permanecem abertos046001/002/003,021001 e045004. Provas locais deste recorte
  não qualificam esses outros caminhos nem autorizam produção.

Última base integrada25ddf8361 passou interfaces46772874216,
SQL46772874157 e tipos46772874271. O CI geral46772874281 ainda executava;
essas provas não incluem o delta novo deste documento. Push não comprova rollout.

Primeira qualificação ad206573b: SQL46777254350 passou sete serviços; três
grupos de tipos passaram e interfaces ainda executava. Browser46777254303
falhou ao compilar: DTO Admin importava peer.ts, que agregava hashing Node.
Separados contratos puros em peer-contract.ts e wrapper de hash servidor na
API peer existente, sem polyfill/mock/relaxar validação. Core3/8 e Admin13/75
preservados; browser novo obrigatório. A falha não foi tratada como aceite.
