<script setup lang="ts">
import { useColorMode } from '@bxshefby/b24ui-nuxt/composables/color-mode/useColorMode'
import { ru } from '@bxshefby/b24ui-nuxt/locale'
import DocumentationMenu from './components/DocumentationMenu.vue'
import AppLogo from './components/AppLogo.vue'
import ProjectFooter from './components/ProjectFooter.vue'
import TemplateMenu from './components/TemplateMenu.vue'
import { project } from './utils/project'
import { sourceUrl } from './utils/starterResources'

const colorMode = useColorMode()
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const route = useRoute()
const canonical = computed(() => project.siteUrl ? new URL(route.path, project.siteUrl).href : undefined)
useHead(() => ({
  link: canonical.value ? [{ rel: 'canonical', href: canonical.value }] : [],
  meta: [{ name: 'theme-color', content: colorMode.value === 'dark' ? '#18181b' : project.pwa.themeColor }]
}))
useSeoMeta({ ogUrl: () => canonical.value })
</script>

<template>
  <B24App :locale="ru">
    <B24Header :toggle="false" class="starter-header">
      <template #left>
        <NuxtLink to="/" class="starter-brand" :aria-label="project.name + ' — на главную'">
          <AppLogo />
        </NuxtLink>
        <TemplateMenu v-if="project.showTemplateMenu" />
      </template>
      <template #right>
        <DocumentationMenu />
        <B24ColorModeButton class="starter-theme-switch" size="sm" :label="mounted && colorMode.value === 'dark' ? 'Тёмная' : 'Светлая'" :aria-label="mounted && colorMode.value === 'dark' ? 'Тёмная — Переключить на светлую тему' : 'Светлая — Переключить на тёмную тему'" :b24ui="{ label: 'starter-header-label' }" />
        <B24Button v-if="project.repositoryUrl" icon="i-bx24-social-github" color="air-tertiary-no-accent" aria-label="GitHub" :to="sourceUrl" target="_blank" size="sm" />
      </template>
    </B24Header>
    <B24Main class="starter-main"><NuxtPage /></B24Main>
    <ProjectFooter />
  </B24App>
</template>
