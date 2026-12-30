[Карта проекта](docs/project-map.md)

# Starter · Bitrix24 UI

Стартовый шаблон для разработчиков, которые создают приложения на Nuxt с Bitrix24 UI. В проекте уже настроены TypeScript и Tailwind CSS. На главной странице можно скопировать команды запуска, пример компонента или запрос для AI-агента.

[![Starter — готовый шаблон приложения](screenshots/readme-cover.webp)](https://starter.templates.bx-shef.by/)

![Nuxt](https://img.shields.io/badge/Nuxt-TypeScript-4B3CD0) ![Node.js](https://img.shields.io/badge/Node.js-24-4B3CD0) [![MIT](https://img.shields.io/badge/license-MIT-4B3CD0)](LICENSE) [![Поддерживается деплой в Битрикс24 Вайбкод](https://img.shields.io/badge/%D0%91%D0%B8%D1%82%D1%80%D0%B8%D0%BA%D1%8124-%D0%92%D0%B0%D0%B9%D0%B1%D0%BA%D0%BE%D0%B4-147D93)](docs/VIBECODE.md#github-actions)

[Открыть демо](https://starter.templates.bx-shef.by/) · [Мобильный экран](screenshots/mobile.png) · [Архитектура, MCP, Skills и промпт для адаптации](AGENTS.md) · [Исходный шаблон](https://github.com/nuxt-ui-templates/starter/tree/18e94548e88e95ad00f3d13c1450e3b7e22cd89d)

## Быстрый старт с AI

Откройте проект в AI-клиенте или передайте агенту ссылку на этот репозиторий.
Скопируйте запрос и опишите нужное приложение.

```text
/goal

Разработай приложение на основе этого шаблона.
Изучи AGENTS.md, используй документацию и MCP библиотек.
Самостоятельно реализуй задачу, проверь результат и подготовь публикацию.

Функциональность: [опиши приложение]
Репозиторий и домен: [при наличии]
Публикация: [Вайбкод, свой сервер или другой способ]
```

В клиентах без команды `/goal` отправьте текст запроса обычным сообщением.
Инструкции для агента находятся в [AGENTS.md](AGENTS.md).

## Локальный запуск

```sh
git clone --branch main https://github.com/bx-shef/b24-ui-template-starter.git
cd b24-ui-template-starter
npm ci
npm run dev
```

Для запуска достаточно Node.js 24. Портал и ключи доступа не требуются.

Готовая основа приложения на Nuxt и Bitrix24 UI. Собирайте быстрые и доступные интерфейсы из компонентов библиотеки.

[Инструкция по подключению Bitrix24 UI](https://b24-ui.bx-shef.by/docs/getting-started/installation/nuxt/)

## Страница

В первом экране и в заключительном блоке доступны инструкция по установке и исходный код. Между ними — шесть возможностей шаблона. В шапке можно переключить тему и перейти к другим шаблонам.

## Проверка и production-сборка

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

Production-сервер запускается командой `node .output/server/index.mjs`.

## Предпросмотр

[Вся страница на компьютере](screenshots/desktop-full.png) · [Вся страница на телефоне](screenshots/mobile-full.png)

![Стартовый шаблон Nuxt](screenshots/desktop.png)

[Мобильный экран](screenshots/mobile.png) · [Описание для поисковых ассистентов](https://starter.templates.bx-shef.by/llms.txt) · [Полная инструкция для агентов](https://starter.templates.bx-shef.by/llms-full.txt)

## Источники и другие примеры

[Исходный шаблон](https://github.com/nuxt-ui-templates/starter/tree/18e94548e88e95ad00f3d13c1450e3b7e22cd89d) · [Пример Bitrix24](https://github.com/bitrix24/starter-b24ui/tree/47045f3bc945dfb635df88b12446c8769bd5d925)

[Starter vue](https://starter-vue.templates.bx-shef.by/) · [Dashboard](https://dashboard.templates.bx-shef.by/) · [Dashboard vue](https://dashboard-vue.templates.bx-shef.by/) · [Docs](https://docs.templates.bx-shef.by/) · [SaaS](https://saas.templates.bx-shef.by/) · [Chat](https://chat.templates.bx-shef.by/) · [Chat vue](https://chat-vue.templates.bx-shef.by/) · [Calendar](https://calendar.templates.bx-shef.by/) · [Editor](https://editor.templates.bx-shef.by/) · [Landing](https://landing.templates.bx-shef.by/)

[UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)

## Адаптация для нового приложения

Одна и та же структура `project.config.json` используется в Starter Nuxt и Vue.

| Поле | Назначение |
|---|---|
| `name`, `logo` | Название и файл логотипа вместо значка по умолчанию |
| `title`, `description`, `siteUrl` | Заголовок и описание, canonical, OG и карта сайта |
| `repositoryUrl` | Веб-адрес GitHub-репозитория без .git для ссылок на исходники/форк и команд проекта; пустое значение скрывает ссылки |
| `documentationLabel`, `documentation` | Группа ссылок в шапке; пустой массив скрывает меню |
| `showTemplateMenu`, `showTemplateTools` | Демонстрационные меню; отключайте в самостоятельном продукте |
| `footer.columns`, `footer.copyright`, `footer.separatorIcon` | Строки, ссылки и юридическая информация; пустые колонки скрываются. Иконка — имя B24, например `i-bx24-outline-calendar`; пустое значение даёт нейтральную линию |
| `assets` | Заменяемые favicon, Apple touch icon, OG 1200×630 и PWA-иконки |
| `analytics.ga4`, `analytics.metrika` | Необязательные публичные ID, по умолчанию пустые |
| `pwa` | Короткое имя, цвета и список публичных маршрутов SPA с офлайн-оболочкой при выборе PWA-сборки |

Пример колонки: `{ "title": "Контакты", "lines": [], "links": [{ "label": "Email", "href": "mailto:contact@example.org" }] }`.
Заполните реальные данные собственной организации. Обновите также предметный
контент страниц, `public/llms.txt` и `public/llms-full.txt`. Robots и sitemap главной страницы
генерируются из siteUrl при сборке (`npm run site-files`); при добавлении
индексируемых маршрутов расширьте список sitemap. OG и favicon заменяются
в `public/` или через конфигурацию.

Полностью самостоятельный проект использует свои ID аналитики, если нужно.
В опубликованном демо staging может заполнять `template-build.json`. Demo ID
используются только при включённом `showTemplateTools` и если оба проектных ID
пусты. Если заполнен хотя бы один проектный ID, другой пустой ID остаётся
отключённым. Статистика запускается после явного согласия на указанных провайдеров;
при смене ID согласие запрашивается заново, отзыв действует в открытых вкладках.
События ограничены разрешённым набором. `project.config.json` и
`template-build.json` публичны: не храните в них токены, пароли, client secret
или приватные данные, в том числе в ссылках и реквизитах.

## PWA — отдельная сборка

```sh
npm run build:pwa
```

Сборка создаёт manifest.webmanifest, скрипт регистрации и service worker с
версионированным кешем для статических файлов. Выходной каталог — `.output/public/`. Используйте
локальные PNG-иконки 192×192 и 512×512 с безопасной зоной маскирования.
Раздавайте полученный каталог
статическим сервером с HTTPS (для локальной проверки допустимо localhost).
PWA работает для корневого пути домена. При обычной сборке manifest и worker
не подключаются. При переводе ранее опубликованной PWA в обычный сайт
предусмотрите обновление/снятие старого service worker, а не только удаление файла.
Обновление готовой PWA вступает в силу после закрытия предыдущих вкладок.
Пример PWA предназначен для публичной статической сборки. Он кеширует только
анонимно полученные файлы сборки без редиректов и ответов private/no-store.
Известные HTML-страницы берутся из той же версии кеша, что и ресурсы.
Для SPA-маршрутов без отдельного HTML укажите в `pwa.offlineRoutes` только
публичные пути, которым разрешено использовать кешированный index.html.
При наличии серверных/авторизованных маршрутов разработайте отдельную политику
кеширования под архитектуру проекта и используйте PWA лишь после её проверки.

## Развёртывание

### Битрикс24 Вайбкод

Перед первым запуском [укажите в GitHub сервер Вайбкода и ключ доступа](docs/VIBECODE.md#github-actions). Чтобы опубликовать приложение, нажмите **Actions → Вайбкод → Run workflow**. GitHub соберёт версию из ветки `main` и загрузит её на ваш сервер.

### На своём сервере

Starter можно запустить [как приложение Node.js](docs/DEPLOY.md#собственный-сервер-без-docker) или [в контейнере Docker](docs/DEPLOY.md#собственный-сервер-с-docker). Для размещения на статическом хостинге [соберите сайт и загрузите файлы на хостинг](docs/DEPLOY.md#статический-хостинг).

## Метаданные демонстрационной сборки

Меню «О шаблоне» ведёт в каталог и к запуску GitHub Actions, собравшему образ. В самостоятельной копии значения берутся из `template-build.json`. В каталоге staging CI формирует этот файл перед сборкой.

Для staging-демо публичные идентификаторы счётчиков задают переменные GitHub Actions
`TEMPLATES_GA4_ID` и `TEMPLATES_METRIKA_ID`, они попадают в `template-build.json`.
Самостоятельный продукт настраивает провайдеров в `project.config.json`;
переключатель согласия доступен в «О шаблоне» или в подвале. Счётчики получают
тип маршрута, название разрешённого действия, идентификатор шаблона и SHA сборки.
Поля форм, текст документов, параметры URL и идентификаторы диалогов исключены.
