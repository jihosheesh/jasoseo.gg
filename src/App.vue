<script setup>
import { onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import {
  ArrowRight,
  Close,
  Delete,
  Document,
  EditPen,
  Files,
  MagicStick,
  Plus,
  UploadFilled,
} from "@element-plus/icons-vue";

const company = ref("");
const companyOptions = ref([]);
const jobTitle = ref("");
const jobs = ref([]);
const extraContext = ref("");
const questionCounter = ref(0);
const questions = ref([]);
const details = reactive({ duties: "", requirements: "", preferred: "" });
const uploadPreview = reactive({
  visible: false,
  url: "",
  status: "",
  loading: false,
  progress: 0,
});
const coachProgress = reactive({
  visible: false,
  loading: false,
  percentage: 0,
  label: "",
});
const questionTypes = [
  { value: "motive", label: "지원동기" },
  { value: "intro", label: "성장과정/자기소개" },
  { value: "competency", label: "직무역량/경험" },
  { value: "personality", label: "성격 장단점" },
  { value: "aspiration", label: "입사 후 포부" },
  { value: "teamwork", label: "팀워크/협업" },
  { value: "challenge", label: "도전/실패 경험" },
  { value: "etc", label: "기타" },
];
function setLegacyValue(id, value, eventName) {
  const element = document.getElementById(id);
  if (!element) return;
  element.value = value || "";
  if (eventName) element.dispatchEvent(new Event(eventName, { bubbles: true }));
}
function onCompanyChange(value) {
  setLegacyValue("ana-company", value, "change");
}
function onJobChange(value) {
  setLegacyValue("jd-title", value, "change");
  window.applyDetectedJob?.(value);
}
function onExtraContextChange(value) {
  setLegacyValue("coach-extra-context", value);
}
function addQuestion(type = "single") {
  if (type !== "single") return;
  questionCounter.value += 1;
  questions.value.push({
    id: questionCounter.value,
    type: "motive",
    question: "",
    answer: "",
  });
}
function removeQuestion(type, id) {
  if (type === "single")
    questions.value = questions.value.filter(
      (question) => question.id !== Number(id),
    );
}
function questionItems(type) {
  if (type !== "single") return [];
  return questions.value
    .filter((question) => question.answer.trim())
    .map((question, index) => {
      const typeInfo =
        questionTypes.find((item) => item.value === question.type) ||
        questionTypes.at(-1);
      return {
        idx: index + 1,
        question: question.question.trim(),
        answer: question.answer.trim(),
        typeValue: question.type,
        typeLabel: typeInfo.label,
        typePrompt: "",
      };
    });
}
function questionText(type) {
  return questionItems(type)
    .map(
      (question) =>
        `[문항 ${question.idx} — ${question.typeLabel}]\n${question.question ? `${question.question}\n` : ""}${question.answer}`,
    )
    .join("\n\n---\n\n");
}
function selectFile() {
  document.getElementById("job-post-file")?.click();
}
function clearJobPosting() {
  window.clearDetectedJobPosting?.();
}
function runAnalysis() {
  window.runCoachAgent?.();
}
function handleFileChange(event) {
  const file = event.target.files?.[0];
  if (file) window.analyzeJobPostingFile?.(file);
}
function resetJobPosting() {
  company.value = "";
  companyOptions.value = [];
  jobTitle.value = "";
  jobs.value = [];
  Object.assign(details, { duties: "", requirements: "", preferred: "" });
  Object.assign(uploadPreview, {
    visible: false,
    url: "",
    status: "",
    loading: false,
    progress: 0,
  });
}
onMounted(() => {
  window.StepUpUI = {
    setDetectedCompany(name) {
      const trimmed = (name || "").trim();
      companyOptions.value = trimmed ? [trimmed] : [];
      company.value = trimmed;
      setLegacyValue("ana-company", trimmed, "change");
    },
    setDetectedJobs(detectedJobs) {
      jobs.value = detectedJobs || [];
      jobTitle.value = jobs.value.length === 1 ? jobs.value[0].title : "";
      setLegacyValue("jd-title", jobTitle.value);
    },
    setJobDetails(job) {
      jobTitle.value = job?.title || "";
      details.duties = Array.isArray(job?.duties)
        ? job.duties.map((item) => `• ${item}`).join("\n")
        : "";
      details.requirements = Array.isArray(job?.requirements)
        ? job.requirements.map((item) => `• ${item}`).join("\n")
        : "";
      details.preferred = Array.isArray(job?.preferred)
        ? job.preferred.map((item) => `• ${item}`).join("\n")
        : "";
      setLegacyValue("jd-title", jobTitle.value);
      setLegacyValue("jd-duties", details.duties);
      setLegacyValue("jd-requirements", details.requirements);
      setLegacyValue("jd-preferred", details.preferred);
    },
    setPreview({ url }) {
      uploadPreview.visible = true;
      uploadPreview.url = url;
    },
    setExtractionStatus(message, loading, progress) {
      uploadPreview.status = message;
      uploadPreview.loading = loading;
      uploadPreview.progress = progress;
    },
    setCoachProgress(label, loading, percentage) {
      coachProgress.visible = true;
      coachProgress.label = label;
      coachProgress.loading = loading;
      coachProgress.percentage = percentage;
    },
    hideCoachProgress() {
      coachProgress.visible = false;
    },
    showReadabilityWarning() {
      ElMessage({
        message:
          "공고의 글씨가 작거나 표가 흐려 일부 항목을 정확히 읽기 어려울 수 있습니다. 추출 결과를 확인해 주세요.",
        type: "warning",
        duration: 6500,
        showClose: true,
        grouping: true,
      });
    },
    resetJobPosting,
    addQuestion,
    removeQuestion,
    ensureQuestion(type) {
      if (type === "single" && !questions.value.length) addQuestion(type);
    },
    getQuestionItems: questionItems,
    getQuestionText: questionText,
  };
  addQuestion();
});
</script>

<template>
  <el-container class="coach-shell">
    <el-header class="coach-header" height="72px">
      <div class="coach-header-inner">
        <a class="coach-brand" href="#top" aria-label="자소서.GG 홈"
          ><span class="coach-brand-mark"
            ><el-icon><EditPen /></el-icon></span
          ><span>자소서.GG</span></a
        >

        Í
      </div>
    </el-header>
    <el-main id="top" class="coach-main">
      <section class="coach-intro-panel" aria-labelledby="coach-title">
        <h1 id="coach-title">
          더 명확한 근거로,<br /><strong>더 설득력 있는 자소서.</strong>
        </h1>
      </section>
      <el-steps :active="0" simple class="coach-steps" aria-label="분석 흐름">
        <el-step title="공고 불러오기"
          ><template #icon
            ><el-icon><Files /></el-icon></template
        ></el-step>
        <el-step title="답변 입력"
          ><template #icon
            ><el-icon><Document /></el-icon></template
        ></el-step>
        <el-step title="분석 받기"
          ><template #icon
            ><el-icon><MagicStick /></el-icon></template
        ></el-step>
      </el-steps>
      <section id="tab-analysis" class="section active">
        <el-card
          id="job-intake-card"
          shadow="never"
          class="coach-card job-intake-card"
        >
          <template #header
            ><div class="card-heading">
              <div>
                <span class="card-kicker">01 / JOB POSTING</span>
                <h2>채용공고 불러오기</h2>
              </div>
            </div></template
          >
          <el-button
            id="job-upload-zone"
            class="job-upload-zone"
            plain
            @click="selectFile"
            ><el-icon class="job-upload-icon"><UploadFilled /></el-icon
            ><span
              ><strong>여기에 채용공고 이미지를 드래그해 놓으세요</strong
              ><small
                >파일 또는 브라우저 이미지 · JPG · PNG · WEBP · 최대 12MB</small
              ></span
            ></el-button
          >
          <input
            id="job-post-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            @change="handleFileChange"
          />
          <el-card
            v-if="uploadPreview.visible"
            shadow="never"
            class="job-image-preview"
            ><div class="job-preview-content">
              <el-image
                :src="uploadPreview.url"
                fit="cover"
                alt="업로드한 채용공고 미리보기"
              />
              <div class="job-progress-area">
                <div class="job-progress-copy">
                  <strong>{{
                    uploadPreview.loading
                      ? "채용공고를 읽고 있어요"
                      : "채용공고 분석 완료"
                  }}</strong
                  ><span role="status" aria-live="polite">{{
                    uploadPreview.status
                  }}</span>
                </div>
                <el-progress
                  :percentage="uploadPreview.progress"
                  :indeterminate="uploadPreview.loading"
                  :show-text="false"
                  :stroke-width="8"
                  :duration="2.2"
                  :color="uploadPreview.loading ? '#6b7df2' : '#63b591'"
                />
              </div>
            </div>
            <el-button type="danger" text @click="clearJobPosting"
              ><el-icon><Delete /></el-icon>이미지 제거</el-button
            ></el-card
          >
          <el-form label-position="top" class="job-fields"
            ><el-row :gutter="16"
              ><el-col :xs="24" :sm="12"
                ><el-form-item label="지원 회사"
                  ><el-select
                    v-model="company"
                    placeholder="공고 이미지를 먼저 올려주세요"
                    @change="onCompanyChange"
                    ><el-option
                      v-for="item in companyOptions"
                      :key="item"
                      :label="item"
                      :value="item" /></el-select></el-form-item></el-col
              ><el-col :xs="24" :sm="12"
                ><el-form-item label="지원 직무"
                  ><el-select
                    v-model="jobTitle"
                    :disabled="!jobs.length"
                    placeholder="공고 이미지를 먼저 올려주세요"
                    @change="onJobChange"
                    ><el-option
                      v-for="job in jobs"
                      :key="job.title"
                      :label="job.title"
                      :value="
                        job.title
                      " /></el-select></el-form-item></el-col></el-row
          ></el-form>
          <div
            id="job-extract-warning"
            class="job-extract-warning"
            hidden
          ></div>
          <input id="ana-company" type="hidden" /><input
            id="jd-title"
            type="hidden"
          /><textarea id="jd-duties" hidden></textarea
          ><textarea id="jd-requirements" hidden></textarea
          ><textarea id="jd-preferred" hidden></textarea>
        </el-card>
        <el-card shadow="never" class="coach-card job-details-card">
          <template #header
            ><div class="card-heading">
              <div>
                <span class="card-kicker">02 / ROLE CONTEXT</span>
                <h2>공고 상세</h2>
              </div>
            </div></template
          >
          <el-form label-position="top"
            ><el-row :gutter="16"
              ><el-col :xs="24" :md="12"
                ><el-form-item label="담당업무"
                  ><el-input
                    v-model="details.duties"
                    type="textarea"
                    :rows="6"
                    placeholder="공고 이미지를 읽으면 이곳에 채워집니다."
                    @input="
                      setLegacyValue('jd-duties', details.duties)
                    " /></el-form-item></el-col
              ><el-col :xs="24" :md="12"
                ><el-form-item label="필수역량 / 자격요건"
                  ><el-input
                    v-model="details.requirements"
                    type="textarea"
                    :rows="6"
                    placeholder="공고 이미지를 읽으면 이곳에 채워집니다."
                    @input="
                      setLegacyValue('jd-requirements', details.requirements)
                    " /></el-form-item></el-col></el-row
            ><el-form-item label="우대사항"
              ><el-input
                v-model="details.preferred"
                type="textarea"
                :rows="4"
                placeholder="공고 이미지를 읽으면 이곳에 채워집니다."
                @input="
                  setLegacyValue('jd-preferred', details.preferred)
                " /></el-form-item
          ></el-form>
        </el-card>
        <el-card shadow="never" class="coach-card answer-card">
          <template #header
            ><div class="card-heading">
              <div>
                <span class="card-kicker">03 / YOUR ANSWER</span>
                <h2>자소서 입력</h2>
              </div>
              <el-button type="primary" plain @click="addQuestion()"
                ><el-icon><Plus /></el-icon>문항 추가</el-button
              >
            </div></template
          >
          <el-card
            v-for="(question, index) in questions"
            :key="question.id"
            shadow="never"
            class="question-card"
            ><template #header
              ><div class="question-card-header">
                <span>문항 {{ index + 1 }}</span
                ><el-button
                  v-if="questions.length > 1"
                  text
                  type="danger"
                  aria-label="문항 삭제"
                  @click="removeQuestion('single', question.id)"
                  ><el-icon><Close /></el-icon
                ></el-button></div></template
            ><el-row :gutter="12"
              ><el-col :xs="24" :sm="8"
                ><el-select v-model="question.type" class="question-type"
                  ><el-option
                    v-for="type in questionTypes"
                    :key="type.value"
                    :label="type.label"
                    :value="type.value" /></el-select></el-col
              ><el-col :xs="24" :sm="16"
                ><el-input
                  v-model="question.question"
                  placeholder="문항 내용 입력 (예: 지원동기를 작성해주세요)" /></el-col></el-row
            ><el-input
              v-model="question.answer"
              type="textarea"
              :rows="9"
              resize="vertical"
              class="question-answer"
              placeholder="자소서 답변을 여기에 붙여넣으세요."
          /></el-card>
          <el-form label-position="top" class="context-form"
            ><el-form-item label="추가 맥락 (선택)"
              ><el-input
                v-model="extraContext"
                type="textarea"
                :rows="3"
                placeholder="예: 실제로 맡은 역할, 강조하고 싶은 강점, 수치로 표현하기 어려운 사정"
                @input="onExtraContextChange(extraContext)" /></el-form-item
          ></el-form>
          <textarea id="coach-extra-context" hidden></textarea>
          <div class="coach-agent-actions">
            <el-button
              id="btn-coach-agent"
              type="primary"
              size="large"
              @click="runAnalysis"
              >자소서 분석하기<el-icon class="el-icon--right"
                ><ArrowRight /></el-icon
            ></el-button>
          </div>
          <div v-if="coachProgress.visible" class="coach-progress-area">
            <div class="coach-progress-copy">
              <strong>{{ coachProgress.loading ? '자소서를 분석하고 있어요' : '분석 완료' }}</strong>
              <span role="status" aria-live="polite">{{ coachProgress.label }}</span>
            </div>
            <el-progress
              :percentage="coachProgress.percentage"
              :indeterminate="coachProgress.loading"
              :show-text="false"
              :stroke-width="8"
              :duration="2.2"
              :color="coachProgress.loading ? '#6b7df2' : '#63b591'" />
          </div>
          <div id="result1" class="result-box coach-result"></div>
        </el-card>
      </section>
    </el-main>
  </el-container>
</template>
