# Consentimentos familiares por finalidade

Este registro acompanha P1-02/P1-03; não libera a nova oferta nem conclui a fase1. Fonte de runtime: `@sistemazero/core/consents` e o repositório Auth. Os contratos documentais continuam sendo requisitos, sem importação pelo runtime.

## Responsabilidade e decisão

Guarda atual, membro financeiro e aceite são fatos distintos. A assinatura, a chave operacional do Members, o ingresso de uma oficina ou o papel de uma instituição não consentem em nome da criança. Cada decisão registra perfil, autor real, finalidade, contexto, versão esperada, prova e versão da guarda, texto/política, hash, momento e substituição.

Uma negativa vigente prevalece sobre o aceite de outro responsável. Retirar o autor da guarda invalida seus aceites para novas operações; não apaga suas negativas durante uma disputa. Somente o autor pode retirar explicitamente a decisão própria, com referência e sequência atuais. Uma negativa pode ser reafirmada; um aceite não a substitui diretamente. Retirada não ressuscita um aceite antigo. A resolução supervisionada de responsabilidade será implementada com sua trilha própria; não há atalho por escola, suporte, compra ou proprietário antigo.

## Exemplos de resolução

| Situação | Resultado familiar |
|---|---|
| Nenhuma decisão registrada | Pendente de aceite |
| Responsável atual aceita o texto publicado da finalidade/contexto | Consentimento atual, sujeito às demais regras da operação |
| Outro responsável registra negativa | Negado, mesmo com primeiro aceite |
| Autor da negativa perde a guarda | A negativa permanece |
| Autor retira sua negativa e outro aceite atual permanece | O outro aceite pode valer |
| Autor retira seu único aceite | Pendente; aceite antigo não reaparece |
| Texto publicado muda ou prova/versão de guarda muda | Novo aceite necessário |
| Texto é retirado, está em rascunho ou seu hash diverge | Indisponível para autorização positiva |
| Voz foi aceita, câmera não | Voz não autoriza câmera |
| Negativa geral de câmera e aceite para uma sessão | A negativa geral prevalece |
| Custódia em recuperação | Sem novo aceite opcional; negativa e retirada próprias continuam possíveis com guarda válida |

## Persistência e concorrência

`consent_policies` guarda versões de texto; só uma versão publicada por finalidade e espécie de contexto. Não há política real publicada ou texto aprovado automaticamente neste bloco. A gestão de revisão/publicação ainda deve registrar a atuação humana autenticada; UUID de referência isolado não comprova revisão.

`profile_consent_decisions` preserva o snapshot por FK composta, sem reescrever o texto aceito. Sequência e substituição pertencem ao mesmo autor/perfil/finalidade/contexto. A mesma operação repete o recibo; outra decisão com a mesma chave conflita. Concorrência do mesmo autor exige versão; escritas de autores distintos conservam a negativa. Decisão e auditoria confirmam juntas ou fazem rollback juntas. A prova e a sessão recente são verificadas novamente antes da gravação. Os repositórios expõem somente inserção e leitura; a qualificação do papel runtime/RLS e da retenção continua em P1-20.

A migration0035 foi gerada oficialmente. Uma consulta SSH na staging, explicitamente READ ONLY, confirmou zero linhas na tabela antes da expansão obrigatória de policy_id. Não há consentimentos produtivos a converter neste levantamento. Dado inesperado deve bloquear a migration, nunca receber política/aceite inventado. Revalidar esse preflight antes da aplicação e da implantação produtiva.

## Integração ainda obrigatória

`POST /auth/internal/consent-state` exige token interno, recusa headers X-Auth-* públicos e devolve apenas seleção, estado, motivo, referências de decisões e validade curta. Não devolve nomes, e-mails, prova bruta ou financeiro. Cada consumidor deve conferir a seleção e a validade, consultar novamente em nova operação e combinar a decisão com identidade, licença, contexto e política de execução. Não usar como token de licença nem como cache de autorização.

A escrita pública e os formulários de responsáveis aguardam integração. O controle operacional aiChat ligado não substitui o consentimento conversational_ai. Voz para recados, microfone, câmera, transmissão e gravação são finalidades separadas; ingressos não as aceitam. Aferição proporcional, publicação qualificada dos textos, resolução supervisionada e gates reais de mídia/publicação/IA permanecem obrigatórios antes da liberação.

Provas locais: Core13/35; AuthSQL83/367; verificação estática das migrations aprovada. Revisão independente do ledger sem novos achados. Tipos e CI global seguem no GitHub; esses resultados não são homologação completa da fase1.
