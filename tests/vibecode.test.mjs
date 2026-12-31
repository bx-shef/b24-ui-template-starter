import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { deploy, pack } from '../scripts/vibecode.mjs'

const serverId = '11111111-2222-3333-4444-555555555555'
const galaxyId = 'aaaaaaaa-2222-3333-4444-555555555555'
const options = { serverId, galaxyId, key: 'vibe_api_fixture', envJson: '{"FEATURE":"yes"}' }
const server = { id: serverId, kind: 'GALAXY_APP', galaxyId, accessPolicy: 'OWNER_ONLY' }
const success = {
  steps: [{ step: 'build', status: 'ok' }, { step: 'healthcheck', status: 'ok', httpCode: 200 }],
  appUrl: 'https://example.vibecode.bitrix24.tech', autoSaved: true, status: 'running'
}
const bundle = { revision: 'a'.repeat(40), archive: Buffer.from('fixture'), config: { runtime: 'node24', port: 3000, start: 'node server/index.mjs' } }

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'vibe-test-'))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  const git = (...args) => execFileSync('git', args, { cwd: dir })
  git('init', '-q')
  mkdirSync(join(dir, 'app'))
  writeFileSync(join(dir, 'app/index.js'), 'first')
  writeFileSync(join(dir, 'vibecode.json'), JSON.stringify({
    source: { files: ['app'], runtime: 'node24', start: 'node app/index.js' },
    static: { directory: 'app', runtime: 'static' }
  }))
  function commit() {
    git('add', '.')
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'fixture')
  }
  commit()
  return { dir, commit }
}

test('source uses only the selected files from HEAD, including on update', (t) => {
  const { dir, commit } = fixture(t)
  writeFileSync(join(dir, 'app/index.js'), 'second')
  writeFileSync(join(dir, '.env'), 'private')
  const first = pack(dir)
  const extract = input => execFileSync('tar', ['-xzO', 'app/index.js'], { input }).toString()
  assert.equal(extract(first.archive), 'first')
  commit()
  const next = pack(dir)
  assert.notEqual(first.revision, next.revision)
  assert.equal(extract(next.archive), 'second')
  assert.doesNotMatch(execFileSync('tar', ['-tz'], { input: next.archive }).toString(), /\.env/)
  assert.equal(pack(dir, 'static').config.runtime, 'static')
  writeFileSync(join(dir, 'app/.env.local'), 'private')
  commit()
  for (const profile of ['source', 'static']) assert.throws(() => pack(dir, profile), /секрет/)
})

test('rejects symlinks and unknown profiles', (t) => {
  const { dir, commit } = fixture(t)
  symlinkSync('../vibecode.json', join(dir, 'app/link'))
  commit()
  for (const profile of ['source', 'static', 'unknown']) assert.throws(() => pack(dir, profile))
})

function gateway(result, resource = server) {
  const requests = []
  const send = async (url, init) => {
    requests.push({ url, init })
    const hash = new URL(url).searchParams.get('sha256')
    const data = hash
      ? { currentVersionId: 'v9', versions: [{ versionId: 'v9', sha256: 'unrelated' }, { versionId: 'v2', sha256: hash }] }
      : url.endsWith('/me') ? {} : resource
    return Response.json(init.method === 'POST' ? result : { success: true, data })
  }
  return { requests, send }
}

test('manual workflow reads the current snapshot before sending the archive', async () => {
  const { requests, send } = gateway({ success: true, data: success }, { ...server, deployPort: 3000 })
  const withHistory = (url, init) => url.endsWith('/sources')
    ? Response.json({ success: true, data: { currentVersionId: 'v4' } })
    : send(url, init)
  await deploy(bundle, { ...options, baseVersionId: 'current' }, withHistory)
  assert.equal(JSON.parse(requests.find(request => request.init.method === 'POST').init.body).baseVersionId, 'v4')
})

