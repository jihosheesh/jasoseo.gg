<script setup>
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"

const callLegacy = (name, ...args) => window[name]?.(...args)
const doLogin = async () => {
  const error = document.getElementById("login-error")

  try {
    // The legacy data layer is loaded after Vue renders. Wait for it instead
    // of silently ignoring a click made during that short loading window.
    await window.StepUpLegacyReady
    if (typeof window.doLogin !== "function") throw new Error("로그인 기능을 불러오지 못했습니다.")
    await window.doLogin()
  } catch (cause) {
    if (error) error.textContent = cause.message || "로그인 기능을 불러오지 못했습니다. 새로고침 후 다시 시도해주세요."
  }
}
const focusPhone = () => document.getElementById("login-phone")?.focus()
const openCalendar = () => callLegacy("switchTab", "calendar", document.querySelectorAll(".tab-btn")[2])
const openAnalysis = () => callLegacy("switchTab", "analysis", document.querySelectorAll(".tab-btn")[4])
const focusCompanyInput = () => {
  const input = document.getElementById("inp-name")
  input?.scrollIntoView({ behavior: "smooth", block: "center" })
  window.setTimeout(() => input?.focus(), 350)
}
</script>

<template>
  <div class="stepup-app">

<!-- ══ LOGIN SCREEN ══ -->
<div class="login-screen" id="login-screen">
  <div class="login-wrap">

    <!-- 로그인 박스 -->
    <Card class="login-box">
      <CardHeader class="login-card-header">
      <div class="login-logo">
        <span class="login-logo-dot"><span class="brand-mark brand-mark-lg" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="6" y="6" width="52" height="52" rx="16" fill="currentColor"/><path d="M18 18h14v9h-7v6h14v9h-7v7h14" fill="none" stroke="var(--bg2)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 18h9v9M36 29l11-11" fill="none" stroke="var(--bg2)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>
        <span class="login-logo-text">StepUp</span>
        <Badge variant="secondary" class="login-version">Career OS</Badge>
      </div>
      <CardTitle class="login-title">취업의 모든 단계를 한 곳에서</CardTitle>
      <CardDescription class="login-desc">이름과 전화번호 뒷 4자리로<br>나만의 취업 현황판을 시작하세요.</CardDescription>
      </CardHeader>

      <CardContent class="login-card-content">
      <div class="login-field">
        <label>이름</label>
        <Input class="login-inp" id="login-name" placeholder="예: 홍길동" maxlength="10"
          @keydown.enter="focusPhone" />
      </div>
      <div class="login-field">
        <label>전화번호 뒷 4자리</label>
        <Input class="login-inp" id="login-phone" placeholder="예: 1234" maxlength="4"
          type="tel" inputmode="numeric"
          @keydown.enter="doLogin" />
      </div>
      <Button class="login-btn" size="lg" type="button" @click="doLogin">입장하기 →</Button>
      <div class="login-error" id="login-error"></div>
      </CardContent>

      <Separator class="login-divider" />
      <CardFooter class="login-note">
        ⚠ 이름 + 전화번호 뒷자리는 비밀번호 역할을 합니다.<br>
        타인에게 공유하지 마세요.
      </CardFooter>
    </Card>

    <!-- 업데이트 타임라인 -->
    <div class="timeline-panel">
      <div class="timeline-title">🔔 업데이트 내역</div>

      <!-- v1.4 -->
      <div class="tl-item">
        <div class="tl-line"><div class="tl-dot"></div><div class="tl-connector"></div></div>
        <div class="tl-content">
          <div class="tl-date">2025.03 · v1.4</div>
          <div class="tl-heading">자소서 분석 대폭 강화</div>
          <div class="tl-body">
            <strong>채용공고 자동 감지</strong> — 이미지 업로드 시 회사명과 모집 직무 자동 입력<br>
            <strong>💡 지원동기 작성기</strong> 추가 — 기사 스크랩 + 내 경험 입력 → 지원동기 예시 자동 생성<br>
            <strong>✅ 합격 자소서 분석 / ❌ 불합격 자소서 분석</strong> 탭 분리<br>
            분석 기준에 <strong>3C4P 프레임워크</strong> 적용
          </div>
          <div class="tl-tags">
            <span class="tl-tag" style="background:var(--bg3);color:var(--text2)">공고 자동 감지</span>
            <span class="tl-tag" style="background:rgba(167,139,250,.15);color:var(--purple)">지원동기 작성기</span>
            <span class="tl-tag" style="background:rgba(62,207,142,.1);color:var(--green)">3C4P</span>
          </div>
        </div>
      </div>

      <!-- v1.3 -->
      <div class="tl-item">
        <div class="tl-line"><div class="tl-dot teal"></div><div class="tl-connector"></div></div>
        <div class="tl-content">
          <div class="tl-date">2025.03 · v1.3</div>
          <div class="tl-heading">채용달력 & 마감일 추가</div>
          <div class="tl-body">
            <strong>📅 채용달력</strong> 탭 신설 — 기업별 마감일을 달력에서 한눈에 확인<br>
            기업 추가 시 <strong>마감일 입력</strong> 가능, D-Day 뱃지 자동 표시<br>
            라이트모드 UI 적용
          </div>
          <div class="tl-tags">
            <span class="tl-tag" style="background:var(--teal-bg);color:var(--teal)">채용달력</span>
            <span class="tl-tag" style="background:var(--amber-bg);color:var(--amber)">D-Day 알림</span>
          </div>
        </div>
      </div>

      <!-- v1.2 -->
      <div class="tl-item">
        <div class="tl-line"><div class="tl-dot green"></div><div class="tl-connector"></div></div>
        <div class="tl-content">
          <div class="tl-date">2025.03 · v1.2</div>
          <div class="tl-heading">통계 대시보드 & 그룹사 분석</div>
          <div class="tl-body">
            보드 탭에 <strong>직군별 분석</strong> 추가 — 영업·개발·마케팅 등 10개 직군 자동 분류<br>
            <strong>그룹사 현황</strong> — 삼성·LG·SK 등 25개 그룹 자동 인식·계열사 묶기<br>
            전형 단계별 <strong>합격률 퍼널</strong> 시각화
          </div>
          <div class="tl-tags">
            <span class="tl-tag" style="background:rgba(62,207,142,.1);color:var(--green)">직군 분석</span>
            <span class="tl-tag" style="background:rgba(245,166,35,.12);color:var(--amber)">그룹사 현황</span>
          </div>
        </div>
      </div>

      <!-- v1.1 -->
      <div class="tl-item">
        <div class="tl-line"><div class="tl-dot amber"></div><div class="tl-connector"></div></div>
        <div class="tl-content">
          <div class="tl-date">2025.03 · v1.1</div>
          <div class="tl-heading">멀티유저 & 단계 잠금</div>
          <div class="tl-body">
            이름+전화번호로 <strong>개인별 독립 데이터</strong> 저장 (Supabase 연동)<br>
            서류→1차→2차→합격 <strong>단계 전제조건 잠금</strong> — 이전 단계 완료 전 다음 단계 차단<br>
            산업군·직무·직무상세 입력란 추가
          </div>
          <div class="tl-tags">
            <span class="tl-tag" style="background:rgba(79,127,255,.12);color:var(--accent)">멀티유저</span>
            <span class="tl-tag" style="background:var(--red-bg);color:var(--red)">단계 잠금</span>
          </div>
        </div>
      </div>

      <!-- v1.0 -->
      <div class="tl-item">
        <div class="tl-line"><div class="tl-dot purple"></div></div>
        <div class="tl-content">
          <div class="tl-date">2025.03 · v1.0</div>
          <div class="tl-heading">최초 출시</div>
          <div class="tl-body">
            파이프라인 트래커 기본 기능 — 기업 추가·단계 체크·메모<br>
            <strong>자소서 AI 분석</strong> (STAR 구조 기반) 탑재<br>
            파이프라인 보드 뷰 제공
          </div>
          <div class="tl-tags">
            <span class="tl-tag" style="background:var(--purple-bg);color:var(--purple)">첫 출시</span>
          </div>
        </div>
      </div>

    </div>
  </div>
