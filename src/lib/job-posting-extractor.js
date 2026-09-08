const asText = (value) => typeof value === "string" ? value.trim() : ""
const asList = (value) => Array.isArray(value) ? value : []
const asTextList = (value) => asList(value).map(asText).filter(Boolean)
const isRecruitmentLabel = (title) => /^(?:신입(?:사원)?|경력(?:직)?|인턴(?:십)?|계약직|공채|채용|전문직|일반직|연구직|기술직)(?:\s*(?:모집|채용|전형))?$/u.test(title)
const isEducationLabel = (title) => /^(?:(?:고졸|전문학사|학사|석사|박사|대졸)(?:\s*(?:\/|·|,)?\s*(?:고졸|전문학사|학사|석사|박사|대졸))*(?:\s*(?:이상|예정))?)$/u.test(title)
const isEducationRecruitmentComposite = (title) => {
  const normalized = asText(title).replace(/\s+/g, " ")
  const hasEducation = /(?:고졸|전문학사|학사|석사|박사|대졸)/u.test(normalized)
  const hasEmploymentClass = /(?:신입(?:사원)?|경력(?:직|사원)?|인턴(?:십)?|계약직|전문직|일반직|연구직|기술직)/u.test(normalized)
  return hasEducation && hasEmploymentClass
}
const isEmploymentCategoryLabel = (title) => /^(?:(?:신입(?:사원)?|경력(?:직|사원)?|인턴(?:십)?|계약직|전문직|일반직|연구직|기술직)(?:\s*(?:\/|·|,|및)\s*)?)+$/u.test(asText(title))
const NON_JOB_TABLE_LABELS = new Set([
  "구분", "직무", "직무명", "모집직무", "채용직무", "모집분야", "채용분야", "업무내용", "담당업무",
  "지원자격", "자격요건", "우대사항", "관련전공", "관련전공 및 우대자격", "근무지", "전형절차", "채용절차",
  "서류전형", "인적성검사", "면접", "AI면접", "실무면접", "1차면접", "2차면접", "최종면접", "최종합격",
])
const normalizeLabel = (value) => asText(value).replace(/\s+/g, " ")
const isRequirementLabel = (title) => {
  const normalized = normalizeLabel(title)
  if (/^(?:경력|전공|학력|성별|나이)?\s*무관$/u.test(normalized)) return true
  if (/^(?:영어|중국어|일본어|토익|toeic|토플|toefl|오픽|opic|학점|자격증|면허|병역|군필|보훈|장애인)(?:\s*(?:우대|필수|가능|가능자))?$/iu.test(normalized)) return true
  return /(?:가능자|우대자|필수사항)$/u.test(normalized)
}
const isNonJobLabel = (title) => isRecruitmentLabel(title)
  || isEducationLabel(title)
  || isEducationRecruitmentComposite(title)
  || isEmploymentCategoryLabel(title)
  || NON_JOB_TABLE_LABELS.has(normalizeLabel(title))
  || isRequirementLabel(title)
