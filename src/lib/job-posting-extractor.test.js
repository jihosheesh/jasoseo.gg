import test from "node:test"
import assert from "node:assert/strict"

import { extractJobPostingJson, normalizeJobPosting } from "./job-posting-extractor.js"

test("extractJobPostingJson parses fenced output", () => {
  assert.deepEqual(extractJobPostingJson('```json\n{"companyName":"테스트"}\n```'), { companyName: "테스트" })
})

test("normalizeJobPosting removes duplicate and empty jobs", () => {
  const result = normalizeJobPosting({
    companyName: "  스텝업  ",
    jobs: [
      { title: "서비스 기획", duties: [" 사용자 조사 "] },
      { title: "서비스 기획", duties: ["중복"] },
      { title: "" },
      { title: "백엔드 개발", requirements: ["Node.js"] },
    ],
  })

  assert.equal(result.companyName, "스텝업")
  assert.deepEqual(result.jobs.map((job) => job.title), ["서비스 기획", "백엔드 개발"])
  assert.deepEqual(result.jobs[0].duties, ["사용자 조사"])
})

test("normalizeJobPosting removes recruitment labels that are not job titles", () => {
  const result = normalizeJobPosting({
    jobs: [
      { title: "신입사원" },
      { title: "경력 채용" },
      { title: "소프트웨어" },
    ],
  })

  assert.deepEqual(result.jobs.map((job) => job.title), ["소프트웨어"])
})

test("normalizeJobPosting removes education requirements that are not job titles", () => {
  const result = normalizeJobPosting({
    jobs: [{ title: "학사" }, { title: "석사" }, { title: "학사 석사" }, { title: "박사" }, { title: "투자" }],
  })

  assert.deepEqual(result.jobs.map((job) => job.title), ["투자"])
})

test("normalizeJobPosting removes combined education and employment labels", () => {
  const result = normalizeJobPosting({
    jobs: [
      { title: "석사 신입" }, { title: "박사 신입/경력사원" }, { title: "학사 신입" },
      { title: "신입/경력사원" }, { title: "System & Software" },
    ],
  })

  assert.deepEqual(result.jobs.map((job) => job.title), ["System & Software"])
})

test("normalizeJobPosting excludes table headers, requirements, and selection stages", () => {
  const result = normalizeJobPosting({
    jobs: [
      { title: "직무" }, { title: "업무내용" }, { title: "지원자격" }, { title: "전공무관" },
      { title: "토익 우대" }, { title: "군필" }, { title: "서류전형" }, { title: "최종합격" },
      { title: "국내/해외사업" }, { title: "생산관리" },
    ],
  })

  assert.deepEqual(result.jobs.map((job) => job.title), ["국내/해외사업", "생산관리"])
})

test("normalizeJobPosting corrects known Korean job title OCR errors", () => {
  const result = normalizeJobPosting({
    jobs: [{ title: "영역관리" }, { title: "건적(Grid)" }, { title: "권정관리" }, { title: "자경" }, { title: "DCA사업개발" }],
  })

  assert.deepEqual(result.jobs.map((job) => job.title), ["영업관리", "견적(Grid)", "현장관리", "재경", "DC사업개발"])
})

test("normalizeJobPosting retains more than twelve job rows", () => {
  const result = normalizeJobPosting({
    jobs: Array.from({ length: 15 }, (_, index) => ({ title: `직무 ${index + 1}` })),
  })

  assert.equal(result.jobs.length, 15)
})

test("normalizeJobPosting rejects table values mapped from the wrong source column", () => {
  const result = normalizeJobPosting({
    jobs: [{
      title: "PEE (Product Equipment Engineering)",
      duties: ["인터그레이션, 제조소프트웨어"],
      requirements: ["Set up Maintenance", "CIM Management"],
      preferred: ["영어 가능자"],
      sourceHeaders: {
        duties: "직무소개",
        requirements: "수행업무",
        preferred: "우대사항",
      },
    }],
  })

  assert.deepEqual(result.jobs[0], {
    title: "PEE (Product Equipment Engineering)",
    duties: [],
    requirements: [],
    preferred: ["영어 가능자"],
  })
})

test("normalizeJobPosting preserves values when the source column matches the field", () => {
  const result = normalizeJobPosting({
    jobs: [{
      title: "PEE (Product Equipment Engineering)",
      duties: ["Set up / Maintenance", "Customer VOC 대응"],
      requirements: ["학사 이상", "반도체 관련학과"],
      sourceHeaders: { duties: "수행업무", requirements: "자격 요건" },
    }],
  })

  assert.deepEqual(result.jobs[0].duties, ["Set up / Maintenance", "Customer VOC 대응"])
  assert.deepEqual(result.jobs[0].requirements, ["학사 이상", "반도체 관련학과"])
})
