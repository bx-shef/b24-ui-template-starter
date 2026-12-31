import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { appendFileSync, lstatSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

class DeployError extends Error {}

function check(value, message) {
  if (!value) throw new DeployError(message)
}

// Never pass Actions inputs, deployment credentials or TAR_OPTIONS to child processes.
function run(command, args, cwd) {
  return execFileSync(command, args, {
    cwd, env: { PATH: process.env.PATH, GIT_LITERAL_PATHSPECS: '1' },
    stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 72 * 1024 * 1024
  })
}

function safeFile(name) {
  check(!/(^|\/)(\.git|\.env[^/]*|\.npmrc|\.netrc|\.ssh|id_rsa|id_ed25519|[^/]+\.(pem|key|p12|pfx))(\/|$)/i.test(name),
    'В архиве найден файл с возможными секретами')
}

export function pack(cwd, profile = 'source') {
  const git = (...args) => run('git', args, cwd)
  const revision = git('rev-parse', 'HEAD').toString().trim()
  const profiles = JSON.parse(git('show', revision + ':vibecode.json').toString())
  check(Object.hasOwn(profiles, profile), 'Неизвестный профиль vibecode.json')
  const { files, dataDirs, directory, runtime, install, start, healthPath = '/', revisionEnv, revisionFile } = profiles[profile]
  check(typeof runtime === 'string' && (runtime === 'static' || (typeof start === 'string' && start.trim())),
    'Укажите runtime и start для серверного приложения')
  check(typeof healthPath === 'string' && healthPath.startsWith('/'), 'Неверный healthPath')
  if (dataDirs !== undefined) {
    check(Array.isArray(dataDirs) && dataDirs.length === 1 && typeof dataDirs[0] === 'string'
      && /^\/opt\/data\/b24-[a-z0-9-]+$/.test(dataDirs[0]), 'Недопустимый каталог данных')
  }
  let archive
  if (directory) {
    check(!files && /^[a-zA-Z0-9_.-]+$/.test(directory) && !['.', '..', '.git'].includes(directory), 'Неверный каталог сборки')
    const root = join(cwd, directory)
    safeFile(directory)
    check(lstatSync(root).isDirectory(), 'Ожидается каталог сборки')
    const entries = readdirSync(root, { recursive: true, withFileTypes: true })
    check(entries.some(file => file.isFile()), 'Пустая сборка')
    for (const file of entries) {
      safeFile(file.name)
      check(file.isDirectory() || file.isFile(), 'Ссылки и специальные файлы запрещены')
    }
    if (revisionFile) {
      check(readFileSync(join(root, '.revision'), 'utf8').trim() === revision, 'Пересоберите приложение на текущем SHA')
    }
    archive = run('tar', ['-czf', '-', '-C', directory, '.'], cwd)
  } else {
    check(Array.isArray(files) && files.length && files.every(path => typeof path === 'string' && path.length), 'Укажите files')
    const tree = git('ls-tree', '-rz', revision, '--', ...files).toString().split('\0').filter(Boolean)
    for (const entry of tree) {
      check(entry.startsWith('100'), 'Ссылки и подмодули запрещены')
      const name = entry.slice(entry.indexOf('\t') + 1)
      safeFile(name)
      check(!/(^|\/)(node_modules|\.nuxt|\.output)(\/|$)/.test(name), 'В исходниках есть локальная сборка')
    }
    archive = git('archive', '--format=tar.gz', revision, '--', ...files)
  }
  check(archive.length < 72 * 1024 * 1024, 'Архив слишком большой для source.content')
  return { revision, archive, revisionEnv, config: { runtime, start, install, healthPath, port: 3000, ...(dataDirs ? { dataDirs } : {}) } }
}

function parseEnv(json, key) {
  let env
  try { env = JSON.parse(json) } catch { throw new DeployError('Укажите полный VIBE_ENV_JSON или явно {}') }
  check(env && typeof env === 'object' && !Array.isArray(env), 'Ожидается объект env')
  for (const [name, value] of Object.entries(env)) {
    check(/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !['PORT', 'VIBE_API_KEY', 'VIBE_REVISION'].includes(name)
      && typeof value === 'string' && !/[\r\n\0]/.test(value) && !value.includes(key), 'Запрещённое имя или значение env')
  }
  return env
}

// Only emit labels defined here. Deploy warnings can include env values, URLs and log commands.
const warningPatterns = [
  ['visibility', /^SHOW_IN_BITRIX24_ALREADY_CHOSEN\b/],
  ['auto_sleep', /^AUTO-SLEEP POLICY:/i],
  ['catalog_metadata', /\b(?:displayName|description)\b.*\b(?:not set|not applied|already set)\b/i],
  ['health_path', /\bhealthPath\b.*\bappUrl\b|\bappUrl\b.*\bhealthPath\b/i],
  ['runtime', /\bruntime\b.*\b(?:warning|stdout)\b/i],
  ['port_override', /\benv\.PORT\b.*\boverridden\b/i]
]

function diagnostics(warnings, steps) {
  const counts = {}
  let unknownWarnings = 0
  for (const warning of warnings) {
    const prefix = typeof warning === 'string' ? warning.slice(0, 512) : ''
    const category = warningPatterns.find(([, pattern]) => pattern.test(prefix))?.[0]
    if (category) counts[category] = (counts[category] ?? 0) + 1
    else unknownWarnings++
  }
  const runtime = steps.find(step => step.step === 'runtime')
  const runtimeStatus = !runtime ? 'absent'
    : ['ok', 'warning', 'error', 'skipped'].includes(runtime.status) ? runtime.status : 'unknown'
  return {
    warnings: warnings.length,
    warningCategories: JSON.stringify(counts),
    unknownWarnings,
    runtimeStatus
  }
}

function writeDiagnostics(path, { warnings, warningCategories, unknownWarnings, runtimeStatus }) {
  try {
    appendFileSync(path,
      `### Deploy API\n\nПредупреждений — ${warnings}, из них не распознано — ${unknownWarnings}. Шаг runtime — ${runtimeStatus}.\n\n`
      + `Категории — \`${warningCategories}\`\n`)
  } catch {
    // Reporting must not prompt a retry of a successful deploy.
    console.warn('Не удалось записать сводку Deploy API. Проверьте выходы шага.')
  }
}

export async function deploy(bundle, options, send = fetch) {
  const { serverId, key, envJson, galaxyId } = options
  let { baseVersionId } = options
  check(/^vibe_api_\S+$/.test(key), 'Нужен личный VIBE_API_KEY')
  const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
  check(uuid.test(serverId), 'Неверный UUID сервера')
  if (galaxyId) {
    check(uuid.test(galaxyId) && galaxyId.toLowerCase() !== serverId.toLowerCase(), 'Проверьте VIBE_GALAXY_ID и UUID приложения')
    check(envJson, 'Для Галактики укажите полный VIBE_ENV_JSON')
  }
  check(!baseVersionId || baseVersionId === 'current' || baseVersionId === 'unversioned' || /^v[1-9]\d*$/.test(baseVersionId), 'Неверный baseVersionId')
  // Only a workflow using the current snapshot can rely on the existing server file.
  // The API replaces that file even for env: {}. Never send env alongside preserveEnv.
  const preserve = baseVersionId === 'current' && !envJson && !bundle.config.install
  const env = preserve ? {} : parseEnv(envJson, key)
  const config = { ...bundle.config }
  const { revision, archive, revisionEnv = 'VIBE_REVISION' } = bundle
  check(/^[A-Z_][A-Z0-9_]*$/.test(revisionEnv) && revisionEnv !== 'PORT' && !Object.hasOwn(env, revisionEnv), 'Недопустимое имя revisionEnv')
  async function api(path, payload) {
    const res = await send('https://vibecode.bitrix24.tech/v1' + path, {
      method: payload ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(payload ? 900000 : 30000),
      headers: { 'X-Api-Key': key, 'Content-Type': 'application/json' }, body: payload
    })
    const result = await res.json().catch(() => null)
    const code = result?.error?.code
    const op = result?.error?.operationId ?? res.headers.get('x-vibe-operation-id')
    check(res.ok && result?.success === true && result.data,
      'HTTP ' + res.status + ' ' + (/^[A-Z0-9_]{1,80}$/.test(code) ? code : 'API_ERROR')
      + (/^[a-zA-Z0-9-]{5,100}$/.test(op ?? '') ? ' operation=' + op : ''))
    return result
  }

  await api('/me')
  const path = '/infra/servers/' + serverId
  const { data: server } = await api(path)
  check(server.id === serverId && ['GALAXY_APP', 'STANDALONE'].includes(server.kind), 'Ожидается приложение Galaxy или отдельный сервер')
  check(server.accessPolicy === 'OWNER_ONLY', 'Допускается только тестовое приложение OWNER_ONLY')
  check(!server.access, 'Нужна карточка владельца приложения')
  if (galaxyId) {
    check(server.kind === 'GALAXY_APP' && server.galaxyId === galaxyId, 'Приложение не принадлежит указанной Галактике')
  } else {
    check(server.kind === 'STANDALONE', 'Для GALAXY_APP нужны VIBE_GALAXY_ID и полный VIBE_ENV_JSON')
  }
  if (options.repository !== undefined) {
    check(options.repository && server.displayName === options.repository,
      'Проверьте назначение приложения и его отображаемое имя owner/repo')
  }
  if (config.dataDirs) {
    check(env.CHAT_DATA_DIR === (galaxyId ? '/data' : config.dataDirs[0]),
      'Проверьте CHAT_DATA_DIR в VIBE_ENV_JSON для выбранного типа приложения')
    if (galaxyId) delete config.dataDirs
  }
  if (baseVersionId === 'current') {
    if (server.deployPort) {
      check(server.deployPort === config.port && (!server.runtimeId || server.runtimeId === config.runtime)
        && (config.runtime === 'static' || !server.startCommand || server.startCommand === config.start),
      'Параметры занятого сервера отличаются. Проверьте назначение и версию вручную')
    }
    const { data: history } = await api(path + '/sources')
    baseVersionId = history.currentVersionId
    check(baseVersionId == null || /^v[1-9]\d*$/.test(baseVersionId), 'Недопустимый номер снимка сервера')
  }
  if (server.deployPort && !baseVersionId) {
    throw new DeployError('Для обновления укажите исходную версию vN. Если снимки недоступны, явно задайте unversioned')
  }
  const body = JSON.stringify({
    ...config, source: { content: archive.toString('base64') }, showInBitrix24: false,
    ...(preserve ? { preserveEnv: true } : { env: { ...env, [revisionEnv]: revision } }),
    baseVersionId: baseVersionId === 'unversioned' ? undefined : baseVersionId || undefined
  })
  check(Buffer.byteLength(body) <= 96 * 1024 * 1024, 'Тело запроса превышает 96 МиБ')
  const { data, warnings } = await api(path + '/deploy', body)
  const operation = /^[\w-]{1,100}$/.test(data.operationId ?? '') ? data.operationId : ''
  check(!data.steps?.some(step => step.step === 'hardening'),
    'Возможен запуск с правами администратора. Проверьте hardening перед повтором. Операция ' + operation)
  check(!data.steps?.some(step => ['app_root', 'service_user', 'data_dirs'].includes(step.step) && step.status !== 'ok'),
    'Не подтверждены главная страница или права приложения. Проверьте журнал операций ' + operation)
  const health = data.steps?.find(step => step.step === 'healthcheck')
  const launchStep = server.kind === 'STANDALONE' ? 'start' : 'build'
  check(data.steps?.some(step => step.step === launchStep && step.status === 'ok')
    && health?.status === 'ok' && (health.httpCode == null || (health.httpCode >= 200 && health.httpCode < 400))
    && (!data.status || data.status === 'running'), 'Сборка или healthcheck не подтверждены. Проверьте журнал операций ' + operation)
  const url = new URL(data.appUrl)
  if (server.appUrl) check(url.origin === new URL(server.appUrl).origin, 'После деплоя изменился адрес сервера')
  check(url.protocol === 'https:' && !url.username && !url.password, 'Неверный appUrl')
  // Galaxy reports autoSaved without a version ID. Never assume the newest upload is ours.
  let version = data.source?.savedVersionId ?? ''
  if (!version && data.autoSaved === true) {
    const digest = createHash('sha256').update(archive).digest('hex')
    const history = await api(path + '/sources?sha256=' + digest).catch(() => null)
    version = history?.data.versions?.find(item => item.sha256 === digest)?.versionId ?? ''
  }
  check(!version || /^v\d+$/.test(version), 'Неверная версия снимка')
  const messages = Array.isArray(warnings) ? warnings : data.warnings
  return {
    url: url.origin, revision, version, health: health.status, operation,
    ...diagnostics(Array.isArray(messages) ? messages : [], data.steps)
  }
}

if (import.meta.main) {
  const env = process.env
  try {
    const action = env.GITHUB_ACTIONS === 'true' && !!env.INPUT_PROFILE
    const profile = action ? env.INPUT_PROFILE : env.VIBE_PROFILE || 'source'
    const bundle = pack(process.cwd(), profile)
    console.log('SHA %s, %d bytes, port %d', bundle.revision, bundle.archive.length, bundle.config.port)
    if (action ? env.INPUT_DEPLOY === 'true' : process.argv.includes('--deploy')) {
      const result = await deploy(bundle, {
        key: env.VIBE_API_KEY, envJson: env.VIBE_ENV_JSON,
        galaxyId: env.VIBE_GALAXY_ID,
        repository: action ? (env.GITHUB_REPOSITORY || '') : undefined,
        serverId: action ? env.INPUT_SERVER : env.VIBE_SERVER_ID,
        baseVersionId: action ? env.INPUT_BASE : env.VIBE_BASE_VERSION_ID
      })
      const { url, ...summary } = result
      console.log(JSON.stringify(action ? summary : { ...summary, url }))
      if (!result.version) console.warn('Версия снимка не подтверждена. Проверьте историю сервера перед обновлением.')
      if (action) {
        for (const [name, value] of Object.entries(result)) appendFileSync(env.GITHUB_OUTPUT, name + '=' + value + '\n')
        if (env.GITHUB_STEP_SUMMARY) writeDiagnostics(env.GITHUB_STEP_SUMMARY, result)
      }
    } else {
      if (action) {
        const archive = join(mkdtempSync(join(env.RUNNER_TEMP, 'vibecode-')), 'vibecode.tgz')
        writeFileSync(archive, bundle.archive, { flag: 'wx', mode: 0o600 })
        appendFileSync(env.GITHUB_OUTPUT, 'archive=' + archive + '\n')
      }
      console.log('Dry run. Запросы не отправлены.')
    }
  } catch (error) {
    console.error(error instanceof DeployError
      ? error.message : 'Ошибка упаковки или связи. Проверьте профиль и журнал операций перед повтором.')
    process.exitCode = 1
  }
}