</div>

<header class="header">
  <div class="header-top">
    <div class="brand-stack">
      <div class="logo-wrap">
        <div class="logo"><span class="logo-dot"><span class="brand-mark" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="6" y="6" width="52" height="52" rx="16" fill="currentColor"/><path d="M18 18h14v9h-7v6h14v9h-7v7h14" fill="none" stroke="var(--bg2)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 18h9v9M36 29l11-11" fill="none" stroke="var(--bg2)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span><span class="logo-text">StepUp</span></div>
        <span class="brand-pill" aria-label="브랜드 포지션">Career OS</span>
      </div>
    </div>
    <div class="sidebar-controls">
      <div id="user-badge-wrap"></div>
      <Button class="header-deadline-badge" id="header-deadline-badge" type="button" variant="outline" size="sm" @click="openCalendar" aria-live="polite" aria-label="오늘 마감 공고 없음" title="" hidden>⏰ 오늘 마감 <strong id="header-deadline-count">0</strong></Button>
    </div>
  </div>
  <div class="header-tabs">
    <div class="sidebar-label">Workspace</div>
    <div class="tab-nav">
      <Button variant="ghost" size="sm" class="tab-btn active" @click="callLegacy('switchTab', 'tracker', $event.currentTarget)">파이프라인</Button>
      <Button variant="ghost" size="sm" class="tab-btn" @click="callLegacy('switchTab', 'news', $event.currentTarget)">취업뉴스</Button>
      <Button variant="ghost" size="sm" class="tab-btn" @click="callLegacy('switchTab', 'calendar', $event.currentTarget)">채용달력</Button>
      <Button variant="ghost" size="sm" class="tab-btn" @click="callLegacy('switchTab', 'board', $event.currentTarget)">보드</Button>
      <Button variant="ghost" size="sm" class="tab-btn tab-btn-analysis" @click="callLegacy('switchTab', 'analysis', $event.currentTarget)" title="자소서 분석 및 가이드"><span class="tab-label-full">자소서 분석 및 가이드</span><span class="tab-label-short">자소서 분석</span></Button>
      <Button variant="ghost" size="sm" class="tab-btn" @click="callLegacy('switchTab', 'feedback', $event.currentTarget)">문의<span class="tab-red-dot" id="feedback-red-dot"></span></Button>
      <Button variant="ghost" size="sm" class="tab-btn" @click="callLegacy('switchTab', 'settings', $event.currentTarget)">설정</Button>
    </div>
  </div>
</header>

<main class="main">
  <div class="main-inner">
