# Starter Nuxt в Битрикс24 Вайбкод

[Задача #29](https://github.com/bx-shef/b24-ui-template-starter/issues/29) · [Каталог #254](https://github.com/bx-shef/b24-ui/issues/254) · [Профили #777](https://github.com/bx-shef/b24-ui/issues/777) · [B24VibeFrame #349](https://github.com/bx-shef/b24-js-sdk/issues/349)

Один скрипт [scripts/vibecode.mjs](../scripts/vibecode.mjs) используется из терминала и в [GitHub Action](../action.yml). Обычный запуск проверяет упаковку без сетевых запросов. Для отправки нужно тестовое приложение GALAXY_APP или отдельный сервер STANDALONE с доступом только для владельца. Скрипт не создаёт платные ресурсы, не меняет доступ и не публикует встройки.

## Starter QA — инструкция для следующей сессии

1. Откройте карточку существующего Starter QA в кабинете Вайбкода. Сверьте UUID со значением окружения, тип STANDALONE, доступ OWNER_ONLY и текущий снимок в истории исходников. Запишите этот снимок как base версии, с которой начинаете работу.
2. Возьмите проверенный коммит Starter. Для профиля vibe скрипт сборки сам берёт закреплённый SHA SDK. У приложения OAuth должно быть право чтения CRM. В полном наборе переменных для этого сервера нужны NUXT_VIBE_APP_KEY (ключ этого OAuth-приложения) и NUXT_VIBE_ALLOW_DEALS=true. Ревизию подставляет CLI. Для управляемого доступа к серверу используется отдельный личный ключ vibe:infra с чтением и записью.
3. Запустите сборку vibe через GitHub Actions по инструкции ниже. Результат проверки — две страницы сделок на маршрутах / и /vibe и ответ /api/health с SHA. Затем отправьте **тот же коммит** с исходным base. В сводке задания deploy сохраните операцию, SHA и номер нового снимка.
4. Для первого подключения плитки задайте в карточке OAuth-приложения адрес развёрнутого сервера с путём /vibe. В карточке сервера включите показ в Битрикс24 и оставьте «Доступно только вам». API возвращает showInBitrix24=YES, OWNER_ONLY и идентификатор карточки в b24CatalogSync.itemId. При обычном обновлении эти настройки уже сохранены.
5. В портале нажмите на фиолетовый значок Starter QA в каталоге Вайбкода. Он открывает /. Пункт Starter QA в левом меню открывает /vibe. В каждом случае дождитесь заголовка «Сделки в Битрикс24», контекста сотрудника и результата CRM. При отсутствии видимых сделок приложение показывает «Нет доступных сделок». В отчёте достаточно результата без имён сотрудников, адресов и содержимого сделок.

### Проверенные операции 29 декабря 2026 года

| Что отправили | Ревизия Starter | Исходный → сохранённый снимок | Идентификатор операции |
| --- | --- | --- | --- |
| Первый запуск Nitro | `687698dc7b0615ba23610eaab8c3d604fdd41a38` | первый → v1 | `cmy8je93200k201pcicdjha7j` |
| Сборка vibe с SDK | `687698dc7b0615ba23610eaab8c3d604fdd41a38` | v1 → v2 | `cmy8jgfcu00hv01l2cpv5t904` |
| Страница сделок на обоих маршрутах, отправка штатным CLI | `745ae7adc123f5d99c33fbc52ceb04c14fbb9a9b` | v2 → v3 | `cmy8k8o9900ub01lf9cg8kuni` |

Первые две операции отправлены через Deploy API из локального окружения. Для третьей штатный CLI получил поддержку STANDALONE. После обновления health вернул SHA третьей сборки, а повторный запуск из каталога показал сделки владельца. Проверены SDK `d93637ac2bbd21cd219e3118857c42556efb5dca`, Node 24.24.0 и pnpm 12.10.0. [Отчёт](https://github.com/bx-shef/b24-ui-template-starter/pull/30#issuecomment-8182476170).

## Проверка конкретной ревизии

Используйте Linux, Git, GNU tar и Node.js 24. Для повторяемости возьмите полный SHA из каталога, содержащий эти изменения. Для первой проверки ветки используйте её HEAD. Не передавайте ключи шагам установки и сборки.

```sh
git switch --detach "$SHA"
npm ci
npm test
npm run deploy:vibe
```

В [vibecode.json](../vibecode.json) описаны три профиля. Каждый сохраняет сервер Nuxt и слушает порт 3000, который платформа передаёт в PORT.

| VIBE_PROFILE | Подготовка | Что попадёт в корень архива | Запуск |
| --- | --- | --- | --- |
| source (по умолчанию) | Ничего | Исходники из списка files в HEAD, включая lock-файл | Galaxy выполняет `npm ci --include=dev && npm run build`, затем `node .output/server/index.mjs` |
| nitro | `npm ci && npm run build` | Содержимое .output | `node server/index.mjs` |
| vibe | `npm run build:vibe` | Содержимое vibe-dist со страницей сделок на / и /vibe | `node server/index.mjs` |

При BUILD_OOM используйте nitro. Его всегда собирайте заново из чистого checkout той же ревизии. В профиле source незакоммиченные изменения игнорируются. В готовую сборку попадают все файлы выбранной директории. Просмотрите их до отправки. Проверка опасных имён и ссылок не обнаружит секрет, встроенный в JavaScript. Снимок готовой сборки содержит результат компиляции. Для воспроизведения храните Git SHA отдельно.

## Первый деплой

1. В [кабинете](https://vibecode.bitrix24.tech/) проверьте права и тариф. Если подходящего приложения ещё нет, отдельно согласуйте стоимость, создайте тестовое приложение Galaxy по [инструкции](https://vibecode.bitrix24.tech/docs/infra/servers/create) и оставьте OWNER_ONLY. Используйте UUID приложения GALAXY_APP или выделенного STANDALONE. Для первого выбора видимости скрипт передаёт `showInBitrix24: false`. Существующий выбор сохраняется.
2. В защищённом окружении шага отправки задайте VIBE_API_KEY (личный управляющий ключ), VIBE_SERVER_ID (UUID) и VIBE_ENV_JSON. Последний содержит **весь** набор пользовательских переменных контейнера в виде JSON-объекта строк. Укажите `{}` только для приложения без таких переменных. Деплой владельца заменяет набор целиком. Восстановить его через API нельзя. PORT и NUXT_VIBE_REVISION задаются автоматически. Секреты приложения задавайте в [карточке Вайбкода](https://vibecode.bitrix24.tech/docs/applications/app-secrets).
3. Проверьте профиль, затем явно запустите отправку. Для первого деплоя оставьте VIBE_BASE_VERSION_ID пустым.

```sh
export VIBE_PROFILE=source
npm run deploy:vibe
npm run deploy:vibe -- --deploy
```

Скрипт проверяет `GET /v1/me` и карточку сервера. Затем отправляет архив в `source.content` через [POST /v1/infra/servers/:id/deploy](https://vibecode.bitrix24.tech/docs/infra/deploy/deploy). Используется синхронный JSON. Таймаут запроса до 15 минут. Лимит тела 96 МиБ с учётом base64. Даже при HTTP 200 проверяются success, шаги build и healthcheck. Если Galaxy пропустила HTTP-проверку или вернула предупреждение вместо ok, результат требует ручной проверки.

## Обновление и приёмка

Сохраните поля результата `url`, `revision`, `version`, `operation`, `health` и число предупреждений. Galaxy сообщает autoSaved. Скрипт ищет версию по SHA-256 архива в [истории сервера](https://vibecode.bitrix24.tech/docs/source-storage/servers). Номер последнего чужого снимка не используется.

- Откройте возвращённый адрес под владельцем и проверьте `/api/health`. Должны вернуться `ok: true` и SHA. На главной откройте меню шаблонов, найдите Dashboard и скопируйте AI-промпт.
- Измените видимый заголовок, сохраните изменение в Git, заново соберите выбранный профиль и повторите команду с `VIBE_BASE_VERSION_ID=vN`. Укажите версию, с которой началась работа. Сверьте прежний URL, новый SHA и заголовок. Если хранение версий отключено, после ручной сверки используйте `unversioned` без защиты от конфликта. Для обновления без подтверждённого снимка сначала проверьте историю.
- При SOURCE_VERSION_STALE или BASE_VERSION_REQUIRED остановитесь. Сравните изменения с серверной версией, объедините их и пересоберите. Не подставляйте свежий номер автоматически. При потере связи проверьте исход операции и журнал сервера перед повтором. При ошибках запуска проверьте команду, порт и логи Nitro. Не публикуйте сырые ответы, заголовки и логи.
- Зафиксируйте два SHA и результат проверки в #29. Для #254 нужен запуск из каталога. Проверку двух сотрудников и OAuth ведите отдельно по #349.

## B24VibeFrame

Профиль vibe требует Bash и pnpm 12.10.0. [Сценарий сборки](../scripts/build-vibe.sh) берёт Starter из HEAD и SDK из [PR #350](https://github.com/bx-shef/b24-js-sdk/pull/350) по SHA `d93637ac2bbd21cd219e3118857c42556efb5dca`. Во временной копии он устанавливает собранный пакет и добавляет пример из examples/vibe-starter. По завершении остаётся только vibe-dist. Обычному Starter SDK не нужен.

```sh
npm run build:vibe
VIBE_PROFILE=vibe npm run deploy:vibe
VIBE_PROFILE=vibe npm run deploy:vibe -- --deploy
```

Для `/vibe` настройте ключ того же OAuth-приложения NUXT_VIBE_APP_KEY в секретах Вайбкода. Обработчик `/api/b24` рассчитан на доверенный Gateway, который заменяет заголовок X-Vibe-Authorization. Исключите прямой доступ к Nitro. Без ключа ожидается 503, без сессии с настроенным ключом — 401. Для чтения сделок нужны право crm и `{"NUXT_VIBE_ALLOW_DEALS":"true"}` в составе полного VIBE_ENV_JSON. Для включённой обёртки авто-высоты добавьте NUXT_PUBLIC_VIBE_RESIZE со значением "true".

Вызов `b24VibeCode.actions.vibecode.call.make({ method: 'deals.search', params: { offset: 0 } })` читает разрешённые поля id и title через Entity API. Нативные REST v2/v3 и batch пока отключены. Публикация [OAuth-приложения](https://vibecode.bitrix24.tech/docs/apps) и изменение политики доступа выполняются отдельно.

## GitHub Actions

Workflow «Вайбкод» собирает и проверяет приложение на одном runner, сохраняет сборку и отправляет её из отдельного задания deploy. Для повторного запуска до слияния PR используются QA-теги. Выберите SHA с этим workflow. В командах ниже SHA — полный SHA проверяемого коммита, BASE — исходный снимок, например v3.

```sh
# Проверка и упаковка в Actions
git push origin "$SHA:refs/tags/starter-qa-check-$SHA"
# После проверки, чтобы отправить тот же коммит
git push origin "$SHA:refs/tags/starter-qa-$BASE"
```

В Actions откройте запуск «Вайбкод» для соответствующего тега. Задание build выполняет тесты, сборку, dry run и для vibe проверяет заголовок страницы на обоих маршрутах и SHA в health. QA-тег отправки относится к одному исходному снимку. После успешной отправки для следующего обновления берите новый base из сводки и сверяйте его с историей сервера. Для повтора после технического сбоя сначала сверьте историю операций, затем используйте Re-run failed jobs у исходного запуска.

**Разовая настройка администратором GitHub.** В репозитории откройте Settings → Environments → New environment, имя `vibecode-test`. В Deployment branches and tags выберите Selected branches and tags, добавьте правило для тегов `starter-qa-v*` и проверяющего в Required reviewers. Для запуска с основной ветки после слияния добавьте правило для ветки main. В Environment secrets задайте три значения:

| Имя | Значение |
| --- | --- |
| VIBE_SERVER_ID | UUID существующего закрытого сервера Starter QA |
| VIBE_API_KEY | Личный ключ управления с правом vibe:infra, чтение и запись |
| VIBE_ENV_JSON | Полный JSON строковых переменных приложения, включая ключ OAuth и флаг чтения сделок |

После появления workflow в основной ветке доступен также ручной запуск Actions → Вайбкод → Run workflow. Выберите профиль vibe, укажите исходный снимок в base и включите deploy для отправки. В сводке GitHub указывает ревизию, base, новый снимок, операцию и health.

Для другого репозитория положите в корень собственный vibecode.json и после checkout используйте действие по полному SHA проверенного коммита Starter. Действие читает профиль проекта из его HEAD. Для другого серверного приложения укажите runtime, install, start и healthPath. Для статической сборки сначала подготовьте dist, затем используйте профиль `{"source":{"directory":"dist","runtime":"static","healthPath":"/"}}`. По умолчанию имя переменной ревизии VIBE_REVISION, его можно изменить через revisionEnv.

```yaml
- uses: bx-shef/b24-ui-template-starter@<FULL_COMMIT_SHA>
  with:
    profile: source
    server: ${{ vars.VIBE_SERVER_ID }}
    base: ${{ inputs.base }}
    deploy: 'true'
  env:
    VIBE_API_KEY: ${{ secrets.VIBE_API_KEY }}
    VIBE_ENV_JSON: ${{ secrets.VIBE_ENV_JSON }}
```

## Перенос Action в другой шаблон

В [каталоге шаблонов](https://b24-ui.bx-shef.by/templates/) выберите основу проекта. Запросите её через MCP инструментом `b24-ui-get-template`, например с `{"templateName":"chat-vue"}`. Сравните `deploy.vibecode.sha` с исходной ревизией шаблона. Если main изменился, повторите сборку и проверку маршрутов. Ссылки `local` и `live` подтверждают только указанную ревизию. Проверка в GitHub Actions не подтверждает работу на платформе.

Скопируйте объект `deploy.vibecode.catalog` под ключом `catalog` в корневой `vibecode.json`. Сохраните уже существующие профили. Закоммитьте файл, поскольку Action читает его из HEAD. Для предсобранного приложения из каталога порт 3000 задаёт Action, рабочая директория запуска совпадает с корнем архива.

| Вариант | Содержимое архива | Что проверить |
| --- | --- | --- |
| Starter Nuxt и другие серверные сборки без prepare | Содержимое .output | `node server/index.mjs`, открыть / |
| Starter Vue и Dashboard Vue | Содержимое dist | Открыть /mock-first и /inbox соответственно в новой вкладке |
| Chat Vue | Содержимое .output после npm postbuild | /api/provider возвращает JSON, миграции присутствуют |
| Landing и Chat Nuxt | Содержимое vibe-dist после prepare | /offers у Landing, /api/model у Chat |

Если есть поле `prepare`, скопируйте [проверенный скрипт](https://github.com/bx-shef/b24-ui/blob/a16038ebf15ab2c271eec98537de028ca9588b64/deploy/templates/prepare-vibecode.sh) в `scripts/prepare-vibecode.sh` своего проекта. Добавьте шаг `- run: bash scripts/prepare-vibecode.sh` сразу после сборки. Он разворачивает внутренние ссылки Nitro и отклоняет ссылки за пределы .output. Используйте чистый checkout для каждой сборки.

### Пример workflow для каталога

Сохраните файл как `.github/workflows/vibecode-catalog.yml`. Шаг упаковки работает без ключей. Создайте в GitHub Environment `vibecode-test` с обязательным подтверждением и ограничьте его доверенной веткой. Задайте переменные и секреты из раздела «Первый деплой». Сначала запустите workflow с выключенным deploy. Для публикации убедитесь, что выбрана та же ревизия. При обновлении передайте версию исходного снимка в base.

```yaml
name: VibeCode catalog
on:
  workflow_dispatch:
    inputs:
      deploy:
        description: Send to private Galaxy application
        type: boolean
        default: false
      base:
        description: Base snapshot for updates, for example v3
        type: string
        required: false
permissions:
  contents: read
concurrency:
  group: vibecode-test
  cancel-in-progress: false
jobs:
  package:
    runs-on: ubuntu-24.04
    environment: vibecode-test
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
        with:
          persist-credentials: false
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1
        with:
          node-version: 24
      - run: npm ci
      - run: npm run build
      # For profiles with prepare, insert the preparation step here.
      - uses: bx-shef/b24-ui-template-starter@bfb7062b46f988521afc0fb76c9d1f09e0617f40
        with:
          profile: catalog
          deploy: 'false'
      - if: inputs.deploy
        uses: bx-shef/b24-ui-template-starter@bfb7062b46f988521afc0fb76c9d1f09e0617f40
        with:
          profile: catalog
          deploy: 'true'
          server: ${{ vars.VIBE_SERVER_ID }}
          base: ${{ inputs.base }}
        env:
          VIBE_API_KEY: ${{ secrets.VIBE_API_KEY }}
          VIBE_ENV_JSON: ${{ secrets.VIBE_ENV_JSON }}
```

Проверьте вывод шага, адрес приложения и маршруты своего шаблона. Прежде чем повторять запрос после сбоя, проверьте [историю снимков](https://vibecode.bitrix24.tech/docs/source-storage/servers). При расхождении base с текущей версией сначала сравните изменения.

### Где искать подробности

- [Документация Битрикс24 Вайбкод](https://vibecode.bitrix24.tech/docs) и [быстрый старт](https://vibecode.bitrix24.tech/docs/quickstart)
- [Создание приложения Galaxy](https://vibecode.bitrix24.tech/docs/infra/servers/create) и [Deploy API](https://vibecode.bitrix24.tech/docs/infra/deploy/deploy)
- [Среда выполнения](https://vibecode.bitrix24.tech/docs/infra/app-runtime) и [секреты приложения](https://vibecode.bitrix24.tech/docs/applications/app-secrets)
- [B24VibeFrame и пример чтения сделок в JS SDK](https://github.com/bx-shef/b24-js-sdk/blob/897eb5e5a205015cf13a5714dfcbae3b705674a6/docs/content/docs/3.entry-points/35.vibe-frame.md)
