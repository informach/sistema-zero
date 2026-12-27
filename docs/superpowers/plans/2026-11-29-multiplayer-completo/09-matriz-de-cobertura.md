# Multiplayer: cobertura, dependências e aceite completo

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

> **Para execução por agentes:** aplicar `executing-plans`; não marcar implementação pela existência deste plano. Cada caixa exige evidência do SHA qualificado.

**Objetivo:** demonstrar que a versão completa tem tarefa, integração e teste para cada requisito.

**Arquitetura:** uma especificação normativa, subplanos por subsistema e um gate final rastreável.

**Tecnologias:** as mesmas do [plano principal](../2026-11-29-multiplayer-completo.md).

**Especificação:** [produto](../../../estudio-evolucao/multiplayer/README.md), [arquitetura](../../../estudio-evolucao/multiplayer/arquitetura-e-contratos.md) e [contratos](00-contratos-e-decisoes.md).

## Restrições globais

Esta matriz não pode ser reduzida para encerrar trabalho parcial. Campos de suporte referem-se à entrega planejada, não à situação atual de staging ou produção. Teste futuro indicado não representa teste já executado.

## 1. Proposta e decisões da dona

| Requisito | Implementação | Evidência obrigatória |
| --- | --- | --- |
| Multiplayer como único complemento de uma extensão principal | MP-02, MP-29/30, MP-31, MP-44 | Instalar/importar/salvar/converter/publicar/executar com conflitos e preservação de fonte. |
| Mesmos blocos com implementação por motor | MP-03/04/08, MP-29/30, MP-33 a MP-43 | IR equivalente e harness executado em cada motor. |
| Cooperação, turnos e competição de ação | MP-05 a MP-08, MP-18, MP-34 a MP-43 | Trinta combinações com regras reais e autoritativas. |
| Combinar subcategorias/modalidades no mesmo jogo | MP-04/07/08/18/33/51 | Fases híbridas em cada adapter, sem trocar sala/autor/revisão. |
| Valores compartilhados tipados e referências | MP-03/04/08/29/30/33 | Número, booleano, escolha fixa e referência de objeto/jogador, sem texto livre. |
| Mínimo de jogadores, prontidão e entrada segura | MP-18/19/33/45 | Início negado abaixo do mínimo, host transferido e ingresso em fase segura. |
| Ausência de quinto espectador | MP-17/18/45/57 | Supervisão por API, sem socket de jogo fora das quatro vagas. |
| Python incluído no browser e no pacote local do "Baixar fonte" | MP-22, MP-30, MP-39 a MP-43, MP-49 | Interpreter, filas, hash do kernel e quatro pessoas na rede de casa. |
| Três salas por autor, somadas entre seus jogos | MP-09, MP-17, MP-24 | Vinte requests/hosts concorrentes em duas réplicas; só três slots. |
| Quatro pessoas por sala | MP-17/18, MP-45/57 | Quinto recusado, host e vaga de reconexão incluídos. |
| Outra pessoa pode hospedar e autor pode estar ausente | MP-17, MP-19, MP-45 | Sala criada por convidado; cota/direito do autor resolvidos por recibo. |
| Jogo fechado para família/amigos/colegas | MP-14/15/19, MP-45/46 | Convite encaminhado não admite adulto desconhecido ou atravessa Mural. |
| Pessoas sem assinatura podem participar | MP-15, MP-46 | Cadastro gratuito e aprovação, zero entitlement fictício e editor negado. |
| Multiplayer encerra no fim efetivo do acesso | MP-11/13/25, MP-56 | Comando em T, socket ativo, lease, renovação e estorno. |
| Cancelamento mantém período pago | MP-13, MP-56 | renewal-stopped versus access-revoked e eventos fora de ordem. |
| Individual permanece por doze meses de calendário | MP-11/26/28, MP-56 | Fim de mês, 29/02, gaps, accessStartsAt e prazo absoluto. |
| Fonte, capa, publicação e URL permanecem | MP-26 a MP-28, MP-61/62 | Hash e endereço iguais antes/depois de adormecer/reativar. |
| Autor pode voltar a publicar/jogar após renovar | MP-11/25/26 | Nova sala liberada, sala encerrada continua terminal. |
| Blocos/Ponte/Código e Pro existente | MP-08, MP-29 a MP-31, MP-44 | Roundtrip, source maps, cópia de motor íntegra e diagnóstico sem perda. |
| Salas presas à revisão | MP-18/23/27/31 | r1 continua válida para sala admitida depois de publicar r2. |
| Recuperação de conexão e de processo | MP-07, MP-20/23/24 | Perda de rede, kill, fencing, ACK persistido e restore privado. |
| Controles familiares e limite diário | MP-14/25, MP-45/47 | Permissões separadas e expulsão somente do participante afetado. |
| Uso escolar em etapa própria | MP-14/47, MP-56 | Contrato e escopo escolares explícitos; mesmo sujeito infantil, sem dados domésticos. Não bloqueia o aceite familiar. |
| Admin e acompanhamento de custo | MP-48, MP-54 | Listar/filtrar/encerrar/auditar, hora-sala e painel de capacidade. |
| Conteúdo, Zappy e exemplos | MP-51/52 | 30 projetos de modalidade única e 3 híbridos, catálogo real e avaliações de segurança. |
| Segurança e privacidade infantis | MP-15/19/21/46/55 | Sem rede livre/chat/PII, antiabuso, consentimento e purge distribuído. |
| Operação profissional | MP-53 a MP-64 | Artefatos verificáveis por hash, CI obrigatório, carga, rollback e suporte. |

