import { createApp, nextTick } from "vue"
import * as supabase from "@supabase/supabase-js"

import App from "./App.vue"
import * as essayAgent from "./lib/essay-agent.js"
import * as jobPostingExtractor from "./lib/job-posting-extractor.js"
import "./styles.css"

window.supabase = supabase
window.StepUpEssayAgent = essayAgent
window.StepUpJobPostingExtractor = jobPostingExtractor

createApp(App).mount("#app")

await nextTick()

const legacyScript = document.createElement("script")
legacyScript.src = "/legacy.js"
legacyScript.defer = true
document.body.appendChild(legacyScript)
