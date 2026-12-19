// Check public settings on every build. Never include credential values in logs.
const env = process.env
const privateKeys = ['OPENAI_API_KEY', 'CLERK_SECRET_KEY', 'MONGODB_URI', 'TERRADEX_ALLOWED_USER_IDS']
for (const [name, value] of Object.entries(env)) {
  if (!value || !name.startsWith('NEXT_PUBLIC_')) continue
  if (privateKeys.some((key) => name === 'NEXT_PUBLIC_' + key || value === env[key])) {
    console.error('Remove ' + name + ' from the browser environment. It contains a private setting.')
    process.exitCode = 1
  }
}
if (env.VERCEL_ENV === 'production' || process.argv.includes('--production')) {
  const problems = []
  const authenticated = env.TERRADEX_ACCESS === 'authenticated'
  if (env.TERRADEX_ACCESS && !authenticated && env.TERRADEX_ACCESS !== 'restricted')
    problems.push('TERRADEX_ACCESS must be restricted or authenticated.')
  for (const key of [
    'OPENAI_API_KEY',
    'MONGODB_URI',
    'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
    'CLERK_SECRET_KEY',
    ...(authenticated ? [] : ['TERRADEX_ALLOWED_USER_IDS']),
  ]) {
    if (!env[key]?.trim()) problems.push(key + ' is missing.')
  }
  const host = env.TERRADEX_PERSONAL_HOST
  const ids = (env.TERRADEX_ALLOWED_USER_IDS || '').split(',').map((id) => id.trim())
  if (!authenticated && !ids.every((id) => /^user_\w+$/.test(id)))
    problems.push('Use valid Clerk user IDs in TERRADEX_ALLOWED_USER_IDS.')
  if (host) {
    // Development keys require an exact host and an explicit account policy.
    if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.vercel\.app$/.test(host))
      problems.push('TERRADEX_PERSONAL_HOST must be one exact project hostname ending in .vercel.app.')
    if (!authenticated && ids.length !== 1)
      problems.push('Restricted development deployments require one approved Clerk user.')
    if (
      !env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_test_') ||
      !env.CLERK_SECRET_KEY?.startsWith('sk_test_')
    )
      problems.push('Use matching Clerk development keys for personal testing.')
  } else {
    if (!env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_live_'))
      problems.push('Use the production Clerk publishable key.')
    if (!env.CLERK_SECRET_KEY?.startsWith('sk_live_'))
      problems.push('Use the matching production Clerk secret key.')
  }
  if (env.MONGODB_URI && !/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI))
    problems.push('MONGODB_URI must be a MongoDB connection string.')
  if (problems.length) {
    console.error('TerraDex production settings need attention. See docs/deployment.md.')
    for (const problem of problems) console.error('- ' + problem)
    process.exitCode = 1
  } else if (process.exitCode) {
    console.error('Correct the public settings before deploying.')
  } else if (host) {
    console.log('Clerk development keys configured for the specified Vercel hostname.')
  } else console.log('Production environment format checked. Verify account access after deployment.')
}