const JOB_TITLE_OCR_CORRECTIONS = new Map([
  ["영역관리", "영업관리"],
  ["영역 관리", "영업관리"],
  ["건적(Grid)", "견적(Grid)"],
  ["권정관리", "현장관리"],
  ["자경", "재경"],
  ["DCA사업개발", "DC사업개발"],
])
const normalizeJobTitle = (value) => JOB_TITLE_OCR_CORRECTIONS.get(asText(value)) || asText(value)
const normalizeHeader = (value) => normalizeLabel(value).replace(/[\s·/()]/g, "")
const FIELD_HEADER_PATTERNS = {
  duties: /^(?:수행업무|담당업무|주요업무|업무내용|직무내용)$/u,
  requirements: /^(?:자격요건|자격요건및우대사항|지원자격|필수사항|필수요건|지원요건)$/u,
  preferred: /^(?:우대사항|우대요건)$/u,
}
const isAllowedFieldHeader = (field, header) => !header || FIELD_HEADER_PATTERNS[field].test(normalizeHeader(header))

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
  const jobs = asList(source.jobs).map((job) => {
    const sourceHeaders = job?.sourceHeaders || {}
    return {
      title: normalizeJobTitle(job?.title),
      duties: isAllowedFieldHeader("duties", sourceHeaders.duties) ? asTextList(job?.duties) : [],
      requirements: isAllowedFieldHeader("requirements", sourceHeaders.requirements) ? asTextList(job?.requirements) : [],
      preferred: isAllowedFieldHeader("preferred", sourceHeaders.preferred) ? asTextList(job?.preferred) : [],
    }
  }).filter((job) => {
    const key = job.title.toLocaleLowerCase("ko-KR")
    if (!key || isNonJobLabel(job.title) || seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 30)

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
2. 이미지가 표라면 열 제목을 먼저 읽고, 그 열의 의미를 지킨 채 각 행을 추출합니다. 직무명은 '직무', '직무명', '모집직무', '직무소개' 열의 각 셀에서만 읽습니다. '구분', '업무내용', '수행업무', '자격 요건', '근무지' 열의 단어와 표의 제목·섹션명은 직무가 아닙니다.
3. 직무명은 원본 셀의 한글을 그대로 옮깁니다. 비슷한 단어로 바꾸거나 추측하지 마세요. 예를 들어 원본이 '기계/배관 견적'이면 '기계/배관 건설'로 바꾸지 않습니다. 한글 직무명은 글자 단위로 다시 확인하고, 문맥상 명백한 OCR 오독만 바로잡으세요. 예: 영업 직무 문맥의 '영역관리'는 '영업관리'인지 반드시 재확인합니다.
4. 각 직무 행에 직접 연결된 내용만 같은 행에서 정리합니다. **열 간 내용을 절대로 옮기거나 섞지 마세요.** 담당업무는 '수행업무', '담당업무', '주요업무', '업무내용', '직무내용' 헤더의 셀에서만 가져옵니다. 자격요건은 '자격 요건', '지원자격', '필수사항', '필수요건', '지원요건' 헤더의 셀에서만 가져옵니다. 우대사항은 '우대사항', '우대요건' 헤더의 셀에서만 가져옵니다. 예를 들어 표가 '직무소개 | 수행업무 | 자격 요건' 순서라면: title은 직무소개 셀, duties는 수행업무 셀, requirements는 자격 요건 셀입니다. 직무소개 문장은 duties에 넣지 말고, 수행업무 항목은 requirements에 넣지 마세요. 해당 헤더가 없거나 읽기 어렵다면 빈 배열로 두세요. 공통 채용 조건도 특정 직무에 넣지 마세요.
5. '신입사원', '신입', '경력', '인턴', '공채', '채용', '전형'처럼 고용 형태·경력 구분·모집 제목만 나타내는 말과 '고졸', '전문학사', '학사', '석사', '박사', '학사 석사'처럼 학력 조건만 나타내는 말은 절대로 직무명으로 넣지 마세요. 특히 **'석사 신입', '박사 신입/경력사원', '학사 신입', '신입/경력사원'처럼 학력·신입·경력을 조합한 문구도 직무가 아니라 지원 대상 구분이므로 절대로 넣지 마세요.** 표 헤더('직무', '업무내용', '지원자격', '우대사항', '근무지')와 지원 조건('전공무관', '경력무관', '토익', '오픽', '자격증', '군필', '가능자'), 전형 단계('서류전형', '면접', '최종합격')도 직무가 아닙니다.
6. 표의 모든 읽을 수 있는 직무 행을 빠짐없이 넣습니다. 추출한 뒤 직무명 목록을 원본의 '직무' 열과 다시 대조해 글자와 행 수를 확인하세요.
7. 이미지에서 확인할 수 없는 내용은 추측하지 말고 빈 배열로 둡니다. 표의 글자가 너무 작음, 흐림, 낮은 해상도, 병합 셀로 인한 열 경계 불명확, 일부 잘림 때문에 직무·열·내용을 확신할 수 없으면 warnings 배열에 그 사유를 반드시 넣으세요. 예: "표의 작은 글씨가 흐려 수행업무와 자격 요건의 열 경계를 확신하기 어렵습니다."
8. 모집 분야, 근무지, 경력 구분이 다르더라도 실질적으로 동일한 직무명은 하나로 합칩니다. 예를 들어 이미지의 모집직무 항목에 '소프트웨어'만 명시됐다면 title은 '소프트웨어'로, '신입사원'이 아니라 실제 분야명으로 작성합니다.

반드시 아래 형식의 JSON 객체만 출력하세요. 마크다운이나 추가 설명은 금지합니다.
{
  "companyName":"회사명",
  "jobs":[
    {
      "title":"이미지에 표시된 직무명",
      "duties":["담당업무"],
      "requirements":["자격요건"],
      "preferred":["우대사항"],
      "sourceHeaders":{"duties":"수행업무","requirements":"자격 요건","preferred":"우대사항"}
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
