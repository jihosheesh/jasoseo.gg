const SUPABASE_URL = "https://jytesdvgkjznkzrdbptm.supabase.co";
const JOB_POSTING_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
let detectedJobPosting = null;

const ANA_FRAMEWORK = `
[자소서.GG 평가 기준]
원문에 없는 사실·수치·성과·기업 정보는 절대 만들지 않는다.
아래 5개 항목은 각각 세부 체크리스트로 구성된다. 각 체크리스트 항목이 충족됐는지 하나씩 판단해서
"matched"에는 충족한 개수(정수)만 적는다. 100점 환산이나 백분율 계산은 절대 직접 하지 않는다 —
시스템이 matched 값을 받아 자동으로 환산하므로, 계산하려고 하면 오히려 틀린다.
matched만 적지 말고 reason에 어떤 체크리스트 항목을 충족·미충족했는지 각각 명시한다.

1. 질문 직접성·두괄식 (answerFirst) — 체크리스트 3개, matched는 0~3 중 하나:
   - 문항에서 묻는 모든 질문에 답했는가?
   - 첫 단락만 읽어도 결론이 보이는가?
   - 단락이 내용 단위로 2~3개 정도 명확히 구분되어 있는가?

2. 직무·기업 키워드 (jobCompany) — 체크리스트 2개, matched는 0~2 중 하나:
   - 직무·기업 핵심 키워드가 직접적으로 들어가 있는가?
   - 회사명만 바꿔도 다른 기업에 통하는 일반적인 내용은 아닌가?

3. STAR 경험 증명 (star) — 체크리스트 4개, matched는 0~4 중 하나:
   - Situation이 과도하게 길지 않은가?
   - Task에 (해결 과제뿐 아니라) 본인의 목표가 명확히 들어가 있는가?
   - Action에서 팀 전체 행동과 본인이 직접 한 행동이 구분되는가?
   - 단순 액티비티 나열이 아니라 본인의 판단·선택 방식이 드러나는가?

4. 성과·비교 기준 (outcome) — 체크리스트 2개, matched는 0~2 중 하나:
   - Result가 수치화(숫자, 기한, 범위, 오류 감소 등 검증 가능한 사실)되어 있는가?
   - 그 수치가 왜 좋은 결과인지 설명하는 이전 상태·목표·비교 기준이 함께 제시되는가?
   숫자·매출·성능 지표가 없다면 요구사항 반영률, 기한 내 완료, 기능 구현 수, 오류 감소, 처리 범위 등 실제 팩트에서 정량 성과를 찾을 수 있는지로 판단한다. 없는 수치는 만들지 말고 질문한다.

5. 면접 설명 가능성 (interview) — 체크리스트 2개, matched는 0~2 중 하나:
   - 서술된 모든 사실·역할·의사결정을 본인이 면접에서 구체적으로 설명할 수 있는 수준인가(지어낸 내용이 없는가)?
   - 문항별 요구(성장과정의 특정 사건, 장단점의 개선 사례, 구체적인 입사 후 포부 등)를 충족하는가?

overallScore(종합점수)는 시스템이 위 5개 항목의 matched 값을 환산해 평균으로 재계산하므로 신경 쓰지 않는다.
피드백은 원문 인용으로 근거를 제시하고, 추상적이라는 말 대신 비어 있는 질문·키워드·STAR 요소·비교 기준을 구체적으로 밝힌다.
`;

const esc = (value) =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const lines = (value) => esc(value).replace(/\n/g, "<br>");

const CLAUDE_REQUEST_TIMEOUT_MS = 90000;

async function postClaude(body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CLAUDE_REQUEST_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(SUPABASE_URL + "/functions/v1/claude-proxy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === "AbortError")
      throw new Error(
        "서버 응답이 너무 오래 걸려 요청을 중단했습니다. 잠시 후 다시 시도해주세요.",
      );
    throw new Error("서버에 연결하지 못했습니다. 네트워크 상태를 확인해주세요.");
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `서버 오류 (${response.status})`);
  }
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data.result || "";
}

