# Pesquisa, custos e entrega do Multiplayer

> **Revisão normativa de 03/12/2026:** a [adequação Família/Kids/Escola](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md) atualiza produto, sujeitos, sessões, prazos e aceites. Não há produto de clínicas/instituições. Escola é etapa própria; Família preserva a aprendizagem adulta.

Versão 1 · 29/11/2026 · Complemento da [proposta](README.md) e da [arquitetura](arquitetura-e-contratos.md).

## 1. Conclusão da análise

O projeto é tecnicamente viável. A composição de extensões e as subcategorias já têm fundamentos no Estúdio. A dificuldade principal está em acrescentar regras de partida autoritativas, adaptá-las a dez motores, controlar o direito de execução e tornar a experiência adequada a crianças.

Recomenda-se um serviço próprio de partidas com Colyseus, rede mediada pelo host confiável e adaptadores por motor. A publicação retém fontes e revisões; salas usam a política do autor. Multiplayer exige acesso vigente, e os demais jogos têm mais doze meses depois do fim do direito aplicável.

Não se recomenda converter qualquer programa pronto por simples instalação, executar código livre do aluno no servidor principal, sincronizar a tela como substituto de estado ou liberar internet no sandbox para contornar a limitação atual.

O limite definido é de três salas por perfil autor, cada uma com quatro jogadores. Ele limita o consumo individual, mas a capacidade total precisa ser homologada pelo número de perfis simultaneamente ativos e pelo custo dos modos de jogo.

## 2. O que as referências oficiais acrescentam