test('current with empty history allows a new server and protects an existing deployment', async () => {
  for (const port of [null, 3000]) {
    const { requests, send } = gateway({ success: true, data: success }, { ...server, deployPort: port })
    const withEmptyHistory = (url, init) => url.endsWith('/sources')
      ? Response.json({ success: true, data: { currentVersionId: null } })
      : send(url, init)
    const result = deploy(bundle, { ...options, baseVersionId: 'current' }, withEmptyHistory)
    if (port) {
      await assert.rejects(result, /исходную версию/)
      assert.ok(requests.every(request => request.init.method === 'GET'))
    } else {
      await result
      const post = requests.find(request => request.init.method === 'POST')
      assert.equal(JSON.parse(post.init.body).baseVersionId, undefined)
    }
  }
})

test('first deployment and update use the same URL and an explicit baseline', async () => {
  const { requests, send } = gateway({ success: true, data: success })
  const first = await deploy(bundle, options, send)
  const next = await deploy(bundle, { ...options, baseVersionId: first.version }, send)
  assert.equal(next.url, first.url)
  assert.equal(requests.length, 8)
  const [me, status, post] = requests
  assert.equal(me.url, 'https://vibecode.bitrix24.tech/v1/me')
  assert.equal(status.url, 'https://vibecode.bitrix24.tech/v1/infra/servers/' + serverId)
  assert.equal(post.url, status.url + '/deploy')
  assert.equal(post.init.headers['X-Api-Key'], options.key)
  assert.equal(post.init.redirect, 'error')
  assert.ok(!post.init.body.includes(options.key))
  const body = JSON.parse(post.init.body)
  assert.equal(body.baseVersionId, undefined)
  assert.equal(body.showInBitrix24, false)
  assert.equal(body.source.content, bundle.archive.toString('base64'))
  assert.deepEqual(body.env, { FEATURE: 'yes', VIBE_REVISION: bundle.revision })
  assert.equal(JSON.parse(requests[6].init.body).baseVersionId, 'v2')
})

test('never retries a conflict, even on HTTP 200, and omits server diagnostics', async () => {
  const { requests, send } = gateway({ success: false, error: { code: 'SOURCE_VERSION_STALE', message: options.key } })
  await assert.rejects(deploy(bundle, options, send), error => error.message === 'HTTP 200 SOURCE_VERSION_STALE')
  assert.equal(requests.length, 3)
})

test('standalone confirms service start, health and the snapshot from this deploy', async () => {
  const resource = { ...server, kind: 'STANDALONE', deployPort: 3000 }
  const started = { ...success, steps: [{ step: 'start', status: 'ok' }, success.steps[1]], source: { savedVersionId: 'v3' } }
  const { send } = gateway({ success: true, data: started }, resource)
  const result = await deploy(bundle, { ...options, galaxyId: undefined, baseVersionId: 'v2' }, send)
  assert.equal(result.version, 'v3')
  assert.equal(result.warnings, 0)
})

test('requires positive health evidence and refuses unsafe targets or missing environment', async () => {
  for (const step of [[], [{ step: 'healthcheck', status: 'warning', httpCode: 500 }]]) {
    const data = { ...success, steps: [success.steps[0], ...step] }
    await assert.rejects(deploy(bundle, options, gateway({ success: true, data }).send), /healthcheck/)
  }
  const { send, requests } = gateway(null, { ...server, accessPolicy: 'PUBLIC' })
  for (const envJson of ['', 'null', '{"PORT":"123"}', JSON.stringify({ KEY: options.key })]) {
    await assert.rejects(deploy(bundle, { ...options, envJson }, send))
  }
  assert.equal(requests.length, 0)
  await assert.rejects(deploy(bundle, options, send), /OWNER_ONLY/)
  assert.equal(requests.length, 2)
})

test('updates require an explicit baseline and verify the application origin', async () => {
  const target = { ...server, deployPort: 3000, appUrl: 'https://original.example' }
  const { send, requests } = gateway({ success: true, data: success }, target)
  await assert.rejects(deploy(bundle, options, send), /версию/)
  assert.equal(requests.length, 2)
  await assert.rejects(deploy(bundle, { ...options, baseVersionId: 'v1' }, send), /адрес/)
})

