import { appendFileSync } from 'node:fs'
import { deploy, pack } from '../scripts/vibecode.mjs'

class GalaxyError extends Error {}

function requireValue(condition, message) {
  if (!condition) throw new GalaxyError(message)
}

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i

// POST /infra/servers may allocate a billable host even in galaxies-only mode.
// Only a previously allocated GALAXY_APP is a valid deployment target.
export async function runGalaxy(env, send = fetch, build = pack) {
  const { INPUT_HOST: hostName, INPUT_MODE: mode, GITHUB_REPOSITORY: repository,
    VIBE_API_KEY: key, VIBE_GALAXY_ID: galaxyId, VIBE_ENV_JSON: envJson } = env
  requireValue(env.GITHUB_REF === 'refs/heads/main' && env.GITHUB_EVENT_NAME === 'workflow_dispatch',
    'Только ручной запуск из main')
  requireValue(['inspect', 'deploy'].includes(mode) && hostName && repository, 'Проверьте режим, имя хоста и репозиторий')
  requireValue(/^vibe_api_\S+$/.test(key), 'Проверьте VIBE_API_KEY')
  const response = await send('https://vibecode.bitrix24.tech/v1/infra/servers', {
    method: 'GET', redirect: 'error', signal: AbortSignal.timeout(30000), headers: { 'X-Api-Key': key }
  })
  requireValue(response.ok, 'Не удалось получить список ресурсов. Проверьте доступ к инфраструктуре')
  const { success, data } = await response.json()
  requireValue(success === true && Array.isArray(data), 'Недоступен список ресурсов')
  const galaxies = data.filter(item => item.kind === 'GALAXY')
  const hosts = galaxies.filter(item => item.name === hostName)
  if (!hosts.length && mode === 'inspect') {
    const me = await send('https://vibecode.bitrix24.tech/v1/me', {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(30000), headers: { 'X-Api-Key': key }
    })
    requireValue(me.ok, 'Не удалось проверить режим размещения')
    const account = await me.json()
    const settings = account.success === true && account.data?.deployment
    const placement = settings?.galaxyEnabled === false
      ? 'Галактики отключены.'
      : settings?.galaxyEnabled === true && settings.resolvedDeployMode === 'galaxies-only'
        ? 'Включён режим «Сначала галактика».'
        : 'Режим «Сначала галактика» не подтверждён.'
    const reason = !galaxies.length
      ? 'Ключ не видит ни одной Галактики.'
      : galaxies.some(item => item.displayName === hostName)
        ? 'Совпало только отображаемое имя. Проверьте системное имя хоста.'
        : 'Ключ видит Галактики, но указанное системное имя не найдено.'
    return placement + ' ' + reason + ' Цель не подтверждена. Ничего не создано.'
  }
  requireValue(hosts.length === 1, 'Нужна одна доступная Галактика с указанным системным именем')
  const [host] = hosts
  requireValue(uuid.test(host.id) && !host.deletedAt && ['running', 'sleeping'].includes(host.status)
    && (!galaxyId || galaxyId === host.id), 'Проверьте UUID и готовность Галактики')
  const apps = data.filter(item => item.kind === 'GALAXY_APP' && item.galaxyId === host.id
    && item.displayName === repository)
  if (!apps.length && mode === 'inspect') return 'Галактика найдена. Приложение репозитория не найдено у этого ключа. Ничего не создано.'
  requireValue(apps.length === 1, 'Нужно ровно одно приложение репозитория в выбранной Галактике. Автосоздание хоста запрещено')
  const [app] = apps
  requireValue(uuid.test(app.id) && app.id !== host.id && !app.deletedAt && app.access?.via === 'owner'
    && app.accessPolicy === 'OWNER_ONLY', 'Проверьте владельца и доступ OWNER_ONLY')
  if (mode === 'inspect') return 'Галактика и приложение найдены. Выполнено только чтение.'
  requireValue(galaxyId === host.id && envJson, 'Задайте UUID Галактики и полный набор переменных приложения')
  requireValue(host.diskFits === true, 'Свободное место на хосте не подтверждено')
  requireValue(env.INPUT_PROFILE && env.INPUT_PROFILE !== 'source', 'Укажите готовую сборку')
  const bundle = build(process.cwd(), env.INPUT_PROFILE)
  requireValue(bundle.revision === env.GITHUB_SHA && !bundle.config.install, 'Проверьте ревизию и готовую сборку')
  const result = await deploy(bundle, {
    key, galaxyId, envJson, repository, serverId: app.id, baseVersionId: 'current'
  }, send)
  return 'Выгрузка завершена. Проверка HTTP прошла. Снимок ' + (result.version || 'не подтверждён')
}

if (import.meta.main) {
  try {
    const message = await runGalaxy(process.env)
    console.log(message)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + '\n')
  } catch (error) {
    console.error(error instanceof GalaxyError ? error.message : 'Проверьте подключение, профиль и историю операций перед повтором')
    process.exitCode = 1
  }
}
