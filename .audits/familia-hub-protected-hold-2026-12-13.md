# Hub: contenção de denúncias e disponibilidade das outras filas

Na staging, a leitura RailQL de13/12/2026,01:21UTC encontrou30avisos recentes
`domain.unavailable`, todos com `HUB_LEGACY_REPORT_HISTORY_HELD`/503. O código
confirma que esse erro é uma contenção deliberada da fila histórica. A resposta
não tinha o marcador de pausa conhecido pelo gateway: era contada como falha
do Hub e podia abrir o circuito compartilhado com as outras filas.

A reprodução isolada com o proxy e o breaker reais falhou: de25pedidos, somente
20chegavam ao serviço antes da abertura. O controle HTTP real do Hub também
falhou por ausência do marcador. Não representa reprodução autenticada positiva
de todos os503anteriores da staging nem encerra a destinação das denúncias antigas.

O erro nominal agora envia `x-sz-planned-pause: hub-report-history`, mantendo503,
corpo explícito, cache privado e a proteção dos relatos. O Core reconhece esse
valor exato pelo mecanismo existente. O gateway não precisa de exceção por URL,
leitura de corpo, parse de mensagem, reset do circuito ou retry especial.
Outros503continuam falhas de disponibilidade; o marcador de entrada é removido.
Nenhum prazo fictício de conclusão da migração é enviado.

O controle novo prova25holds, circuito fechado, nenhuma repetição imediata e a
próxima fila saudável200. Core+Gateway:8casos/104asserts. Hub:5casos/45asserts,
incluindo HTTP Elysia e repositórios de teste explícitos, retenção dos relatos,
recusa de resolução comum e manutenção de recursos próprios. Não é prova Auth/SQL
ou de deploy. Lint dos7arquivos e diffcheck passaram.

O bloqueio histórico continua explícito até a destinação protegida dos casos;
esta correção impede que ele seja confundido com queda de todo o Hub. A
implantação e a conferência dos circuitos sob os fluxos reais ainda são necessárias.

Em paralelo, o CI completo8396e4f0d9/49047886949 passou. A matriz serial
49050037616 passou todos os quatro controles, mas o job correto foi cancelado
pelo watchdog externo de15min após17/20amostras aprovadas. Essas17amostras
levaram45.159–46.148ms cada, média45.577ms:20execuções mais a preparação não
cabem nesse watchdog. Somente o job de20amostras passa a ter20min de
orquestração; prazos de execução/navegação, amostras, recursos e critérios
continuam iguais. A nova matriz completa precisa passar;17/20não qualifica.

A matriz posterior49051647396 concluiu20/20e todos os controles. Mesmo assim,
a comparação49052395715 encontrou regressão49,1% e bloqueou essa imagem.
O acompanhamento atual está em familia-runtime-admission-performance-2026-12-13.md.
