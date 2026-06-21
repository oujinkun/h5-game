<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import QRCode from 'qrcode'

const router = useRouter()
const canvasRef = ref(null)
const errorMessage = ref('')
const copyMessage = ref('')
const gameUrl = computed(() => {
  const gamePath = router.resolve({ name: 'home' }).href

  return new URL(gamePath, window.location.origin).toString()
})

async function renderQrCode() {
  await nextTick()

  if (!canvasRef.value) {
    return
  }

  try {
    await QRCode.toCanvas(canvasRef.value, gameUrl.value, {
      width: 240,
      margin: 2,
      color: {
        dark: '#146140',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
  } catch (error) {
    errorMessage.value = '二维码生成失败，请刷新页面重试'
  }
}

async function copyGameUrl() {
  copyMessage.value = ''

  try {
    await navigator.clipboard.writeText(gameUrl.value)
    copyMessage.value = '链接已复制'
    return
  } catch (error) {
    const input = document.createElement('input')
    input.value = gameUrl.value
    input.setAttribute('readonly', '')
    input.style.position = 'fixed'
    input.style.opacity = '0'
    document.body.appendChild(input)
    input.select()
    document.execCommand('copy')
    document.body.removeChild(input)
    copyMessage.value = '链接已复制'
  }
}

onMounted(renderQrCode)
watch(gameUrl, renderQrCode)
</script>

<template>
  <main class="app-shell qr-shell">
    <section class="screen qr-screen">
      <div class="brand-mark" aria-hidden="true">
        <span class="brand-cross"></span>
      </div>
      <p class="eyebrow">手机访问</p>
      <h1>专业知识消消乐</h1>

      <div class="qr-panel">
        <canvas ref="canvasRef" class="qr-canvas" aria-label="游戏首页二维码"></canvas>
      </div>

      <p class="qr-action">微信扫码进入游戏</p>
      <p class="qr-url">{{ gameUrl }}</p>
      <button class="qr-copy-button" type="button" @click="copyGameUrl">复制游戏链接</button>
      <p v-if="copyMessage" class="copy-tip">{{ copyMessage }}</p>
      <p v-if="errorMessage" class="form-tip">{{ errorMessage }}</p>
    </section>
  </main>
</template>