<!-- ══ TRACKER ══ -->
<div class="section active" id="tab-tracker">
  <section class="dashboard-hero" aria-labelledby="dashboard-hero-title">
    <div class="dashboard-hero-copy">
      <Badge variant="outline" class="hero-kicker">Career workspace</Badge>
      <h1 id="dashboard-hero-title">지원은 흩어져도,<br><span>준비는 한곳에서.</span></h1>
      <p>지원 일정부터 전형 진행, 자소서 분석까지 다음 기회를 만드는 모든 흐름을 한 화면에서 관리하세요.</p>
      <div class="dashboard-hero-actions">
        <Button size="lg" @click="focusCompanyInput">지원 기업 추가</Button>
        <Button size="lg" variant="outline" @click="openAnalysis">자소서 분석하기</Button>
      </div>
    </div>
    <div class="dashboard-hero-visual" aria-label="지원 전형 흐름">
      <div class="hero-visual-head">
        <span>Pipeline overview</span>
        <span>StepUp</span>
      </div>
      <div class="hero-flow">
        <div class="hero-flow-item is-current"><strong>01</strong><span>지원 준비</span></div>
        <div class="hero-flow-item"><strong>02</strong><span>서류 전형</span></div>
        <div class="hero-flow-item"><strong>03</strong><span>인터뷰</span></div>
        <div class="hero-flow-item"><strong>04</strong><span>최종 결과</span></div>
      </div>
      <div class="hero-visual-note">
        <span class="hero-pulse"></span>
        <p><strong>오늘의 포커스</strong><br>마감 일정과 다음 행동을 먼저 확인하세요.</p>
      </div>
    </div>
  </section>

  <!-- 뉴스 브리핑 카드 -->
  <div class="news-briefing" id="news-briefing" style="display:none">
    <div class="news-briefing-header">
      <div class="news-briefing-title">📰 오늘의 채용 브리핑</div>
      <a class="news-briefing-more" onclick="switchTab('news', document.querySelectorAll('.tab-btn')[1])">뉴스 더 보기 →</a>
    </div>
    <div class="news-briefing-list" id="news-briefing-list">
      <div class="news-briefing-loading">채용 트렌드 불러오는 중...</div>
    </div>
  </div>
  <div class="stats-grid" id="stats-grid"></div>

  <!-- 단계별 필터 -->
  <div class="pipe-filter-bar" id="pipe-filter-bar">
    <button class="pipe-filter-btn active" onclick="setPipeFilter('all',this)">전체</button>
    <button class="pipe-filter-btn f-unsubmit" onclick="setPipeFilter('unsubmit',this)">📋 미제출</button>
    <button class="pipe-filter-btn f-submit"  onclick="setPipeFilter('submit',this)">📤 서류제출</button>
    <button class="pipe-filter-btn f-doc"     onclick="setPipeFilter('doc',this)">✅ 서류합격</button>
    <button class="pipe-filter-btn f-int"     onclick="setPipeFilter('int',this)">🎤 면접중</button>
    <button class="pipe-filter-btn f-pass"    onclick="setPipeFilter('pass',this)">🏆 최종합격</button>
    <button class="pipe-filter-btn f-fail"    onclick="setPipeFilter('fail',this)">❌ 탈락</button>
    <label style="display:flex;align-items:center;gap:5px;font-size:11px;color:var(--text2);cursor:pointer;margin-left:auto;white-space:nowrap">
      <input type="checkbox" id="hide-expired" onchange="renderTable()" style="cursor:pointer">
      마감된 공고 숨기기
    </label>
    <div style="display:flex;gap:4px">
      <button class="pipe-filter-btn" id="sort-asc-btn"  onclick="setSortOrder('asc')" >📅 마감일 ↑</button>
      <button class="pipe-filter-btn" id="sort-desc-btn" onclick="setSortOrder('desc')">📅 마감일 ↓</button>
      <button class="pipe-filter-btn" id="sort-none-btn" onclick="setSortOrder('none')" style="display:none">✕ 정렬 해제</button>
    </div>
  </div>

  <div class="add-bar">
    <label>기업명</label>
    <input class="inp" id="inp-name" placeholder="기업명" style="width:130px" onkeydown="if(event.key==='Enter')addCompany()">
    <label>분류</label>
    <select class="sel" id="inp-type">
      <option value="target" selected>🎯 목표 기업</option>
      <option value="safe">🛡 안전 기업</option>
    </select>
    <label>기업규모</label>
    <select class="sel" id="inp-industry">
      <option value="">선택</option>
      <option>대기업</option><option>중견기업</option><option>중소기업</option>
      <option>스타트업</option><option>외국기업</option>
    </select>
    <label>직무</label>
    <input class="inp" id="inp-job" placeholder="직무명" style="width:120px">
    <label>마감일</label>
    <input class="inp" id="inp-deadline" type="text" placeholder="년-월-일 (예: 2025-03-31)" style="width:180px" maxlength="10" oninput="formatDateInput(this)">
    <button class="btn" onclick="addCompany()">+ 추가</button>
  </div>

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th style="width:13%">기업명</th>
          <th style="width:8%">분류</th>
          <th style="width:9%">기업규모</th>
          <th style="width:11%">직무</th>
          <th class="center" style="width:7%">서류제출</th>
          <th class="center" style="width:7%">서류합격</th>
          <th class="center" style="width:7%">1차면접</th>
          <th class="center" style="width:7%">2차면접</th>
          <th class="center" style="width:7%">최종합격</th>
          <th class="center" style="width:6%">탈락</th>
          <th style="width:9%">마감일</th>
          <th>메모</th>
          <th style="width:6%"></th>
        </tr>
      </thead>
      <tbody id="tbody"></tbody>
    </table>
  </div>
</div>



<!-- ══ NEWS ══ -->
<div class="section" id="tab-news">
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
    <p class="section-title">📰 취업 뉴스</p>
    <div style="display:flex;gap:8px;align-items:center">
      <span id="news-updated" style="font-size:11px;color:var(--text3)"></span>
      <button class="btn" id="btn-news-refresh" onclick="fetchNews()" style="font-size:12px;padding:5px 14px">🔄 트렌드 불러오기</button>
    </div>
  </div>
  <p class="section-desc">AI가 분석한 2025~2026 채용 트렌드와 취준생 인사이트를 모아드립니다.</p>

  <!-- 카테고리 필터 -->
  <div class="news-filter-row" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px">
    <button class="news-cat-btn active" onclick="filterNews('all',this)">전체</button>
    <button class="news-cat-btn" onclick="filterNews('trend',this)">채용 트렌드</button>
    <button class="news-cat-btn" onclick="filterNews('ai',this)">AI·디지털</button>
    <button class="news-cat-btn" onclick="filterNews('market',this)">취업 시장</button>
    <button class="news-cat-btn" onclick="filterNews('corp',this)">기업 채용</button>
  </div>

  <div id="news-list">
    <div style="text-align:center;padding:60px 20px;color:var(--text3)">
      <div style="font-size:32px;margin-bottom:12px">📰</div>
      <div style="font-size:14px;margin-bottom:6px">채용 트렌드를 불러오세요</div>
      <div style="font-size:12px">버튼을 눌러 최신 채용 트렌드와 인사이트를 확인하세요</div>
    </div>
  </div>