| Referência consultada | Constatação útil | Aplicação na proposta |
| --- | --- | --- |
| [MakeCode Arcade Multiplayer](https://arcade.makecode.com/multiplayer) | Há partidas para até quatro pessoas, iniciadas com convite. A experiência oferece comunicação limitada em vez de chat livre. | Quatro jogadores é uma referência de produto infantil; não é uma prova do custo da nossa arquitetura. Convites e reações prontas são opções apropriadas ao recorte. |
| [Colyseus State Synchronization](https://docs.colyseus.io/state) | O servidor altera o estado e o framework distribui suas mudanças. | Reaproveitar transporte de estado, mantendo as regras do Sistema Zero sob controle próprio. |
| [Colyseus Rooms](https://docs.colyseus.io/room) | Há ciclo de sala, reserva de vagas, limites configuráveis e descarte. Alguns limites têm padrão sem teto. | Configurar e testar limites explicitamente. O teto de salas por autor é uma política adicional nossa. |
| [Colyseus Room Authentication](https://docs.colyseus.io/auth/room) | Os caminhos estático e de instância de autenticação têm comportamentos diferentes. | Exigir o ticket da plataforma e conferir o hook efetivamente executado. |
| [Colyseus Reconnection](https://docs.colyseus.io/room/reconnection) | Existem tokens e reserva temporária para retorno do participante. | Recuperar a sessão sem duplicação; não tratar como uma garantia de recuperação após perda do processo. |
| [Colyseus Netcode](https://docs.colyseus.io/netcode) | Ação rápida exige previsão, conciliação e uma simulação apropriada. | A biblioteca ajuda, mas não torna automaticamente nossos motores determinísticos. |
| [Colyseus Scalability](https://docs.colyseus.io/scalability) | Escala entre processos exige presença/registro compartilhados e conexão ao processo correto da sala. | Provar roteamento pela borda e drenagem; não ligar réplicas aleatórias do Railway e esperar que sockets encontrem suas salas. |
| [Cloudflare Durable Objects WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) | A hibernação pode conservar conexões durante períodos ociosos. | Alternativa para salas orientadas a eventos, sem presumir economia de hibernação numa simulação contínua. |
| [Cloudflare Durable Objects Pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) | A cobrança inclui execução e armazenamento, com condições específicas para mensagens e inatividade. | Comparar a carga real dos modos de jogo, em vez de escolher pelo custo de uma mensagem isolada. |
| [Railway Pricing](https://railway.com/pricing) | Há preços por CPU, memória e tráfego, além das condições do plano da conta. | Dimensionar por consumo medido e separar o componente do Multiplayer do custo já existente. |
| [MDN WebRTC Protocols](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols) | Conexões entre dispositivos podem exigir descoberta e retransmissão por servidores. | Não assumir que uma solução entre pares elimina infraestrutura, custo ou dificuldades de conexão. |
| [W3C Target Size Enhanced](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) | O critério ampliado usa alvos de pelo menos 44 × 44 pixels CSS, com suas exceções. | Meta de desenho para controles infantis, acompanhada de teclado, foco e testes reais. |
| [ANPD: guia de escopo e obrigações gerais do ECA Digital](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-guia-que-esclarece-quem-deve-cumprir-e-quais-sao-as-responsabilidades-das-plataformas-na-protecao-de-criancas-e-adolescentes) | A orientação trata proteção proativa desde a concepção e durante o funcionamento de produtos acessíveis a crianças. | Incorporar supervisão, redução de exposição e avaliação de privacidade antes do lançamento. |
| [ANPD: orientações atualizadas sobre ECA Digital](https://www.gov.br/anpd/pt-br/assuntos/eca-digital/) | A página reúne normas e orientações, inclusive sobre supervisão e aferição de idade. | A identificação dos convidados precisa integrar os fluxos aprovados da plataforma; um formulário de idade não substitui esse trabalho. |

As decisões concretas de três salas, os estados do Mural, os blocos e os parâmetros propostos são desenho do Sistema Zero. As referências não certificam a segurança, a capacidade ou a adequação jurídica de uma implementação futura.

## 3. Alternativas de infraestrutura

| Caminho | Benefícios | Trabalho e limitações | Indicação |
| --- | --- | --- | --- |
| Colyseus em serviço dedicado no Railway | Ferramentas voltadas a partidas e estado; operação próxima aos serviços existentes. | Serviço persistente, roteamento de salas, concorrência, atualizações e capacidade sob nossa gestão. Regras autorais continuam sendo trabalho nosso. | Recomendado para o objetivo conjunto de turnos, cooperação e ação. |
| Worker com Durable Objects | Salas isoladas por objeto e alternativa interessante para carga por eventos. | A simulação e os adaptadores continuam necessários; loops/timers e mensagens frequentes afetam a possibilidade de hibernação e seu custo. | Alternativa técnica a comparar no protótipo se o perfil de carga justificar. |
| WebRTC com participante hospedando | Pode reduzir certos fluxos intermediados e aproveitar o dispositivo do anfitrião. | Negociação, retransmissão, autoridade no cliente, queda do anfitrião e migração tornam o escopo infantil/competitivo mais difícil. | Não recomendado como base da primeira versão. |

A arquitetura deve ter contratos próprios de domínio e de adaptador, mas não construir três provedores em paralelo ou uma abstração genérica sem uso. A escolha final de versão e hospedagem precisa de uma prova pequena e reprodutível. O SDK/runtime fica pinado por release homologada; documentação atual não equivale a uma versão já integrada ao monorepo.

## 4. Modelo de custo

### O que será medido

A unidade operacional é a hora-sala ativa: uma sala com jogadores durante meia hora equivale a 0,5 hora-sala. As três salas de um autor durante uma hora equivalem a três horas-sala. Simultaneidade também importa, pois define capacidade de pico.

Medir CPU por passo de simulação, memória por sala, bytes enviados por segundo, tamanho dos deltas, tempo de atividade, conexões e reconexões. Recursos gráficos são baixados como artefatos do jogo, não retransmitidos a cada quadro. A cena ser 3D não determina sozinha seu tráfego de estado; a física e a quantidade de entidades podem aumentar o custo de processamento.

### Exemplos aritméticos de tráfego

Para tornar as premissas visíveis, os exemplos abaixo usam quatro destinatários, payload médio por destinatário e cobrança de saída de US$ 0,05 por GB decimal. A tarifa é a publicada pelo [Railway](https://railway.com/pricing), consultada em 29/11/2026. Não incluem cabeçalhos, retransmissão, recursos gráficos, CPU ou outros serviços.

| Hipótese ilustrativa | Saída por hora-sala | Saída em 1.000 horas-sala | Custo apenas dessa saída |
| --- | --- | --- | --- |
| 2 KiB por atualização, 10 atualizações por segundo | 0,294912 GB | 294,912 GB | US$ 14,75 |
| 10 KiB por atualização, 20 atualizações por segundo | 2,94912 GB | 2.949,12 GB | US$ 147,46 |

Fórmula: payload em bytes × atualizações por segundo × destinatários × segundos / 1.000.000.000. Os números são hipóteses de projeto, não resultados de benchmark nem previsão de gasto mensal. Eles mostram por que enviar somente mudanças pequenas é material para o custo.

### Exemplos de processamento

Usando as tarifas consultadas de US$ 0,00000772 por vCPU-segundo e US$ 0,00000386 por GB-segundo, durante trinta dias, temos estes envelopes de consumo médio do processo:

| Consumo médio hipotético | Componente mensal de CPU e memória |
| --- | --- |
| 0,25 vCPU e 0,5 GB | US$ 10,01 |
| 1 vCPU e 1 GB | US$ 30,02 |
| 2 vCPU e 2 GB | US$ 60,03 |

Esses envelopes não afirmam quantas salas cabem em cada configuração. Não incluem banco, Redis, armazenamento, logs, redundância ou tráfego. O mínimo e os créditos do plano se aplicam à conta/workspace conforme sua contratação; não somar novamente um plano mínimo para cada sala ou serviço.

### Capacidade de pico e compromisso comercial

Cem perfis autorizados podem teoricamente chegar a trezentas salas e mil e duzentos jogadores. Mil perfis podem chegar a três mil salas. Isso é um teto aritmético, não uma expectativa de uso nem uma capacidade já contratada.

O piloto deve testar rampas de 10, 30 e 100 salas, quatro jogadores por sala, nos três modos, aumentando apenas enquanto houver folga. Na futura etapa Escola, derivar cenário próprio de sujeitos elegíveis e horários de turma, sem assumir contratação ou operação escolar atual. Antes da abertura geral, definir capacidade global, margem de pelo menos 30%, orçamento mensal e resposta à saturação. Ao atingir capacidade, recusar novas salas com mensagem clara; não expulsar partidas saudáveis para mascarar a falta de recurso.

Os três slots são o teto por autor, sujeito à disponibilidade do serviço. Não anunciar três salas garantidas para toda a base ao mesmo tempo sem capacidade correspondente. Alertas de orçamento e capacidade precisam ter responsáveis e ações operacionais, não apenas gráficos.

## 5. Frentes de trabalho e dificuldade

| Frente | Dificuldade | Dependência principal |
| --- | --- | --- |
| Paleta, subcategorias e regra de composição | Média | Contrato comum do projeto e compatibilidade com importação. |
| Salas, convites e admissão infantil | Alta | Identidades, vínculos, autorização familiar e ingressos. |
| Reserva de cotas e recuperação | Alta | Concorrência real, idempotência, leases e processo dono. |
| Direito de execução do Mural | Alta | Autor confiável, acesso vigente e cobertura de todos os players. |
| Regras compartilhadas tipadas | Muito alta | Representação limitada de lógica, validação e simulação do servidor. |
| Adaptadores JavaScript | Alta | APIs e ciclos diferentes dos cinco motores. |
| Adaptadores Python | Muito alta | Ponte do executor, semântica dos motores, tipos e distribuição. |
| Turnos e cooperação | Alta | Estado autoritativo, identidade de objetos e reconexão. |
| Competição de ação | Muito alta | Física compatível, passo fixo, previsão, conciliação e desempenho. |
| Conteúdo e ajuda do Zappy | Média a alta | Blocos estáveis, vocabulário infantil, exemplos e teste pedagógico. |

## 6. Sequência profissional de entrega

| Etapa | Entregas | Prova para avançar |
| --- | --- | --- |
| 0. Fechamento de produto | Direitos comerciais, participação de convidados, controles familiares, política de legado e métricas de custo. | Regras registradas e desenho dos dados revisado. |
| 1. Prova técnica | Um modelo JavaScript 2D, um JavaScript 3D e um Python; conexão pela borda; três slots; quatro vagas; regra autoritativa simples. | Dois dispositivos/redes reais, corrida por cota, vencimento em T e comparação de resultados. |
| 2. Núcleo e contratos | Composição canônica, protocolo, regras compartilhadas, simulador local, formato de projeto e capacidade de rede restrita. | Testes de contrato e de documentos adulterados; nenhum acesso genérico à rede. |
| 3. Piloto infantil | Turnos e cooperação nos motores de referência; pais, convites, denúncias, sala e encerramento. | Testes supervisionados de usabilidade, reconexão e moderação; custo medido. |
| 4. Mural e transição | Direito comum de execução, datas, observação do legado, Admin, mensagens e páginas comerciais. | Comparação de dados antigos, datas de fronteira, links, caches e reativação. |
| 5. Cobertura de motores | Homologar as demais linhas da matriz JavaScript/Python e seus modos de autoria. | Cada adaptador passa a mesma suíte e tem um exemplo publicável representativo. |
| 6. Ação competitiva | Colisões/resultados autoritativos, previsão, conciliação e testes sob atraso. | Equivalência entre cliente e servidor no escopo suportado, carga e dispositivos modestos. |
| 7. Operação ampliada | Escala, drenagem, recuperação homologada, suporte, painéis e métricas. | Exercícios de falha e rollout reversível, sem perda de criação e sem violações de cota. |

Algumas frentes podem se sobrepor, mas a publicação para crianças só acontece depois das permissões e da operação básica. A cobertura completa de Python permanece no escopo, sem ser anunciada como concluída antes dos adaptadores.

Estimativa de planejamento, com duas pessoas experientes em engenharia e disponibilidade de QA, conteúdo e revisão pedagógica: prova técnica em quatro a seis semanas; piloto utilizável em dez a dezesseis semanas acumuladas; cobertura ampliada de motores em quatro a sete meses; escopo completo com ação competitiva e operação amadurecida em aproximadamente seis a dez meses. As faixas têm incerteza alta e devem ser recalculadas após a etapa 1. Elas não são prazos de contratação ou entrega prometidos.

O escopo agora inclui dez motores, Python, regras financeiras para todas as publicações e interação infantil. Por isso, não se deve reaproveitar uma estimativa anterior restrita a poucos motores básicos como prazo do produto completo.

## 7. Riscos concretos e tratamento

| Risco | Tratamento previsto |
| --- | --- |
| Quatro criações simultâneas ultrapassam a cota de três | Reserva transacional e slots únicos, com teste em banco real. |
| Participante muda autor ou usa a assinatura de quem visita | Resolver autoria e direito na autoridade da publicação. |
| Link de convite encaminhado a desconhecido | Identidade validada, escopo do espaço e admissão dirigida ou aprovada. |
| Código do aluno vira canal livre de rede | Broker restrito no host, protocolo tipado e sandbox fechado. |
| Reações ou dados compartilhados viram chat improvisado | Ações declaradas, tipos limitados, sem texto livre no transporte infantil, com moderação de conteúdo. |
| Python e JavaScript confirmam resultados diferentes | Regra autoritativa comum, adaptadores de apresentação e provas de equivalência. |
| Jogo antigo continua executando por URL direta | Auditoria de todos os players, revisões, URLs e caches antes de ativar bloqueios. |
| Vencimento interrompe antes do fim pago | Resolver intervalos e coberturas aplicáveis, com testes de cancelamento de renovação. |
| Mudança adormece imediatamente um acervo antigo | Política de transição versionada, inventário prévio e comunicação antes de aplicar. |
| Troca de processo deixa sala fantasma ou duas simulações | Lease com geração, fencing e recuperação explícita; não prometer restauração antes de validá-la. |
| Um piloto barato vira uso massivo caro | Horas-sala, tráfego, CPU por tick e capacidade global medidos, com expansão condicionada ao orçamento. |

## 8. Decisões recomendadas para fechar o plano de implementação

1. **Hospedagem:** Colyseus em serviço dedicado, sujeito à aprovação técnica da prova pela borda. Não desenvolver também uma segunda implementação completa em Durable Objects.
2. **Convidados:** primeira versão com identidades já validadas, sem exigir assinatura individual; cadastro temporário patrocinado por responsável fica para uma entrega própria.
3. **Controles infantis:** participação e disponibilidade das criações separados e inicialmente desligados para a criança, com configuração pelo responsável.
4. **Ofertas:** habilitar explicitamente Multiplayer nas assinaturas/licenças escolhidas. Não reinterpretar automaticamente uma compra avulsa antiga como direito ao recurso novo.
5. **Legado:** transição versionada, propondo aviso e doze meses a partir da ativação para publicações antigas sem prazo definido, sem apagar o histórico contratado.
6. **Operação:** 60 segundos para reconexão, 120 segundos para sala vazia e cinco minutos para sala de espera sem início, como parâmetros iniciais de piloto.
7. **Exportação:** fontes preservadas; partidas online inicialmente pelos players da plataforma. Cliente desktop autenticado é uma entrega específica posterior.
8. **Lançamento:** promessa comercial limitada aos motores e modos já homologados; capacidade e orçamento definidos depois da medição.

Esses complementos tornam o plano implementável sem pressupor decisões comerciais ou de privacidade que ainda não foram aprovadas. O desenho preserva os limites já definidos na conversa e explicita onde a validação do protótipo pode alterar uma escolha técnica, sem enfraquecer as regras do produto.