test('no snapshot is preferable to guessing an unrelated version', async () => {
  const { send, requests } = gateway({ success: true, data: { ...success, autoSaved: false } })
  const result = await deploy(bundle, options, send)
  assert.equal(result.version, '')
  assert.equal(requests.length, 3)
})

test('Starter archive contains all root imports and Nitro health handler', () => {
  const { archive } = pack(process.cwd())
  const paths = execFileSync('tar', ['-tz'], { input: archive }).toString().split('\n')
  for (const name of ['nuxt.config.ts', 'project.config.json', 'template-build.json', 'project-meta.ts',
    'package.json', 'package-lock.json', 'scripts/site-files.mjs', 'app/app.vue', 'server/api/health.get.ts']) {
    assert.ok(paths.includes(name), name)
  }
})

test('dry-run Action exposes the actual packed archive without a server or key', (t) => {
  const { dir } = fixture(t)
  const output = join(dir, 'output')
  execFileSync(process.execPath, [join(process.cwd(), 'scripts/vibecode.mjs')], {
    cwd: dir,
    env: { PATH: process.env.PATH, INPUT_PROFILE: 'static', INPUT_DEPLOY: 'false', GITHUB_ACTIONS: 'true', RUNNER_TEMP: dir, GITHUB_OUTPUT: output }
  })
  const archive = readFileSync(output, 'utf8').trim().split('=')[1]
  assert.equal(execFileSync('tar', ['-xzOf', archive, './index.js']).toString(), 'first')
})

test('one-click standalone update preserves the existing env unless a complete replacement is supplied', async () => {
  const resource = { ...server, kind: 'STANDALONE', deployPort: 3000, startCommand: bundle.config.start, runtimeId: 'node24' }
  const data = { ...success, steps: [{ step: 'start', status: 'ok' }, success.steps[1]], source: { savedVersionId: 'v4' } }
  for (const envJson of ['', options.envJson]) {
    const { send, requests } = gateway({ success: true, data }, resource)
    const withHistory = (url, init) => url.endsWith('/sources')
      ? Response.json({ success: true, data: { currentVersionId: 'v3' } })
      : send(url, init)
    await deploy(bundle, { ...options, galaxyId: undefined, envJson, baseVersionId: 'current' }, withHistory)
    const body = JSON.parse(requests.at(-1).init.body)
    assert.equal(body.baseVersionId, 'v3')
    assert.equal(body.preserveEnv, envJson ? undefined : true)
    assert.deepEqual(body.env, envJson ? { FEATURE: 'yes', VIBE_REVISION: bundle.revision } : undefined)
  }
  for (const overrides of [{ runtimeId: 'static' }, { deployPort: 8080 }, { startCommand: 'node other.mjs' }, { kind: 'GALAXY_APP' }]) {
    const { send, requests } = gateway(null, { ...resource, ...overrides })
    await assert.rejects(deploy(bundle, { ...options, galaxyId: undefined, baseVersionId: 'current', envJson: '' }, send), /сервера отличаются|VIBE_ENV_JSON/)
    assert.ok(requests.every(r => r.init.method === 'GET'))
  }
})

test('one-click deployment rejects another repository or missing data settings before POST', async () => {
  const target = { ...server, kind: 'STANDALONE', displayName: 'owner/app' }
  const { requests, send } = gateway({ success: true, data: success }, target)
  const current = { ...options, galaxyId: undefined, repository: 'owner/app', baseVersionId: 'current' }
  for (const repository of ['', 'owner/other']) {
    await assert.rejects(deploy(bundle, { ...current, repository }, send), /назначение/)
  }
  const chat = { ...bundle, config: { ...bundle.config, dataDirs: ['/opt/data/b24-chat'] } }
  await assert.rejects(deploy(chat, current, send), /CHAT_DATA_DIR/)
  assert.ok(requests.every(request => request.init.method === 'GET'))
})

