# Multiplayer: cálculo temporal por sujeito

Dependência MP-11 da adequação Família, depois do recibo nativo das MP-09/10. A autorização do player ainda exige suas fontes reais, artefato e consumidores; este cálculo não é fonte comercial ou de guarda.

## Implementação

1. Extrair o cálculo temporal já qualificado para uma função privada que conserva o tipo do vínculo recebido. O caminho histórico continua validando o formato histórico e conserva calendário, resultados, versão e limites.
2. Acrescentar entrada nativa separada, com vínculo v2 e geração UTC6. Cada intervalo deve declarar o mesmo sujeito, geração e publicação. Essas referências são recortes de fontes já conferidas pelo servidor, não instruções recebidas do navegador. Qualquer divergência recusa o conjunto, sem selecionar silenciosamente os itens que parecem válidos.
3. A entrada nativa leva checkedAt/validUntil originais da conferência das fontes. A janela é limitada a dois segundos, não pode começar no futuro e não é renovada pelo cálculo. A decisão nunca tem recheckAt posterior a validUntil. Ausência ou expiração não gera cauda individual por si só.
4. Conservar as regras: Multiplayer termina em T; individual termina em T+12 meses; cancelamento de renovação não encurta período contratado. O cálculo não autoriza editar, consultar ou exportar, que têm políticas próprias. Sem conversão de instituição em Escola ou perfil artificial para adulto.

## Provas

- Paridade entre cálculo histórico e nativo nos mesmos intervalos para adulto e criança, incluindo fronteiras, fontes independentes, renovação, intervalo futuro, vazio, ano bissexto e fim de mês.
- Namespace/generation/publicação divergentes e origem privada adicional são recusados, mesmo junto de um intervalo positivo.
- Janela no futuro, expirada, longa ou adulterada não produz permissão. Preservar o prazo original ao calcular novamente perto de seu fim.
- Rodar regressões completas da política histórica e tipos do Core; integrar aos consumidores reais de Members depois de suas fontes qualificadas, sem atalhos por conta criadora, família ou pagador.

Nenhum writer operacional, catálogo, licença ou player é ativado pela existência da função pura. Persistência de política, cobertura por publicação, épocas, notificações e cotas por sujeito seguem no plano integral.

Estado local: cálculo e fronteira nativa implementados, 111 testes do pacote de contratos Multiplayer aprovados, tipos do Core conferidos. [Revisão e limites](../../qa/multiplayer/MP-11-politica-nativa-20261204.md). As fontes e os consumidores operacionais ainda precisam da integração descrita acima.
