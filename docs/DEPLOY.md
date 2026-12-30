# Развёртывание приложения

## Битрикс24 Вайбкод

Для Starter используйте [инструкцию по деплою через GitHub Actions](VIBECODE.md#github-actions). Она описывает настройку доступа, запуск из ветки `main` и проверку приложения.

## Собственный сервер без Docker

Установите зависимости, соберите Starter и запустите приложение:

```sh
npm ci
npm run build
node .output/server/index.mjs
```

Адрес и порт для Node.js задаются переменными `HOST` и `PORT`. Для доступа по HTTPS направьте запросы через прокси на этот порт.

## Статический хостинг

Для публичной статической версии выполните `npm ci` и `npm run build:pwa`. Загрузите содержимое каталога `.output/public/` на хостинг.

## Собственный сервер с Docker

Сценарий в `examples/deploy/` — справочный пример для самостоятельно выбранной
инфраструктуры. Его можно адаптировать, заменить или удалить. Шаблон не требует
конкретного хостинга, CI-сервиса, Docker, Watchtower или общего reverse proxy.

## Образ и локальный запуск

```sh
docker build -f examples/deploy/Dockerfile -t starter-example .
docker run --rm -p 127.0.0.1:8080:8080 starter-example
```

Откройте http://127.0.0.1:8080/ и проверьте главную, прямые ссылки и ресурсы.
CI-пример `examples/deploy/github-actions.yml` можно скопировать в
`.github/workflows/deploy.yml` — по умолчанию он не активирован.
Он проверяет PR, собирает образ, публикует SHA и latest в GHCR после слияния.
Доступность registry и правила веток настраиваются владельцем репозитория.

## Пример публикации за существующим proxy

Для сервера, на котором уже настроена внешняя сеть reverse-proxy:

```dotenv
IMAGE=ghcr.io/owner/project:latest
DOMAIN=app.example.org
PROXY_NETWORK=proxy-net
WATCHTOWER_ENABLED=false
# LETSENCRYPT_EMAIL=admin@example.org
```

Сохраните значения в локальном `.env` в корне проекта (не коммитьте
учётные данные), затем:

```sh
docker compose --env-file .env -f examples/deploy/compose.yml config
docker compose --env-file .env -f examples/deploy/compose.yml up -d
```

Вариант с VIRTUAL_HOST/LETSENCRYPT_HOST применяется, только если действующий edge
поддерживает автоконфигурацию, например nginx-proxy с ACME companion. Для
статического nginx отдельно настройте vhost и TLS через свой Certbot/ACME,
проверьте HTTP challenge, nginx -t, reload, продление сертификата и HTTPS. Не
поднимайте второй edge на существующих портах. Compose-пример использует только
внешнюю сеть и контейнер приложения на 8080. Настройку DNS и TLS выбирает
владелец инфраструктуры.

Watchtower — необязательный сервис на стороне хоста; метку включают только
если требуется автоматическое обновление. Для управляемого релиза используйте
неизменяемый тег SHA. Откат — вернуть предыдущий тег IMAGE и повторить
`docker compose up -d`. Для частного GHCR настроить чтение образов на сервере.
Проверить ответ HTTPS, типы favicon и OG, состояние контейнера, прямые
маршруты и версию опубликованного образа. Для PWA проверить manifest и worker;
в обычной сборке они не подключены.

Для PWA используйте `npm run build:pwa` и раздавайте `.output/public/` статическим сервером. Серверный Dockerfile из примера предназначен для обычной Nuxt-сборки.
