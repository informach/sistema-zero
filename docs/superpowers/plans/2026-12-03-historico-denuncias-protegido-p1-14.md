# Histórico de denúncias: contenção e qualificação protegida

## Escopo e limite

Esta unidade impede que a fila comum leia ou resolva `hub.reports`, inclusive por Admin. Não muda a entrada nova do Helpdesk nem a aprovação de publicações, recursos e restrições. Não executa inventário de ambiente, migração, retenção ou DDL. O hold é contenção; a etapa depende de destinar os casos históricos, não de manter um bloqueio indefinido.

O RED HTTP oficial deve provar relato privado exposto ao Staff comum, controle de leitura de pendências, recusa explícita de listagem e de resolução, inclusive por Admin, sem alteração do registro. A interface reconhece somente `HUB_LEGACY_REPORT_HISTORY_HELD`/503 e mostra a situação na aba, sem transformar o hold em lista vazia nem derrubar as outras filas.

## Fatos e superfícies

- `GeneralModerationService.listReports`/`resolveReport` são a borda produtiva de `/hub/admin/reports` e `/:id/resolve`. Staff lê e Admin resolve, sem exclusões de acusados por caso. O BFF Admin mantém as mesmas rotas; restringir apenas a Admin não resolve o conflito.
- `reports` conserva relato, nome opcional, identificadores sem namespace original obrigatório, estado e datas. `spaceAudience` e igualdade de UUID não provam denunciante ou acusado. O alvo pode ter mudado ou desaparecido. Não há cópia da revisão denunciada nem recibo de importação para o Helpdesk.
- `general_content_subjects` pode conter uma vinculação explícita do denunciante e do autor do alvo. Sua presença é candidata a qualificação: é necessário validar hash canônico, correlação e proveniência, não apenas a forma do JSON ou do UUID.
- `ModerationFeedbackService.myModeration` também projeta o relato histórico para o próprio solicitante; o recorte aprovado também fecha essa projeção: estado genérico `protected_hold`, nenhuma leitura de relatos, texto, título, desfecho ou contagem, conservando remoções e recursos. A forma da resposta não revela se existe denúncia por sujeito. Não deve ser confundida com a lista geral.
- `subject-report.reader` consulta atividade e publicações, não o texto de denúncias. O inventário deve procurar outros leitores e conservar essa distinção.

## Inventário somente leitura, antes de migrar

Executar o arquivo SQL acompanhante somente após autorização de ambiente, em transação read-only e com timeout. Publicar apenas contagens agregadas e causas. Não exportar relatos, nomes, UUIDs, IPs ou tokens para logs/documentos comuns. Conferir os totais em todos os estados, inclusive resolvidos e descartados, e alvos/espaços removidos. As contagens de vínculos presentes ou coincidentes não significam casos aptos.

Classificar cada caso em um processo protegido e auditado:

1. **Apto para importação:** sujeito denunciante e namespace comprovados por fatos históricos, correlação íntegra do registro, texto/datas/estado originais preservados e equipe de segurança independente com exclusões iniciais verificadas. O conteúdo atual é contexto observado agora, jamais cópia presumida do conteúdo na data do relato.
2. **Revisão protegida:** origem ausente, hash inválido, identidade contraditória, alvo sem proveniência, acusado incerto ou contato adulto sem fato. Preservar o registro sob hold; disponibilizar apenas a operadores designados e independentes no canal protegido. Não adivinhar responsável, criar denunciante fictício ou concluir que não houve denúncia.
3. **Já importado:** exigir recibo durável explícito ligando `legacyReportId` e digest da origem ao caso protegido. Semelhança de alvo, motivo ou data não é prova de importação.
4. **Retenção a decidir:** aplicar política de retenção aprovada e legal hold, separadamente da classificação/importação. Idade, estado resolvido ou sucesso da importação não autorizam apagar evidência automaticamente.

## Importação dos aptos e encaminhamento dos ambíguos

Preparar manifesto privado versionado por lote e digest de cada origem. Um comando interno autenticado de importação deve identificar o operador atual como emissor e o denunciante factual como sujeito histórico; nunca chamar o intake público fingindo sessão ou consentimento do denunciante.

No Helpdesk, caso protegido, evidência, chave idempotente `(sourceSystem, legacyReportId)`, digest e exclusões iniciais precisam confirmar juntos em uma transação. Excluir automaticamente o adulto acusado somente com prova de autoria adulta; criança com UUID igual não exclui uma conta adulta. Exclusões humanas continuam separadas e auditadas. Caso sem acusado qualificado exige triagem independente, sem presumir que qualquer Admin é isento. IA, e-mail e fila comum não recebem o relato.

O modelo infantil existente admite solicitante sem conta/e-mail. Para adulto sem contato factual, não inventar e-mail nem substituir pelo responsável: encaminhar à revisão protegida e aprovar, antes de implementação, o modelo explícito de solicitante histórico não contatável. Não converter um adulto em criança para caber no contrato atual.

Resposta perdida deve ser conciliada pela mesma chave e digest. Só depois de recibo protegido confirmado a origem pode ser marcada como encaminhada/redigida segundo política aprovada; nunca apagar antes nem fazer ACK sem caso confirmado. Repetição devolve o mesmo destino; digest diferente conflita. Preservar status, datas e decisão anteriores como fatos históricos, separados do estado atual do atendimento. Resolução do caso protegido não deve reabrir ou executar moderação antiga por efeito colateral.

Operadores autorizados devem ter fila protegida navegável de casos aptos/importados e de pendências de classificação, com contagens reconciliáveis e histórico de decisões. A fila comum mostra o hold, não o texto nem atalhos sem ACL. Encerrar o gate exige inventário conciliado, destino de cada coorte, testes de acusado/admin/criança com UUID coincidente e revisão do Root. Esta unidade não cria essas rotas de migração nem declara esse aceite.

## Sequência de execução autorizada

1. Preservar o manifesto congelado do intake anterior; promover o RED a teste oficial.
2. Erro de domínio tipado e hold antes de qualquer leitura/replay/mutação histórica, conservando os gates de identidade atuais.
3. Isolar a aba Admin e provar pendências/recursos utilizáveis com o hold.
4. Executar somente testes focados e Biome; registrar limitações e entregar o desenho para revisão antes de qualquer migração/DDL.