</div>

<!-- ══ CALENDAR ══ -->
<div class="section" id="tab-calendar">
  <div class="cal-header">
    <div class="cal-nav">
      <button class="cal-nav-btn" onclick="calMove(-1)">‹</button>
      <div class="cal-month" id="cal-month-label"></div>
      <button class="cal-nav-btn" onclick="calMove(1)">›</button>
    </div>
    <button class="btn btn-muted" onclick="calToday()" style="font-size:12px;padding:5px 12px">오늘</button>
  </div>
  <div class="cal-legend">
    <div class="cal-legend-item"><div class="cal-legend-dot" style="background:var(--accent)"></div>대기업</div>
    <div class="cal-legend-item"><div class="cal-legend-dot" style="background:var(--amber)"></div>중견기업</div>
    <div class="cal-legend-item"><div class="cal-legend-dot" style="background:var(--text3)"></div>중소/외국기업</div>
    <div class="cal-legend-item"><div class="cal-legend-dot" style="background:var(--green)"></div>스타트업</div>
  </div>
  <div class="cal-grid" id="cal-grid"></div>
</div>

<!-- ══ BOARD ══ -->
<div class="section" id="tab-board">
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
    <p class="section-title">보드 & 통계 대시보드</p>
  </div>
  <p class="section-desc">파이프라인 현황, 직군별 분석, 그룹사별 현황을 한눈에 확인하세요.</p>

  <div class="dash-tabs">
    <button class="dash-tab active" onclick="switchDash('pipeline',this)">파이프라인</button>
    <button class="dash-tab" onclick="switchDash('stats',this)">지원 통계</button>
    <button class="dash-tab" onclick="switchDash('job',this)">직군 분석</button>
    <button class="dash-tab" onclick="switchDash('group',this)">그룹사 현황</button>
  </div>

  <!-- 파이프라인 -->
  <div class="dash-view active" id="dash-pipeline">
    <div class="board" id="board-grid"></div>
  </div>

  <!-- 지원 통계 -->
  <div class="dash-view" id="dash-stats">
    <div id="stats-dashboard"></div>
  </div>

  <!-- 직군 분석 -->
  <div class="dash-view" id="dash-job">
    <div id="job-dashboard"></div>
  </div>

  <!-- 그룹사 현황 -->
  <div class="dash-view" id="dash-group">
    <div id="group-dashboard"></div>
  </div>
</div>

