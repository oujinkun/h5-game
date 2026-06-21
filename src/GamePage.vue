<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { knowledgeItems } from './data/knowledge'
import { createLevelCards, formatTime, isMatchedPair } from './utils/game'

const STAGE = {
  LOGIN: 'login',
  GAME: 'game',
  RESULT: 'result',
}

const PAIR_COUNT = 10

const phone = ref('')
const stage = ref(STAGE.LOGIN)
const cards = ref([])
const selectedIds = ref([])
const score = ref(0)
const correctCount = ref(0)
const wrongCount = ref(0)
const elapsedSeconds = ref(0)
const feedback = ref('')
const isLocked = ref(false)
const timerId = ref(null)
const pairTotal = ref(0)
let audioContext = null

const formattedTime = computed(() => formatTime(elapsedSeconds.value))
const remainingPairs = computed(() => Math.max(pairTotal.value - correctCount.value, 0))
const canStart = computed(() => phone.value.trim().length >= 4)
const reward = computed(() => {
  if (score.value >= 100) {
    return {
      level: 'perfect',
      label: '100分奖励',
      title: '满分专家',
      message: '全场知识点精准命中，组包记忆力拉满。',
    }
  }

  if (score.value >= 90) {
    return {
      level: 'excellent',
      label: '90分奖励',
      title: '优秀搭档',
      message: '关键配对很稳，已经具备优秀推荐思路。',
    }
  }

  if (score.value >= 80) {
    return {
      level: 'great',
      label: '80分奖励',
      title: '闯关成功',
      message: '基础知识掌握不错，继续刷题会更熟练。',
    }
  }

  return null
})

function clearTimer() {
  if (timerId.value) {
    window.clearInterval(timerId.value)
    timerId.value = null
  }
}

function startTimer() {
  clearTimer()
  timerId.value = window.setInterval(() => {
    elapsedSeconds.value += 1
  }, 1000)
}

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext

  if (!AudioContextClass) {
    return null
  }

  if (!audioContext) {
    audioContext = new AudioContextClass()
  }

  if (audioContext.state === 'suspended') {
    audioContext.resume()
  }

  return audioContext
}

function playToneSequence(notes) {
  const context = getAudioContext()

  if (!context) {
    return
  }

  const baseTime = context.currentTime

  notes.forEach((note, index) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const start = baseTime + index * 0.08
    const end = start + note.duration

    oscillator.type = note.type || 'sine'
    oscillator.frequency.setValueAtTime(note.frequency, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(note.volume, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)

    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(start)
    oscillator.stop(end + 0.02)
  })
}

function playSuccessSound() {
  playToneSequence([
    { frequency: 523.25, duration: 0.11, volume: 0.08 },
    { frequency: 659.25, duration: 0.12, volume: 0.075 },
    { frequency: 783.99, duration: 0.14, volume: 0.07 },
  ])
}

function playFailSound() {
  playToneSequence([
    { frequency: 220, duration: 0.13, volume: 0.06, type: 'triangle' },
    { frequency: 164.81, duration: 0.16, volume: 0.05, type: 'triangle' },
  ])
}

function resetRound() {
  const nextCards = createLevelCards(knowledgeItems, PAIR_COUNT)

  cards.value = nextCards
  selectedIds.value = []
  score.value = 0
  correctCount.value = 0
  wrongCount.value = 0
  elapsedSeconds.value = 0
  feedback.value = ''
  isLocked.value = false
  pairTotal.value = nextCards.length / 2
}

function startGame() {
  if (!canStart.value) {
    feedback.value = '请输入手机号后开始'
    return
  }

  resetRound()
  stage.value = STAGE.GAME
  startTimer()
}

function restartGame() {
  resetRound()
  stage.value = STAGE.GAME
  startTimer()
}

function backToLogin() {
  clearTimer()
  stage.value = STAGE.LOGIN
  feedback.value = ''
}

function finishGame() {
  clearTimer()
  stage.value = STAGE.RESULT
  feedback.value = ''
}

function cardClass(card) {
  return {
    selected: card.selected,
    matched: card.matched,
    disabled: isLocked.value,
  }
}

function selectCard(card) {
  if (isLocked.value || card.matched || card.selected || stage.value !== STAGE.GAME) {
    return
  }

  card.selected = true
  selectedIds.value.push(card.id)
  feedback.value = ''

  if (selectedIds.value.length === 2) {
    resolveSelection()
  }
}