test('successful health does not mask a broken root or permission fallback', async () => {
  for (const step of ['app_root', 'hardening', 'service_user', 'data_dirs']) {
    const data = { ...success, steps: [...success.steps, { step, status: 'warning' }] }
    await assert.rejects(deploy(bundle, options, gateway({ success: true, data }).send), /hardening|главная/)
  }
})

test('Galaxy requires explicit owner, host, application, environment and storage before POST', async () => {
  const target = { ...server, displayName: 'owner/app' }
  const current = { ...options, repository: target.displayName, baseVersionId: 'current' }
  for (const [changes, resource] of [
    [{ galaxyId: '' }], [{ galaxyId: 'bad' }], [{ galaxyId: serverId }],
    [{ envJson: '' }], [{ envJson: 'null' }], [{ repository: 'other/app' }],
    [{}, { kind: 'GALAXY' }], [{}, { kind: 'STANDALONE' }], [{}, { galaxyId: undefined }],
    [{}, { galaxyId: serverId }], [{}, { id: galaxyId }], [{}, { accessPolicy: 'PUBLIC' }],
    [{}, { access: { via: 'collaborator' } }]
  ]) {
    const { requests, send } = gateway(null, { ...target, ...resource })
    await assert.rejects(deploy(bundle, { ...current, ...changes }, send))
    assert.ok(requests.every(({ init }) => init.method === 'GET'))
  }
  const chat = { ...bundle, config: { ...bundle.config, dataDirs: ['/opt/data/b24-chat'] } }
  for (const envJson of ['{}', '{"CHAT_DATA_DIR":"/opt/data/b24-chat"}']) {
    const { requests, send } = gateway(null, target)
    await assert.rejects(deploy(chat, { ...current, envJson }, send), /CHAT_DATA_DIR/)
    assert.ok(requests.every(({ init }) => init.method === 'GET'))
  }
})

test('Galaxy updates static and Nitro apps with full env and a private volume per app', async () => {
  for (const config of [{ runtime: 'static', port: 3000 }, bundle.config, { ...bundle.config, dataDirs: ['/opt/data/b24-editor'] }]) {
    const target = { ...server, displayName: 'owner/app', deployPort: 3000, runtimeId: config.runtime }
    const { requests, send } = gateway({ success: true, data: success }, target)
    const env = config.dataDirs ? { CHAT_DATA_DIR: '/data', FEATURE: 'yes' } : {}
    const withHistory = (url, init) => url.endsWith('/sources')
      ? Response.json({ success: true, data: { currentVersionId: 'v4' } })
      : send(url, init)
    const result = await deploy({ ...bundle, config }, {
      ...options, repository: target.displayName, envJson: JSON.stringify(env), baseVersionId: 'current'
    }, withHistory)
    const post = requests.find(({ init }) => init.method === 'POST')
    assert.ok(post.url.endsWith('/servers/' + serverId + '/deploy'))
    const body = JSON.parse(post.init.body)
    assert.equal(body.baseVersionId, 'v4')
    assert.deepEqual(body.env, { ...env, VIBE_REVISION: bundle.revision })
    assert.equal(body.dataDirs, undefined)
    assert.equal(body.preserveEnv, undefined)
    assert.equal(result.version, 'v2')
    if (env.CHAT_DATA_DIR) assert.deepEqual(config.dataDirs, ['/opt/data/b24-editor'])
  }
})

