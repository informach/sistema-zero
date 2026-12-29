/** Return only fixed categories. Provider bodies can contain tokens, URLs and private data. */
export function classifyOperationalFailure(stdout, stderr, timedOut = false) {
  if (timedOut) return 'timeout'
  let text
  try {
    text = `${String(stderr)}\n${String(stdout)}`.slice(0, 64000)
  } catch {
    return 'unclassified'
  }
  // Return only a fixed stage, even when the child also emitted private data.
  for (const phase of [
    'configuration',
    'deployment',
    'history',
    'policy',
    'fixture',
    'valid-project',
    'invalid-project',
    'cleanup',
  ]) {
    if (text.includes(`[hosted-stage:${phase}]`)) return `hosted-${phase}`
  }
  if (/authentication|unauthorized|invalid.token|\b401\b|\[code: (10000|10001|10003)\]/i.test(text))
    return 'authentication'
  if (/forbidden|permission|\b403\b/i.test(text)) return 'permission'
  if (/not found|does not exist|NoSuchKey|\b404\b|\[code: 10007\]/i.test(text)) return 'not_found'
  return 'unclassified'
}
