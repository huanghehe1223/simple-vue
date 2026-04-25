import { createRouter, createWebHistory } from 'vue-router'
import ChestAuth from './pages/ChestAuth.vue'
import ChestClassification from './pages/ChestClassification.vue'
import ChestClassificationResult from './pages/ChestClassificationResult.vue'
import ChestSegmentation from './pages/ChestSegmentation.vue'
import ChestSegmentationResult from './pages/ChestSegmentationResult.vue'
import ChestReport from './pages/ChestReport.vue'
import ChestReportResult from './pages/ChestReportResult.vue'
import ChestRecords from './pages/ChestRecords.vue'
import PageNotFound from './pages/PageNotFound.vue'

const routerHistory = createWebHistory()

const router = createRouter({
  scrollBehavior(to) {
    if (to.hash) {
      window.scroll({ top: 0 })
    } else {
      document.querySelector('html').style.scrollBehavior = 'auto'
      window.scroll({ top: 0 })
      document.querySelector('html').style.scrollBehavior = ''
    }
  },
  history: routerHistory,
  routes: [
    {
      path: '/',
      redirect: '/auth'
    },
    {
      path: '/auth',
      component: ChestAuth
    },
    {
      path: '/classification',
      component: ChestClassification
    },
    {
      path: '/classresult',
      component: ChestClassificationResult
    },
    {
      path: '/segmentation',
      component: ChestSegmentation
    },
    {
      path: '/segmentationresult',
      component: ChestSegmentationResult
    },
    {
      path: '/report',
      component: ChestReport
    },
    {
      path: '/reportresult',
      component: ChestReportResult
    },
    {
      path: '/records',
      component: ChestRecords
    },
    {
      path: '/:pathMatch(.*)*',
      component: PageNotFound
    }
  ]
})

export default router
