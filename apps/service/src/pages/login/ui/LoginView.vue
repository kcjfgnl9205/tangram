<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { RouteNames } from '@/app/router/router-name'
import { useAuthStore } from '@/entities/user'
import { signIn, getProfile } from '@/entities/user/api/auth'
import { Button, Input } from '@/shared/ui'
import { useToastStore } from '@/shared/stores/toast.store'

const { t } = useI18n()
const email = ref('')
const password = ref('')
const router = useRouter()
const authStore = useAuthStore()
const toast = useToastStore()
const { user, session, profile } = storeToRefs(authStore)

const handleSubmit = async () => {
  try {
    const { data, error } = await signIn(email.value, password.value)
    if (error) throw error

    if (data) {
      user.value = data.user
      session.value = data.session
      profile.value = await getProfile(data.user.id)

      toast.add(t('login.success'), 'success')
      router.push({ name: RouteNames.TANGRAM_LIST })
    }
  } catch (e: any) {
    toast.add(t('login.fail') + (e?.message ? `: ${e.message}` : ''), 'error')
    console.error(e)
  }
}

const handleSignUp = () => {
  router.push({ name: RouteNames.SIGNUP })
}
</script>

<template>
  <div class="flex flex-1 flex-col justify-center px-6 py-16">
    <div class="mx-auto w-full max-w-sm">
      <h2 class="text-center text-heading-md font-bold tracking-tight text-ink">
        {{ t('login.title') }}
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
          autocomplete="current-password"
          required
          :label="t('auth.field.password')"
          :placeholder="t('auth.placeholder.password')"
        />

        <Button type="submit" variant="btn-blue" class="mt-1 w-full">
          {{ t('login.button.submit') }}
        </Button>
      </form>

      <!-- 회원가입은 파괴적인 동작이 아니라 보조 경로다 — 강조색을 쓰지 않는다 -->
      <p class="mt-6 text-center text-body-sm text-ink-3">
        {{ t('auth.noAccount') }}
        <button
          type="button"
          class="ml-1 font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          @click="handleSignUp"
        >
          {{ t('login.button.signUp') }}
        </button>
      </p>
    </div>
  </div>
</template>
