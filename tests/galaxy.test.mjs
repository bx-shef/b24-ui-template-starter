import assert from 'node:assert/strict'
import test from 'node:test'
import { runGalaxy } from '../galaxy/index.mjs'

const host = { name: 'demo', kind: 'GALAXY', status: 'running', diskFits: true, id: '11111111-2222-3333-4444-555555555555' }
const app = { kind: 'GALAXY_APP', galaxyId: host.id, displayName: 'owner/repo', access: { via: 'owner' },
  id: '22222222-2222-3333-4444-555555555555', accessPolicy: 'OWNER_ONLY' }
const old = { ...app, kind: 'STANDALONE', galaxyId: null, id: '33333333-2222-3333-4444-555555555555' }
const env = { GITHUB_REF: 'refs/heads/main', GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_SHA: 'a'.repeat(40),
  INPUT_HOST: host.name, INPUT_MODE: 'deploy', GITHUB_REPOSITORY: app.displayName, INPUT_PROFILE: 'nitro',
  VIBE_API_KEY: 'vibe_api_fixture', VIBE_ENV_JSON: '{}', VIBE_GALAXY_ID: host.id, VIBE_SERVER_ID: old.id }
function fixture(list, detail = {}, currentVersionId = null) {
  const posts = []
  const send = async (url, init) => {
    const path = new URL(url).pathname.slice(3)
    if (init.method === 'POST') posts.push([path, JSON.parse(init.body)])
    const base = '/infra/servers/' + app.id
    const data = {
      '/me': {}, '/infra/servers': list,
      [base]: { ...app, access: undefined, ...detail },
      [base + '/sources']: { currentVersionId },
      [base + '/deploy']: { appUrl: 'https://example.org', source: { savedVersionId: 'v2' },
        steps: [{ step: 'build', status: 'ok' }, { step: 'healthcheck', status: 'ok' }] }
    }
    assert.ok(Object.hasOwn(data, path))
    return Response.json({ success: true, data: data[path] })
  }
  const build = () => ({ config: { runtime: 'node24', port: 3000, start: 'node server/index.mjs' },
    revision: env.GITHUB_SHA, archive: Buffer.from('fixture') })
  return { posts, run: changes => runGalaxy({ ...env, ...changes }, send, build) }
}

test('inspect never sends a deployment, including an empty Galaxy', async () => {
  for (const list of [[host, old], [host, old, app]]) {
    const { run, posts } = fixture(list)
    const message = await run({ INPUT_MODE: 'inspect', VIBE_GALAXY_ID: '', VIBE_ENV_JSON: '' })
    assert.match(message, /Галактика/)
    assert.deepEqual(posts, [])
  }
})

test('only the exact existing Galaxy app receives the first upload and snapshot update', async () => {
  for (const version of [null, 'v1']) {
    const { run, posts } = fixture([host, old, app], { deployPort: version ? 3000 : null }, version)
    assert.match(await run(), /v2/)
    assert.equal(posts.length, 1)
    assert.equal(posts[0][0], '/infra/servers/' + app.id + '/deploy')
    assert.equal(posts[0][1].baseVersionId, version || undefined)
  }
})

test('no infrastructure POST, fallback or overwrite when discovery or settings fail', async () => {
  for (const list of [[host, old], [app], [host, host, app], [host, app, app],
    [{ ...host, diskFits: null }, app], [{ ...host, status: 'error' }, app],
    ...[{ access: { via: 'collaborator' } }, { accessPolicy: 'PUBLIC' }, { galaxyId: old.id },
      { displayName: 'other/repo' }, { id: host.id }].map(change => [host, { ...app, ...change }])]) {
    const { run, posts } = fixture(list)
    await assert.rejects(run())
    assert.deepEqual(posts, [])
  }
  for (const change of [{ INPUT_HOST: 'other' }, { GITHUB_SHA: 'unknown' }, { VIBE_GALAXY_ID: '' },
    { VIBE_GALAXY_ID: old.id }, { VIBE_ENV_JSON: '' }, { GITHUB_REF: 'refs/heads/dev' },
    { GITHUB_EVENT_NAME: 'push' }, { INPUT_MODE: 'other' }, { VIBE_ENV_JSON: 'null' }]) {
    const { run, posts } = fixture([host, app])
    await assert.rejects(run(change))
    assert.deepEqual(posts, [])
  }
  for (const detail of [{ kind: 'STANDALONE' }, { galaxyId: old.id }, { deployPort: 3000 }]) {
    const { run, posts } = fixture([host, app], detail)
    await assert.rejects(run())
    assert.deepEqual(posts, [])
  }
})

test('inspect distinguishes an invisible host from a different system name without exposing resources', async () => {
  const other = { ...host, name: 'private-system-name' }
  for (const [list, expected] of [
    [[old], /ни одной/], [[other], /системное имя не найдено/],
    [[{ ...other, displayName: host.name }], /отображаемое имя/]
  ]) {
    const requests = []
    const message = await runGalaxy({ ...env, INPUT_MODE: 'inspect' }, async (url, init) => {
      assert.equal(init.method, 'GET')
      requests.push(new URL(url).pathname)
      const data = url.endsWith('/me')
        ? { deployment: { galaxyEnabled: true, resolvedDeployMode: 'galaxies-only' } }
        : list
      return Response.json({ success: true, data })
    })
    assert.deepEqual(requests, ['/v1/infra/servers', '/v1/me'])
    assert.match(message, /Включён режим/)
    assert.match(message, expected)
    assert.ok(!message.includes(other.name) && !message.includes(other.id))
  }
})