<!-- ══ ANALYSIS ══ -->
<div class="section" id="tab-analysis">
  <p class="section-title">자소서 분석 및 가이드</p>
  <p class="section-desc">STAR·3C4P·HR 관점 기준으로 자소서를 분석하고, 지원동기 작성까지 도와드립니다.</p>

  <!-- 기업 컨텍스트 카드 -->
  <div class="ana-context-card" id="ana-context-card">
    <div class="ana-context-top">
      <div class="ana-context-company" id="ana-ctx-company"></div>
      <div class="ana-context-meta" id="ana-ctx-meta"></div>
    </div>
    <div class="ana-context-actions">
      <button class="ana-context-btn" onclick="switchAna('single',document.querySelector('.ana-tab'));updateAnalysisContext()">코치 에이전트</button>
      <button class="ana-context-btn" onclick="switchAna('motive',document.querySelectorAll('.ana-tab')[3]);syncMotiveCompany()">💡 지원동기 작성</button>
    </div>
  </div>

  <div class="ana-nav">
    <button class="ana-tab active" onclick="switchAna('single',this)">코치 에이전트</button>
    <button class="ana-tab" onclick="switchAna('compare',this)">🔍 비교 분석</button>
    <button class="ana-tab" onclick="switchAna('passcheck',this)">✅❌ 합격/불합격 분석</button>
    <button class="ana-tab" onclick="switchAna('motive',this)">💡 지원동기 작성기</button>
  </div>

  <!-- 제출 전 단일 분석 -->
  <div class="ana-section active" id="ana-single">
    <div class="guide-card coach-intro" style="margin-bottom:16px">
      <div>
        <span class="coach-agent-badge">Single coach agent</span>
        <h4>제출 전 자소서 코칭</h4>
        <p>한 명의 코치가 맥락을 파악하고 진단한 뒤, 근거를 자체 검수해 최종 개선안을 만듭니다.</p>
      </div>
      <div class="coach-agent-flow" aria-label="에이전트 작업 단계">
        <span>01 맥락 정리</span><span>02 진단</span><span>03 자체 검수</span><span>04 개선안</span>
      </div>
    </div>

    <!-- 채용공고 이미지에서 기업과 직무 자동 감지 -->
    <div class="job-intake-card">
      <div class="job-intake-copy">
        <div>
          <span class="coach-agent-badge">Job posting intake</span>
          <h4>채용공고 이미지 불러오기</h4>
          <p>이미지를 올리면 회사명과 모집 직무를 감지합니다. 여러 직무가 있으면 분석할 직무를 선택하세요.</p>
        </div>
        <button class="job-upload-zone" id="job-upload-zone" type="button" onclick="document.getElementById('job-post-file').click()">
          <span class="job-upload-icon">＋</span>
          <span><strong>공고 이미지 선택</strong><small>JPG · PNG · WEBP</small></span>
        </button>
      </div>
      <input type="file" id="job-post-file" accept="image/jpeg,image/png,image/webp" hidden onchange="analyzeJobPostingImage(this)">
      <div class="job-image-preview" id="job-image-preview" hidden>
        <img id="job-post-preview" alt="업로드한 채용공고 미리보기">
        <div><strong id="job-image-name"></strong><span id="job-extract-status" role="status" aria-live="polite"></span></div>
        <button type="button" onclick="clearDetectedJobPosting()">이미지 제거</button>
      </div>
      <div class="job-detected-fields">
        <label>지원 회사
          <select class="sel" id="ana-company"></select>
        </label>
        <label>지원 직무
          <select class="sel" id="jd-title" onchange="applyDetectedJob(this.value)" disabled>
            <option value="">공고 이미지를 먼저 올려주세요</option>
          </select>
        </label>
      </div>
      <div class="job-extract-warning" id="job-extract-warning" hidden></div>
    </div>

    <!-- 채용공고 정보 (접이식) -->
    <div style="margin-bottom:16px">
      <button onclick="toggleJD()" id="jd-toggle-btn"
        style="background:var(--bg3);border:1px solid var(--border2);border-radius:var(--rs);padding:8px 14px;font-size:12px;color:var(--text2);cursor:pointer;width:100%;text-align:left;display:flex;align-items:center;justify-content:space-between">
        <span>감지된 공고 상세 확인 <span style="color:var(--text3);font-size:11px">(필요하면 직접 수정할 수 있습니다)</span></span>
        <span id="jd-toggle-icon">▼</span>
      </button>
      <div id="jd-panel" style="display:none;background:var(--bg3);border:1px solid var(--border2);border-top:none;border-radius:0 0 var(--rs) var(--rs);padding:14px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
          <div>
            <div style="font-size:11px;color:var(--text3);margin-bottom:5px;font-weight:600">📌 담당업무</div>
            <textarea id="jd-duties" rows="5" placeholder="예:&#10;- 해외 고객사 신규 발굴 및 관리&#10;- B2B 제안서 작성 및 영업 협상&#10;- 수출 계약 체결 및 사후 관리"
              style="width:100%;background:var(--bg2);border:1px solid var(--border2);border-radius:var(--rs);padding:10px 12px;color:var(--text);font-size:12px;font-family:Noto Sans KR,sans-serif;outline:none;resize:vertical;box-sizing:border-box;line-height:1.65"></textarea>
          </div>
          <div>
            <div style="font-size:11px;color:var(--text3);margin-bottom:5px;font-weight:600">✅ 필수역량 / 자격요건</div>
            <textarea id="jd-requirements" rows="5" placeholder="예:&#10;- 관련 전공 학사 이상&#10;- 영어 비즈니스 커뮤니케이션 가능&#10;- 고객 니즈 분석 및 제안 경험"
              style="width:100%;background:var(--bg2);border:1px solid var(--border2);border-radius:var(--rs);padding:10px 12px;color:var(--text);font-size:12px;font-family:Noto Sans KR,sans-serif;outline:none;resize:vertical;box-sizing:border-box;line-height:1.65"></textarea>
          </div>
        </div>
        <div>
          <div style="font-size:11px;color:var(--text3);margin-bottom:5px;font-weight:600">⭐ 우대사항 <span style="font-weight:400">(자격증·어학점수 제외, 경험·역량 위주로)</span></div>
          <textarea id="jd-preferred" rows="3" placeholder="예:&#10;- 해외 영업 또는 무역 실무 경험자&#10;- 글로벌 고객 대응 경험자"
            style="width:100%;background:var(--bg2);border:1px solid var(--border2);border-radius:var(--rs);padding:10px 12px;color:var(--text);font-size:12px;font-family:Noto Sans KR,sans-serif;outline:none;resize:vertical;box-sizing:border-box;line-height:1.65"></textarea>
        </div>
      </div>
    </div>

    <!-- 문항별 입력 -->
    <div id="qa-list-single"></div>
    <button class="btn-add-qa" onclick="addQA('single')">+ 문항 추가</button>

    <div class="coach-extra-context">
      <label for="coach-extra-context">에이전트가 참고할 추가 맥락 <span>(선택)</span></label>
      <textarea class="inp form-textarea" id="coach-extra-context" rows="3" placeholder="예: 이 경험에서 실제로 맡은 역할, 강조하고 싶은 강점, 수치로 표현하기 어려운 사정"></textarea>
    </div>

    <div class="coach-agent-actions">
      <button class="btn" id="btn-coach-agent" onclick="runCoachAgent()">코치 에이전트 실행</button>
      <span class="coach-agent-status" id="coach-agent-status" role="status" aria-live="polite">입력 내용을 바탕으로 진단과 자체 검수를 연속 실행합니다.</span>
    </div>
    <div class="coach-agent-progress" id="coach-agent-progress" hidden>
      <span data-agent-phase="context">맥락 정리</span>
      <span data-agent-phase="analysis">초안 진단</span>
      <span data-agent-phase="review">근거 검수</span>
      <span data-agent-phase="complete">개선안 완성</span>
    </div>
    <div class="result-box coach-result" id="result1"></div>
  </div>

  <!-- 비교 분석 -->
  <div class="ana-section" id="ana-compare">
    <div class="guide-card" style="margin-bottom:16px">
      <h4>🔍 합격 자소서와 내 자소서 비교</h4>
      <p>합격자 자소서와 내 자소서를 나란히 넣으면 결정적 차이를 분석해드립니다.</p>
    </div>
    <div class="ana-2col">
      <div>
        <div class="col-label">✅ 합격 자소서 (참고용)</div>
        <textarea class="inp form-textarea" id="cmp-pass" rows="10" placeholder="잡코리아·캐치·링커리어 등에서 찾은 합격 자소서..."></textarea>
      </div>
      <div>
        <div class="col-label">📝 내 자소서</div>
        <textarea class="inp form-textarea" id="cmp-fail" rows="10" placeholder="내가 작성한 자소서..."></textarea>
      </div>
    </div>
    <button class="btn" id="btn-cmp" onclick="runCompare()">비교 분석 시작</button>
    <div class="result-box" id="result2"></div>
  </div>

  <!-- 합격 자소서 분석 -->
  <div class="ana-section" id="ana-passcheck">
    <div class="guide-card" style="margin-bottom:16px">
      <h4>✅❌ 합격 / 불합격 자소서 분석</h4>
      <p>합격 자소서는 왜 합격했는지, 불합격 자소서는 왜 떨어졌는지 3C4P·STAR 기준으로 분석합니다.</p>
    </div>

    <!-- 합격/불합격 선택 -->
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px;flex-wrap:wrap">
      <div style="display:flex;gap:12px">
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;font-weight:500">
          <input type="radio" name="pf-result" value="pass" id="pf-pass" checked onchange="updatePFLabel()">
          <span style="color:var(--green)">✅ 합격 자소서</span>
        </label>
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;font-weight:500">
          <input type="radio" name="pf-result" value="fail" id="pf-fail" onchange="updatePFLabel()">
          <span style="color:var(--red)">❌ 불합격 자소서</span>
        </label>
      </div>
      <select class="sel" id="ana-pass-company" style="min-width:130px"></select>
    </div>

    <div id="qa-list-pass"></div>
    <button class="btn-add-qa" onclick="addQA('pass')">+ 문항 추가</button>
    <button class="btn" id="btn-pass" onclick="runPassFailAnalysis()">🔍 분석 시작</button>
    <div class="result-box" id="result-pass"></div>
  </div>

  <!-- 지원동기 작성기 -->
  <div class="ana-section" id="ana-motive">
    <div class="guide-card" style="margin-bottom:16px">
      <h4>💡 지원동기 작성기</h4>
      <p>관련 기사나 기업 정보를 스크랩하고 본인 경험을 입력하면, 설득력 있는 지원동기 예시를 만들어드립니다.</p>
      <p style="margin-top:6px"><span class="guide-tag tag-blue">Why Us</span><span class="guide-tag tag-green">경험 연결</span><span class="guide-tag tag-amber">산업 인사이트</span><span class="guide-tag tag-purple">기여 방안</span></p>
    </div>
    <div class="ana-row" style="margin-bottom:12px">
      <label>기업</label>
      <select class="sel" id="ana-motive-company" style="min-width:130px"></select>
    </div>
    <div class="ana-2col">
      <div>
        <div class="col-label">📰 기사·뉴스 스크랩 또는 기업 정보</div>
        <textarea class="inp form-textarea" id="motive-article" rows="8"
          placeholder="예시) OO기업이 최근 AI 기반 맞춤형 추천 시스템을 도입하며 업계 혁신을 주도하고 있다. 해당 기술로 전환율이 35% 상승했으며, 2025년까지 글로벌 확장을 목표로 하고 있다..."></textarea>
      </div>
      <div>
        <div class="col-label">🙋 나의 관련 경험</div>
        <textarea class="inp form-textarea" id="motive-experience" rows="8"
          placeholder="예시) 대학 시절 데이터 분석 프로젝트에서 개인화 추천 알고리즘을 연구했습니다. A/B 테스트로 클릭률을 30% 향상시킨 경험이 있고, Python으로 머신러닝 모델을 구현했습니다..."></textarea>
      </div>
    </div>
    <div class="form-group" style="margin-bottom:12px">
      <div class="col-label">🎯 지원 직무 및 포부 (선택)</div>
      <input class="inp" id="motive-job" placeholder="예: 데이터 마케팅 담당자로서 고객 경험 개선에 기여하고 싶습니다" style="width:100%">
    </div>
    <button class="btn" id="btn-motive" onclick="runMotiveGenerator()">지원동기 예시 생성</button>
    <div class="result-box" id="result-motive"></div>
  </div>

