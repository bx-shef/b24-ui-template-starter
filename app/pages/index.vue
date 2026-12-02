<script setup lang="ts">
import GitHubIcon from '@bitrix24/b24icons-vue/social/GitHubIcon'
import RocketIcon from '@bitrix24/b24icons-vue/main/RocketIcon'
import PaletteIcon from '@bitrix24/b24icons-vue/outline/PaletteIcon'
import SpeedMeterIcon from '@bitrix24/b24icons-vue/outline/SpeedMeterIcon'
import AppsIcon from '@bitrix24/b24icons-vue/solid/AppsIcon'
import CodeIcon from '@bitrix24/b24icons-vue/common-service/CodeIcon'
import ShieldCheckedIcon from '@bitrix24/b24icons-vue/outline/ShieldCheckedIcon'
import ArrowRightLIcon from '@bitrix24/b24icons-vue/outline/ArrowRightLIcon'
import { installGuide, sourceUrl } from '../utils/starterResources'
</script>

<template>
  <div>
    <B24PageHero
      title="Стартовый шаблон Nuxt"
      description="Готовая основа приложения на Nuxt и Bitrix24 UI. Собирайте быстрые и доступные интерфейсы из компонентов библиотеки."
      :links="[{
        label: 'Начать работу',
        color: 'air-primary',
        to: installGuide,
        target: '_blank',
        icon: ArrowRightLIcon,
        size: 'xl'
      }, {
        label: 'Использовать шаблон',
        to: sourceUrl,
        target: '_blank',
        icon: GitHubIcon,
        size: 'xl',
        color: 'air-secondary'
      }]"
    />

    <B24PageSection
      id="features"
      title="Всё для разработки на Nuxt"
      description="Шаблон объединяет инструменты разработки и компоненты Bitrix24 UI для приложений на Nuxt."
      :features="[{
        icon: RocketIcon,
        title: 'Готовое окружение',
        description: 'TypeScript, ESLint и Tailwind CSS уже настроены. После установки можно сразу писать код.'
      }, {
        icon: PaletteIcon,
        title: 'Единый стиль',
        description: 'Компоненты Bitrix24 UI используют общие отступы и цвета. Светлая и тёмная темы переключаются в шапке.'
      }, {
        icon: SpeedMeterIcon,
        title: 'Быстрая загрузка',
        description: 'Nuxt поддерживает серверный рендеринг, генерацию статических страниц и автоматическое разделение кода.'
      }, {
        icon: AppsIcon,
        title: 'Библиотека компонентов',
        description: 'Используйте готовые формы, навигацию и адаптивные блоки страниц. Цвета и оформление задаются через тему.'
      }, {
        icon: CodeIcon,
        title: 'Инструменты разработчика',
        description: 'Автоимпорты, горячее обновление модулей и проверка типов ускоряют работу над приложением.'
      }, {
        icon: ShieldCheckedIcon,
        title: 'Основа для роста',
        description: 'Добавляйте страницы и серверные обработчики по мере роста приложения. Nuxt управляет маршрутами, обработкой ошибок и метаданными.'
      }]"
    />

    <B24PageSection>
      <B24PageCTA
        title="Готовы создать приложение на Nuxt?"
        description="Откройте инструкцию по установке Bitrix24 UI или возьмите за основу код этого шаблона."
        variant="tinted-alt"
        :links="[{
          label: 'Начать разработку',
          to: installGuide,
          target: '_blank',
          icon: ArrowRightLIcon,
          color: 'air-primary'
        }, {
          label: 'Открыть на GitHub',
          to: sourceUrl,
          target: '_blank',
          icon: GitHubIcon,
          color: 'air-secondary'
        }]"
      />
    </B24PageSection>
  </div>
</template>
