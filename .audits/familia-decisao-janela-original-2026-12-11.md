# F59 — prazo original da decisão de acesso

A composição AccessDecisionService conferia a validade somente pelo relógio civil.
Uma espera física superior aos2s da autoridade ainda devolvia allowed quando esse
relógio não avançava. A conferência posterior à auditoria tinha a mesma limitação;
um recuo civil durante a identidade também podia atravessar política e licença.

RED focal no código anterior: cinco falhas, nenhuma aprovação. As quatro pausas
reais de2100ms ocorreram separadamente na identidade, política, leitura de grants
e auditoria; o quinto caso recuou o relógio civil durante a identidade.

A decisão usa agora createAuthorityWindow, iniciado antes da consulta de identidade,
estreitado pelos prazos recebidos, sem reiniciar entre dependências ou depois da
auditoria. Uma leitura vencida é descartada antes de consumir a próxima fonte. O
mesmo relógio civil e monotônico já compartilhado pelo projeto cobre todos os passos.
Retornos e auditoria continuam explícitos; nenhuma indisponibilidade vira ausência
de plano, concessão, exceção ou retomada automática.

GREEN focal:28 testes/120 asserções nos dois arquivos de decisão, zero falhas.
Biome dos dois arquivos passou. A prova entra também na cadeia remota existente.
Tipos, SQL e CI acumulado posteriores ainda necessários. Esta correção não substitui
a correlação financeira atual, o corte físico por alocação ou a ponte histórica F08.
