# Starter · Битрикс24 UI

[![Starter — готовый шаблон приложения](screenshots/readme-cover.webp)](https://starter.templates.bx-shef.by/)

![Nuxt](https://img.shields.io/badge/Nuxt-TypeScript-4B3CD0) ![Node.js](https://img.shields.io/badge/Node.js-24-4B3CD0) [![MIT](https://img.shields.io/badge/license-MIT-4B3CD0)](LICENSE)

[Открыть демо](https://starter.templates.bx-shef.by/) · [Мобильный экран](screenshots/mobile.png) · [Архитектура, MCP, Skills и промпт для адаптации](AGENTS.md) · [Исходный шаблон](https://github.com/nuxt-ui-templates/starter/tree/18e94548e88e95ad00f3d13c1450e3b7e22cd89d)

```sh
git clone https://github.com/bx-shef/b24-ui-template-starter.git
cd b24-ui-template-starter
npm ci
npm run dev
```

Для запуска шаблона обязательных переменных окружения нет. 

Готовая основа приложения на Nuxt и Bitrix24 UI. Собирайте быстрые и доступные интерфейсы из компонентов библиотеки.

[Открыть демо](https://starter.templates.bx-shef.by/) · [Установка Bitrix24 UI](https://b24-ui.bx-shef.by/docs/getting-started/installation/nuxt/)

## Страница

В первом экране и в заключительном блоке доступны инструкция по установке и исходный код. Между ними — шесть возможностей шаблона. В шапке можно переключить тему и перейти к другим шаблонам.

## Запуск

Node.js 24, Nuxt с серверным рендерингом, компоненты Bitrix24 UI. Для демо не нужны токены, портал или персональные данные.

```sh
npm ci
npm run dev
```

Проверка перед публикацией:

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

[Мобильный экран](screenshots/mobile.png) · [Описание для поисковых ассистентов](https://starter.templates.bx-shef.by/llms.txt)

## Источники и другие примеры

[Исходный шаблон](https://github.com/nuxt-ui-templates/starter/tree/18e94548e88e95ad00f3d13c1450e3b7e22cd89d) · [Исходный шаблон](https://github.com/bitrix24/starter-b24ui/tree/47045f3bc945dfb635df88b12446c8769bd5d925)

[Starter Vue](https://starter-vue.templates.bx-shef.by/) · [Dashboard](https://dashboard.templates.bx-shef.by/) · [Dashboard Vue](https://dashboard-vue.templates.bx-shef.by/) · [Docs](https://docs.templates.bx-shef.by/) · [Landing](https://landing.templates.bx-shef.by/) · [SaaS](https://saas.templates.bx-shef.by/) · [Chat](https://chat.templates.bx-shef.by/) · [Chat Vue](https://chat-vue.templates.bx-shef.by/) · [Calendar](https://calendar.templates.bx-shef.by/) · [Editor](https://editor.templates.bx-shef.by/)

[UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)

## Сборка и статистика

Меню «О шаблоне» ведёт в каталог и к запуску GitHub Actions, собравшему образ. В самостоятельной копии значения берутся из `template-build.json`. В каталоге staging CI формирует этот файл перед сборкой.

Публичные идентификаторы счётчиков задаются переменными GitHub Actions `TEMPLATES_GA4_ID` и `TEMPLATES_METRIKA_ID`. В локальной копии им соответствуют поля `ga4` и `metrika` в `template-build.json`. Пустые значения отключают интеграции. Посетитель может включить сбор событий и отозвать согласие в меню «О шаблоне». Счётчики получают тип маршрута, название действия, идентификатор шаблона и SHA сборки. Поля форм, текст документов, параметры URL и идентификаторы диалогов исключены.
