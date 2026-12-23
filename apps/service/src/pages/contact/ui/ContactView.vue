<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { createContact } from '@/entities/contact/api/contacts'
import { Button, Input, Textarea } from '@/shared/ui'
import type { ContactUpdate } from '@/shared/types'

const { t } = useI18n()

const empty = (): ContactUpdate => ({ email: '', title: '', contents: '' })

const payload = ref<ContactUpdate>(empty())
const errorMessage = ref<ContactUpdate>(empty())
const submitting = ref(false)
/** 보낸 뒤 폼 위에 알린다 — 페이지에서는 alert 로 흐름을 끊지 않는다 */
const sent = ref(false)

const handleSubmit = async () => {
  sent.value = false
  errorMessage.value = empty()

  if (!payload.value.email.trim()) errorMessage.value.email = t('contact.errorMessage.email')
  if (!payload.value.title.trim()) errorMessage.value.title = t('contact.errorMessage.title')
  if (!payload.value.contents.trim())
    errorMessage.value.contents = t('contact.errorMessage.contents')

  if (Object.values(errorMessage.value).some(Boolean)) return

  try {
    submitting.value = true
    const response = await createContact(payload.value)
    if (!response) throw new Error('Error')

    sent.value = true
    payload.value = empty()
  } catch (e) {
    console.error(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto w-full max-w-[560px] px-5 pt-12 pb-20">
    <h1 class="text-heading-lg font-bold tracking-[-0.035em] text-ink">
      {{ t('contact.title') }}
    </h1>
    <p class="mt-2 text-body-md text-ink-3">{{ t('contact.description') }}</p>

    <p
      v-if="sent"
      class="mt-6 rounded-control bg-surface-sub px-4 py-3 text-body-md font-semibold text-ink"
      role="status"
    >
      {{ t('contact.successMessage.success') }}
    </p>

    <form class="mt-8 space-y-5" novalidate @submit.prevent="handleSubmit">
      <Input
        v-model="payload.email"
        type="email"
        :label="t('contact.card.email')"
        required
        placeholder="your@mail.com"
        class="w-full"
        :error="errorMessage.email"
      />
      <Input
        v-model="payload.title"
        type="text"
        :label="t('contact.card.title')"
        required
        :placeholder="t('contact.card.titlePlaceholder')"
        class="w-full"
        :error="errorMessage.title"
      />
      <Textarea
        v-model="payload.contents"
        :label="t('contact.card.contents')"
        :placeholder="t('contact.card.contentsPlaceholder')"
        required
        :error="errorMessage.contents"
      />

      <div class="flex w-full justify-center pt-2">
        <Button type="submit" variant="btn-blue" :is-loading="submitting">
          {{ t('contact.card.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
