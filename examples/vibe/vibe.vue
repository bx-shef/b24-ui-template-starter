<script setup lang="ts">
interface Deal { id: number, title: string }

const status = ref('Проверяем сеанс…')
const deals = ref<Deal[]>([])
const resize = useRuntimeConfig().public.vibeResize === true
const context = ref('')
const hasMore = ref(false)
const pending = ref(false)
const request = $fetch.create({ retry: 0, timeout: 20000, cache: 'no-store', redirect: 'error', mode: 'same-origin' })

function showError(error: unknown) {
  const code = error && typeof error === 'object' && 'statusCode' in error ? error.statusCode : 0
  if (code === 401 || code === 403) {
    deals.value = []
    hasMore.value = false
  }
  status.value = code === 401
    ? 'Откройте приложение заново из Битрикс24.'
    : code === 403 ? 'Нет доступа к данным.' : 'Не удалось получить данные приложения.'
}

async function updateHeight() {
  await nextTick()
  if (resize && window.parent !== window) {
    window.parent.postMessage({ type: 'vibe:resize', height: document.documentElement.scrollHeight }, 'https://vibecode.bitrix24.tech')
  }
}

async function loadMore() {
  if (pending.value || !hasMore.value) return
  pending.value = true
  try {
    const page = await request<{ result: Deal[], hasMore: boolean }>('/api/b24', {
      query: { op: 'search', entity: 'deals', offset: deals.value.length }
    })
    deals.value.push(...page.result)
    hasMore.value = page.hasMore && page.result.length > 0
    status.value = page.result.length ? '' : deals.value.length ? 'Больше сделок нет.' : 'Нет доступных сделок.'
  } catch (error) {
    showError(error)
  } finally {
    pending.value = false
    await updateHeight()
  }
}

onMounted(async () => {
  try {
    const { portal, bitrixUserId, entities } = await request<{ portal: string, bitrixUserId: string, entities: string[] }>('/api/b24', {
      query: { op: 'context' }
    })
    const placement = new URLSearchParams(window.location.search).get('placement')
    context.value = [portal, 'Сотрудник ' + bitrixUserId, placement].filter(Boolean).join(' · ')
    hasMore.value = entities.includes('deals')
    if (hasMore.value) await loadMore()
    else {
      status.value = 'Чтение сделок отключено'
      await updateHeight()
    }
  } catch (error) {
    showError(error)
  }
})
</script>

<template>
  <section class="p-6">
    <h1>Сделки в Битрикс24</h1>
    <p v-if="context">
      {{ context }}
    </p>
    <p role="status">
      {{ pending ? 'Загружаем сделки…' : status }}
    </p>
    <ul>
      <li v-for="deal in deals" :key="deal.id">
        {{ deal.id }} · {{ deal.title }}
      </li>
    </ul>
    <button v-if="hasMore" type="button" :disabled="pending" @click="loadMore">
      Загрузить ещё
    </button>
  </section>
</template>