</div>


<!-- ══ FEEDBACK ══ -->
<div class="section" id="tab-feedback">
  <!-- 일반 사용자: 피드백 작성 -->
  <div id="feedback-user-view">
    <p class="section-title">문의 & 피드백</p>
    <p class="section-desc">불편한 점, 원하는 기능, 버그 등 자유롭게 남겨주세요. 빠르게 반영해드릴게요!</p>
    <div class="settings-card" style="max-width:680px">
      <div class="form-group">
        <label class="form-label">문의 유형</label>
        <select class="sel" id="fb-type" style="width:100%">
          <option value="bug">🐛 버그 신고</option>
          <option value="feature">✨ 기능 요청</option>
          <option value="ux">🎨 UI/UX 개선</option>
          <option value="question">❓ 사용 방법 문의</option>
          <option value="other">💬 기타</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">제목</label>
        <input class="inp" id="fb-title" placeholder="한 줄로 요약해주세요" style="width:100%">
      </div>
      <div class="form-group">
        <label class="form-label">내용</label>
        <textarea class="inp form-textarea" id="fb-content" rows="6"
          placeholder="자세히 적어주실수록 빠르게 반영됩니다.&#10;예) 채용달력에서 마감일이 표시가 안 됩니다."></textarea>
      </div>
      <button class="btn" id="btn-feedback" onclick="submitFeedback()">📨 피드백 제출</button>
      <div id="fb-result" style="margin-top:10px;font-size:13px;display:none"></div>
    </div>
  </div>

  <!-- 관리자 전용: 피드백 목록 -->
  <div id="feedback-admin-view" style="display:none">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
      <p class="section-title">피드백 관리</p>
      <div style="display:flex;gap:8px;align-items:center">
        <span id="fb-unread-badge" style="display:none;background:var(--red);color:#fff;font-size:11px;font-weight:600;padding:2px 8px;border-radius:10px"></span>
        <button class="btn btn-muted" onclick="loadFeedbacks()" style="font-size:12px;padding:5px 12px">🔄 새로고침</button>
      </div>
    </div>
    <p class="section-desc">전체 피드백 목록입니다.</p>

    <!-- 필터 -->
    <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap">
      <button class="btn btn-muted fb-filter active" onclick="filterFeedback('all',this)" style="font-size:12px;padding:5px 12px">전체</button>
      <button class="btn btn-muted fb-filter" onclick="filterFeedback('bug',this)" style="font-size:12px;padding:5px 12px">🐛 버그</button>
      <button class="btn btn-muted fb-filter" onclick="filterFeedback('feature',this)" style="font-size:12px;padding:5px 12px">✨ 기능요청</button>
      <button class="btn btn-muted fb-filter" onclick="filterFeedback('ux',this)" style="font-size:12px;padding:5px 12px">🎨 UI/UX</button>
      <button class="btn btn-muted fb-filter" onclick="filterFeedback('unread',this)" style="font-size:12px;padding:5px 12px">🔴 미읽음</button>
    </div>

    <div id="fb-list"></div>
  </div>
