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
