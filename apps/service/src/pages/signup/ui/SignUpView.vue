<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { RouteNames } from '@/app/router/router-name'
import { signUp } from '@/entities/user/api/auth'
import { Button, Input } from '@/shared/ui'
import { useToastStore } from '@/shared/stores/toast.store'

const { t } = useI18n()
const email = ref('')
const password = ref('')
const router = useRouter()
const toast = useToastStore()

const handleSubmit = async () => {
  try {
    const { data, error } = await signUp(email.value, password.value)
    if (error) throw error

    if (data) {
      toast.add(t('signUp.success'), 'success')
      router.push({ name: RouteNames.LOGIN })
    }
  } catch (e: any) {
    toast.add(t('signUp.fail') + (e?.message ? `: ${e.message}` : ''), 'error')
    console.error(e)
  }
}

const handleLogin = () => {
  router.push({ name: RouteNames.LOGIN })
}
</script>

<template>
  <div class="flex flex-1 flex-col justify-center px-6 py-16">
    <div class="mx-auto w-full max-w-sm">
      <h2 class="text-center text-heading-md font-bold tracking-tight text-ink">
        {{ t('signUp.title') }}
      </h2>

      <form class="mt-8 flex flex-col gap-5" @submit.prevent="handleSubmit">
        <Input
          v-model="email"
          type="email"
          name="email"
          autocomplete="email"
          required
          :label="t('auth.field.email')"
          :placeholder="t('auth.placeholder.email')"
        />
        <Input
          v-model="password"
          type="password"
          name="password"
          autocomplete="new-password"
          required
          :label="t('auth.field.password')"
          :placeholder="t('auth.placeholder.password')"
        />

        <Button type="submit" variant="btn-blue" class="mt-1 w-full">
          {{ t('signUp.button.submit') }}
        </Button>
      </form>

      <p class="mt-6 text-center text-body-sm text-ink-3">
        {{ t('auth.hasAccount') }}
        <button
          type="button"
          class="ml-1 font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          @click="handleLogin"
        >
          {{ t('signUp.button.login') }}
        </button>
      </p>
    </div>
  </div>
</template>