</div>

<!-- ══ SETTINGS ══ -->
<div class="section" id="tab-settings">
  <p class="section-title">설정</p>

  <!-- 프로필 -->
  <div class="settings-card">
    <h3>👤 내 프로필</h3>
    <p>현재 로그인된 계정 정보입니다.</p>
    <div style="display:flex;align-items:center;gap:14px;padding:12px 16px;background:var(--bg3);border-radius:var(--rs);">
      <div style="width:40px;height:40px;border-radius:50%;background:rgba(79,127,255,.15);display:flex;align-items:center;justify-content:center;font-size:18px">👤</div>
      <div>
        <div id="profile-name" style="font-size:14px;font-weight:600;color:var(--text)"></div>
        <div style="font-size:11px;color:var(--text3);margin-top:2px">취업 파이프라인 트래커 사용자</div>
      </div>
    </div>
  </div>

  <!-- 목표 설정 -->
  <div class="settings-card">
    <h3>🎯 취업 목표 설정</h3>
    <p>목표를 설정하면 파이프라인 탭 상단에 진행률이 표시됩니다.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
      <div>
        <label style="font-size:11px;color:var(--text3);display:block;margin-bottom:5px">목표 지원 기업 수</label>
        <input class="inp" id="goal-companies" type="number" min="1" max="100" placeholder="예: 20" style="width:100%" oninput="saveGoals()">
      </div>
      <div>
        <label style="font-size:11px;color:var(--text3);display:block;margin-bottom:5px">목표 합격 기업 수</label>
        <input class="inp" id="goal-pass" type="number" min="1" max="20" placeholder="예: 3" style="width:100%" oninput="saveGoals()">
      </div>
    </div>
    <div>
      <label style="font-size:11px;color:var(--text3);display:block;margin-bottom:5px">목표 직군</label>
      <input class="inp" id="goal-job" placeholder="예: 영업, 마케팅, 개발 등" style="width:100%" oninput="saveGoals()">
    </div>
  </div>

  <!-- 마감일 알림 -->
  <div class="settings-card">
    <h3>⏰ 마감 임박 기업</h3>
    <p>마감일이 7일 이내인 기업 목록이며, 오늘/내일 마감 공고는 상단에 고정됩니다.</p>
    <div id="deadline-alert-list"></div>
  </div>

  <!-- 자소서 보관함 -->
  <div class="settings-card">
    <h3>📁 자소서 보관함</h3>
    <p>작성한 자소서를 기업별로 저장해두세요. 언제든 불러올 수 있습니다.</p>
    <div style="display:flex;gap:8px;margin-bottom:12px">
      <select class="sel" id="essay-company-sel" style="flex:1"></select>
      <button class="btn" onclick="openEssayModal()">+ 저장</button>
    </div>
    <div id="essay-list"></div>
  </div>

  <!-- 자소서 서버 상태 -->
  <div class="settings-card">
    <h3>🤖 자소서 AI 분석 서버</h3>
    <p>서버를 통해 자동으로 제공됩니다. 별도 API 키 불필요.</p>
    <div style="display:flex;align-items:center;gap:8px;padding:10px 14px;background:var(--green-bg);border:1px solid rgba(62,207,142,.2);border-radius:var(--rs);">
      <span style="color:var(--green);font-size:16px">✓</span>
      <span style="font-size:13px;color:var(--green)">분석 서버 연결됨 — 바로 사용 가능</span>
    </div>
  </div>

  <!-- 데이터 관리 -->
  <div class="settings-card">
    <h3>💾 데이터 관리</h3>
    <p>JSON 파일로 내보내거나 가져와서 백업/복원하세요.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <button class="btn" onclick="exportData()">📥 JSON 내보내기</button>
      <button class="btn btn-muted" onclick="document.getElementById('import-file').click()">📤 JSON 가져오기</button>
      <input type="file" id="import-file" accept=".json" style="display:none" onchange="importData(this)">
      <button class="btn btn-danger" onclick="if(confirm('모든 데이터를 초기화할까요?'))resetData()">🗑 초기화</button>
    </div>
  </div>
</div>

