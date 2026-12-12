# F66 — cotação vinculada à seleção atual

RED nativo2d8c3d8bab, interfaces48858603019/job150243079005:
subscribe-browser.mjs:122, checkbox de termos ainda marcado depois de trocar os
extras. O controle esperadofalse devolveutrue. O teste não foi relaxado nem ganhou
sleep para esconder a janela.

A seleção de plano/extras mudava em um render; a cotação e o aceite só eram
retirados no useEffect que inicia a próxima consulta. A apresentação e o submit
podiam continuar apontando para a seleção anterior nesse intervalo. A cotação
pronta agora conserva o par de entrada que a originou. Resumo, termos, métodos
e envio só usam esse snapshot quando o par coincide com a seleção atual. Enquanto
não coincide, a tela mostra o cálculo em andamento. Não há HTTP extra, timeout
novo, preço local ou duplicação do cálculo do Catalog.

Os12 casos SubscribeClient passaram localmente,211 asserções, incluindo troca
de extras/expiração, aceite novo, repetição com a mesma chave após resposta incerta,
troca de viewer e retomada. GREEN nativo posterior obrigatório.

## Qualificação da celebração e dublê de fetch

No mesmo código2d8c3d8bab, o CI nativo do Kids/job150243577513 passou o runner de
plataforma:84 combinações de início+21 de trilhas, teclado, navegação e preferências.
O roteiro inclui a liga vinculada ao SID, Tab/Escape/retorno do foco, cancelamento
observado da consulta retida e a celebração Faísca. Depois, o smoke build parou nos
três dublês fetch novos sem preconnect. O typecheck/job150243577664 e interfaces
também apontaram exclusivamente esses três erros do Kids.

O dublê agora fornece a assinatura completa por Object.assign com preconnect
controlado, sem cast ou supressão. Os três testes da celebração passaram. O build
e os tipos completos ainda precisam confirmar a nova composição.
