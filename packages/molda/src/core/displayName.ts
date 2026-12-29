/**
 * O nome do modelo como a Faísca LÊ (19/12/2026, canvas "Galerias do Pensa e do Molda da Faísca").
 * O Molda só guarda letras sem acento, números e hífen (`normalizeAssetName`), e aos 5 e 6 anos
 * "minha-criacao-2" é ruído. Na tela o hífen vira espaço e o acento volta SÓ às palavras da própria
 * plataforma ("minha criação 2", "árvore"); palavra escrita pela criança fica como está. O nome
 * guardado não muda. Cópia da regra do Pinta (`pinta/src/core/displayName.ts`): os dois pacotes não
 * se importam.
 */

/** As palavras da plataforma com acento: os nomes que nascem e os dos modelos prontos. */
const PALAVRAS_DA_PLATAFORMA: Readonly<Record<string, string>> = {
  criacao: 'criação',
  arvore: 'árvore',
  cenario: 'cenário',
  ceu: 'céu',
  robo: 'robô',
  aviao: 'avião',
  coracao: 'coração',
  passaro: 'pássaro',
  heroi: 'herói',
  pecas: 'peças',
  chao: 'chão',
}

export function displayModelName(name: string): string {
  return name
    .split('-')
    .filter(Boolean)
    .map((palavra) => PALAVRAS_DA_PLATAFORMA[palavra] ?? palavra)
    .join(' ')
}
