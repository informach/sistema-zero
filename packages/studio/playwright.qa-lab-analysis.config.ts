import { defineConfig } from '@playwright/test'
import lab from './playwright.python-multiplayer-lab.config'

export default defineConfig({ ...lab, testMatch: 'qa-lab-analysis-timeline.spec.ts', outputDir: '../../.cache/python-multiplayer-lab-browser' })
