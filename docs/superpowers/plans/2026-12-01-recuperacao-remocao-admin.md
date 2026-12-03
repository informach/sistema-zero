# Retomar análise e remoção adulta no Admin

Correção047001 pela coordenação. Confirmar continua bloqueando a conta;
worker destrutivo permanece false. Nenhum teste chama serviços implantados.

## Fonte canônica

- Reutilizar casos e operações existentes, sem novo journal de browser/fila/DDL.
  Consulta privada por alvo, própria sessão regular superadmin atual, janela
  original <=2s, RRreadonly e finalguard; não exige que o login alvo ainda exista.
- Operação única do alvo tem precedência e é retornada pelo recibo verificado.
  Sem operação, listar somente drafts do próprio operador para o alvo, com
  paginação UUID antes do limite; cancelados não ocupam a página. Não escolher
  silenciosamente o último caso quando há mais de um.
- DTO traz alvo, estado operacional composto, operação ou página de casos.
  Cada caso contém recibo, possibilidade de confirmar e motivo apenas do próprio
  autor enquanto o snapshot estiver retido e vigente. Sem SID/provas/listas de
  crianças/snapshot integral. Motivo não é guardado no browser.
- GET nunca captura/confirma/cancela/reconhece nada. Ausência não é cancelamento
  de pedido em voo; IDs em memória permanecem durante incerteza. Confirmação
  continua serializada e única por alvo/caso, com hashes/versão do servidor.

## Fluxo completo

- Gateway/BFF privados e correlacionados por alvo, operação, caso e paginação.
  Não transformar404/erro em ausência. Rota explícita de recuperação por alvo;
  consulta pode ser repetida entre sessões e após fechar/recarregar o diálogo.
- Abrir consulta a fonte canônica antes da análise nova. Operação encontrada
  retoma acompanhamento existente; caso encontrado retoma o recibo; múltiplos
  casos exigem seleção identificável. Falha deixa consulta/retry, sem novo POST.
- Nova captura e confirmação congelam corpo/nonce em memória até resultado
  conhecido. Resposta perdida oferece consulta; nunca repetir destruição no GET.
  Recuperação positiva dispensa dados sensíveis locais e não cria outro caso.
- Caso retomado exibe motivo retido para revisão/aceitação atual. Expirado ou
  purgado não pode confirmar; cancelamento próprio explícito usa API existente
  e só libera nova análise após recibo cancelled correlacionado. Corrida com
  confirmação segue o resultado canônico existente, sem apagar a operação.
- Cada alvo/abertura tem geração e AbortController; fechar/trocar alvo invalida
  respostas tardias e não deixa caso de A aparecer na tela de B. Backend é a
  autoridade de papel/autoria; operador no client não concede permissão.
- Reutilizar Dialog/Button/Textarea e a identidade Admin. Informar pausa e
  bloqueio imediato; nenhum prazo de purga inventado. Não guardar motivo,
  nome/email ou token em localStorage/sessionStorage/URL.

## Provas

Complemento identificado na revisão do fluxo real: a lista de usuários não é um
índice durável de operações, pois o login finalizado desaparece. O redirecionamento
da exclusão comum recusada deve abrir `/admin/usuarios/remocao/[id]`, página privada
superadmin com UUID canônico e sessão atual. Ela consulta somente pelo alvo;
não exige buscar o usuário e não coloca nome/email/motivo na URL. Recarregar
mantém a referência, fechar/reabrir na mesma página relê o servidor. Componente
real da página entra na prova browser com operação finalizada e login ausente.

- SQL real: nenhum GET materializa registros; perda de ACK encontra mesmo
  caso/operação, inclusive alvo finalizado ausente; papel/SID atuais, perda
  de autoria, TTL/purga, múltiplas páginas, isolamento de alvo e finalguard.
- BFF/Gateway: rota exata, superadmin ativo, sem aluno/suporte, correlação,
  entrada estrita e no-store. Falha de fonte nunca vira resposta vazia.
- Browser GitHub com componente real: capture+ACK perdido→reabrir mesmo caso;
  confirm+ACK perdido→reabrir mesma operação sem novo POST; múltiplos casos;
  troca de alvo durante leitura lenta não publica resposta antiga.
- Review independente; testes dirigidos locais, SQL/tipos/browser remotos e
  evidências vinculadas ao SHA. Não encerrar P1-02 por este recorte.