function resolveSelection() {
  const [firstId, secondId] = selectedIds.value
  const firstCard = cards.value.find((card) => card.id === firstId)
  const secondCard = cards.value.find((card) => card.id === secondId)

  isLocked.value = true

  if (isMatchedPair(firstCard, secondCard)) {
    playSuccessSound()

    window.setTimeout(() => {
      firstCard.matched = true
      secondCard.matched = true
      firstCard.selected = false
      secondCard.selected = false
      selectedIds.value = []
      score.value += 10
      correctCount.value += 1
      feedback.value = `匹配正确：${firstCard.category}`
      isLocked.value = false

      if (correctCount.value === pairTotal.value) {
        window.setTimeout(finishGame, 500)
      }
    }, 280)
    return
  }

  wrongCount.value += 1
  score.value = Math.max(score.value - 2, 0)
  feedback.value = '再想想'
  playFailSound()

  window.setTimeout(() => {
    if (firstCard) firstCard.selected = false
    if (secondCard) secondCard.selected = false
    selectedIds.value = []
    isLocked.value = false
  }, 760)
}

onBeforeUnmount(clearTimer)
</script>

<template>
  <main class="app-shell">
    <section v-if="stage === STAGE.LOGIN" class="screen login-screen">
      <div class="brand-mark" aria-hidden="true">
        <span class="brand-cross"></span>
      </div>
      <p class="eyebrow">内部游戏</p>
      <h1>专业知识消消乐</h1>
      <p class="lead">从《口袋书》组包知识中抽题，匹配商品、病种、记忆口诀和组包组合。</p>

      <form class="login-form" @submit.prevent="startGame">
        <label for="phone">手机号</label>
        <input
          id="phone"
          v-model.trim="phone"
          inputmode="tel"
          maxlength="11"
          placeholder="请输入手机号"
          type="tel"
        />
        <button type="submit" :disabled="!canStart">开始游戏</button>
      </form>

      <p v-if="feedback" class="form-tip">{{ feedback }}</p>
      <p class="source-note">本轮题库：5月中西成药组包，共 {{ knowledgeItems.length }} 个组包案例</p>
    </section>

    <section v-else-if="stage === STAGE.GAME" class="screen game-screen">
      <header class="game-header">
        <div>
          <p class="eyebrow">训练中</p>
          <h1>知识配对</h1>
        </div>
        <button class="ghost-button" type="button" @click="backToLogin">退出</button>
      </header>

      <div class="stats-bar" aria-label="游戏数据">
        <div>
          <span>分数</span>
          <strong>{{ score }}</strong>
        </div>
        <div>
          <span>用时</span>
          <strong>{{ formattedTime }}</strong>
        </div>
        <div>
          <span>剩余</span>
          <strong>{{ remainingPairs }}</strong>
        </div>
      </div>

      <p class="player-line">学员：{{ phone }}</p>
      <div class="feedback-line" :class="{ show: feedback }">{{ feedback || '选择两张有关联的卡片' }}</div>

      <div class="card-grid">
        <button
          v-for="card in cards"
          :key="card.id"
          class="game-card"
          :class="[cardClass(card), `tone-${card.tone}`]"
          type="button"
          :disabled="card.matched || isLocked"
          @click="selectCard(card)"
        >
          <span class="card-icon" aria-hidden="true">{{ card.icon }}</span>
          <span class="card-type">{{ card.type }}</span>
          <span class="card-title">{{ card.title }}</span>
          <strong>{{ card.text }}</strong>
          <small v-if="card.meta">{{ card.meta }}</small>
        </button>
      </div>
    </section>

    <section v-else class="screen result-screen">
      <div class="brand-mark" aria-hidden="true">
        <span class="brand-cross"></span>
      </div>
      <p class="eyebrow">训练完成</p>
      <h1>本轮结算</h1>

      <div class="result-score">
        <span>最终得分</span>
        <strong>{{ score }}</strong>
      </div>

      <div v-if="reward" class="reward-celebration" :class="`reward-${reward.level}`">
        <span v-for="spark in 10" :key="spark" class="reward-spark"></span>
        <div class="reward-medal">
          <span>{{ reward.label }}</span>
          <strong>{{ reward.title }}</strong>
        </div>
        <p>{{ reward.message }}</p>
      </div>

      <div class="result-grid">
        <div>
          <span>用时</span>
          <strong>{{ formattedTime }}</strong>
        </div>
        <div>
          <span>正确</span>
          <strong>{{ correctCount }}</strong>
        </div>
        <div>
          <span>错误</span>
          <strong>{{ wrongCount }}</strong>
        </div>
      </div>

      <div class="actions">
        <button type="button" @click="restartGame">再来一局</button>
        <button class="ghost-button" type="button" @click="backToLogin">返回登录</button>
      </div>
    </section>
  </main>
</template>