## 2. Matriz dos dez motores

Todas as células abaixo são **aceites a executar**. `C/T/A` significa cooperação, turnos e ação, sempre os três. O pacote local do Python é qualificado em Windows, macOS e Linux; browser usa a matriz de engines Playwright e amostra física do MP-57.

| Motor | Blocos/Ponte/Código | Pro | Browser C/T/A | Web export C/T/A | Pacote local C/T/A | Tarefas |
| --- | --- | --- | --- | --- | --- | --- |
| game-2d | Obrigatório | Obrigatório | [ ] | [ ] | Não é alvo Python | MP-34/44/50/57 |
| game-2d-advanced | Obrigatório | Obrigatório | [ ] | [ ] | Não é alvo Python | MP-35/44/50/57 |
| game-3d | Obrigatório | Obrigatório | [ ] | [ ] | Não é alvo Python | MP-36/44/50/57 |
| game-3d-advanced | Obrigatório | Obrigatório | [ ] | [ ] | Não é alvo Python | MP-37/44/50/57 |
| world-3d | Obrigatório | Obrigatório | [ ] | [ ] | Não é alvo Python | MP-38/44/50/57 |
| python-turtle | Obrigatório | Não existe modo Pro Python nesta proposta | [ ] | [ ] | [ ] × 5 alvos | MP-39/49/50/57 |
| python-pgzero | Obrigatório | Não existe modo Pro Python nesta proposta | [ ] | [ ] | [ ] × 5 alvos | MP-40/49/50/57 |
| python-pygame | Obrigatório | Não existe modo Pro Python nesta proposta | [ ] | [ ] | [ ] × 5 alvos | MP-41/49/50/57 |
| python-raylib-2d | Obrigatório | Não existe modo Pro Python nesta proposta | [ ] | [ ] | [ ] × 5 alvos | MP-42/49/50/57 |
| python-raylib-3d | Obrigatório | Não existe modo Pro Python nesta proposta | [ ] | [ ] | [ ] × 5 alvos | MP-43/49/50/57 |

São trinta combinações motor/modalidade no browser, trinta no web export, quinze no Pro e quinze no pacote local (cinco motores Python nos três modos). Combinações adicionais de browser/público/dispositivo/perfil de rede são selecionadas por risco, com negativos comuns em todos os contratos e amostras físicas; não declarar cobertura de todas as combinações físicas pela contagem de testes automatizados.

Para cada combinação homologada, comprovar: propriedade e identidade, regra/placar, colisão quando aplicável, segredo de turno, quarto/quinto jogador, reconexão, descarte, fim de direito e revisão. Uma tartaruga sem física rígida não precisa de controlador de plataforma; precisa de entrada, regra e resultado corretos nos três modos adequados a esse motor.

## 3. Registro mestre das tarefas

O estado abaixo acompanha a implementação autorizada em 29/11/2026. Dependências listadas são de entregável; cada conclusão exige evidência e commit. Onde aparece uma faixa, todos os MPs da faixa são necessários. Testes novos de uma dependência podem ser escritos antes, mas aceite depende do código real.

