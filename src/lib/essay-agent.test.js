import test from "node:test"
import assert from "node:assert/strict"

import { extractAgentJson, normalizeCoachResult, validateCoachEvidence } from "./essay-agent.js"

test("extractAgentJson parses fenced model output", () => {
  assert.deepEqual(extractAgentJson('```json\n{"overallScore":82}\n```'), { overallScore: 82 })
})

test("normalizeCoachResult clamps scores and fills the rubric", () => {
  const result = normalizeCoachResult({
    overallScore: 140,
    rubric: [{ key: "star", score: -3, reason: "근거" }],
    issues: [{ severity: "unknown", reason: "문제" }],
  })

  assert.equal(result.overallScore, 100)
  assert.equal(result.rubric.length, 5)
  assert.equal(result.rubric.find((item) => item.key === "star").score, 0)
  assert.equal(result.issues[0].severity, "medium")
})

test("validateCoachEvidence removes quotes that are absent from user input", () => {
  const result = validateCoachEvidence({
    strengths: [{ quote: "실제 문장", reason: "근거" }],
    issues: [{ quote: "만들어진 문장", reason: "문제" }],
  }, { questions: [{ answer: "이것은 실제 문장입니다." }] })

  assert.equal(result.strengths[0].quote, "실제 문장")
  assert.equal(result.issues[0].quote, "")
  assert.match(result.cautions[0], /1건/)
})
