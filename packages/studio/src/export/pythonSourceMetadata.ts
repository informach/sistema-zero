import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { studioPortableFileConflict } from '@sistemazero/core/studio/project-environment'
import { SZ_AUDIO_MODULE_DESCRIPTOR } from '@sistemazero/core/studio/python-provided-modules-sz-audio'
import type { StudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import type { PythonAssetBundle } from '../core/pythonAssets'
import type { PythonProjectDocument } from '../core/pythonProject'
import { buildPythonAudioNativeBundle } from '../runtime/python/audio/nativeExport'
import { PGZERO_UPSTREAM } from '../runtime/python/pgzero/contract'
import { PYGAME_CE_VERSION, PYGAME_EXTENSION } from '../runtime/python/pygame/contract'
import { RAYLIB_UPSTREAM } from '../runtime/python/raylib/contract'
import type { ExportFileMap } from './fileMap'
import type { PythonMultiplayerLocalPackage } from './pythonMultiplayerLocal'

/** This describes a preserved snapshot, not a native execution or dependency certificate. */
export async function buildPythonSourceMetadata(input: {
  project: PythonProjectDocument
  sourceFiles: Record<string, string>
  directories: string[]
  assets: PythonAssetBundle['manifest']
  occupiedFiles: string[]
  release: StudioRuntimeRelease | null
  pintaSceneFiles?: readonly string[]
  /** Pygame Zero projects: the requirements file and the PNGs made from SVG images. */
  pgzero?: {
    requirementsPath: string
    converted: readonly string[]
    warnings: readonly string[]
  } | null
  /** Raylib projects: the requirements file with the desktop raylib-python-cffi. */
  raylib?: { requirementsPath: string; generated: readonly string[] } | null
  /** Pygame-ce projects: the learner module pinta.py and the fonts copied beside the game. */
  pygameFiles?: readonly string[]
  /** MP-49: o pacote local do Multiplayer, ou o aviso de por que ele não entrou. */
  multiplayer?: {
    package: PythonMultiplayerLocalPackage | null
    warning: string | null
  } | null
}): Promise<{ files: ExportFileMap; warnings: string[] }> {
  const { project, sourceFiles, assets } = input
  const pygame = project.installedExtensions.some(
    (extension) =>
      extension.id === PYGAME_EXTENSION.id && extension.version === PYGAME_EXTENSION.version,
  )
  const turtle = project.installedExtensions.some((extension) => extension.id === 'python-turtle')
  const directories = [...input.directories].sort()
  const occupied = [...input.occupiedFiles]
  const files: ExportFileMap = {}
  const warnings: string[] = [...(input.pgzero?.warnings ?? [])]
  const local = input.multiplayer?.package ?? null
  if (input.multiplayer?.warning) warnings.push(input.multiplayer.warning)
  const available = (path: string) => !studioPortableFileConflict([...occupied, path], directories)
  const allocate = (candidate: (index: number) => string) => {
    for (let index = 1; ; index++) {
      const path = candidate(index)
      if (!available(path)) continue
      occupied.push(path)
      return path
    }
  }
  const instructionsPath = allocate(
    (index) => `LEIA-ME-Sistema-Zero${index === 1 ? '' : `-${index}`}.txt`,
  )
  const manifestPath = allocate(
    (index) => `.sistemazero${index === 1 ? '' : `-${index}`}/export-manifest.json`,
  )
  const pygameRequirementsPath = pygame
    ? allocate((index) => `requisitos-pygame-ce${index === 1 ? '' : `-${index}`}.txt`)
    : null
  if (pygameRequirementsPath) files[pygameRequirementsPath] = `pygame-ce==${PYGAME_CE_VERSION}\n`
  const release = input.release
  if (!release)
    warnings.push(
      'Nesta exportação, não foi possível conferir a release exata do projeto. Seus arquivos e materiais foram preservados, mas nenhuma biblioteca fornecida pelo estúdio foi anexada por suposição. Confira os imports e as dependências antes de executar no computador.',
    )
  const modules = release?.manifest.python?.providedModules ?? []
  const audioAvailable = modules.some(
    (module) => canonicalJson(module.descriptor) === canonicalJson(SZ_AUDIO_MODULE_DESCRIPTOR),
  )
  const nativeAudio = audioAvailable
    ? await buildPythonAudioNativeBundle({ files: occupied, directories })
    : null
  if (nativeAudio) {
    Object.assign(files, nativeAudio.files)
    occupied.push(...Object.keys(nativeAudio.files))
  }
  const runtimeModules = {
    status: release ? 'known-release' : 'unresolved-release',
    modules: modules.map(({ descriptor }) => {
      const included = canonicalJson(descriptor) === canonicalJson(SZ_AUDIO_MODULE_DESCRIPTOR)
      if (!included)
        warnings.push(
          `A implementação nativa de ${descriptor.importName} ${descriptor.version} desta release não está disponível nesta exportação. Sua fonte foi preservada; nenhuma versão diferente foi inserida.`,
        )
      return {
        importName: descriptor.importName,
        version: descriptor.version,
        nativePackage: included ? 'included' : 'unavailable',
      }
    }),
  }
  const version = project.python.dependencyLock.pythonVersion
  const [major, minor] = version.split('.').map(Number)
  const requirementsPath = Object.keys(sourceFiles).find(
    (path) => path.toLowerCase() === 'requirements.txt',
  )
  const requirements = requirementsPath ? sourceFiles[requirementsPath]! : ''
  const requirementsMatch =
    (await sha256Hex(requirements)) === project.python.dependencyLock.requirementsSha256
  const hasNativeDependencyReview =
    requirements.trim() !== '' ||
    !requirementsMatch ||
    project.python.dependencyLock.packages.length !== 0
  if (!available('pyproject.toml')) {
    warnings.push(
      'A configuração pyproject.toml do projeto foi preservada e não foi validada para o computador. Nenhum arquivo ou pasta existente foi sobrescrito.',
    )
  }
  if (hasNativeDependencyReview) {
    warnings.push(
      `Confira as dependências nativas antes de executar no computador. Os requisitos autorais foram preservados; o lock do navegador não resolve pacotes nativos.${nativeAudio ? ' A biblioteca portátil sz_audio tem uma instalação separada, descrita nas instruções.' : ''}`,
    )
  } else if (available('pyproject.toml')) {
    files['pyproject.toml'] = `[project]
name = "sistema-zero-project"
version = "0.0.0"
requires-python = ">=${version},<${major}.${minor! + 1}"
dependencies = ${pygame ? `["pygame-ce==${PYGAME_CE_VERSION}"]` : '[]'}
`
    occupied.push('pyproject.toml')
  }
  // Tk anterior a 8.6 só abre GIF em PhotoImage/register_shape; os PNG do projeto
  // continuam os bytes originais, então o requisito precisa constar no pacote.
  const pngLimit =
    turtle && assets.assets.some((asset) => asset.mime === 'image/png')
      ? 'Imagens PNG usadas como forma ou fundo do Turtle exigem Tk 8.6 ou mais recente no computador; versões anteriores do Tk só abrem GIF.'
      : null
  const sourceEntries = []
  for (const path of Object.keys(sourceFiles).sort()) {
    const content = sourceFiles[path]!
    sourceEntries.push({
      path,
      bytes: new TextEncoder().encode(content).byteLength,
      sha256: await sha256Hex(content),
    })
  }
  const source = { files: sourceEntries, directories }
  const sourceSha256 = await sha256Hex(canonicalJson(source))
  const manifest = {
    formatVersion: 1,
    language: 'python',
    kind: project.kind,
    entrypoint: project.python.entrypoint,
    pythonReferenceVersion: version,
    runtime: project.runtime,
    installedExtensions: project.installedExtensions,
    browserDependencyLock: project.python.dependencyLock,
    source,
    sourceSha256,
    assets,
    runtimeModules,
    ...(nativeAudio ? { portableAudio: nativeAudio.manifest } : {}),
    ...(input.pgzero
      ? {
          pygameZero: {
            pgzero: PGZERO_UPSTREAM.pgzero,
            pygameCe: PGZERO_UPSTREAM.pygameCe,
            requirementsPath: input.pgzero.requirementsPath,
            pngFromSvg: [...input.pgzero.converted],
          },
        }
      : {}),
    ...(input.raylib
      ? {
          raylib: {
            package: RAYLIB_UPSTREAM.package,
            version: RAYLIB_UPSTREAM.version,
            requirementsPath: input.raylib.requirementsPath,
          },
        }
      : {}),
    ...(pygame
      ? { pygameCe: { version: PYGAME_CE_VERSION, requirementsPath: pygameRequirementsPath } }
      : {}),
    ...(local
      ? {
          multiplayerLocal: {
            engine: local.manifest.engineId,
            kernelSha256: local.manifest.kernelSha256,
            rulesSha256: local.manifest.rulesSha256,
            minimumPlayers: local.manifest.minimumPlayers,
            maximumPlayers: 4,
            requirementsPath: local.manifest.requirementsPath,
            server: 'servidor_da_sala.py',
            launcher: 'jogar_em_rede.py',
            network: 'home-lan-only',
          },
        }
      : {}),
    desktopExecution: 'not-observed',
    portabilityAnalysis: 'not-performed',
    knownLimits: [
      'O runtime e o lock identificam o navegador; não são uma instalação ou resolução de pacotes nativos.',
      'A exportação preserva a fonte, mas não analisa todos os imports, caminhos, código dinâmico ou configurações autorais.',
      ...(turtle
        ? [
            'Turtle nativo usa a biblioteca padrão e exige suporte gráfico Tk instalado no computador.',
          ]
        : []),
      ...(input.pgzero
        ? [
            `Pygame Zero nativo usa pgzero ${PGZERO_UPSTREAM.pgzero} com pygame-ce ${PGZERO_UPSTREAM.pygameCe}; no computador, as imagens SVG são lidas pelos PNG gerados nesta exportação.`,
          ]
        : []),
      ...(input.raylib
        ? [
            `Raylib nativo usa o pacote ${RAYLIB_UPSTREAM.package} ${RAYLIB_UPSTREAM.version} (raylib-python-cffi); o motor do navegador não faz parte do pacote.`,
          ]
        : []),
      ...(pygame
        ? [
            `Pygame-ce nativo usa pygame-ce ${PYGAME_CE_VERSION}, a mesma versão que roda no navegador. O módulo pinta.py e as fontes em fontes/ acompanham o projeto.`,
          ]
        : []),
      ...(pngLimit ? [pngLimit] : []),
      ...(local
        ? [
            'O jogo em rede de casa usa as regras que o Estúdio compilou desta fonte; mudar um arquivo .py exige baixar de novo pelo Estúdio.',
          ]
        : []),
    ],
    generatedFiles: [
      instructionsPath,
      manifestPath,
      ...Object.keys(files),
      ...(input.pgzero ? [input.pgzero.requirementsPath, ...input.pgzero.converted] : []),
      ...(input.raylib?.generated ?? []),
      ...(pygameRequirementsPath ? [pygameRequirementsPath] : []),
      ...(input.pygameFiles ?? []),
      ...(input.pintaSceneFiles ?? []),
      ...(local?.generated ?? []),
    ].sort(),
    warnings,
  }
  files[manifestPath] = `${JSON.stringify(manifest, null, 2)}\n`
  files[instructionsPath] = `Seu projeto Python do Sistema Zero

1. Instale o Python ${version} e o VS Code no computador.
2. Abra esta pasta no VS Code. No terminal, mantenha esta pasta como diretório atual.
3. Crie um ambiente: python -m venv .venv
4. No Windows, use .venv\\Scripts\\python.exe nos comandos seguintes.
   No macOS ou Linux, use .venv/bin/python.
5. ${
    requirementsPath
      ? `Se o projeto usa pacotes externos, confira as dependências nativas e os requisitos preservados antes de instalar:
   python -m pip install -r ${requirementsPath}`
      : 'Confira as dependências nativas indicadas adiante, quando houver.'
  }
6. Execute: python ${project.python.entrypoint}

Nos passos 5 e 6, substitua python pelo caminho do ambiente do passo 4.

${
  nativeAudio
    ? `Se o programa usa import sz_audio, instale também a biblioteca portátil que acompanha este pacote:
python -m pip install -r ${nativeAudio.manifest.requirementsPath}
Execute esse comando na pasta principal da exportação, usando o Python do ambiente do passo 4.
Essa instalação atende inclusive programas cujo arquivo inicial está em uma subpasta.
Ela não altera seu requirements.txt nem instala o adaptador do navegador. Se você criou um módulo
próprio chamado sz_audio, o seu módulo mantém a precedência normal do Python.
Os comandos, limites e diferenças entre navegador e computador estão em ${nativeAudio.manifest.referencePath}.
play começa o som sem esperar seu fim e não mantém o processo Python aberto. Em um jogo Turtle,
mantenha o laço normal do programa com turtle.done() ou turtle.mainloop(). Encerrar o programa encerra o áudio.

`
    : ''
}${
  pygameRequirementsPath
    ? `Este é um jogo Pygame-ce. Instale a versão usada pelo projeto:
   python -m pip install -r ${pygameRequirementsPath}
Para jogar, rode dentro desta pasta: python ${project.python.entrypoint}
Os desenhos do Pinta estão em assets/ e são lidos pelo módulo pinta.py, que acompanha o projeto
junto com as fontes em fontes/.

`
    : ''
}${
  input.pgzero
    ? `Este é um jogo Pygame Zero. No computador ele usa o pygame-ce (o pygame atualizado) com o pgzero.
Com o Python do ambiente do passo 4, na pasta principal da exportação:
   python -m pip install -r ${input.pgzero.requirementsPath}
   python -m pip install --no-deps pgzero==${PGZERO_UPSTREAM.pgzero}
O --no-deps é importante: sem ele o pip instalaria o pygame antigo junto com o pygame-ce.
Para jogar: python ${project.python.entrypoint}
Isso funciona quando o programa termina com pgzrun.go(), como os exemplos da galeria.
Sem essa linha, use: python -X utf8 -m pgzero ${project.python.entrypoint}
(o -X utf8 mantém os acentos certos no Windows).
${
  input.pgzero.converted.length
    ? `Os desenhos SVG ganharam uma cópia em PNG do mesmo tamanho (${input.pgzero.converted.join(', ')}), porque o Pygame Zero do computador não abre SVG. Se mudar um SVG, gere o PNG de novo pelo Estúdio.
`
    : ''
}
`
    : ''
}${
  input.raylib
    ? `Este é um jogo Raylib. No computador ele usa o raylib de verdade (o pacote ${RAYLIB_UPSTREAM.package} do pip).
Com o Python do ambiente do passo 4, na pasta principal da exportação:
   python -m pip install -r ${input.raylib.requirementsPath}
Para jogar: python ${project.python.entrypoint}
As imagens, sons, fontes e modelos já estão nas pastas que o jogo abre (images, sounds, music, fonts e models).

`
    : ''
}${local ? multiplayerInstructions(local) : ''}${
  turtle
    ? `Turtle faz parte da biblioteca padrão do Python. Não instale um pacote chamado turtle pelo pip.

Para projetos Turtle, teste o suporte gráfico com: python -m tkinter
Esse comando precisa abrir uma janela. Algumas instalações de Python no Linux exigem instalar o suporte a Tk separadamente.
${pngLimit ? `${pngLimit}\nPara conferir a versão do Tk: python -c "import tkinter; print(tkinter.TkVersion)"\n` : ''}
`
    : ''
}
Seus arquivos e materiais foram preservados. O programa usa Python nativo no computador.
O adaptador gráfico do navegador não faz parte deste pacote.
${
  nativeAudio
    ? `O código da biblioteca portátil sz_audio acompanha a exportação em ${nativeAudio.manifest.requirementsPath.replace('/install.txt', '')}.
`
    : ''
}Versões de pacotes feitas para o navegador não são instaladas no computador: o pip seleciona as distribuições nativas compatíveis.
Se um pacote não oferecer suporte ao seu computador, consulte sua documentação antes de mudar o projeto.

Esta exportação não executou seu projeto no computador nem certifica sua portabilidade.
O manifesto ${manifestPath} identifica fontes, materiais, licenças, versões e limites deste pacote.
${warnings.length ? `\nAvisos para revisar:\n${warnings.map((warning) => `- ${warning}`).join('\n')}\n` : ''}`
  return { files, warnings }
}

/** MP-49: como jogar em rede de casa, no LEIA-ME. */
function multiplayerInstructions(local: PythonMultiplayerLocalPackage) {
  return `Este jogo tem o Multiplayer: até quatro pessoas jogam juntas na MESMA rede de casa (o mesmo
Wi-Fi ou o mesmo roteador). Ele não usa a internet nem a sua conta do Sistema Zero.
Só "python ${String(local.game.entrada)}" não abre a partida: para jogar, use os comandos abaixo.

Em cada computador que vai jogar, com o Python do ambiente do passo 4, na pasta principal da
exportação, instale também a peça da partida em rede:
   python -m pip install --require-hashes -r ${local.manifest.requirementsPath}

1. Num computador, abra a sala:
   python servidor_da_sala.py
   Ele mostra o endereço da sala, por exemplo 192.168.0.12:47900.
2. Em cada computador que vai jogar (inclusive neste, em outro terminal), entre na sala:
   python jogar_em_rede.py 192.168.0.12:47900
   (use o endereço que apareceu no passo 1)
3. Quando todos entrarem, aperte Enter no terminal da sala para começar.
   No terminal da sala: r + Enter recomeça a rodada, p + Enter pausa, s + Enter fecha a sala.

As setas (ou W, A, S e D) movem o seu personagem; Espaço e E são as teclas de ação do jogo.
A partida precisa de pelo menos ${local.manifest.minimumPlayers} pessoas. A quinta pessoa recebe a frase
"A sala já tem quatro pessoas". Só computadores da rede de casa conseguem entrar.
Se o sistema perguntar, permita o Python na rede privada (o firewall do computador que abriu a sala).

As regras da partida foram preparadas pelo Estúdio. Se você mudar um arquivo .py, o jogo em rede
não abre: faça a mudança no Estúdio e baixe de novo.
O kernel da partida (a pasta sistemazero_multiplayer/kernel) é o mesmo da plataforma: a sala confere
o código dele antes de abrir.

`
}
