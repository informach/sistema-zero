# L0 — Política e compatibilidade das ferramentas

Implementação de 08/12/2026, junto da ampliação da Cena Viva. A referência pedagógica é o
Guia de Perfis Pedagógicos do Sistema Zero e o estudo de ferramentas/extensões por faixa.
A faixa orienta a oferta; a experiência e os apoios podem variar entre ferramentas.

## Três decisões diferentes

1. **Autorização:** continua sendo calculada pelas capacidades canônicas, licença, contexto
   escolar, regras de IA e repertório conquistado. Preset e preferência não concedem direitos.
2. **Oferta:** escolhe, dentro das autorizações, quais recursos fazem sentido para uma nova
   criação naquela faixa. No Estúdio, uma extensão precisa também dos blocos conquistados.
3. **Apresentação:** organiza a oferta em poucas sugestões iniciais e opções adicionais.
   A criança pode guardar o ponto de partida e o detalhe por ferramenta.

Os seletores do Core são explícitos: `all`, `none` ou `only`. `only` com uma lista vazia significa
nenhum recurso. Isso não depende das convenções históricas de listas vazias dos editores.

## Oferta inicial do Estúdio, versão 1

As opções da tabela ainda passam pelo repertório e pelas autorizações atuais. “Adicional” fica
em **Mais criações**; “fora da oferta” não remove uma conquista nem altera projetos existentes.

| Faixa | Sugestões iniciais | Opções adicionais |
| --- | --- | --- |
| Faísca | Cena Viva | Jogo de Treino |
| Explorador | Cena Viva, Jogo de Treino | Jogo 2D, Jogo 3D, Mundo 3D |
| Construtor | Jogo 2D | Cena Viva, Jogo de Treino, Jogo 3D, Mundo 3D, Jogo 2D Avançado |
| Inventor | Jogo 2D, Jogo 3D | Cena Viva, Jogo de Treino, Mundo 3D, Jogo 2D Avançado, Jogo 3D Avançado |
| Arquiteto | Jogo 2D, Jogo 3D | Cena Viva, Jogo de Treino, Mundo 3D, Jogo 2D Avançado, Jogo 3D Avançado |
| Visionário | Jogo 2D, Jogo 3D | Cena Viva, Jogo de Treino, Mundo 3D, Jogo 2D Avançado, Jogo 3D Avançado |
| Realizador | Jogo 2D, Jogo 3D | Cena Viva, Jogo de Treino, Mundo 3D, Jogo 2D Avançado, Jogo 3D Avançado |

O preset **Aprofundar**, escolhido explicitamente, dá destaque ao Jogo 2D Avançado a partir de
Construtor e ao Jogo 3D Avançado a partir de Inventor, quando conquistados e ofertáveis. As
versões simples continuam nas opções adicionais. A opção de mostrar mais recursos não muda
o motor sugerido. Nenhuma dessas escolhas converte o motor ou o conteúdo de um projeto.

Os motores têm APIs e modelos de autoria diferentes; não se presume que o avançado seja um
substituto compatível de todos os projetos do simples. Mundo 3D também é uma proposta própria.
Cena Viva pode continuar sendo uma entrada útil para uma pessoa iniciante de uma faixa posterior.

A equipe com catálogo completo preserva sua apresentação de autoria. O contrato de ambientes
Python permanece separado; a matriz JavaScript não reduz seus ambientes nem concede acesso.

## Arquivos e continuidade

- `allowedExtensions`/`allowExtensions` continuam sendo autorização. `extensionPresentation`
  organiza exclusivamente novas escolhas e instalações.
- Importação, remix, leitura, execução e exportação não usam a oferta por faixa como veto.
- Extensões já instaladas e autorizadas continuam acessíveis no projeto. A oferta não limpa
  IR, estado Blockly, arquivos, ativos, camadas ou histórico.
- Requisitos sem autorização são diagnosticados. Uma preferência não pode transformar esse
  diagnóstico em autorização, nem apagar o conteúdo que não está disponível.
- Hosts anteriores, sem a nova propriedade opcional, mantêm o comportamento existente.
- Um bloco conquistado identifica sua extensão pelo catálogo, mas não comprova o direito a
  todos os blocos de um modelo. O starter materializado é conferido antes da persistência.

## Preferências versionadas

O Core define referências `{ id, version }`, resolução pura e preferências independentes para
`studio`, `pinta`, `molda`, `molda-cenarios` e `pensa`. O envelope persistido é:

```json
{
  "version": 1,
  "tools": {
    "studio": {
      "presetRef": { "id": "studio-inventor-entry", "version": 1 },
      "detail": "initial"
    }
  }
}
```

Uma versão publicada não deve mudar de significado. Novas revisões devem acrescentar referências
ao registro e conservar as anteriores. Referências conhecidas permanecem fixadas, mesmo quando
a sugestão atual muda; uma referência desconhecida usa a sugestão segura conhecida, preservando
a preferência guardada. O cliente nunca grava automaticamente o fallback.

`learning_preferences.creator_tool_preferences` é JSONB, com envelope vazio por padrão. A
migration `0314_creator_tool_preferences` acrescenta apenas essa coluna. A cor existente, a
data de atualização e a tabela legada `profile_preferences` são preservadas no upgrade.

O endpoint existente `GET/PUT /members/preferences` retorna `{ palette, creatorTools }`. O PUT
aceita **ou** `{ palette }` **ou** `{ tool, preference }`; `preference: null` remove somente a
ferramenta escolhida. O sujeito vem do contexto autenticado, nunca do corpo. O patch SQL é
atômico por ferramenta, conserva irmãos e campos futuros e devolve o snapshot na mesma escrita.
Alterar somente a cor não regrava as preferências. Envelopes futuros recusam alteração de
ferramenta com 409, evitando downgrade.

O cliente aplica apenas a resposta confirmada, informa falha de gravação e ignora respostas
atrasadas após trocar perfil, ferramenta ou sessão. O endpoint escolar é explícito e usa a
sessão do crachá e o namespace escolar, sem recorrer à sessão familiar.

## Limite desta entrega

O L0 entrega o contrato e a persistência para as cinco ferramentas. A interface de escolha
de ponto de partida/detalhe está ligada ao Estúdio, onde modifica as sugestões reais. Pinta,
Molda, Cenários e Pensa conservam a oferta atual; seus recortes finos pertencem aos lotes
seguintes. Não foram adicionados seletores sem efeito nem usados os gates de autoria para
simular uma preferência visual. Preferências de apoio jamais ligam IA ou narração sem a
autorização correspondente.

## Provas

Os testes do Core cobrem interseções, vazio explícito, presets conhecidos/desconhecidos,
substituições optativas e preservação das regras existentes. Os testes do host cobrem
faixa + conquista, retomada, remix, equipe, Python e referências anteriores. Os testes do
cliente/BFF cobrem confirmação, troca de perfil e sessão escolar. A prova PostgreSQL aplica
as migrations reais e verifica upgrade, concorrência, dados futuros e isolamento entre sujeitos.
O workflow específico complementa o CI canônico; não substitui seu gate de integração.
