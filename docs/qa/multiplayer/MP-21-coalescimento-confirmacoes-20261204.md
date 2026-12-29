# Coalescimento compartilhado de confirmações

Em 04/12/2026 foi extraída a regra de união de confirmações do endpoint para `multiplayer-client/bridge/confirmed.ts`. O endpoint usa o mesmo módulo que será consumido pelo transporte do simulador. Nenhum verbo foi acrescentado à capacidade autoral.

O estado mais novo substitui as poses. Efeitos e outcomes conservam suas identidades e a ordem anterior; repetições idênticas não duplicam eventos. Conteúdo conflitante, simulação, geração, kernel, regras, vaga/época diferentes, regressão de relógio ou reescrita do mesmo tick/revisão são recusados. `null` abre um lote. Os pacotes passam pela validação semântica canônica e a união conserva o limite de itens e os 2 MiB de corpo. O chamador continua responsável por fixar os hashes e a admissão; coalescer dados não concede autoridade.

## Evidências

- O teste iniciou recusando a ausência do módulo. Depois, quatro casos passaram com confirmações reais do kernel, mutação de cópia, conflito, repetição, identidade/relógio incorretos e orçamentos de itens/bytes.
- Cliente completo: 58 testes passam, 4.875 asserções, sete arquivos, em 33,02 segundos.
- Endpoint isolado: 13 passam, 111 asserções, incluindo limites e deadlines reais. Typecheck completo do cliente passa.
- [Execução 47291331035](https://github.com/informach/sistema-zero/actions/runs/47291331035), SHA `a5900c361fbf723a90556cb27a137159a98f213d`: 36 casos de navegador passam em 1,7 minuto, com porta direta e casca canônica em Chromium, Firefox com Fission e WebKit com Retina. Contrato Core 18/58, tipos do trecho e perfil oficial também passam.
- Os quatro arquivos de fonte/teste foram comparados byte a byte com a árvore qualificada, normalizando somente CRLF/LF. Biome e `git diff --check` limpos.

Os casos positivos usam a confirmação real. Os pacotes adversários de excesso são sintéticos e servem exclusivamente para provar a recusa; não são apresentados como uma partida real bem-sucedida.

## Limites

Este lote aceita o coalescimento e sua ligação ao endpoint existente. O transporte das confirmações completas do Worker, a integração na prévia, SDK/Python e serviço online permanecem no plano. O resumo de 50 eventos do painel não é usado como pacote completo, e as MP-30 à MP-38 continuam abertas.
