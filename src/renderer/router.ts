import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import ArchitectView from './views/ArchitectView.vue'
import BrainstormView from './views/BrainstormView.vue'
import DecideView from './views/DecideView.vue'
import FrameFocusView from './views/FrameFocusView.vue'
import FrameView from './views/FrameView.vue'
import GeneratedOutputView from './views/GeneratedOutputView.vue'
import OverviewView from './views/OverviewView.vue'
import RequirementDetailView from './views/RequirementDetailView.vue'
import SettingsView from './views/SettingsView.vue'
import ShipView from './views/ShipView.vue'
import StoryboardView from './views/StoryboardView.vue'

export const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/overview' },
  { path: '/overview', name: 'overview', component: OverviewView },
  { path: '/frame', name: 'frame', component: FrameView },
  { path: '/frame/focus', name: 'frame-focus', component: FrameFocusView },
  { path: '/brainstorm', name: 'brainstorm', component: BrainstormView },
  { path: '/generated', name: 'generated', component: GeneratedOutputView },
  { path: '/requirement/:draftId', name: 'requirement-detail', component: RequirementDetailView },
  { path: '/decide', name: 'decide', component: DecideView },
  { path: '/architect', name: 'architect', component: ArchitectView },
  { path: '/storyboard', name: 'storyboard', component: StoryboardView },
  { path: '/ship', name: 'ship', component: ShipView },
  { path: '/settings', name: 'settings', component: SettingsView },
]

export function createAtlasRouter() {
  return createRouter({
    history: createWebHashHistory(),
    routes,
  })
}
