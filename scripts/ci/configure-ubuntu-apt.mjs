import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Keep GitHub's signed regional EC2 route and its existing failover list. Replacing that
// healthy route with the central archive made index updates time out and reuse stale lists.
// Azure keeps its existing central-archive substitution. Runner source authority:
// https://github.com/actions/runner-images/blob/main/images/ubuntu/scripts/build/configure-apt-sources.sh
// Change only that archive URI, retaining APT's signed sources and all other fields.
export function useOfficialUbuntuArchive(content) {
  return content
    .split('\n')
    .map((line) =>
      line.trimStart().startsWith('#')
        ? line
        : line.replace(
            /(^|[\t ])https?:\/\/azure\.archive\.ubuntu\.com\/ubuntu(\/?)(?=[\t \r]|$)/g,
            '$1https://archive.ubuntu.com/ubuntu$2',
          ),
    )
    .join('\n')
}

export function configureUbuntuApt(directory = '/etc/apt') {
  const sources = join(directory, 'sources.list.d')
  // These jobs install distro browser/media dependencies only. Runner images also carry
  // unrelated vendor feeds (Microsoft returned 403 in run 48759377023), which must not
  // become dependencies of every apt update. Keep the runner's Ubuntu source and keyring
  // intact; select it through APT configuration instead of weakening authentication.
  const ubuntuSources = join(sources, 'ubuntu.sources')
  if (
    !existsSync(ubuntuSources) ||
    !/^Signed-By:[\t ]*\/usr\/share\/keyrings\/ubuntu-archive-keyring\.gpg[\t ]*\r?$/m.test(
      readFileSync(ubuntuSources, 'utf8'),
    )
  )
    throw new Error('Signed Ubuntu deb822 sources are required')
  const sourceParts = join(directory, 'sistema-zero-sources.list.d')
  mkdirSync(sourceParts, { recursive: true })
  if (readdirSync(sourceParts).length)
    throw new Error('The Ubuntu CI source-parts directory must be empty')
  const files = [join(directory, 'apt-mirrors.txt'), join(directory, 'sources.list')]
  if (existsSync(sources))
    files.push(
      ...readdirSync(sources)
        .filter((name) => name.endsWith('.list') || name.endsWith('.sources'))
        .sort()
        .map((name) => join(sources, name)),
    )
  let inspected = 0
  let changed = 0
  for (const file of files) {
    if (!existsSync(file)) continue
    inspected++
    const before = readFileSync(file, 'utf8')
    const after = useOfficialUbuntuArchive(before)
    if (after === before) continue
    writeFileSync(file, after, 'utf8')
    changed++
  }
  if (!inspected) throw new Error('No APT source or mirror files found')
  // APT normally reports failed index downloads as warnings and can install superseded
  // package URLs from its cached lists. All callers, including Playwright, must fail here.
  const configuration = join(directory, 'apt.conf.d')
  mkdirSync(configuration, { recursive: true })
  writeFileSync(
    join(configuration, '99sistema-zero-update-errors'),
    'APT::Update::Error-Mode "any";\n' +
      'Dir::Etc::sourcelist "sources.list.d/ubuntu.sources";\n' +
      'Dir::Etc::sourceparts "sistema-zero-sources.list.d";\n',
    'utf8',
  )
  return { inspected, changed }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.platform !== 'linux' || process.argv.length !== 2)
    throw new Error('Run without arguments on the Ubuntu CI runner')
  if (!/^ID=(?:ubuntu|"ubuntu")\r?$/m.test(readFileSync('/etc/os-release', 'utf8')))
    throw new Error('This APT configuration is only for Ubuntu')
  const result = configureUbuntuApt()
  console.log(`Ubuntu APT sources inspected=${result.inspected}, changed=${result.changed}`)
}