// 자소서 진단 스키마는 강점·문제점·우선순위·문항별 코칭·최종 개선본·확인사항을
// 모두 채운 긴 한국어 응답을 요구한다. max_tokens: 6000으로는 답변이 중간에
// 잘려 JSON 파싱이 계속 실패하는 사례가 있어 여유 있게 올렸다. 모델이 더 일찍
// 끝내면 그만큼만 사용되므로 값을 높여도 비용·속도 손해는 없다.
async function callClaude(prompt) {
  return postClaude({ prompt, max_tokens: 12000 });
}

async function callClaudeVision(prompt, image) {
  return postClaude({
    prompt,
    max_tokens: 8000,
    temperature: 0,
    image,
    image_type: "image/jpeg",
  });
}

function getCoachAgentContext() {
  const questions = window.StepUpUI?.getQuestionItems?.("single") || [];
  return {
    company: {
      name: document.getElementById("ana-company")?.value || "",
      jobTitle: document.getElementById("jd-title")?.value.trim() || "",
    },
    jobPosting: {
      duties: document.getElementById("jd-duties")?.value.trim() || "",
      requirements:
        document.getElementById("jd-requirements")?.value.trim() || "",
      preferred: document.getElementById("jd-preferred")?.value.trim() || "",
    },
    additionalContext:
      document.getElementById("coach-extra-context")?.value.trim() || "",
    questions: questions.map((item) => ({
      question: item.question,
      answer: item.answer,
      type: item.typeValue,
      typeLabel: item.typeLabel,
    })),
  };
}

const JSON_REPAIR_ATTEMPTS = 2;

async function callCoachAgentJson(prompt) {
  const agent = window.StepUpEssayAgent;
  let raw = await callClaude(prompt);
  let lastError;
  for (let attempt = 0; attempt <= JSON_REPAIR_ATTEMPTS; attempt += 1) {
    try {
      return agent.normalizeCoachResult(raw);
    } catch (error) {
      lastError = error;
      if (attempt === JSON_REPAIR_ATTEMPTS) break;
      raw = await callClaude(agent.createJsonRepairPrompt(raw));
    }
  }
  throw lastError;
}

function renderCoachAgentResult(result) {
  const box = document.getElementById("result1");
  if (!box) return;
  const scoreTone =
    result.overallScore >= 80
      ? "good"
      : result.overallScore >= 60
        ? "watch"
        : "risk";
  const readiness =
    result.readiness.status === "needs_context" &&
    result.readiness.questions.length
      ? `<section class="coach-result-section coach-questions"><h4>추가로 알려주면 좋은 내용</h4><ol>${result.readiness.questions.map((question) => `<li>${lines(question)}</li>`).join("")}</ol></section>`
      : "";
  box.className = "result-box coach-result show";
  box.innerHTML = `
    <div class="coach-result-hero"><div class="coach-score ${scoreTone}"><strong>${result.overallScore}</strong><span>/ 100</span></div><div><span class="coach-agent-badge">검수 완료</span><h3>자소서 코치 진단</h3><p>${lines(result.summary || "분석이 완료되었습니다.")}</p></div></div>
    ${readiness}
    <section class="coach-result-section"><h4>평가 항목</h4><div class="coach-rubric-grid">${result.rubric.map((item) => {
      const isGood = item.matched === item.total;
      return `<article class="coach-rubric-item ${isGood ? "good" : "warn"}"><div><span>${esc(item.label)}</span><span class="coach-rubric-badge">${isGood ? "잘함" : "보완 필요"}</span></div><p class="coach-rubric-checklist">체크리스트 ${item.matched}/${item.total} 충족</p><p>${lines(item.reason)}</p></article>`;
    }).join("")}</div></section>
    ${result.strengths.length ? `<section class="coach-result-section"><h4>유지할 강점</h4><div class="coach-finding-list">${result.strengths.map((item) => `<article class="coach-finding strength"><blockquote>“${lines(item.quote)}”</blockquote><p>${lines(item.reason)}</p></article>`).join("")}</div></section>` : ""}
    ${result.issues.length ? `<section class="coach-result-section"><h4>근거 기반 개선점</h4><div class="coach-finding-list">${result.issues.map((item) => `<article class="coach-finding issue-${item.severity}"><span class="coach-severity">${item.severity === "high" ? "우선 수정" : item.severity === "low" ? "다듬기" : "개선 권장"}</span>${item.quote ? `<blockquote>“${lines(item.quote)}”</blockquote>` : ""}<p>${lines(item.reason)}</p><div class="coach-suggestion">${lines(item.suggestion)}</div></article>`).join("")}</div></section>` : ""}
    ${result.priorities.length ? `<section class="coach-result-section"><h4>수정 우선순위</h4><ol class="coach-priority-list">${result.priorities.map((item) => `<li><strong>${lines(item.title)}</strong><p>${lines(item.reason)}</p><span>${lines(item.action)}</span></li>`).join("")}</ol></section>` : ""}
    ${result.questionAnalyses.length ? `<section class="coach-result-section"><h4>문항별 코칭</h4><div class="coach-question-list">${result.questionAnalyses.map((item) => `<article><div><strong>${lines(item.question || "자소서 문항")}</strong><span>${item.score}점</span></div><p>${lines(item.feedback)}</p>${item.revisedAnswer ? `<div class="coach-revision"><b>개선안</b><p>${lines(item.revisedAnswer)}</p></div>` : ""}</article>`).join("")}</div></section>` : ""}
    ${result.finalDraft ? `<section class="coach-result-section"><h4>최종 개선본</h4><div class="coach-final-draft">${lines(result.finalDraft)}</div></section>` : ""}
    ${result.cautions.length ? `<section class="coach-result-section coach-cautions"><h4>확인 필요</h4><ul>${result.cautions.map((item) => `<li>${lines(item)}</li>`).join("")}</ul></section>` : ""}
  `;
}

