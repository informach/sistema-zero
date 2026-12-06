# Fornecedores de IA: como trocar, pôr teto e ver o gasto

> **Ativação em duas etapas (05/12/2026).** O serviço e esta página já estão no código. A IA da
> plataforma passa a usá-los na **etapa 2**, depois da implantação qualificada do serviço
> no Railway (`docs/implantacao/fase-1/repasse-servico-ia.md`). Até lá, tudo segue no OpenRouter.

Após o corte dos consumidores da etapa2, a IA da plataforma passa a usar um serviço só, o **serviço de IA**. Ele atende:

- o Zappy e o montador do Estúdio;
- a descrição do projeto no Mural;
- o Pensa;
- a voz (fala para texto);
- o helpdesk;
- o marketing.

Esse será o lugar central com as chaves da OpenAI, da Claude (Anthropic) e do OpenRouter. Você troca
fornecedor, modelo e teto na tela, sem mexer no código.

## Onde mexer

Admin → **Configuração** → **Fornecedores de IA**. Toda a equipe vê a página; só a administração
salva. O que você salvar vale em até 30 segundos. A sessão e o papel são conferidos no Auth a cada operação. Se outra pessoa salvar antes, seu rascunho é preservado e você escolhe quando descartar e atualizar.

## Como cada uso escolhe quem responde

Cada uso tem uma **fila**: tenta o 1º fornecedor. O próximo da fila entra quando o anterior:
- falha;
- está sem crédito;
- está desligado;
- já passou do teto do mês.

Sem nada salvo na tela, a fila de cada uso é **o mesmo modelo de antes**: primeiro direto no dono
do modelo e, de reserva, o mesmo modelo pelo OpenRouter. Exemplo: um uso configurado com
`openai/gpt-4.1` tenta `gpt-4.1` na OpenAI e depois `openai/gpt-4.1` no OpenRouter. A Claude só
entra nos usos em que você colocar um modelo dela.

## O que dá para mudar na tela

- **Fornecedores:**
  - ligar ou desligar cada um;
  - o **teto do mês** em dólares (vazio = sem teto);
  - o **dia em que o crédito renova**.

  O cartão mostra o gasto do mês. Quando o fornecedor fica sem crédito ou a chave é recusada, ele
  sai da fila por 30 minutos, e o cartão avisa até quando.
- **Ordem padrão:** a ordem dos três fornecedores, com as setas.
- **Por uso:** "Seguir o padrão" ou "Personalizar". Ao personalizar, você escolhe a ordem daquele
  uso e o modelo de cada fornecedor:
  - campo vazio = o padrão;
  - um traço (`-`) = não usar aquele fornecedor naquele uso;
  - dois modelos separados por vírgula = o segundo é a reserva dentro do mesmo fornecedor.

  A linha mostra a fila salva, filtrada por fornecedor ligado e com chave. Pausas, preços e teto são conferidos no pedido; a fila salva não é promessa de disponibilidade imediata.
- **Preços:** a OpenAI e a Claude não informam quanto custou cada chamada. O gasto, o teto e os
  créditos das famílias saem dessa tabela, em dólares por milhão de tokens. Quando o fornecedor
  mudar o preço, corrija aqui. Um modelo direto sem preço não é usado no Zappy nem no montador,
  porque não daria para cobrar certo da família. A voz padrão (`gpt-transcribe`) já tem preço
  na tabela (US$ 0,0045 por minuto). Um modelo sem preço que responder sem informar o custo aparece
  no cartão do fornecedor como "sem custo conhecido"; com teto ligado, ele segura aquele fornecedor
  até o mês virar. Por isso, modelo novo só com preço.

## Como configurar os controles de gasto

O teto usa estimativas e custos conhecidos; não consulta o saldo externo e não garante a
fatura final. O contador mostra apenas chamadas que passaram pelo serviço central.
Gasto indisponível aparece como indisponível, sem reapresentar número antigo como atual.

1. Confira a cobrança e o crédito da **conta de API** de cada fornecedor e configure seus
   limites no próprio painel. Uma assinatura de chat não comprova crédito de API.
2. Na tela, ponha o **teto do mês** um pouco abaixo do crédito, por exemplo US$ 190 para US$ 200.
   Também acerte o dia em que o crédito renova.
3. Quando o teto chega ou o crédito acaba, a fila passa sozinha para o próximo fornecedor
   (o OpenRouter, se ele estiver na fila).

## O que fica fora da tela

- **As chaves:** ficam só nas variáveis do serviço de IA no Railway (`OPENAI_API_KEY`,
  `ANTHROPIC_API_KEY`, `OPENROUTER_API_KEY`). A tela só mostra se cada uma existe.
- **A conta própria dos pais no OpenRouter:** continua igual. Quando a família usa a chave dela,
  a chamada vai só ao OpenRouter com essa chave, fora do teto da plataforma.

## Variáveis do serviço de IA (valores iniciais)

| Variável | Para quê |
|---|---|
| `AI_MODEL_DEFAULT` | Modelo padrão (formato do OpenRouter, ex.: `openai/gpt-4o-mini`) |
| `AI_MODEL_ZAPPY`, `AI_MODEL_PENSA`, `AI_MODEL_STUDIO_BUILDER`, `AI_MODEL_STUDIO_DESCRIPTION`, `AI_MODEL_HELPDESK`, `AI_MODEL_MARKETING` | Modelo de cada uso (sem valor, segue o encadeamento de antes: Zappy → Pensa → padrão) |
| `AI_MODEL_VOICE`, `AI_MODEL_VOICE_FALLBACK` | Transcrição (`openai/gpt-transcribe` e `openai/gpt-4o-mini-transcribe`) |
| `AI_DEFAULT_ORDER` | Ordem padrão (`openai,anthropic,openrouter`) |
| `AI_MONTHLY_LIMIT_USD_OPENAI` etc. | Teto inicial de cada fornecedor |
| `AI_CREDIT_RESET_DAY_OPENAI` etc. | Dia de renovação inicial |
| `AI_MODEL_PRICES` | Preços extras em JSON (a tela é mais fácil) |

O que for salvo na tela vence essas variáveis.


Configuração ou reserva indisponível impede chamadas. Uma tentativa incerta sem valor
estimável bloqueia novas reservas com teto finito até a resolução factual. Usar chave
própria da família não contorna a conferência do serviço. Áudio sem duração pode ser
entregue com custo ainda incerto; o sistema não transforma tamanho do arquivo em custo
confirmado. Uma nova requisição é uma nova chamada; não há deduplicação por prompt.


Na transcrição pelo OpenRouter, o custo factual válido retornado pelo fornecedor
prevalece sobre a estimativa. Se vier só duração válida e houver preço/minuto, o
valor é estimado. Sem informação suficiente, permanece incerto; o texto entregue
não é perdido porque o custo ainda não pôde ser determinado.
