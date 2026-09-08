import test from "node:test";
import assert from "node:assert/strict";

import {
  createCoachAnalysisPrompt,
  extractAgentJson,
  normalizeCoachResult,
  validateCoachEvidence,
} from "./essay-agent.js";

test("extractAgentJson parses fenced model output", () => {
  assert.deepEqual(extractAgentJson('```json\n{"overallScore":82}\n```'), {
    overallScore: 82,
  });
});

test("extractAgentJson recovers from an unescaped quote inside a string value", () => {
  const broken =
    '{"strengths":[{"quote":"그는 "책임감"을 가지고 일했다","reason":"근거"}]}';
  assert.deepEqual(extractAgentJson(broken), {
    strengths: [{ quote: '그는 "책임감"을 가지고 일했다', reason: "근거" }],
  });
});

test("extractAgentJson recovers from a missing comma between object fields", () => {
  const broken = '{"summary":"요약" "finalDraft":"개선본"}';
  assert.deepEqual(extractAgentJson(broken), {
    summary: "요약",
    finalDraft: "개선본",
  });
});

test("normalizeCoachResult converts checklist matched counts to a 0-100 score, clamped to the item's total", () => {
  const result = normalizeCoachResult({
    overallScore: 140,
    // star has 4 checklist items; -3 and 99 are both out of range and must clamp to [0, total].
    rubric: [
      { key: "star", matched: -3, reason: "근거" },
      { key: "jobCompany", matched: 99, reason: "근거" },
    ],
    issues: [{ severity: "unknown", reason: "문제" }],
  });

  assert.equal(result.rubric.length, 5);
  const star = result.rubric.find((item) => item.key === "star");
  assert.equal(star.matched, 0);
  assert.equal(star.total, 4);
  assert.equal(star.score, 0);
  const jobCompany = result.rubric.find((item) => item.key === "jobCompany");
  assert.equal(jobCompany.matched, 2);
  assert.equal(jobCompany.total, 2);
  assert.equal(jobCompany.score, 100);
  assert.equal(
    result.rubric.find((item) => item.key === "answerFirst").label,
    "질문 직접성·두괄식",
  );
  assert.equal(result.issues[0].severity, "medium");
});

test("normalizeCoachResult computes overallScore from the rubric average, ignoring the model's own overallScore and any matched->score arithmetic it attempts", () => {
  const result = normalizeCoachResult({
    overallScore: 140,
    // star: 3 of 4 matched -> 75. jobCompany: 2 of 2 matched -> 100.
    // answerFirst/outcome/interview missing -> 0.
    rubric: [
      { key: "star", matched: 3 },
      { key: "jobCompany", matched: 2 },
    ],
  });

  // average = (0 + 100 + 75 + 0 + 0) / 5 = 35 — the model's own overallScore(140) is ignored.
  assert.equal(result.overallScore, 35);
});

test("coach prompt keeps the updated lecture-based evaluation framework", () => {
  const prompt = createCoachAnalysisPrompt(
    {},
    "두괄식, STAR, 성과의 비교 기준을 평가한다.",
  );

  assert.match(
    prompt,
    /두괄식·직무\/기업 키워드·STAR·성과의 비교 기준·면접 설명 가능성/,
  );
  assert.match(prompt, /"key":"answerFirst"/);
  assert.doesNotMatch(prompt, /3C4P/);
});

test("validateCoachEvidence removes quotes that are absent from user input", () => {
  const result = validateCoachEvidence(
    {
      strengths: [{ quote: "실제 문장", reason: "근거" }],
      issues: [{ quote: "만들어진 문장", reason: "문제" }],
    },
    { questions: [{ answer: "이것은 실제 문장입니다." }] },
  );

  assert.equal(result.strengths[0].quote, "실제 문장");
  assert.equal(result.issues[0].quote, "");
  assert.match(result.cautions[0], /1건/);
});
