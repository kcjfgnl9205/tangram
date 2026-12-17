<script setup lang="ts">
import { RouteNames } from '@/app/router/router-name'
import { useI18n } from 'vue-i18n'
import { useModalStore } from '@/shared/stores/modal.store'
import ContactModal from './ContactModal.vue'
import { Icon } from '@/shared/ui'
import { SHOP_ENABLED } from '@/shared/config/features'

const { t } = useI18n()
const modalStore = useModalStore()

const openContact = () => {
  modalStore.onOpen(ContactModal, {}, { transition: 'up', isBackgroundClose: true })
}
</script>

<template>
  <footer class="border-t border-border py-10 px-4 bg-muted/30">
    <div class="max-w-[1400px] mx-auto flex flex-col gap-8">
      <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
        <!-- 로고 + 설명 -->
        <div class="md:max-w-md">
          <div class="flex items-center gap-2 mb-3">
            <Icon icon="logo-icon" class="w-6 h-6" />
            <span class="text-body-lg font-semibold">Puzmu</span>
          </div>
          <p class="text-neutral-500 text-body-sm">{{ t('footer.description') }}</p>
        </div>

        <!-- 링크 — 게임으로 가는 길은 헤더가 맡고, 푸터는 읽을거리와 문의만 둔다 -->
        <nav class="flex items-center gap-6 flex-wrap text-body-sm text-neutral-500">
          <router-link
            :to="{ name: RouteNames.GUIDE }"
            class="hover:text-neutral-900 [&.router-link-active]:text-neutral-900"
          >
            {{ t('footer.guide') }}
          </router-link>
          <router-link
            :to="{ name: RouteNames.FAQ }"
            class="hover:text-neutral-900 [&.router-link-active]:text-neutral-900"
          >
            {{ t('footer.faq') }}
          </router-link>
          <!-- 구매처는 아직 공개 전이라 플래그가 꺼져 있다. 켜지면 여기 다시 나타난다 -->
          <router-link
            v-if="SHOP_ENABLED"
            :to="{ name: RouteNames.SHOP }"
            class="hover:text-neutral-900 [&.router-link-active]:text-neutral-900"
          >
            {{ t('footer.shop') }}
          </router-link>
          <button type="button" class="hover:text-neutral-900 cursor-pointer" @click="openContact">
            {{ t('footer.creator.contact') }}
          </button>
        </nav>
      </div>

      <div class="pt-6 text-center text-body-sm text-neutral-500">
        &copy; 2025 Puzmu. All rights reserved.
      </div>
    </div>
  </footer>
</template>
