function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function failure(status: number) {
  return Response.json({ error: 'VIBE_REQUEST_FAILED' }, {
    status, headers: { 'Cache-Control': 'private, no-store' }
  })
}

// The trusted Gateway supplies the session for this request.
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const { vibeAppKey, vibeAllowDeals } = useRuntimeConfig(event)
  if (!vibeAppKey) return failure(503)
  if (!/^vibe_app_\S+$/.test(vibeAppKey)) return failure(500)
  if (getRequestHeader(event, 'sec-fetch-site') === 'cross-site') return failure(403)
  const session = getRequestHeader(event, 'x-vibe-authorization')
  if (!session || !/^Bearer vibe_session_[^\s,]+$/.test(session)) return failure(401)

  const query = getRequestURL(event).searchParams
  const op = query.get('op')
  const offset = query.get('offset') ?? '0'
  if (op === 'context') {
    if (query.size !== 1) return failure(400)
  } else {
    if (op !== 'search' || !query.get('entity') || query.size !== (query.has('offset') ? 3 : 2)
      || !/^(?:0|[1-9]\d{0,8})$/.test(offset)) return failure(400)
    if (query.get('entity') !== 'deals' || !vibeAllowDeals) return failure(403)
  }

  const options = {
    headers: { 'X-Api-Key': vibeAppKey, Authorization: session, 'Content-Type': 'application/json' },
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000)
  } as const
  try {
    const me = await fetch('https://vibecode.bitrix24.tech/v1/me', options)
    if (!me.ok) return failure(me.status)
    const envelope: unknown = await me.json()
    if (!record(envelope) || envelope.success !== true || !record(envelope.data)) return failure(502)
    const { type, portal, currentUser, scopes } = envelope.data
    if (type !== 'oauth_app' || typeof portal !== 'string' || !/^[a-z0-9.-]+$/i.test(portal)
      || !record(currentUser)) return failure(502)
    const id = currentUser.bitrixUserId
    if ((typeof id !== 'string' && typeof id !== 'number') || !/^[1-9]\d*$/.test(String(id))) return failure(502)
    const allowed = vibeAllowDeals === true && Array.isArray(scopes) && scopes.includes('crm')
    if (op === 'context') return { portal, bitrixUserId: String(id), entities: allowed ? ['deals'] : [] }
    if (!allowed) return failure(403)

    const response = await fetch('https://vibecode.bitrix24.tech/v1/deals/search', {
      ...options, method: 'POST', body: JSON.stringify({ select: ['id', 'title'], limit: 20, offset: Number(offset) })
    })
    if (!response.ok) return failure(response.status)
    const page: unknown = await response.json()
    if (!record(page) || page.success !== true || !Array.isArray(page.data)
      || !page.data.every(record) || !record(page.meta) || typeof page.meta.hasMore !== 'boolean') return failure(502)
    return { result: page.data.map(({ id, title }) => ({ id, title })), hasMore: page.meta.hasMore }
  } catch {
    return failure(options.signal.aborted ? 504 : 502)
  }
})
