const MATCH_MODES = ['product-disease', 'product-memory', 'category-combo']

const CARD_TYPE_META = {
  商品: { icon: '药', tone: 'emerald' },
  病种: { icon: '症', tone: 'coral' },
  记忆: { icon: '记', tone: 'amber' },
  组包: { icon: '包', tone: 'blue' },
  组合: { icon: '合', tone: 'violet' },
}

export function uniqueProducts(products) {
  return [...new Set(products.filter(Boolean))]
}

export function productCombo(products) {
  return uniqueProducts(products).join(' + ')
}

export function shuffle(items) {
  return [...items]
    .map((item) => ({ item, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ item }) => item)
}

function buildPair(item, index) {
  const mode = MATCH_MODES[index % MATCH_MODES.length]
  const pairId = `${item.id}-${mode}`
  const combo = productCombo(item.products)
  const primaryProduct = uniqueProducts(item.products)[0]

  const common = {
    pairId,
    packageId: item.id,
    disease: item.disease,
    category: item.category,
    reason: item.reason,
  }

  if (mode === 'product-disease') {
    return [
      {
        ...common,
        id: `${pairId}-product`,
        type: '商品',
        title: '商品名称',
        text: primaryProduct,
        meta: item.category,
      },
      {
        ...common,
        id: `${pairId}-disease`,
        type: '病种',
        title: '适用病种',
        text: item.disease,
        meta: item.category,
      },
    ]
  }

  if (mode === 'product-memory') {
    return [
      {
        ...common,
        id: `${pairId}-combo`,
        type: '商品',
        title: '商品组合',
        text: combo,
        meta: item.disease,
      },
      {
        ...common,
        id: `${pairId}-memory`,
        type: '记忆',
        title: '一句话记忆',
        text: item.memory,
        meta: item.category,
      },
    ]
  }

  return [
    {
      ...common,
      id: `${pairId}-category`,
      type: '组包',
      title: '组包类别',
      text: item.category,
      meta: item.disease,
    },
    {
      ...common,
      id: `${pairId}-products`,
      type: '组合',
      title: '商品组合',
      text: combo,
      meta: item.disease,
    },
  ]
}

export function createLevelCards(items, pairCount = 8) {
  const selectedItems = shuffle(items).slice(0, pairCount)
  const cards = selectedItems.flatMap((item, index) => buildPair(item, index))

  return shuffle(cards).map((card) => ({
    ...card,
    ...CARD_TYPE_META[card.type],
    matched: false,
    selected: false,
  }))
}

export function isMatchedPair(firstCard, secondCard) {
  return Boolean(firstCard && secondCard && firstCard.id !== secondCard.id && firstCard.pairId === secondCard.pairId)
}

export function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