| ID | Entregável | Dependências diretas | Estado |
| --- | --- | --- | --- |
| MP-01 | Versões, locks e cadeia qualificada | Nenhuma | [x] [Evidência](../../../qa/multiplayer/MP-01.md), `57993dc5f` |
| MP-02 | Composição e preservação | 01 | [x] [Evidência](../../../qa/multiplayer/MP-02.md), `16da8c835` |
| MP-03 | Protocolo, schemas e limites | 02 | [x] [Evidência](../../../qa/multiplayer/MP-03.md), `52a17f334` |
| MP-04 | Regras e análise de custo | 03 | [x] |
| MP-05 | Kernel 2D e ABI | 01,04 | [x] [Revisão e paridade](../../../qa/multiplayer/MP-05.md) |
| MP-06 | Kernel 3D e controladores | 05 | [x] [Evidência](../../../qa/multiplayer/MP-06.md), `77753259b` |
| MP-07 | Previsão, turno privado e rewind | 05,06 | [x] [Evidência](../../../qa/multiplayer/MP-07.md), `17bbbaa82` |
| MP-08 | Compilador comum | 04-07 | [x] [Evidência](../../../qa/multiplayer/MP-08.md), `3071318e6` |
| MP-09 | Esquema, migrations e rig | 01,03 | [x] [Passo 2](../../../qa/multiplayer/PASSO2-DIREITOS-ACEITE-20261224.md) e [resto do Passo 2](../../../qa/multiplayer/PASSO2-RESTO-20261224.md): cota por autor tipado (`author_room_slots` por público, migration 0030), no banco e pelo serviço; V2 financeiro superado (Etapa 5) |
| MP-10 | Autoria e inventário | 09 | [x] [Passo 2](../../../qa/multiplayer/PASSO2-DIREITOS-ACEITE-20261224.md) e [resto do Passo 2](../../../qa/multiplayer/PASSO2-RESTO-20261224.md): post adulto com id infantil não vira dono; a criança que muda de família conserva a autoria, a cobertura da família de agora e as três salas |
| MP-11 | Política temporal | 03,09,10 | [x] [Passo 2](../../../qa/multiplayer/PASSO2-DIREITOS-ACEITE-20261224.md) e [resto do Passo 2](../../../qa/multiplayer/PASSO2-RESTO-20261224.md): T por escopo (11 §4, no lugar da união da MP-26), pacote da Família no T do jogo do adulto, projeto do Estúdio edita até T + 30 dias e abre/exporta até T + 90 |
| MP-12 | Benefícios e snapshots | 11 | [ ] [Passo 2](../../../qa/multiplayer/PASSO2-DIREITOS-ACEITE-20261224.md): snapshot por oferta superado (regra do editor); depende da dona: compra sandbox do pacote familiar (conta adulta de teste na staging e o passo a passo no [resto do Passo 2](../../../qa/multiplayer/PASSO2-RESTO-20261224.md)) |
| MP-13 | Ciclo financeiro V2 | 11,12 | [ ] [Passo 2](../../../qa/multiplayer/PASSO2-DIREITOS-ACEITE-20261224.md): a criança extra depois do encerramento feita no [resto do Passo 2](../../../qa/multiplayer/PASSO2-RESTO-20261224.md). O estorno total já revoga só o que o pagamento concedeu e a devolução parcial fica para conferência ([estorno e fiscal](../../../qa/multiplayer/ESTORNO-FISCAL-20261224.md), decisão 5); o chargeback ainda não tem produtor no Payments (ver o recibo) |
| MP-14 | Família e Escola separadas | 11,13 | [x] [Passo 2](../../../qa/multiplayer/PASSO2-DIREITOS-ACEITE-20261224.md) e [resto do Passo 2](../../../qa/multiplayer/PASSO2-RESTO-20261224.md): participar e hospedar independentes; o limite do dia tira só aquela pessoa da sala viva; segundo adulto com a permissão responde pela criança e o terceiro sem vaga não hospeda obra própria (aceite familiar; o escolar, no recibo da Escola) |
| MP-15 | Convidados gratuitos | 14 | [x] [Passo 2](../../../qa/multiplayer/PASSO2-DIREITOS-ACEITE-20261224.md) e [resto do Passo 2](../../../qa/multiplayer/PASSO2-RESTO-20261224.md): o convidado apagado sai de vez (Auth com o recibo do Multiplayer), zero direitos e convite girado provados |
| MP-16 | Dispositivo studio-play: **retirada** em 11/12 (sem desktop; o projeto baixado não fala com a plataforma) | — | n/a |
| MP-17 | Cotas, sala e vagas | 09-15 | [x] [Passo 1](../../../qa/multiplayer/PASSO1-RESTO-20261224.md): duas réplicas reais com o nó morto depois de cada etapa da reserva e os 20 concorrentes por duas bordas (`replica-reservation.test.ts`) |
| MP-18 | Sala autoritativa | 05-08,17 | [x] [Passo 1](../../../qa/multiplayer/PASSO1-RESTO-20261224.md): a sala vizinha retoma num processo novo do kernel na mesma geração; cliente lento num socket real; cem ciclos sem sala no Colyseus |
| MP-19 | Convites e moderação | 14,15,17,18 | [x] [Passo 1](../../../qa/multiplayer/PASSO1-RESTO-20261224.md): prazos da sala vazia (120 s) e do lobby parado (300 s) provados no relógio próprio dos prazos |
| MP-20 | Gateway WSS real | 03,17-19 | [x] [Staging, 25/12](../../../qa/multiplayer/MP-20-24-STAGING-20261225.md): duas crianças da conta de teste 30 min seguidos pela borda pública (o domínio do Railway do api-gateway, o único caminho público da staging) sem queda, no deploy da MP-58 (e 62 min no deploy anterior) |
| MP-21 | Host e ponte browser | 07,20 | [x] [Passo 1](../../../qa/multiplayer/PASSO1-RESTO-20261224.md): suspensão e volta da aba no host; ponte online nos três navegadores (vinte voltas e rodadas sem socket/timer sobrando, irmão hostil, pacotes recusados, CSP); Recomeçar online consertado |
| MP-22 | Ponte Python | 08,21 | [ ] [Passo 1](../../../qa/multiplayer/PASSO1-RESTO-20261224.md): executor antigo provado no servidor (Turtle online); depende da dona: release Python |
| MP-23 | Recuperação durável | 18,20 | [x] [Passo 1](../../../qa/multiplayer/PASSO1-RESTO-20261224.md): vitória sem comando, prefixo de 5 s, `durability-lost`, 10 s de falha com queda e a vez em tempo real. [R2 real, 25/12](../../../qa/multiplayer/DURAVEL-MP23-MP24-20261225.md): o serviço da staging grava, relê, retoma em outro contêiner e compacta no bucket `sz-multiplayer-checkpoints-staging` (token só desse bucket); a prova opt-in `tests/r2` grava, lê pela retomada, recusa com o R2 fora sem perder o último bom, lista e apaga. A limpeza da sala fechada (24 h) se confere em 26/12 |
| MP-24 | Múltiplos processos e drain | 20,23 | [x] [Prova real, 27/12](../../../qa/multiplayer/MP-24-PROVA-REAL-20261227.md): sala da equipe com duas crianças de teste na staging (multiplayer no `98fb4e9509`); redeploy: repasse planejado (`node.drained transferred=1`, `room.recovered` geração 2 no par 1,1 s depois da soltura), restart: soltura e varredura (`released=1`, geração 3), sem `access-ended`, zero 4503, as três voltaram sozinhas ao mesmo lugar em 8,6–11,8 s sem tick para trás, `/fim` 200 depois das retomadas, 28–30 ticks/s. [Causas de 25 e 26/12](../../../qa/multiplayer/DURAVEL-MP23-MP24-20261225.md) corrigidas. A queda brusca (SIGKILL) segue provada só no CI (PID 1 do contêiner) |
| MP-25 | Corte temporal e revogações | 13,14,18,23,24 | [x] [Passo 1](../../../qa/multiplayer/PASSO1-RESTO-20261224.md): publicação retirada fecha as salas (aviso novo do Hub no Core) e o aviso fecha o socket em menos de 15 s, com `mp_notice_close_ms` |
| MP-26 | Todos os players | 10,11,21,25 | [x] [Recibo](../../../qa/multiplayer/MP-26-autorizacao-comum-20261224.md); a regra decide na staging e é observada fora dela |
| MP-27 | Revisões retidas no runtime | 18,23,26 | [x] [Recibo](../../../qa/multiplayer/MP-27-revisao-retida-20261224.md); código do Worker sem deploy |
| MP-28 | Regra de hospedagem sem transição (sem clientes reais) | 10-13,26,27 | [x] [Prévia da staging mostrada à dona e regra ligada na staging em 24/12](../../../qa/multiplayer/MP-28-regra-de-hospedagem-20261224.md) |
| MP-29 | Blocos e JS | 02,03,08 | [x] [Aceite local e revisão](../../../qa/multiplayer/MP-29.md), `9aa81f884` |
| MP-30 | Catálogo/codecs Python | 08,22,29 | [ ] [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md): a criança põe o Multiplayer no Python (mesmo portão do JS), instalação positiva nos cinco motores, aula/biblioteca não abre criação livre, autoria no CI; depende da dona: release Raylib e deploy do Worker |
| MP-31 | Formato e publicação | 02,08,27,29,30 | [ ] [Passo 3](../../../qa/multiplayer/PASSO3-MOTORES-ACEITE-20261224.md); [troca de motor, 26/12](../../../qa/multiplayer/MP-31-TROCA-DE-MOTOR-20261226.md): registro versão 2 com o mapa explícito dos ids, recusa com o lugar e o que trocar, desfazer byte a byte e a versão 1 intacta, provados; depende da dona: lançamento da publicação (com os hashes de regras, kernel e motor na publicação) e deploy do Worker (MP-27) |
| MP-32 | Simulador quatro pessoas | 07,21,22,31 | [x] [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md): pygame-ce nas quatro telas (teclado e toque), sem rede e sem vaga, troca de motor sem quadros nem memória para trás; ensaios Python no CI |
| MP-33 | Harness de adapters | 05-08,18,21,22,32 | [x] [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md): harness comum nos dez motores × três modos, valores choice/entity-ref, `adapter-support.json` por SHA e `labSupport` só com o homologado |
| MP-34 | game-2d | 08,18,21,31,33 | [ ] [Passo 3](../../../qa/multiplayer/PASSO3-MOTORES-ACEITE-20261224.md): respawn provado ([lote A JS](../../../qa/multiplayer/PASSO3-JS-LOTE-A-20261225.md)); online em ação e em turnos, queda da borda e fim do direito com a tela aberta provados ([lote B](../../../qa/multiplayer/PASSO3-ONLINE-LOTE-B-20261225.md)); depende da dona: aparelho real e o corte do kernel para a soltura fora da vez |
| MP-35 | game-2d-advanced | 08,18,21,31,33 | [ ] [Passo 3](../../../qa/multiplayer/PASSO3-MOTORES-ACEITE-20261224.md): aventura compilada para o kernel e fases na partida provadas ([lote C](../../../qa/multiplayer/PASSO3-FISICA-LOTE-C-20261225.md)); `controller-parity` a 1 px nos sete trechos, contato incluído, e a soltura do controle na troca de vez ([lote C2](../../../qa/multiplayer/PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md), kernel `ede89f6d…`); online em ação/turnos, queda e fim do direito provados ([lote B](../../../qa/multiplayer/PASSO3-ONLINE-LOTE-B-20261225.md)); faltam as peças e personagens recusados (água, escada, inimigos…) |
| MP-36 | game-3d | 08,18,21,31,33 | [ ] [Passo 3](../../../qa/multiplayer/PASSO3-MOTORES-ACEITE-20261224.md): toque na partida provado ([lote A JS](../../../qa/multiplayer/PASSO3-JS-LOTE-A-20261225.md)); online em ação/turnos, queda e fim do direito provados ([lote B](../../../qa/multiplayer/PASSO3-ONLINE-LOTE-B-20261225.md)); cenário do Molda recusado com o lugar e o que trocar ([lote D](../../../qa/multiplayer/PASSO3-MOLDA-AGUA-LOTE-D-20261225.md)); falta o Molda no kernel (colisor de malha, limites v2); depende da dona: aparelho real |
| MP-37 | game-3d-advanced | 08,18,21,31,33 | [ ] [Passo 3](../../../qa/multiplayer/PASSO3-MOTORES-ACEITE-20261224.md): `nextLevel` na partida, recusa do cenário do Molda e toque provados ([lote A JS](../../../qa/multiplayer/PASSO3-JS-LOTE-A-20261225.md)); online em ação/turnos, queda e fim do direito provados ([lote B](../../../qa/multiplayer/PASSO3-ONLINE-LOTE-B-20261225.md)); depende da dona: aparelho real |
| MP-38 | world-3d | 08,18,21,31,33 | [ ] [Passo 3](../../../qa/multiplayer/PASSO3-MOTORES-ACEITE-20261224.md): toque na partida e sugestão na recusa do mundo grande provados ([lote A JS](../../../qa/multiplayer/PASSO3-JS-LOTE-A-20261225.md)); online em ação/turnos, queda e fim do direito provados ([lote B](../../../qa/multiplayer/PASSO3-ONLINE-LOTE-B-20261225.md)); chão na grade do motor (até 0,71 mm) e água no kernel provados ([lote D](../../../qa/multiplayer/PASSO3-MOLDA-AGUA-LOTE-D-20261225.md)); falta o Molda e a ponte no kernel; depende da dona: deploy do Worker e aparelho real |
| MP-39 | python-turtle | 08,22,30,31,33 | [ ] [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md): harness comum, quatro telas no CI e velocidade da animação provados; reconexão online (queda da borda de 15 s, três navegadores) provada no [lote E](../../../qa/multiplayer/PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md): a queda solta no servidor o movimento de quem caiu; falta o aparelho (MP-57) |
| MP-40 | python-pgzero | 08,22,30,31,33 | [ ] [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md): harness comum e bancada no CI provados; reconexão online (queda da borda de 15 s) provada no [lote E](../../../qa/multiplayer/PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md); falta o aparelho (MP-57) |
| MP-41 | python-pygame | 08,22,30,31,33 | [ ] [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md): turnos, híbrido, replay, reconexão local, FPS e quatro telas com toque provados; reconexão online (queda da borda de 15 s) provada no [lote E](../../../qa/multiplayer/PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md); falta o aparelho (MP-57) |
| MP-42 | python-raylib-2d | 08,22,30,31,33 | [ ] [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md): resolução, reconexão local, replay, WebKit e perda do WebGL provados; reconexão online (queda da borda de 15 s) e a frase do Raylib na perda do WebGL provadas no [lote E](../../../qa/multiplayer/PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md); depende da dona: release Raylib |
| MP-43 | python-raylib-3d | 08,22,30,31,33 | [ ] [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md): reconexão local, replay 3D, WebKit e perda do WebGL provados; reconexão online (queda da borda de 15 s) e a frase do Raylib na perda do WebGL provadas no [lote E](../../../qa/multiplayer/PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md); depende da dona: release Raylib |
| MP-44 | Pro íntegro | 02,08,31,34-38 | [ ] [Descritor, SDK tipado e alvo pro do harness](../../../qa/multiplayer/MP-44-PRO-20261224.md): cópias dos cinco motores conferidas pelos bytes, compilador e tipos do Monaco no Pro, harness `--target=pro` nos cinco motores e três modos. Falta a ponte no host (prévia, laboratório e sala do Pro no navegador, com a troca das cópias e o build/publicação, MP-50), a prova de ausência de uso que substitua a recusa do MP-02 na remoção do Multiplayer em código manual e o Pro do Mundo 3D, cuja cópia passa do teto de 256 mil caracteres por arquivo. |
| MP-45 | UI Kids/adulto | 19,21,22,26,34-43 | [ ] [Telas da criança, do convidado e a sala a partir do player](../../../qa/multiplayer/MP-45-sala-nas-telas-kids-e-adulto-20261224.md) (Kids e Família, só o autor; Axe no ensaio). Falta: avaliação manual com leitor de tela/toque, aba suspensa e dois aparelhos em redes diferentes (aparelhos e conta de teste dela), o adulto entrando na sala de outra pessoa (sem prancha) e a decisão sobre abrir a sala do jogo de outro autor (E2E do plano) |
| MP-46 | Onboarding patrocinado | 15,19,45 | [ ] [Convidado gratuito e criança de outra família](../../../qa/multiplayer/MP-46-convidado-patrocinado-20261224.md): duas aprovações, retomada sem duplicar, recusa/vencimento/revogação e chamadas diretas recusadas no navegador. Falta: o responsável jogar na sala de outra pessoa com a própria identidade (sem prancha) |
| MP-47 | Painéis de supervisão | 14,25,26,45 | [ ] [Salas da criança no Família](../../../qa/multiplayer/MP-47-salas-da-crianca-no-familia-20261223.md) (FK) e [aceite escolar](../../../qa/multiplayer/ESCOLA-MULTIPLAYER-20261223.md); CI verde (run 51357744356). Falta só o que as pranchas aprovadas não mostram: prazos com o estado guardado e a origem do direito no cartão (decisão dela) |
| MP-48 | Admin e moderação | 19,24-27 | [ ] [Admin › Conteúdo › Multiplayer](../../../qa/multiplayer/MP-48-admin-multiplayer-20261223.md), CI verde (run 51357744356), paginação com muitas salas no Postgres real. Falta: publicação/revisão, causa de fim e direito resolvido no Admin (fora das pranchas aprovadas; decisão dela) e Axe no navegador do Admin |
| MP-49 | Pacote local do "Baixar fonte" | 22,39-43 | [ ] [Servidor da sala, `sz`, kernel pelo wasmtime e os cinco motores nos três modos (Windows, Linux; macOS com o Raylib sem janela)](../../../qa/multiplayer/MP-49-PACOTE-LOCAL-20261224.md); falta a conferência da dona: o botão "Baixar" no navegador, quatro computadores numa rede de casa e o Raylib com janela num Mac |
| MP-50 | Web export/Pro | 21,22,27,31,44,49 | [ ] [Cópia exportada e lançador](../../../qa/multiplayer/MP-50-EXPORT-WEB-20261224.md): a cópia (clássico e Pro) não fala com as salas, avisa da dependência online e abre só o player oficial da publicação; harness `--target=web-export` nos dez motores e três modos e e2e em origem externa, arquivo local e quadro sem pop-up. A sala a partir do player entrou com a [MP-45](../../../qa/multiplayer/MP-45-sala-nas-telas-kids-e-adulto-20261224.md) (o autor, Kids e Família). Falta a cópia web Python (recusada até uma release do ambiente com o `sz` da cópia) e a ponte do Pro com o host (prévia, laboratório, sala e publicação com o SDK real). |
| MP-51 | Trinta exemplos | 34-44,49,50 | [ ] [Catálogo único e executor de referência](../../../qa/multiplayer/MP-51-REFERENCIAS-20261224.md): os 30 exemplos (dez motores × três modos) e os três híbridos abrem no editor, compilam nas regras do catálogo, jogam na sala local com o kernel qualificado (4 e 2 pessoas) e passam pelo Pro e pela cópia web (JS) ou pela recusa da cópia web e o pacote local (Python); seção da equipe na aba "Quatro jogadores" e guia pedagógico. Falta a tela de cada exemplo no navegador (e2e), a execução nativa dos exemplos no pacote local e a revisão de compreensão com crianças. |
| MP-52 | Zappy e ajuda | 29,30,51 | [ ] [Conhecimento por motor, segurança sem o modelo e ajuda da paleta](../../../qa/multiplayer/MP-52-ZAPPY-20261224.md): `getMultiplayerKnowledge` derivado da paleta, dos exemplos da MP-51 e da decisão real de cada tela, só com blocos oficiais da paleta de quem pergunta; ordem de aprender; respeitar quem cuida, rede fora da sala, chat e dado pessoal respondidos sem o modelo; "a sala" no lugar de "servidor" na ajuda; o Zappy do member-shell no Clássico, Pro e Python. Falta a revisão pedagógica humana das respostas reais do modelo por motor e, no lançamento para as crianças, a concessão dos blocos do Multiplayer (hoje a trava `FORBIDDEN_EXTENSION` do Zappy segura o JavaScript Clássico da criança). |
| MP-53 | Artefatos verificáveis | 01,49,50 | [x] [Manifesto 1.0.0, artefatos do mesmo lock e política N/N-1](../../../qa/multiplayer/MP-53-ARTEFATOS-20261224.md): `SdkReleaseManifest` no Core, kernels pelo hash, SDK do navegador e pacote local com SHA256SUMS, dependências e licenças, iguais byte a byte nos três sistemas (run 51615863858); kernel alterado recusado com frase no navegador e no pacote local; N/N-1 e download antigo depois da atualização; Python mínimo 3.14.2 (o testado na MP-49). Publicar os artefatos num endereço definitivo é passo de lançamento. |
| MP-54 | Métricas/capacidade/custo | 18,24,48 | [ ] [Recibo](../../../qa/multiplayer/MP-54-CAPACIDADE-20261224.md): admissão por capacidade global, métricas, custo medido e painel com CI verde; falta, depois do deploy na staging, conferir o consumo por hora com o provedor; capacidade provisória (21) até a MP-58 |
| MP-55 | Privacidade e abuso | 15,16,19,23,25 | [x] [Exclusão com lápide e segunda varredura, retenção por prazo, orçamentos por conta e sala, redação e fuzz](../../../qa/multiplayer/MP-55-SEGURANCA-20261224.md); documentos em `docs/operacao/multiplayer/` ([ameaças](../../../operacao/multiplayer/ameacas.md), [privacidade e retenção](../../../operacao/multiplayer/privacidade-retencao.md)). Rodar de novo exclusão e abuso no ambiente da abertura pertence à MP-62. |
| MP-56 | Integração e modelos | 13,17,23,25-28 | [ ] [Recibo](../../../qa/multiplayer/MP-56-INTEGRACAO-20261224.md): modelos de direitos e das salas (10 000 interleavings contra o Postgres), ordem e reentrega do ciclo de vida da Família e seis contratos HTTP/HMAC com CI verde; quatro defeitos corrigidos (rota da regra do jogo hospedado na borda, ciclo pago depois do encerramento a pedido, 500 nas rotas privadas, id da entrega do webhook). O estorno total passou a revogar só o que o pagamento concedeu, com o aviso às salas pelo caminho da revogação, e o fiscal deduplica pelo id assinado ([estorno e fiscal](../../../qa/multiplayer/ESTORNO-FISCAL-20261224.md)). Falta a ordem dos ciclos da criança extra depois do encerramento |
| MP-57 | E2E/dispositivos reais | 34-53 | [x] [Parte 2: a criança abre a sala pelo app Kids, quatro jogam e a quinta ouve sala cheia](../../../qa/multiplayer/MP-57-PARTE2-20261226.md) e [por emulação no CI](../../../qa/multiplayer/MP-57-EMULACAO-20261225.md) (decisão de 24/12: sem aparelhos reais; a amostra física fica opcional e não bloqueia): criança no tablet e convidado no celular, com toque, nos três navegadores (iPad e iPhone no WebKit, tablet e celular Android no Chromium, tela e toque no Firefox), Wi-Fi boa e rede móvel fraca, piscada de 3 s sem cair, queda de 10 s com a sala seguindo e a volta ao mesmo lugar, aba suspensa e retomada, tablet girando, recusas do convite, tempos e Axe, no job `multiplayer-dispositivos`; dois defeitos corrigidos (o topo da sala passava da largura do celular; uma parada de ~2 s na rede fazia a borda derrubar a pessoa com 4429). Parte 2 (26/12), no mesmo job e nos três navegadores: a criança abre a sala pelo Estúdio dela no app Kids ("Jogar junto"), quatro identidades jogam e a quinta recebe "Esta sala já tem quatro jogadores" (a tela dizia "Você não está mais nesta sala.", corrigido), o responsável desliga a chave de entrar em salas com a tela aberta (aviso imediato; "Você não está mais nesta sala.") e o tempo do dia avisa a 2 min e fecha a área; a volta da conexão acorda no `online` do navegador (rede de volta até o socket novo: de 3,0-3,6 s para 0,17-0,41 s); o leitor de tela ouve a partida começar, a volta depois da queda e a recusa do pedido (foco). Registrados sem bloquear: a avaliação com uma pessoa usando leitor de tela, a amostra física (opcional, 24/12) e a matriz por motor/alvo, que segue nas MP-44/49/50 |
| MP-58 | Carga, soak e caos | 23,24,54,56 | [ ] [Recibo](../../../qa/multiplayer/MP-58-CARGA-20261224.md): diário em blocos (cauda no Postgres, R2 só com checkpoints: o diário por sala-hora caiu de R$ 3,09 para R$ 0,02), as causas dos 12 Hz corrigidas (30 Hz), carga com rampas e mix, caos e rollback N/N-1 reais com 0 ação confirmada perdida, todos pelo workflow `multiplayer-carga.yml`; falta: soak de 8 h (rodou 5 h 30, teto do job hospedado), certificar ≥ 30 salas no ambiente da abertura (o runner de 4 vCPU certifica 4 salas (o mix na máquina mais lenta; 8 a 10 nas mais rápidas)) e a recusa na publicação do jogo que projeta passar de 256 KiB/s |
| MP-59 | Infraestrutura | 20,24,27,54 | [ ] |
| MP-60 | CI e controller | 01,53,56-59 | [ ] |
| MP-61 | Ensaio da migração | 28,55,59,60 | [ ] |
| MP-62 | Rollout/rollback | 57-61 | [ ] |
| MP-63 | Suporte e manutenção | 48,52,54,55,62 | [ ] [Recibo](../../../qa/multiplayer/MP-63-RUNBOOKS-20261227.md): runbooks em `docs/operacao/multiplayer/` (incidentes, suporte, rotação de chaves, atualizações e exclusão), índice de todos os motivos do Core conferido por teste e simulação de incidente e rotação com a sala jogando no CI; falta a repetição no ambiente da abertura (MP-62) |
| MP-64 | Aceite completo | 01-63 | [ ] |

