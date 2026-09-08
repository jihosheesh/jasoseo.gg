import { createApp, nextTick } from "vue"
import {
  ElButton,
  ElCard,
  ElCol,
  ElContainer,
  ElForm,
  ElFormItem,
  ElHeader,
  ElIcon,
  ElImage,
  ElInput,
  ElMain,
  ElOption,
  ElProgress,
  ElRow,
  ElSelect,
  ElStep,
  ElSteps,
  ElTag,
} from "element-plus"
import "element-plus/dist/index.css"

import App from "./App.vue"
import * as essayAgent from "./lib/essay-agent.js"
import * as jobPostingExtractor from "./lib/job-posting-extractor.js"
import "./styles.css"

window.StepUpEssayAgent = essayAgent
window.StepUpJobPostingExtractor = jobPostingExtractor

const app = createApp(App)
;[
  ElButton, ElCard, ElCol, ElContainer, ElForm, ElFormItem, ElHeader, ElIcon,
  ElImage, ElInput, ElMain, ElOption, ElProgress, ElRow, ElSelect, ElStep,
  ElSteps, ElTag,
].forEach(component => app.use(component))
app.mount("#app")

await nextTick()

const legacyScript = document.createElement("script")
// `legacy.js` lives in Vite's public directory. Use Vite's configured base
// path so this continues to load when the app is hosted below a subdirectory.
legacyScript.src = `${import.meta.env.BASE_URL}legacy.js`
window.StepUpLegacyReady = new Promise((resolve, reject) => {
  legacyScript.addEventListener("load", resolve, { once: true })
  legacyScript.addEventListener("error", () => reject(new Error("로그인 기능을 불러오지 못했습니다.")), { once: true })
})
document.body.appendChild(legacyScript)