<!-- 자소서 보관함 모달 -->
<div class="modal-overlay" id="essay-modal" onclick="if(event.target===this)closeEssayModal()">
  <div class="modal" style="width:600px">
    <h2>📁 자소서 저장</h2>
    <div class="form-group">
      <label class="form-label">기업</label>
      <select class="sel" id="essay-modal-company" style="width:100%"></select>
    </div>
    <div class="form-group">
      <label class="form-label">문항</label>
      <input class="inp form-inp" id="essay-modal-question" placeholder="예: 지원동기를 작성해주세요">
    </div>
    <div class="form-group">
      <label class="form-label">자소서 내용</label>
      <textarea class="inp form-textarea" id="essay-modal-content" rows="8" placeholder="자소서 내용을 붙여넣으세요..."></textarea>
    </div>
    <div class="modal-actions">
      <button class="btn btn-muted" onclick="closeEssayModal()">취소</button>
      <button class="btn" onclick="saveEssay()">저장</button>
    </div>
  </div>
</div>

  </div>
</main>

<!-- LOADING OVERLAY -->
<div id="loading-overlay" style="display:none;position:fixed;inset:0;background:rgba(13,15,18,.85);z-index:500;align-items:center;justify-content:center;flex-direction:column;gap:14px;">
  <div style="width:36px;height:36px;border:3px solid var(--border2);border-top-color:var(--accent);border-radius:50%;animation:spin .8s linear infinite"></div>
  <div id="loading-msg" style="color:var(--text2);font-size:13px">처리 중...</div>
</div>



<!-- ══ EDIT MODAL ══ -->
<div class="modal-overlay" id="modal-overlay" onclick="if(event.target===this)closeModal()">
  <div class="modal">
    <h2 id="modal-title">기업 수정</h2>
    <input type="hidden" id="edit-id">

    <div class="form-group">
      <label class="form-label">기업명</label>
      <input class="inp form-inp" id="edit-name">
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
      <div class="form-group" style="margin:0">
        <label class="form-label">분류</label>
        <select class="sel" id="edit-type" style="width:100%">
          <option value="target">🎯 목표 기업</option>
          <option value="safe">🛡 안전 기업</option>
        </select>
      </div>
      <div class="form-group" style="margin:0">
        <label class="form-label">기업규모</label>
        <select class="sel" id="edit-industry" style="width:100%">
          <option value="">선택</option>
          <option>대기업</option><option>중견기업</option><option>중소기업</option>
          <option>스타트업</option><option>외국기업</option>
        </select>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">지원 직무</label>
      <input class="inp form-inp" id="edit-job" placeholder="예: 백엔드 개발자">
    </div>
    <div class="form-group">
      <label class="form-label">마감일</label>
      <input class="inp form-inp" id="edit-deadline" type="text" placeholder="년-월-일 (예: 2025-03-31)" maxlength="10" oninput="formatDateInput(this)">
    </div>
    <div class="form-group">
      <label class="form-label">직무 상세 / 담당 업무</label>
      <textarea class="inp form-textarea" id="edit-job-detail" rows="4"
        placeholder="담당하게 될 업무, 필요한 기술 스택, 팀 역할 등을 자유롭게 메모하세요.&#10;예: REST API 설계 및 개발, AWS 인프라 운영, 코드 리뷰 문화 중시"></textarea>
    </div>
    <div class="form-group">
      <label class="form-label">메모</label>
      <textarea class="inp form-textarea" id="edit-memo" rows="3" placeholder="면접 후기, 특이사항 등"></textarea>
    </div>
    <div class="modal-actions">
      <button class="btn btn-muted" onclick="closeModal()">취소</button>
      <button class="btn" onclick="saveEdit()">저장</button>
    </div>
  </div>
</div>













<!-- ══ AUTOMATION ENGINE ══ -->

<!-- ══ TOAST CONTAINER ══ -->
<div id="toast-container"></div>

<!-- ══ CHECKLIST MODAL ══ -->
<div class="modal-overlay" id="checklist-overlay">
  <div class="modal checklist-modal" style="width:480px">
    <h2 id="checklist-title">면접 준비 체크리스트</h2>
    <div class="checklist-progress">
      <div class="checklist-progress-bar"><div class="checklist-progress-fill" id="checklist-progress-fill" style="width:0%"></div></div>
      <div class="checklist-progress-text" id="checklist-progress-text">0/5</div>
    </div>
    <div id="checklist-items"></div>
    <div class="modal-actions">
      <button class="btn btn-muted" onclick="closeChecklist()">나중에 보기</button>
      <button class="btn" onclick="closeChecklist()">확인</button>
    </div>
  </div>
</div>

<!-- ══ REVIEW MODAL ══ -->
<div class="modal-overlay" id="review-overlay">
  <div class="modal review-modal" style="width:520px">
    <h2>면접 회고 <span class="review-stage-badge" id="review-stage-badge"></span></h2>
    <p style="font-size:13px;color:var(--text2);margin-bottom:18px" id="review-company-label"></p>
    <div class="review-field"><label>잘한 점</label><textarea id="review-good" placeholder="면접에서 잘 대답했거나 자신 있었던 부분을 적어보세요."></textarea></div>
    <div class="review-field"><label>아쉬운 점</label><textarea id="review-bad" placeholder="부족했거나 더 준비했으면 좋았을 부분을 적어보세요."></textarea></div>
    <div class="review-field"><label>예상 못한 질문</label><textarea id="review-unexpected" placeholder="예상하지 못했던 질문이 있었나요?"></textarea></div>
    <div class="review-field"><label>다음 면접 개선점</label><textarea id="review-improve" placeholder="다음 면접에서는 어떻게 준비할 건가요?"></textarea></div>
    <div class="modal-actions">
      <button class="btn btn-muted" onclick="closeReview()">나중에 보기</button>
      <button class="btn" onclick="saveReview()">저장하기</button>
    </div>
  </div>
</div>

  </div>
</template>