A implementação de infraestrutura de teste começa nos MPs iniciais; MP-59 registra configuração de deploy, não bloqueia testar com serviços locais. MP-58 mede a configuração escolhida e MP-59 usa a capacidade certificada antes de abertura, sem dependência circular de construção de código. MP-60 pode ser implementado antes, mas só recebe aceite com as provas reais que integra.

## 4. Gaps encontrados na análise e sua resolução no plano

| Evidência atual | Risco se ignorada | Tarefa que resolve |
| --- | --- | --- |
| Importação filtra extensões sensíveis e lifecycle exige uma principal | Multiplayer desaparecer ou disputar palco. | MP-02 |
| Gateway atual encaminha HTTP com fetch | Upgrade falhar ou autenticação ser contornada. | MP-20 |
| Pro começa com lista vazia e inventário copia só dois motores | Declarar compatibilidade falsa para cinco motores. | MP-44 ([resolvido no descritor](../../../qa/multiplayer/MP-44-PRO-20261224.md)) |
| Python usa codecs próprios com owner fechado | Código virar bloco genérico ou perder roundtrip. | MP-30 |
| Cancelamento tem semânticas distintas nos métodos inspecionados | Hospedagem terminar cedo ou sobreviver a revoke real. | MP-13, com mapeamento dos consumidores efetivos |
| `isActiveAt` não considera todos os casos de começo futuro | Compra empilhada cobrir um intervalo vazio incorretamente. | MP-11 |
| Famílias sem entitlement não podem criar perfil de criação | Convidado depender de compra fictícia. | MP-15 |
| Pacote local abre porta na rede de casa | Alguém de fora da casa entrar ou mandar dado malformado. | MP-49 |
| Autorização Python existente não é política comum financeira | JS/Pro/fallback continuar executando após prazo. | MP-26 |
| Runtime serve activeRevision | Sala antiga quebrar ou histórico ficar aberto a qualquer um. | MP-27 |
| Reconexão do framework não prova recuperação de processo | Perda de jogada, ponto duplicado e duas salas donas. | MP-23/24 |
| Execução WASM síncrona pode bloquear thread do host | Um tick patológico travar todas as salas. | MP-18, subprocesso isolado e watchdog |

Esses achados são resultados de leitura local usados para projetar a mudança. Não afirmam que todos sejam defeitos observados em produção. Nenhum serviço de produção foi alterado para escrever o plano.

## 5. Verificação do próprio plano

O plano foi dividido em um documento principal e dez complementos. A revisão documental deve conferir: 64 tarefas únicas, dependências sem ciclo, todos os motores, três modos, referências locais, cercas de código, tabelas e ausência de placeholders. Comandos de teste definidos para a implementação permanecem não executados neste trabalho de planejamento.

A implementação está em andamento. MPs concluídos têm relatório em `docs/qa/multiplayer/MP-XX.md` e commit indicado no registro mestre. A conclusão de uma tarefa de fundação não constitui aceite da extensão completa ou deploy de partidas.

Verificação documental da fase de planejamento em 29/11/2026: 64 tarefas únicas, 64 linhas de dependências sem ciclo, dez motores e três modalidades presentes; links locais, cercas de código e estrutura das tabelas conferidos. A revisão também conferiu a preservação do legado, fases híbridas, identidade gratuita, retomada durável, subprocessos supervisionados e distribuição desktop. As evidências de implementação são registradas separadamente, por tarefa.
