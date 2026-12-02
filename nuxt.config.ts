export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'Стартовый шаблон Nuxt · Bitrix24 UI',
      meta: [
        {
          name: 'description',
          content:
            'Готовая основа приложения на Nuxt и Bitrix24 UI. Собирайте быстрые и доступные интерфейсы из компонентов библиотеки.'
        },
        { property: 'og:title', content: 'Стартовый шаблон Nuxt · Bitrix24 UI' },
        {
          property: 'og:description',
          content:
            'Готовая основа приложения на Nuxt и Bitrix24 UI. Собирайте быстрые и доступные интерфейсы из компонентов библиотеки.'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' },
        { property: 'og:site_name', content: 'Bitrix24 UI' },
        { property: 'og:image', content: 'https://starter.templates.bx-shef.by/og.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Стартовый шаблон Nuxt · Bitrix24 UI' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      script: [
        {
          type: 'application/ld+json',
          textContent:
            '{"@context": "https://schema.org", "@type": "WebSite", "name": "Стартовый шаблон Nuxt · Bitrix24 UI", "url": "https://starter.templates.bx-shef.by/", "description": "Готовая основа приложения на Nuxt и Bitrix24 UI. Собирайте быстрые и доступные интерфейсы из компонентов библиотеки.", "inLanguage": "ru"}'
        }
      ]
    }
  },
  css: ['~/main.css']
})
