const auth=JSON.parse(process.env.MORADA_CORS_R2_AUTH); delete process.env.MORADA_CORS_R2_AUTH;
  const { createRequire } = await import('node:module')
  const require = createRequire(process.cwd() + '/packages/member-shell/package.json')
  const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3')
  const { getSignedUrl } = require('@aws-sdk/s3-request-presigner')
  const client = new S3Client({ region: 'auto', endpoint: `https://${auth.accountId}.r2.cloudflarestorage.com`, credentials: { accessKeyId: auth.accessKeyId, secretAccessKey: auth.secretAccessKey } })
  const results = [], urls = []
  const signingDate = new Date()
  for (const origin of ['https://comunidade.sistemazero.com.br', 'https://kids.sistemazero.com.br']) {
    const cmd = new GetObjectCommand({ Bucket: 'comunidade-sistema-zero-privado', Key: 'morada/models/a91631cf39b4f56f64b8581b.glb', ResponseCacheControl: 'private, max-age=300' })
    cmd.middlewareStack.add(next => async args => {
      args.request.query = { ...args.request.query, 'x-sz-origin': origin }
      return next(args)
    }, { name: 'browserOriginCacheKey', step: 'build' })
    const url = await getSignedUrl(client, cmd, { expiresIn: 300, signingDate })
    urls.push(url)
    const r = await fetch(url, { headers: { Origin: origin }, signal: AbortSignal.timeout(10000) })
    results.push({ origin, status: r.status, allowOrigin: r.headers.get('access-control-allow-origin'), vary: r.headers.get('vary'), cacheControl: r.headers.get('cache-control'), contentType: r.headers.get('content-type') })
    await r.body?.cancel()
  }
  console.log('MORADA_CORS_PROBE=' + JSON.stringify({ at: new Date().toISOString(), source: "63db485727d292951e28558aabe705788960b3ce", distinctUrls: urls[0] !== urls[1], results, writes: 0 }))
  if (results.some(r => r.status !== 200 || r.allowOrigin !== r.origin)) process.exitCode = 1