async function runCoachAgent() {
  const agent = window.StepUpEssayAgent;
  const context = getCoachAgentContext();
  if (!context.questions.length) {
    alert(
      "자소서 내용을 입력해주세요. 문항 아래 답변란에 내용을 작성해주세요.",
    );
    return;
  }
  if (detectedJobPosting?.jobs.length && !context.company.jobTitle) {
    alert("감지된 직무 중 분석할 직무를 선택해주세요.");
    return;
  }
  const button = document.getElementById("btn-coach-agent");
  const box = document.getElementById("result1");
  button.disabled = true;
  button.textContent = "자소서 분석 중입니다…";
  box.className = "result-box coach-result";
  box.innerHTML = "";
  window.StepUpUI?.setCoachProgress("입력 맥락과 근거를 정리하고 있습니다", true, 15);
  try {
    const draft = await callCoachAgentJson(
      agent.createCoachAnalysisPrompt(context, ANA_FRAMEWORK),
    );
    window.StepUpUI?.setCoachProgress("초안을 검수하고 다듬고 있습니다", true, 60);
    const reviewed = await callCoachAgentJson(
      agent.createCoachReviewPrompt(context, draft),
    );
    window.StepUpUI?.setCoachProgress("분석이 끝났습니다", false, 100);
    renderCoachAgentResult(agent.validateCoachEvidence(reviewed, context));
  } catch (error) {
    box.className = "result-box coach-result show";
    box.textContent = "오류: " + error.message;
  } finally {
    window.StepUpUI?.hideCoachProgress();
    button.disabled = false;
    button.textContent = "자소서 분석하기";
  }
}