test('warning counts use one API array, preserve duplicates and normalize runtime status', async () => {
  const messages = [
    'SHOW_IN_BITRIX24_ALREADY_CHOSEN: ignored',
    'AUTO-SLEEP POLICY: 15 minutes',
    'displayName and description were not set on this deploy.',
    'healthPath /api/health differs from appUrl /',
    'AUTO-SLEEP POLICY: 20 minutes',
    'runtime warning: see stdout',
    'Deploy field "port" is 3000; your env.PORT was "9999" and was overridden',
    'new warning', null, { code: 'AUTO-SLEEP POLICY:' }
  ]
  const data = { ...success, warnings: messages, steps: [...success.steps, { step: 'runtime', status: 'warning' }] }
  const result = await deploy(bundle, options, gateway({ success: true, data }).send)
  assert.equal(result.warnings, 10)
  assert.equal(result.unknownWarnings, 3)
  assert.equal(result.runtimeStatus, 'warning')
  assert.deepEqual(JSON.parse(result.warningCategories), {
    visibility: 1, auto_sleep: 2, catalog_metadata: 1, health_path: 1, runtime: 1, port_override: 1
  })
  const top = await deploy(bundle, options, gateway({ success: true, warnings: ['unknown'], data }).send)
  assert.equal(top.warnings, 1)
  assert.equal(top.unknownWarnings, 1)
  assert.equal(top.warningCategories, '{}')
})

test('missing or malformed warnings do not fabricate diagnostics', async () => {
  for (const warnings of [undefined, null, [], options.key]) {
    const result = await deploy(bundle, options, gateway({ success: true, warnings, data: success }).send)
    assert.equal(result.warnings, 0)
    assert.equal(result.unknownWarnings, 0)
    assert.equal(result.warningCategories, '{}')
    assert.equal(result.runtimeStatus, 'absent')
  }
})

test('Action never echoes warning payloads to logs, outputs or the job summary', (t) => {
  const { dir } = fixture(t)
  const output = join(dir, 'outputs')
  const summary = join(dir, 'summary')
  const secret = options.key + ' https://private.invalid/secret\r\n::error::injected\nhealth=forged'
  const data = {
    ...success, autoSaved: false, source: { savedVersionId: 'v7' },
    steps: [{ step: 'start', status: 'ok' }, success.steps[1], { step: 'runtime', status: secret, stdout: secret }]
  }
  const response = { success: true, warnings: ['AUTO-SLEEP POLICY: ' + secret, secret, { message: secret }], data }
  const target = { id: serverId, kind: 'STANDALONE', accessPolicy: 'OWNER_ONLY', displayName: 'owner/app' }
  // Replace fetch before running the real Action entry point. No network or inherited credentials.
  const mock = join(dir, 'mock.mjs')
  writeFileSync(mock, `globalThis.fetch = async (_, init) => Response.json(init.method === 'POST'
    ? ${JSON.stringify(response)} : ${JSON.stringify({ success: true, data: target })})`)
  const script = fileURLToPath(new URL('../scripts/vibecode.mjs', import.meta.url))
  const runAction = summaryPath => spawnSync(process.execPath, ['--import', mock, script], {
    cwd: dir, encoding: 'utf8',
    env: {
      PATH: process.env.PATH, GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: target.displayName,
      GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summaryPath, INPUT_PROFILE: 'source',
      INPUT_DEPLOY: 'true', INPUT_SERVER: serverId, VIBE_API_KEY: options.key,
      VIBE_ENV_JSON: options.envJson
    }
  })
  const { status, stdout, stderr } = runAction(summary)
  assert.equal(status, 0)
  const outputs = readFileSync(output, 'utf8')
  const report = readFileSync(summary, 'utf8')
  for (const text of [stdout, stderr, outputs, report]) {
    assert.doesNotMatch(text, /vibe_api_|private\.invalid|::error::|forged|injected/)
  }
  assert.match(outputs, /^warnings=3$/m)
  assert.match(outputs, /^warningCategories=\{"auto_sleep":1\}$/m)
  assert.match(outputs, /^unknownWarnings=2$/m)
  assert.match(outputs, /^runtimeStatus=unknown$/m)
  assert.match(report, /"auto_sleep":1/)
  assert.match(report, /не распознано — 2/)

  const unavailable = runAction(dir)
  assert.equal(unavailable.status, 0)
  assert.match(unavailable.stderr, /Не удалось записать сводку/)
  assert.doesNotMatch(unavailable.stderr, /vibe_api_|private\.invalid|::error::|forged|injected/)
})
