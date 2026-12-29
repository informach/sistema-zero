# Preparação do SDK antes do código autoral

> Execução na frente principal, seguindo `executing-plans` e `verification-before-completion`, com revisão de cada lote. Nenhuma ativação de catálogo ou publicação neste plano.

**Objetivo:** permitir que o bootstrap oficial instale a fachada antes de qualquer script da criança, mantendo a verificação integral do artefato e a conexão real separada do início da autoria.

**Arquitetura:** o cálculo SHA-256 síncrono já usado na CSP do Estúdio passa a ter uma única implementação pura em Core, sem dependências de serviço. O codec e a vista confirmada ganham preparação síncrona com a mesma validação. As fábricas assíncronas atuais são preservadas. Uma sessão preparada pode receber a promessa da ponte real: antes dela estar conectada, pedidos retornam falso e nenhum callback de início é disparado. A API continua sem URLs, tickets, atualizadores ou métodos de ciclo de vida.

**Especificação:** MP-21/22 em `2026-11-29-multiplayer-completo/03-servidor-borda-e-recuperacao.md` e contrato da fachada em `2026-12-04-multiplayer-fachada-autoral.md`.

## Decisões da implementação

Manter os scripts clássicos e os seus globais. Não embrulhar o programa da criança numa função, transformar arbitrariamente HTML em módulos, sintetizar DOMContentLoaded ou relaxar CSP para esperar uma conexão. A preparação síncrona resolve a disponibilidade da API; autorização continua no anfitrião e no servidor.

Não duplicar SHA-256 nem aceitar um carimbo `hashVerified` vindo do projeto. O caminho síncrono recalcula o digest das mesmas regras canônicas. Preservar os bytes base64 de CSP/SRI e o digest hexadecimal do protocolo, com comparação independente a WebCrypto/Node nos testes.

A resolução tardia da ponte é um estado real da conexão. Não criar um servidor de mentira, retornar aceite de ação ou enfileirar pedidos autorais feitos antes da conexão. O início só ocorre quando o executor o solicita e a ponte real está pronta. Cancelar antes da abertura deve liberar também a ponte que chegar depois.

Os vínculos de apresentação continuam obrigatórios e próprios dos motores; este lote não os substitui por callbacks vazios e não apresenta a fachada isolada como prévia integrada.

## Tarefas

- [x] Extrair a implementação SHA-256 existente para um subpath direto de Core. Manter os exports atuais da CSP do Estúdio e provar os mesmos bytes em Unicode, limites de padding, entradas vazias e entradas grandes.
- [x] Acrescentar preparação síncrona do codec e da vista confirmada, reutilizando a implementação existente. Preservar as fábricas assíncronas; provar hash inválido recusado antes de devolver a API.
- [x] Preparar a sessão autoral síncrona, separando `api`, conexão e início. Provar consulta inicial real, registro de eventos antes da conexão, nenhuma ação antecipada, confirmação posterior, cancelamento, erro de conexão e capacidade tardia descartada.
- [x] Rodar a suíte completa do cliente, tipos de Core/cliente/Estúdio, regressões de bootstrap/CSP e a geração oficial do validation-profile. Conferir diff e efeitos de reentrância antes de comitar.
- [ ] Ligar o bootstrap à prévia real e aos vínculos nativos, com provas nos três navegadores. Nenhuma conclusão das MP-30 à MP-38 antes desse aceite e das dependências de servidor/publicação.

Aceite do lote técnico: [revisão e evidências](../../qa/multiplayer/MP-21-preparacao-sincrona-20261204.md). A última tarefa permanece aberta; esta prova não substitui a prévia do produto.