function prepareJobPostingImages(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("이미지 파일을 읽지 못했습니다."));
    reader.onload = (event) => {
      const image = new Image();
      image.onerror = () => reject(new Error("지원하지 않는 이미지입니다."));
      image.onload = () => {
        const longImage = image.height > image.width * 1.6;
        const sliceCount = longImage
          ? Math.min(3, Math.ceil(image.height / (image.width * 1.2)))
          : 1;
        const sliceHeight = Math.ceil(image.height / sliceCount);
        resolve(
          Array.from({ length: sliceCount }, (_, index) => {
            const y = Math.max(
              0,
              Math.round(
                index * sliceHeight - (index ? image.width * 0.08 : 0),
              ),
            );
            const height = Math.min(
              image.height - y,
              sliceHeight + (index ? Math.round(image.width * 0.08) : 0),
            );
            const scale = Math.min(2000 / image.width, 2400 / height, 2);
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(image.width * scale);
            canvas.height = Math.round(height * scale);
            canvas
              .getContext("2d")
              .drawImage(
                image,
                0,
                y,
                image.width,
                height,
                0,
                0,
                canvas.width,
                canvas.height,
              );
            return canvas.toDataURL("image/jpeg", 0.96);
          }),
        );
      };
      image.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function setExtractionStatus(message, loading = false, progress = 0) {
  window.StepUpUI?.setExtractionStatus(message, loading, progress);
}

function applyDetectedJob(title) {
  const job =
    detectedJobPosting?.jobs.find((item) => item.title === title) || null;
  window.StepUpUI?.setJobDetails(job);
}

function setDetectedJobs(jobs) {
  window.StepUpUI?.setDetectedJobs(jobs);
  if (jobs.length === 1) applyDetectedJob(jobs[0].title);
}

function clearDetectedJobPosting() {
  detectedJobPosting = null;
  const input = document.getElementById("job-post-file");
  const warning = document.getElementById("job-extract-warning");
  if (input) input.value = "";
  if (warning) {
    warning.hidden = true;
    warning.textContent = "";
  }
  window.StepUpUI?.resetJobPosting();
}

async function analyzeJobPostingFile(file) {
  const extractor = window.StepUpJobPostingExtractor;
  if (!file) return;
  if (!JOB_POSTING_IMAGE_TYPES.includes(file.type))
    throw new Error("JPG, PNG, WEBP 이미지만 올릴 수 있습니다.");
  if (file.size > 12 * 1024 * 1024)
    throw new Error("이미지는 12MB 이하로 올려주세요.");
  if (!extractor)
    throw new Error(
      "공고를 불러오지 못했습니다. 페이지를 새로고침해주세요.",
    );
  const warning = document.getElementById("job-extract-warning");
  const upload = document.getElementById("job-upload-zone");
  try {
    upload?.setAttribute("disabled", "");
    const images = await prepareJobPostingImages(file);
    window.StepUpUI?.setPreview({ url: images[0] });
    setExtractionStatus(
      images.length > 1
        ? `공고를 ${images.length}개 구간으로 확대해 읽고 있습니다…`
        : "회사와 모집 직무를 감지하고 있습니다…",
      true,
      14,
    );
    if (warning) warning.hidden = true;
    const parts = [];
    for (let index = 0; index < images.length; index += 1) {
      setExtractionStatus(
        `공고 ${index + 1}/${images.length} 구간의 작은 글씨를 읽고 있습니다…`,
        true,
        20 + Math.round((index / images.length) * 60),
      );
      const raw = await callClaudeVision(
        extractor.createJobPostingExtractionPrompt(),
        images[index].split(",")[1],
      );
      try {
        parts.push(extractor.normalizeJobPosting(raw));
      } catch {
        setExtractionStatus("추출 결과를 정리하고 있습니다…", true, 88);
        parts.push(
          extractor.normalizeJobPosting(
            await callClaude(extractor.createJobPostingRepairPrompt(raw)),
          ),
        );
      }
    }
    const merged = new Map();
    parts.forEach((part) =>
      part.jobs.forEach((job) => {
        const key = job.title.toLocaleLowerCase("ko-KR");
        const current = merged.get(key) || {
          title: job.title,
          duties: [],
          requirements: [],
          preferred: [],
        };
        ["duties", "requirements", "preferred"].forEach(
          (field) =>
            (current[field] = [...new Set([...current[field], ...job[field]])]),
        );
        merged.set(key, current);
      }),
    );
    detectedJobPosting = extractor.normalizeJobPosting({
      companyName: parts.map((part) => part.companyName).find(Boolean) || "",
      jobs: [...merged.values()],
      warnings: parts.flatMap((part) => part.warnings),
    });
    if (!detectedJobPosting.jobs.length)
      throw new Error(
        "이미지에서 모집 직무를 찾지 못했습니다. 공고 전체가 보이는 이미지로 다시 시도해주세요.",
      );
    window.StepUpUI?.setDetectedCompany(detectedJobPosting.companyName);
    setDetectedJobs(detectedJobPosting.jobs);
    setExtractionStatus(
      `${detectedJobPosting.companyName || "회사명 미확인"} · 직무 ${detectedJobPosting.jobs.length}개 감지 완료`,
      false,
      100,
    );
    const warnings = [...detectedJobPosting.warnings];
    if (!detectedJobPosting.companyName)
      warnings.unshift("회사명을 확인하지 못했습니다.");
    if (warning) {
      warning.textContent = warnings.join(" ");
      warning.hidden = !warnings.length;
    }
    if (
      warnings.some((item) =>
        /(?:작은 글씨|글씨가 작|판독|불명확|흐림|해상도|표 부분|표의 글자|식별)/u.test(
          item,
        ),
      )
    )
      window.StepUpUI?.showReadabilityWarning();
  } catch (error) {
    detectedJobPosting = null;
    setExtractionStatus("인식 실패 — " + error.message, false, 0);
    setDetectedJobs([]);
  } finally {
    upload?.removeAttribute("disabled");
  }
}

function droppedImageUrl(transfer) {
  const uri = transfer
    .getData("text/uri-list")
    .split(/\r?\n/)
    .find((line) => line && !line.startsWith("#"));
  if (uri) return uri;
  return (
    new DOMParser()
      .parseFromString(transfer.getData("text/html"), "text/html")
      .querySelector("img")?.src || ""
  );
}

async function fileFromUrl(url) {
  let imageUrl;
  try {
    imageUrl = new URL(url);
  } catch {
    throw new Error("드래그한 항목에서 이미지 주소를 찾지 못했습니다.");
  }
  if (!["http:", "https:"].includes(imageUrl.protocol))
    throw new Error("웹 이미지 주소만 불러올 수 있습니다.");
  let response;
  try {
    response = await fetch(imageUrl.href);
  } catch {
    throw new Error(
      "이 사이트의 이미지를 가져오지 못했습니다. 이미지를 저장한 뒤 파일로 드래그해 주세요.",
    );
  }
  if (!response.ok)
    throw new Error(`이미지를 불러오지 못했습니다. (${response.status})`);
  const blob = await response.blob();
  if (!JOB_POSTING_IMAGE_TYPES.includes(blob.type.toLowerCase()))
    throw new Error("JPG, PNG, WEBP 이미지만 불러올 수 있습니다.");
  return new File(
    [blob],
    imageUrl.pathname.split("/").pop() || "job-posting-image",
    { type: blob.type },
  );
}

function initJobPostingDropZone() {
  const card = document.getElementById("job-intake-card");
  const zone = document.getElementById("job-upload-zone");
  if (!card || !zone || card.dataset.dropReady) return;
  let dragDepth = 0;
  const supported = (transfer) =>
    ["Files", "text/uri-list", "text/html"].some((type) =>
      Array.from(transfer?.types || []).includes(type),
    );
  const toggle = (active) => {
    card.classList.toggle("is-dragging", active);
    zone.classList.toggle("is-dragging", active);
  };
  card.dataset.dropReady = "true";
  card.addEventListener("dragenter", (event) => {
    if (!supported(event.dataTransfer)) return;
    event.preventDefault();
    dragDepth += 1;
    toggle(true);
  });
  card.addEventListener("dragover", (event) => {
    if (!supported(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    toggle(true);
  });
  card.addEventListener("dragleave", (event) => {
    if (!supported(event.dataTransfer)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) toggle(false);
  });
  card.addEventListener("drop", async (event) => {
    if (!supported(event.dataTransfer)) return;
    event.preventDefault();
    dragDepth = 0;
    toggle(false);
    try {
      await analyzeJobPostingFile(
        event.dataTransfer.files?.[0] ||
          (await fileFromUrl(droppedImageUrl(event.dataTransfer))),
      );
    } catch (error) {
      alert(error.message || "이미지를 불러오지 못했습니다.");
    }
  });
}

window.analyzeJobPostingFile = analyzeJobPostingFile;
window.clearDetectedJobPosting = clearDetectedJobPosting;
window.applyDetectedJob = applyDetectedJob;
window.runCoachAgent = runCoachAgent;
initJobPostingDropZone();
