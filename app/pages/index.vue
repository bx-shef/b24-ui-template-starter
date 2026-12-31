<script setup lang="ts">
import StarterCodePanel from '../components/StarterCodePanel.vue'
import { forkUrl, installGuide, sourceUrl } from '../utils/starterResources'
</script>

<template>
  <div>
    <B24PageHero
      orientation="horizontal"
      :b24ui="{ container: 'lg:items-start lg:pb-10', wrapper: 'min-w-0' }"
      title="Стартовый шаблон Nuxt"
      description="Готовая основа приложения на Nuxt и Bitrix24 UI. Собирайте быстрые и доступные интерфейсы из компонентов библиотеки."
      :links="[{
        label: 'Как установить',
        color: 'air-primary',
        to: installGuide,
        target: '_blank',
        icon: 'i-bx24-outline-arrow-right-l',
        b24ui: { leadingIcon: 'order-last' },
        size: 'xl'
      }, ...(forkUrl ? [{
        label: 'Создать форк',
        to: forkUrl,
        target: '_blank',
        icon: 'i-bx24-social-github',
        b24ui: { leadingIcon: 'size-5!' },
        size: 'xl' as const,
        color: 'air-secondary' as const
      }] : [])]"
    >
      <StarterCodePanel />
    </B24PageHero>

    <B24PageSection
      id="features"
      :b24ui="{ container: 'lg:py-8' }"
      title="Всё для разработки на Nuxt"
      description="Шаблон объединяет инструменты разработки и компоненты Bitrix24 UI для приложений на Nuxt."
      :features="[{
        icon: 'i-bx24-outline-rocket',
        title: 'Готовое окружение',
        description: 'TypeScript, ESLint и Tailwind CSS уже настроены. После установки можно сразу писать код.'
      }, {
        icon: 'i-bx24-outline-palette',
        title: 'Единый стиль',
        description: 'Компоненты Bitrix24 UI используют общие отступы и цвета. Светлая и тёмная темы переключаются в шапке.'
      }, {
        icon: 'i-bx24-outline-stress',
        title: 'Быстрая загрузка',
        description: 'Nuxt поддерживает серверный рендеринг, генерацию статических страниц и автоматическое разделение кода.'
      }, {
        icon: 'i-bx24-outline-apps',
        title: 'Библиотека компонентов',
        description: 'Используйте готовые формы, навигацию и адаптивные блоки страниц. Цвета и оформление задаются через тему.'
      }, {
        icon: 'i-bx24-outline-developer-resources',
        title: 'Инструменты разработчика',
        description: 'Автоимпорты, горячее обновление модулей и проверка типов ускоряют работу над приложением.'
      }, {
        icon: 'i-bx24-outline-shield-checked',
        title: 'Основа для роста',
        description: 'Добавляйте страницы и серверные обработчики по мере роста приложения. Nuxt управляет маршрутами, обработкой ошибок и метаданными.'
      }]"
    />

    <B24PageSection :b24ui="{ container: 'lg:pt-8' }">
      <B24PageCTA
        :b24ui="{ container: 'lg:py-12' }"
        title="Готовы создать приложение на Nuxt?"
        description="Откройте инструкцию по установке Bitrix24 UI или возьмите за основу код этого шаблона."
        variant="tinted-alt"
        :links="[{
          label: 'Начать разработку',
          to: installGuide,
          target: '_blank',
          icon: 'i-bx24-outline-arrow-right-l',
          b24ui: { leadingIcon: 'order-last' },
          color: 'air-primary'
        }, ...(sourceUrl ? [{
          label: 'Открыть на GitHub',
          class: 'starter-source-link',
          to: sourceUrl,
          target: '_blank',
          icon: 'i-bx24-social-github',
          color: 'air-secondary' as const
        }] : [])]"
      />
    </B24PageSection>
  </div>
</template>
