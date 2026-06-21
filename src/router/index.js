import { createRouter, createWebHistory } from 'vue-router'
import GamePage from '../GamePage.vue'
import QrPage from '../pages/QrPage.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: GamePage,
    },
    {
      path: '/game',
      name: 'game',
      component: GamePage,
    },
    {
      path: '/qr',
      name: 'qr',
      component: QrPage,
    },
  ],
})
