const asText = (value) => typeof value === "string" ? value.trim() : ""
const asList = (value) => Array.isArray(value) ? value : []
const asTextList = (value) => asList(value).map(asText).filter(Boolean)

export function extractJobPostingJson(raw) {
  if (raw && typeof raw === "object") return raw

  const text = asText(raw).replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
  const start = text.indexOf("{")
  const end = text.lastIndexOf("}")
  if (start < 0 || end <= start) throw new Error("채용공고 정보를 JSON으로 해석하지 못했습니다.")
  return JSON.parse(text.slice(start, end + 1))
}

export function normalizeJobPosting(raw) {
  const source = extractJobPostingJson(raw)
  const seen = new Set()
  const jobs = asList(source.jobs).map((job) => ({
    title: asText(job?.title),
    duties: asTextList(job?.duties),
    requirements: asTextList(job?.requirements),
    preferred: asTextList(job?.preferred),
  })).filter((job) => {
    const key = job.title.toLocaleLowerCase("ko-KR")
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 12)

  return {
    companyName: asText(source.companyName),
    jobs,
    warnings: asTextList(source.warnings).slice(0, 4),
  }
}

export function createJobPostingExtractionPrompt() {
  return `당신은 채용공고 이미지에서 지원 정보를 정확히 추출하는 에이전트입니다.

[작업]
1. 공고를 게시한 회사명을 추출합니다. 채용 플랫폼명이나 그룹 공통 채용 페이지명과 혼동하지 마세요.
2. 이미지에 명시된 채용 직무를 빠짐없이 분리합니다.
3. 각 직무에 직접 연결된 담당업무, 자격요건, 우대사항만 정리합니다.
4. 이미지에서 확인할 수 없는 내용은 추측하지 말고 빈 배열로 둡니다.
5. 모집 분야, 근무지, 경력 구분이 다르더라도 실질적으로 동일한 직무명은 하나로 합칩니다.

반드시 아래 형식의 JSON 객체만 출력하세요. 마크다운이나 추가 설명은 금지합니다.
{
  "companyName":"회사명",
  "jobs":[
    {
      "title":"이미지에 표시된 직무명",
      "duties":["담당업무"],
      "requirements":["자격요건"],
      "preferred":["우대사항"]
    }
  ],
  "warnings":["이미지가 잘렸거나 판독이 어려운 경우에만 설명"]
}`
}

export function createJobPostingRepairPrompt(raw) {
  return `아래 내용은 채용공고 이미지에서 추출한 결과이지만 JSON 형식이 깨졌습니다.
내용을 새로 추측하지 말고 유효한 JSON 객체로만 복구하세요.

[broken_output]
${raw}
[/broken_output]

출력 형식:
{"companyName":"회사명","jobs":[{"title":"직무명","duties":[],"requirements":[],"preferred":[]}],"warnings":[]}`
}
