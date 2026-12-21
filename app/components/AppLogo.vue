<script setup lang="ts">
import { project } from '../utils/project'
</script>

<template>
  <img v-if="project.logo" :src="project.logo" alt="" class="size-6 object-contain">
  <B24Icon v-else name="i-bx24-common-service-bitrix24" aria-hidden="true" class="size-6" />
  <span>{{ project.name }}</span>
</template>
