// ══════════════════════════════════════════════════════
// SUPABASE CONFIG — 이 두 값을 교체하세요
// ══════════════════════════════════════════════════════
const SUPABASE_URL     = 'https://jytesdvgkjznkzrdbptm.supabase.co';
const SUPABASE_ANON_KEY= 'sb_publishable_h73sG3aRhjld6pv9465ekA_pffdhH0F';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── CONSTANTS ─────────────────────────────────────────
const STEP_LABELS = ["서류제출","서류합격","1차면접","2차면접","최종합격","탈락"];
const STEP_PREREQ = {0:null,1:0,2:1,3:2,4:3,5:null};
const TYPE_LABELS = {dream:"🎯 목표",target:"🎯 목표",safe:"🛡 안전"};
const TYPE_CLS    = {dream:"badge-target",target:"badge-target",safe:"badge-safe"};
const STEP_COLORS = ["#8a91a0","var(--teal)","var(--accent)","var(--purple)","var(--green)","var(--red)"];

// ── STATE ─────────────────────────────────────────────
const SEED = [
  {name:"카카오",type:"target",industry:"대기업",job:"백엔드 개발자",job_detail:"서버 설계, API 개발, 코드리뷰",steps:[true,true,false,false,false,false],memo:"",deadline:""},
  {name:"네이버",type:"target",industry:"대기업",job:"프론트엔드 개발",job_detail:"React 기반 UI 컴포넌트 개발",steps:[true,true,true,false,false,false],memo:"포트폴리오 추가 요청"},
  {name:"라인플러스",type:"target",industry:"외국기업",job:"풀스택 개발자",job_detail:"React + Node.js, 글로벌 서비스",steps:[true,true,true,true,false,false],memo:""},
  {name:"토스",type:"target",industry:"스타트업",job:"iOS 개발",job_detail:"Swift 기반 앱 개발",steps:[true,true,false,false,false,true],memo:"코딩테스트 탈락"},
  {name:"당근마켓",type:"safe",industry:"스타트업",job:"데이터 엔지니어",job_detail:"ETL 파이프라인 구축, Spark",steps:[true,true,true,true,true,false],memo:"최종 합격!"},
];

let currentUser = null;
let companies   = [];

// ── UTIL ──────────────────────────────────────────────
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function userKey(n,p){ return n.trim()+'_'+p.trim(); }
function apiKeyStore(){ return 'jt_api_'+(currentUser?.key||'default'); }
function stepsToDb(s){ return {step_submit:s[0],step_doc:s[1],step_int1:s[2],step_int2:s[3],step_pass:s[4],step_fail:s[5]}; }
function deadlineDiffDays(d){
  if(!d) return null;
  const today=new Date(); today.setHours(0,0,0,0);
  const dl=new Date(d); dl.setHours(0,0,0,0);
  if(Number.isNaN(dl.getTime())) return null;
  return Math.round((dl-today)/(1000*60*60*24));
}
function getTodayDeadlineCount(){
  return companies.filter(c => {
    if(!c || !c.deadline || c.steps?.[4] || c.steps?.[5]) return false;
    return deadlineDiffDays(c.deadline) === 0;
  }).length;
}
function getHeaderDeadlineTooltipText(){
  const rows = companies
    .map(c => ({ ...c, deadlineDiff: deadlineDiffDays(c.deadline) }))
    .filter(c => c && c.deadline && !c.steps?.[4] && !c.steps?.[5] && (c.deadlineDiff === 0 || c.deadlineDiff === 1))
    .sort((a,b) => {
      if(a.deadlineDiff !== b.deadlineDiff) return a.deadlineDiff - b.deadlineDiff;
      return String(a.name||'').localeCompare(String(b.name||''), 'ko');
    });
  if(!rows.length) return '';
  const todayNames = rows.filter(c => c.deadlineDiff === 0).map(c => esc(c.name));
  const tomorrowNames = rows.filter(c => c.deadlineDiff === 1).map(c => esc(c.name));
  const lines = [];
  if(todayNames.length) lines.push(`오늘: ${todayNames.join(', ')}`);
  if(tomorrowNames.length) lines.push(`내일: ${tomorrowNames.join(', ')}`);
  lines.push('클릭하면 채용달력으로 이동');
  return lines.join('\n');
}
function renderHeaderDeadlineBadge(){
  const badge=document.getElementById('header-deadline-badge');
  const countEl=document.getElementById('header-deadline-count');
  if(!badge || !countEl) return;
  const count=getTodayDeadlineCount();
  const tooltipText=getHeaderDeadlineTooltipText();
  countEl.textContent=String(count);
  badge.hidden = count < 1;
  badge.setAttribute('aria-label', count > 0 ? `오늘 마감 공고 ${count}건, 채용달력으로 이동` : '오늘 마감 공고 없음');
  if(tooltipText){
    badge.setAttribute('data-tooltip', '1');
    badge.setAttribute('data-tooltip-text', tooltipText);
  }else{
    badge.removeAttribute('title');
    badge.removeAttribute('data-tooltip');
    badge.removeAttribute('data-tooltip-text');
  }
}
function deadlineBadge(d){
  const diff=deadlineDiffDays(d);
  if(diff===null) return '';
  if(diff<0) return `<span class='deadline-badge deadline-past'>D+${Math.abs(diff)}</span>`;
  if(diff===0) return `<span class='deadline-badge deadline-critical'>D-Day</span>`;
  if(diff<=3) return `<span class='deadline-badge deadline-critical'>D-${diff}</span>`;
  if(diff<=7) return `<span class='deadline-badge deadline-soon'>D-${diff}</span>`;
  return `<span class='deadline-badge deadline-ok'>D-${diff}</span>`;
}
function dbToSteps(r){ return [r.step_submit||false,r.step_doc||false,r.step_int1||false,r.step_int2||false,r.step_pass||false,r.step_fail||false]; }
function dbToCompany(r){
  return {id:r.id,name:r.name,type:r.type,industry:r.industry||'',
          job:r.job||'',job_detail:r.job_detail||'',memo:r.memo||'',
          deadline:r.deadline||'',
          steps:dbToSteps(r),sort_order:r.sort_order||0};
}
function canActivate(c,idx){ const p=STEP_PREREQ[idx]; return p===null||c.steps[p]; }

// ── LOADING ───────────────────────────────────────────
function setLoading(msg){
  document.getElementById('loading-overlay').style.display='flex';
  document.getElementById('loading-msg').textContent=msg||'처리 중...';
}
function clearLoading(){ document.getElementById('loading-overlay').style.display='none'; }

// ── AUTH ──────────────────────────────────────────────
async function doLogin(){
  const name =document.getElementById('login-name').value.trim();
  const phone=document.getElementById('login-phone').value.trim();
  const errEl=document.getElementById('login-error');
  errEl.textContent='';
  if(!name){errEl.textContent='이름을 입력해주세요.';return;}
  if(!/^\d{4}$/.test(phone)){errEl.textContent='전화번호 뒷 4자리를 숫자로 입력해주세요.';return;}
  const key=userKey(name,phone);
  setLoading('로그인 중...');
  try{
    const {data:existing}=await sb.from('users').select('user_key').eq('user_key',key).maybeSingle();
    if(!existing){
      const {error}=await sb.from('users').insert({name,phone,user_key:key});
      if(error) throw error;
      if(key===userKey('신지호','5251')){
        const rows=SEED.map((c,i)=>({user_key:key,name:c.name,type:c.type,
          industry:c.industry,job:c.job,job_detail:c.job_detail,
          memo:c.memo,sort_order:i,...stepsToDb(c.steps)}));
        await sb.from('companies').insert(rows);
      }
    }
    currentUser={name,phone,key};
    localStorage.setItem('jt_last_user',JSON.stringify({name,phone}));
    await fetchCompanies();
    clearLoading();
    document.getElementById('login-screen').style.display='none';
    renderUserBadge();
    render();
    loadKeyStatus();
    updateFeedbackRedDot();
  }catch(e){
    clearLoading();
    errEl.textContent=e.message?.includes('Failed to fetch')?
      'Supabase 연결 실패. 개발자에게 문의하세요.':'오류: '+(e.message||e);
  }
}

function doLogout(){
  if(!confirm('로그아웃 하시겠어요?')) return;
  currentUser=null; companies=[];
  document.getElementById('login-screen').style.display='flex';
  document.getElementById('login-name').value='';
  document.getElementById('login-phone').value='';
  document.getElementById('user-badge-wrap').innerHTML='';
  renderHeaderDeadlineBadge();
  document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
  document.querySelector('#tab-tracker').classList.add('active');
  document.querySelectorAll('.tab-btn').forEach((b,i)=>b.classList.toggle('active',i===0));
}

function renderUserBadge(){
  if(!currentUser) return;
  document.getElementById('user-badge-wrap').innerHTML=`
    <div class="user-badge" onclick="doLogout()" title="클릭하면 로그아웃">
      <div class="user-dot"></div>
      <span class="user-name">${esc(currentUser.name)}</span>
      <span class="user-logout">로그아웃</span>
    </div>`;
}

// ── DB ────────────────────────────────────────────────
async function fetchCompanies(){
  const {data,error}=await sb.from('companies').select('*')
    .eq('user_key',currentUser.key)
    .order('sort_order',{ascending:true})
    .order('created_at',{ascending:true});
  if(error) throw error;
  companies=(data||[]).map(dbToCompany);
}

// ── TABS ──────────────────────────────────────────────
const __stepupPerf = window.__stepupPerf || (window.__stepupPerf = { raf:{}, timers:{}, idle:{}, hooks:{} });
function stepupScheduleRaf(key, fn){
  const perf = window.__stepupPerf || (window.__stepupPerf = { raf:{}, timers:{}, idle:{}, hooks:{} });
  if (perf.raf[key]) cancelAnimationFrame(perf.raf[key]);
  perf.raf[key] = requestAnimationFrame(() => {
    perf.raf[key] = 0;
    fn();
  });
}
function stepupScheduleTimeout(key, fn, delay=32){
  const perf = window.__stepupPerf || (window.__stepupPerf = { raf:{}, timers:{}, idle:{}, hooks:{} });
  if (perf.timers[key]) clearTimeout(perf.timers[key]);
  perf.timers[key] = setTimeout(() => {
    perf.timers[key] = 0;
    fn();
  }, delay);
}
function stepupScheduleIdle(key, fn, timeout=120){
  const perf = window.__stepupPerf || (window.__stepupPerf = { raf:{}, timers:{}, idle:{}, hooks:{} });
  if (perf.idle[key]) {
    if (typeof cancelIdleCallback === 'function') cancelIdleCallback(perf.idle[key]);
    else clearTimeout(perf.idle[key]);
  }
  if (typeof requestIdleCallback === 'function') {
    perf.idle[key] = requestIdleCallback(() => {
      perf.idle[key] = 0;
      fn();
    }, { timeout });
  } else {
    perf.idle[key] = setTimeout(() => {
      perf.idle[key] = 0;
      fn();
    }, Math.min(timeout, 48));
  }
}
function stepupRegisterHook(name, key, fn){
  const perf = window.__stepupPerf || (window.__stepupPerf = { raf:{}, timers:{}, idle:{}, hooks:{} });
  if (!perf.hooks[name]) perf.hooks[name] = new Map();
  perf.hooks[name].set(key, fn);
}
function stepupRunHooks(name, ...args){
  const perf = window.__stepupPerf || (window.__stepupPerf = { raf:{}, timers:{}, idle:{}, hooks:{} });
  if (!perf.hooks[name]) return;
  perf.hooks[name].forEach((fn) => {
    try { fn(...args); }
    catch (err) { console.error('[StepUp hook]', name, err); }
  });
}
window.stepupScheduleRaf = stepupScheduleRaf;
window.stepupScheduleTimeout = stepupScheduleTimeout;
window.stepupScheduleIdle = stepupScheduleIdle;
window.stepupRegisterHook = stepupRegisterHook;
window.stepupRunHooks = stepupRunHooks;

const __stepupViewCache = window.__stepupViewCache || (window.__stepupViewCache = {
  tableSig: '',
  statsSig: '',
  analysisCompanySig: '',
  calendarSig: '',
  deadlineAlertSig: '',
  settingsCompanySig: '',
  news: {
    loading: false,
    categoryHtml: {},
    lastLoadedAt: 0
  },
  feedback: {
    loading: false,
    lastLoadedAt: 0
  }
});
function buildCompanySig(mapper){
  return companies.map(c => mapper(c)).join('~');
}
function getActiveNewsCategory(){
  const activeCat = document.querySelector('.news-cat-btn.active');
  return activeCat?.getAttribute('onclick')?.match(/'([^']+)'/)?.[1] || 'all';
}
function findTabButton(tab){
  return Array.from(document.querySelectorAll('.tab-btn')).find(btn => btn.getAttribute('onclick')?.includes(`'${tab}'`)) || null;
}
function findAnaButton(tab){
  return Array.from(document.querySelectorAll('.ana-tab')).find(btn => btn.getAttribute('onclick')?.includes(`'${tab}'`)) || null;
}

const __stepupUiState = window.__stepupUiState || (window.__stepupUiState = {
  activeTab: 'tracker',
  board: { token: 0, hydratedSig: '' }
});
function getBoardPerfSignature(){
  return companies.map(c => [
    c.id,
    c.name,
    c.type,
    c.industry || '',
    c.job || '',
    c.deadline || '',
    Array.isArray(c.steps) ? c.steps.join('') : ''
  ].join('|')).join('~');
}
function renderBoardPlaceholders(){
  const statsEl = document.getElementById('stats-dashboard');
  const jobEl = document.getElementById('job-dashboard');
  const groupEl = document.getElementById('group-dashboard');
  if (statsEl && !statsEl.dataset.loadingSig) statsEl.innerHTML = '<div class="no-data">보드 통계를 준비하고 있습니다...</div>';
  if (jobEl && !jobEl.dataset.loadingSig) jobEl.innerHTML = '<div class="no-data">직무 분석을 준비하고 있습니다...</div>';
  if (groupEl && !groupEl.dataset.loadingSig) groupEl.innerHTML = '<div class="no-data">그룹사 현황을 준비하고 있습니다...</div>';
}
function renderBoardStaged(force=false){
  renderBoard();
  const statsEl = document.getElementById('stats-dashboard');
  const jobEl = document.getElementById('job-dashboard');
  const groupEl = document.getElementById('group-dashboard');
  const sig = getBoardPerfSignature();
  const boardState = __stepupUiState.board;
  const dashboardsReady = [statsEl, jobEl, groupEl].every(el => el && el.innerHTML.trim());
  if (!force && dashboardsReady && boardState.hydratedSig === sig) return;
  boardState.token += 1;
  const token = boardState.token;
  [statsEl, jobEl, groupEl].forEach((el) => {
    if (!el) return;
    el.dataset.loadingSig = sig;
  });
  renderBoardPlaceholders();
  stepupScheduleTimeout('board-primary', () => {
    if (token !== boardState.token) return;
    if (!document.getElementById('tab-board')?.classList.contains('active')) return;
    renderStatsDash();
    if (statsEl) delete statsEl.dataset.loadingSig;
    stepupScheduleIdle('board-secondary', () => {
      if (token !== boardState.token) return;
      if (!document.getElementById('tab-board')?.classList.contains('active')) return;
      renderJobDash();
      if (jobEl) delete jobEl.dataset.loadingSig;
      stepupScheduleIdle('board-tertiary', () => {
        if (token !== boardState.token) return;
        if (!document.getElementById('tab-board')?.classList.contains('active')) return;
        renderGroupDash();
        if (groupEl) delete groupEl.dataset.loadingSig;
        boardState.hydratedSig = sig;
      }, 180);
    }, 120);
  }, 16);
}

function loadSettingsTabStaged(){
  stepupScheduleRaf('settings-tab', () => {
    loadKeyStatus();
    loadSettingsTab();
  });
}

function switchTab(tab,btn){
  if (!tab) return;
  __stepupUiState.activeTab = tab;
  document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  const targetSection = document.getElementById('tab-'+tab);
  if (targetSection) targetSection.classList.add('active');
  if (btn) btn.classList.add('active');
  const runTabRender = () => {
    if(tab==='board'){ renderBoardStaged(false); return; }
    if(tab==='calendar'){ renderCalendar(); return; }
    if(tab==='news'){ initNewsTab(); return; }
    if(tab==='analysis'){ renderAnaSelect(); return; }
    if(tab==='settings'){ loadSettingsTabStaged(); return; }
    if(tab==='feedback'){ renderFeedbackTab(); }
  };
  stepupScheduleRaf('tab-enter', () => {
    runTabRender();
    stepupScheduleRaf('tab-after-change', () => stepupRunHooks('afterTabChange', tab));
  });
}
function switchDash(view,btn){
  document.querySelectorAll('.dash-view').forEach(v=>v.classList.remove('active'));
  document.querySelectorAll('.dash-tab').forEach(b=>b.classList.remove('active'));
  document.getElementById('dash-'+view).classList.add('active');
  btn.classList.add('active');
  stepupScheduleRaf('dash-after-change', () => stepupRunHooks('afterDashChange', view));
}
function switchAna(tab,btn){
  document.querySelectorAll('.ana-section').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.ana-tab').forEach(b=>b.classList.remove('active'));
  document.getElementById('ana-'+tab).classList.add('active');
  btn.classList.add('active');
  const maps={'passcheck':'ana-pass-company','motive':'ana-motive-company'};
  if(maps[tab]) syncAnaCompany(maps[tab]);
  stepupScheduleRaf('ana-after-change', () => stepupRunHooks('afterAnaChange', tab));
}
function syncAnaCompany(selId){
  const sel=document.getElementById(selId);
  if(!sel) return;
  const cur=sel.value;
  sel.innerHTML='<option value="">기업 선택 (선택사항)</option>'+
    companies.map(c=>`<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('');
  if(cur) sel.value=cur;
}

// ── STATS ─────────────────────────────────────────────
function getActiveProgressCount(list=companies){
  return list.filter(c => c.steps[0] && !c.steps[4] && !c.steps[5]).length;
}

function renderStats(){
  const total   = companies.length;
  const subCnt  = companies.filter(c=>c.steps[0]).length;
  const docsCnt = companies.filter(c=>c.steps[1]).length;
  const passed  = companies.filter(c=>c.steps[4]).length;
  const failed  = companies.filter(c=>c.steps[5]).length;
  const active  = getActiveProgressCount(companies);
  document.getElementById('stats-grid').innerHTML=[
    ["전체 지원",  total,   "var(--accent)"],
    ["서류제출",   subCnt,  "var(--text2)"],
    ["서류합격",   docsCnt, "var(--text)"],
    ["진행 중",    active,  "var(--amber)"],
    ["최종합격",   passed,  "var(--green)"],
    ["불합격",     failed,  "var(--red)"],
  ].map(([l,v,c],i)=>`<div class="stat-card"><div class="stat-label">${l}</div><div class="stat-val" style="color:${i===4||i===5?c:'var(--text)'}">${v}</div></div>`).join('');
}

// ── TABLE ─────────────────────────────────────────────
function renderTable(force=false){
  const tb=document.getElementById('tbody');
  const filtered = getSortedCompanies(getFilteredCompanies());
  const tableSig = filtered.map(c => [
    c.id,
    c.name,
    c.type,
    c.industry || '',
    c.job || '',
    c.deadline || '',
    Array.isArray(c.steps) ? c.steps.join('') : '',
    c.memo || ''
  ].join('|')).join('~');

  if (!force && __stepupViewCache.tableSig === tableSig) return;

  if(!companies.length){
    tb.innerHTML=`<tr><td colspan="11" class="empty-state">기업을 추가해보세요!</td></tr>`;
    __stepupViewCache.tableSig = tableSig;
    return;
  }
  if(!filtered.length){
    tb.innerHTML=`<tr><td colspan="11" class="empty-state">해당 단계의 기업이 없습니다.</td></tr>`;
    __stepupViewCache.tableSig = tableSig;
    return;
  }
  tb.innerHTML=filtered.map(c=>`
    <tr id="row-${c.id}">
      <td><strong>${esc(c.name)}</strong></td>
      <td>
        <select onchange="updateType(${c.id},this.value)" style="background:var(--bg3);border:1px solid var(--border2);border-radius:var(--rs);padding:3px 7px;color:var(--text);font-size:11px;font-family:'Noto Sans KR',sans-serif;cursor:pointer;outline:none;">
          <option value="target" ${c.type==='target'?'selected':''}>🎯 목표</option>
          <option value="safe" ${c.type==='safe'?'selected':''}>🛡 안전</option>
        </select>
      </td>
      <td style="font-size:12px;color:var(--text2)">${esc(c.industry)||'—'}</td>
      <td style="font-size:12px;color:var(--text2)">${esc(c.job)||'—'}</td>
      ${[0,1,2,3,4,5].map(i=>{
        const done=c.steps[i],can=canActivate(c,i);
        const cls=done?`step-btn done-${i}`:(can?'step-btn':'step-btn locked');
        const txt=done?'✓':(can?'○':'🔒');
        const tip=done?STEP_LABELS[i]+' 완료':(can?STEP_LABELS[i]:'이전 단계 완료 필요');
        return `<td style="text-align:center"><button class="${cls}" data-tip="${tip}" onclick="toggleStep(${c.id},${i})">${txt}</button></td>`;
      }).join('')}
      <td style="text-align:center">${c.deadline?`<span style='font-size:11px;color:var(--text2)'>${c.deadline}</span>${deadlineBadge(c.deadline)}`:'<span style="color:var(--text3);font-size:11px">—</span>'}</td>
      <td><input class="memo-inp" value="${esc(c.memo)}" placeholder="메모..." onchange="updateMemo(${c.id},this.value)"></td>
      <td>
        <button class="action-btn ai-help" onclick="openAIHelper(${c.id})" title="AI 자소서 도우미">🤖</button>
        <button class="action-btn edit" onclick="openEdit(${c.id})" title="수정">✏</button>
        <button class="action-btn del" onclick="deleteCompany(${c.id})" title="삭제">×</button>
      </td>
    </tr>`).join('');

  __stepupViewCache.tableSig = tableSig;
}

function render(){ renderStats(); renderTable(); updatePipeFilterCounts(); renderHeaderDeadlineBadge(); if(typeof renderCalendar==='function'&&document.getElementById('tab-calendar')?.classList.contains('active')) renderCalendar(); }

// ── CALENDAR ──────────────────────────────────────────
let calYear  = new Date().getFullYear();
let calMonth = new Date().getMonth(); // 0-based

function calToday(){ calYear=new Date().getFullYear(); calMonth=new Date().getMonth(); renderCalendar(true); }
function calMove(d){ calMonth+=d; if(calMonth>11){calMonth=0;calYear++;} if(calMonth<0){calMonth=11;calYear--;} renderCalendar(true); }

function renderCalendar(force=false){
  const sig = `${calYear}-${calMonth}::` + buildCompanySig(c => [
    c.id,
    c.name,
    c.job || '',
    c.industry || '',
    c.deadline || '',
    c.steps?.[4] ? 1 : 0,
    c.steps?.[5] ? 1 : 0
  ].join('|'));
  if (!force && __stepupViewCache.calendarSig === sig) return;

  const today = new Date(); today.setHours(0,0,0,0);
  const label = `${calYear}년 ${calMonth+1}월`;
  document.getElementById('cal-month-label').textContent = label;

  const eventMap = {};
  for(const c of companies){
    if(!c.deadline) continue;
    const d = new Date(c.deadline); d.setHours(0,0,0,0);
    if(d.getFullYear()===calYear && d.getMonth()===calMonth){
      const day = d.getDate();
      if(!eventMap[day]) eventMap[day]=[];
      eventMap[day].push(c);
    }
  }

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const lastDate = new Date(calYear, calMonth+1, 0).getDate();
  const prevLastDate = new Date(calYear, calMonth, 0).getDate();

  const DOWS = ['일','월','화','수','목','금','토'];
  let html = DOWS.map(d=>`<div class="cal-dow">${d}</div>`).join('');

  for(let i=firstDay-1;i>=0;i--){
    html += `<div class="cal-cell other-month"><div class="cal-date">${prevLastDate-i}</div></div>`;
  }

  for(let day=1;day<=lastDate;day++){
    const thisDate = new Date(calYear,calMonth,day); thisDate.setHours(0,0,0,0);
    const isToday = thisDate.getTime()===today.getTime();
    const events = eventMap[day]||[];
    const hasEvent = events.length>0;
    let cls = 'cal-cell'+(isToday?' today':'')+(hasEvent?' has-event':'');
    const dateHtml = isToday
      ? `<div class="cal-date"><span style="background:var(--accent);color:#fff;width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center">${day}</span></div>`
      : `<div class="cal-date" style="color:${(new Date(calYear,calMonth,day).getDay()===0)?'var(--red)':(new Date(calYear,calMonth,day).getDay()===6)?'var(--accent)':'var(--text2)'}">${day}</div>`;
    const evHtml = events.slice(0,3).map(c=>{
      const indCls = 'ind-'+(c.industry||'중소기업');
      const statusCls = c.steps[4]?'passed':c.steps[5]?'failed':indCls;
      return `<div class="cal-event ${statusCls}" title="${c.name} — ${c.job||'직무미입력'}">${c.name}</div>`;
    }).join('') + (events.length>3?`<div style="font-size:9px;color:var(--text3)">+${events.length-3}개</div>`:'');
    html += `<div class="${cls}">${dateHtml}${evHtml}</div>`;
  }

  const totalCells = firstDay + lastDate;
  const remaining = totalCells%7===0?0:7-(totalCells%7);
  for(let i=1;i<=remaining;i++){
    html += `<div class="cal-cell other-month"><div class="cal-date">${i}</div></div>`;
  }

  document.getElementById('cal-grid').innerHTML = html;
  __stepupViewCache.calendarSig = sig;
}


// ── CRUD ──────────────────────────────────────────────
async function addCompany(){
  const name=document.getElementById('inp-name').value.trim();
  if(!name){alert('기업명을 입력해주세요.');return;}
  setLoading('추가 중...');
  try{
    const {data,error}=await sb.from('companies').insert({
      user_key:currentUser.key,name,
      type:document.getElementById('inp-type').value,
      industry:document.getElementById('inp-industry').value,
      job:document.getElementById('inp-job').value.trim(),
      job_detail:'',memo:'',deadline:document.getElementById('inp-deadline').value||'',
      sort_order:companies.length,
      ...stepsToDb([false,false,false,false,false,false])
    }).select().single();
    if(error) throw error;
    companies.push(dbToCompany(data));
    document.getElementById('inp-name').value='';
    document.getElementById('inp-job').value='';
    document.getElementById('inp-deadline').value='';
    render();
  }catch(e){alert('추가 오류: '+e.message);}
  clearLoading();
}


async function updateType(id, val){
  const c=companies.find(x=>x.id===id);
  if(!c) return;
  c.type=val;
  renderStats();
  try{await sb.from('companies').update({type:val}).eq('id',id).eq('user_key',currentUser.key);}
  catch(e){alert('저장 오류: '+e.message);}
}

async function toggleStep(id,idx){
  const c=companies.find(x=>x.id===id);
  if(!c) return;
  const pre=STEP_PREREQ[idx];
  if(!c.steps[idx]&&pre!==null&&!c.steps[pre]){
    alert(`'${STEP_LABELS[idx]}' 단계는 '${STEP_LABELS[pre]}' 완료 후 활성화됩니다.`);return;
  }
  if(idx===4&&!c.steps[4]) c.steps[5]=false;
  if(idx===5&&!c.steps[5]) c.steps[4]=false;
  if(c.steps[idx]){for(let l=idx+1;l<5;l++) c.steps[l]=false;}
  c.steps[idx]=!c.steps[idx];
  if(typeof onStepChange==='function') onStepChange(c, idx, c.steps[idx]);
  render();
  try{await sb.from('companies').update(stepsToDb(c.steps)).eq('id',id).eq('user_key',currentUser.key);}
  catch(e){alert('저장 오류: '+e.message);await fetchCompanies();render();}
}

async function updateMemo(id,val){
  const c=companies.find(x=>x.id===id);
  if(!c) return;
  c.memo=val;
  try{await sb.from('companies').update({memo:val}).eq('id',id).eq('user_key',currentUser.key);}catch(e){}
}

async function deleteCompany(id){
  const c=companies.find(x=>x.id===id);
  if(!c||!confirm(`'${c.name}'을(를) 삭제할까요?`)) return;
  companies=companies.filter(x=>x.id!==id);render();
  try{await sb.from('companies').delete().eq('id',id).eq('user_key',currentUser.key);}
  catch(e){alert('삭제 오류: '+e.message);await fetchCompanies();render();}
}

// ── EDIT MODAL ────────────────────────────────────────
function openEdit(id){
  const c=companies.find(x=>x.id===id);if(!c) return;
  document.getElementById('edit-id').value=id;
  document.getElementById('modal-title').textContent=`'${c.name}' 수정`;
  document.getElementById('edit-name').value=c.name;
  document.getElementById('edit-type').value=c.type;
  document.getElementById('edit-industry').value=c.industry||'';
  document.getElementById('edit-job').value=c.job||'';
  document.getElementById('edit-deadline').value=c.deadline||'';
  document.getElementById('edit-job-detail').value=c.job_detail||'';
  document.getElementById('edit-memo').value=c.memo||'';
  document.getElementById('modal-overlay').classList.add('open');
}
function closeModal(){document.getElementById('modal-overlay').classList.remove('open');}
async function saveEdit(){
  const id=+document.getElementById('edit-id').value;
  const c=companies.find(x=>x.id===id);if(!c) return;
  const fields={
    name:document.getElementById('edit-name').value.trim()||c.name,
    type:document.getElementById('edit-type').value,
    industry:document.getElementById('edit-industry').value,
    job:document.getElementById('edit-job').value.trim(),
    job_detail:document.getElementById('edit-job-detail').value.trim(),
    memo:document.getElementById('edit-memo').value.trim(),
    deadline:document.getElementById('edit-deadline').value||'',
  };
  Object.assign(c,fields);closeModal();render();renderCalendar();
  try{await sb.from('companies').update(fields).eq('id',id).eq('user_key',currentUser.key);}
  catch(e){alert('저장 오류: '+e.message);}
}

// ── BOARD ─────────────────────────────────────────────
function renderBoard(){
  const stages=[
    {idx:0,label:"서류제출",color:"#8a91a0"},{idx:1,label:"서류합격",color:"var(--teal)"},
    {idx:2,label:"1차면접",color:"var(--accent)"},{idx:3,label:"2차면접",color:"var(--purple)"},
    {idx:4,label:"최종합격",color:"var(--green)"},{idx:5,label:"불합격",color:"var(--red)"},
  ];
  document.getElementById('board-grid').innerHTML=stages.map(s=>{
    const items=companies.filter(c=>{
      if(s.idx===4) return c.steps[4];
      if(s.idx===5) return c.steps[5];
      if(c.steps[4]||c.steps[5]) return false;
      if(!c.steps[s.idx]) return false;
      if(s.idx<4&&c.steps[s.idx+1]) return false;
      return true;
    });
    return `<div class="board-col">
      <div class="board-hdr"><div class="board-dot" style="background:${s.color}"></div>
      <span class="board-hdr-label">${s.label}</span><span class="board-hdr-count">(${items.length})</span></div>
      <div class="board-body">${items.length?items.map(c=>`
        <div class="board-card"><div class="board-card-name">${esc(c.name)}</div>
        <div class="board-card-meta">${TYPE_LABELS[c.type]}${c.industry?' · '+esc(c.industry):''}${c.job?' · '+esc(c.job):''}</div>
        </div>`).join(''):'<div class="board-empty">없음</div>'}</div></div>`;
  }).join('');
}

// ── JOB GROUP ENGINE ──────────────────────────────────
const JOB_GROUPS=[
  {name:"영업",color:"#f5a623",bg:"rgba(245,166,35,.13)",kw:["영업","세일즈","sales","b2b","b2c","수주","거래처","고객관리","bd","해외영업","영업관리","기술영업","솔루션영업","채널","대리점","유통"]},
  {name:"마케팅",color:"#a78bfa",bg:"rgba(167,139,250,.13)",kw:["마케팅","marketing","브랜드","광고","콘텐츠","sns","퍼포먼스","crm","그로스","growth","md","캠페인","pr","홍보","디지털마케팅","seo","sem"]},
  {name:"개발",color:"#4f7fff",bg:"rgba(79,127,255,.13)",kw:["개발","developer","engineer","엔지니어","backend","frontend","fullstack","풀스택","ios","android","devops","sre","infra","인프라","cloud","클라우드","sw","소프트웨어","python","java","react","node"]},
  {name:"데이터",color:"#34d8b4",bg:"rgba(52,216,180,.13)",kw:["데이터","data","분석","analyst","analytics","bi","머신러닝","딥러닝","ai","인공지능","ml","nlp","통계","sql","etl","pipeline","scientist"]},
  {name:"기획/전략",color:"#3ecf8e",bg:"rgba(62,207,142,.13)",kw:["기획","전략","strategy","pm","po","product","프로덕트","사업","신사업","경영","컨설팅","ux","서비스기획","플래닝","operations","운영","biz"]},
  {name:"재무/회계",color:"#f06060",bg:"rgba(240,96,96,.13)",kw:["재무","회계","finance","accounting","세무","ipo","ir","자금","원가","경리","투자","심사","리스크"]},
  {name:"HR/총무",color:"#ec4899",bg:"rgba(236,72,153,.13)",kw:["hr","인사","채용","hrd","조직","총무","노무","급여","인재","talent","culture","피플","people"]},
  {name:"물류/SCM",color:"#f97316",bg:"rgba(249,115,22,.13)",kw:["물류","scm","공급망","supply chain","구매","조달","sourcing","재고","창고","포워딩","무역","수출입","통관","배송","유통","logi"]},
  {name:"연구/R&D",color:"#06b6d4",bg:"rgba(6,182,212,.13)",kw:["연구","r&d","rd","개발연구","기술연구","lab","실험","화학","재료","소재","바이오","신약","임상","의약"]},
  {name:"디자인",color:"#d946ef",bg:"rgba(217,70,239,.13)",kw:["디자인","design","ui","ux","그래픽","visual","브랜딩","제품디자인","산업디자인","패키지","모션"]},
];

function detectJobGroup(j){
  if(!j) return null;
  const lower=j.toLowerCase().replace(/\s/g,'');
  for(const g of JOB_GROUPS){for(const kw of g.kw){if(lower.includes(kw.replace(/\s/g,''))) return g;}}
  return {name:"기타",color:"#8a91a0",bg:"rgba(138,145,160,.13)"};
}
function getJobGroupMap(){
  const map={};
  for(const c of companies){
    const g=detectJobGroup(c.job);const key=g?g.name:"기타";
    if(!map[key]) map[key]={group:g||{name:"기타",color:"#8a91a0",bg:"rgba(138,145,160,.13)"},items:[]};
    map[key].items.push(c);
  }
  return map;
}

// ── GROUP ENGINE ──────────────────────────────────────
const GROUP_DB=[
  {name:"삼성",color:"#1428a0",kw:["삼성","samsung","제일기획","에스원","호텔신라","삼성sds","삼성전자","삼성물산","삼성생명","삼성화재","삼성증권","삼성SDI","삼성전기","삼성중공업","삼성바이오"]},
  {name:"LG",color:"#a50034",kw:["lg","엘지","LG전자","LG화학","LG유플러스","LG이노텍","LG에너지솔루션","LG디스플레이","LG헬로비전","LG생활건강","LG CNS"]},
  {name:"SK",color:"#ea0029",kw:["sk","에스케이","SK하이닉스","SK텔레콤","SK이노베이션","SK에너지","SK온","SK바이오","SK네트웍스","SK실트론","SK스퀘어","SKC"]},
  {name:"현대",color:"#002c5f",kw:["현대","hyundai","기아","현대모비스","현대제철","현대건설","현대글로비스","현대오토에버","현대위아","현대로템","현대미포조선","이노션"]},
  {name:"롯데",color:"#ed1c24",kw:["롯데","lotte","롯데쇼핑","롯데케미칼","롯데칠성","롯데제과","롯데호텔","롯데건설","롯데렌탈","롯데카드","롯데정보통신","코리아세븐"]},
  {name:"한화",color:"#ff6600",kw:["한화","hanwha","한화솔루션","한화에어로스페이스","한화오션","한화생명","한화손해보험","한화투자증권","한화시스템","한화건설","갤러리아"]},
  {name:"포스코",color:"#004a96",kw:["포스코","posco","포스코홀딩스","포스코인터내셔널","포스코건설","포스코DX","포스코퓨처엠","포스코에너지"]},
  {name:"GS",color:"#006633",kw:["gs","지에스","GS칼텍스","GS리테일","GS건설","GS에너지","GS글로벌","GS홈쇼핑"]},
  {name:"현대중공업",color:"#003087",kw:["HD현대","현대중공업","현대미포","현대삼호중공업","현대일렉트릭","현대건설기계","현대오일뱅크"]},
  {name:"신세계",color:"#1a1a1a",kw:["신세계","이마트","스타벅스","SSG","신세계푸드","광주신세계","센트럴시티","까사미아","조선호텔"]},
  {name:"CJ",color:"#e2001a",kw:["cj","씨제이","CJ제일제당","CJ대한통운","CJ ENM","CJ CGV","CJ올리브영","CJ프레시웨이","CJ바이오"]},
  {name:"카카오",color:"#fee500",textColor:"#3c1e1e",kw:["카카오","kakao","카카오페이","카카오뱅크","카카오모빌리티","카카오엔터","카카오게임즈","카카오헬스케어","카카오스타일"]},
  {name:"네이버",color:"#03c75a",kw:["네이버","naver","네이버파이낸셜","네이버웹툰","네이버클라우드","라인","스노우","웍스모바일"]},
  {name:"쿠팡",color:"#ee2222",kw:["쿠팡","coupang","쿠팡이츠","쿠팡플레이"]},
  {name:"두산",color:"#002f87",kw:["두산","doosan","두산에너빌리티","두산밥캣","두산퓨얼셀","두산로보틱스"]},
  {name:"한진",color:"#003082",kw:["한진","hanjin","대한항공","한진칼","진에어"]},
  {name:"토스",color:"#3182f6",kw:["토스","toss","비바리퍼블리카","토스뱅크","토스페이먼츠","토스증권"]},
  {name:"배달의민족",color:"#2ac1bc",kw:["배달의민족","배민","우아한형제들","baemin"]},
  {name:"당근",color:"#ff6f0f",kw:["당근","당근마켓","karrot"]},
  {name:"라인",color:"#06c755",kw:["라인","line","라인플러스","line plus","라인게임즈"]},
  {name:"크래프톤",color:"#1c3058",kw:["크래프톤","krafton","배틀그라운드","pubg","블루홀"]},
  {name:"넥슨",color:"#003087",kw:["넥슨","nexon","넥슨코리아","neople","넥슨게임즈"]},
  {name:"넷마블",color:"#f01f1f",kw:["넷마블","netmarble"]},
  {name:"엔씨소프트",color:"#1f57a4",kw:["엔씨","ncsoft","엔씨소프트"]},
];

function detectGroup(name){
  const lower=name.toLowerCase().replace(/\s/g,'');
  for(const g of GROUP_DB){for(const kw of g.kw){if(lower.includes(kw.toLowerCase().replace(/\s/g,''))) return g;}}
  return null;
}
function getGroupMap(){
  const map={};
  for(const c of companies){
    const g=detectGroup(c.name);const key=g?g.name:'__독립__';
    if(!map[key]) map[key]={group:g,items:[]};
    map[key].items.push(c);
  }
  return map;
}

// ── STATS DASHBOARD ───────────────────────────────────
function renderStatsDash(){
  const el=document.getElementById('stats-dashboard');
  if(!companies.length){el.innerHTML='<div class="no-data">기업을 추가하면 통계가 표시됩니다.</div>';return;}
  const total       = companies.length;
  const submitCount = companies.filter(c=>c.steps[0]).length;
  const docs        = companies.filter(c=>c.steps[1]).length;
  const int1        = companies.filter(c=>c.steps[2]).length;
  const int2        = companies.filter(c=>c.steps[3]).length;
  const passed      = companies.filter(c=>c.steps[4]).length;
  const failed      = companies.filter(c=>c.steps[5]).length;
  const active      = getActiveProgressCount(companies);
  const pct=(n,d)=>d?Math.round(n/d*100):0;
  const indMap={};
  for(const c of companies){
    const k=c.industry||'미분류';if(!indMap[k]) indMap[k]={total:0,pass:0,fail:0};
    indMap[k].total++;if(c.steps[3])indMap[k].pass++;if(c.steps[4])indMap[k].fail++;
  }
  const indSorted=Object.entries(indMap).sort((a,b)=>b[1].total-a[1].total);
  const maxInd=Math.max(...indSorted.map(x=>x[1].total),1);
  const typeMap={target:{label:'🎯 목표',total:0,pass:0,fail:0},safe:{label:'🛡 안전',total:0,pass:0,fail:0}};
  for(const c of companies){typeMap[c.type].total++;if(c.steps[3])typeMap[c.type].pass++;if(c.steps[4])typeMap[c.type].fail++;}

  el.innerHTML=`
  <div class="dash-section"><div class="dash-section-title">전체 현황</div>
  <div class="dash-grid-4">
    ${[["총 지원",total+"개","var(--accent)"],["합격률",pct(passed,total)+"%","var(--green)"],["진행 중",active+"","var(--amber)"],["불합격",failed+"","var(--red)"]].map(([l,v,c])=>`
    <div class="dash-card" style="text-align:center"><div class="dash-card-title">${l}</div>
    <div class="big-num" style="color:${c}">${v}</div></div>`).join('')}
  </div></div>
  <div class="dash-grid-2">
    <div>
      <div class="dash-section"><div class="dash-section-title">전형 단계별 퍼널</div>
      <div class="dash-card">
        ${[['서류제출',submitCount,total,'#8a91a0'],['서류합격',docs,submitCount,'var(--teal)'],['1차면접',int1,docs,'var(--accent)'],['2차면접',int2,int1,'var(--purple)'],['최종합격',passed,int2,'var(--green)']].map(([label,n,d,color])=>`
        <div class="funnel-row"><span class="funnel-label">${label}</span>
        <div class="funnel-bar" style="background:${color};width:${Math.max(d?Math.round(n/d*100):0,4)}%">${n}</div>
        <span class="funnel-pct">${d?pct(n,d)+'%':'—'}</span></div>`).join('')}
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
          ${[['서류제출률',pct(submitCount,total)+'%','#8a91a0'],['서류합격률',pct(docs,submitCount||1)+'%','var(--teal)'],['면접전환율',pct(int1,docs||1)+'%','var(--accent)'],['최종합격률',pct(passed,total)+'%','var(--green)']].map(([l,v,c])=>`
          <span class="rate-chip"><span style="color:${c};font-weight:600">${v}</span> ${l}</span>`).join('')}
        </div>
      </div></div>
      <div class="dash-section"><div class="dash-section-title">분류별 현황</div>
      <div class="dash-card">
        ${Object.entries(typeMap).map(([k,v])=>`
        <div class="bar-row"><span class="bar-label">${v.label}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${pct(v.total,total)}%;background:${k==='target'?'var(--accent)':'var(--green)'}"></div></div>
        <span class="bar-count">${v.total}</span>
        <span style="font-size:10px;color:var(--green);margin-left:4px">${v.pass?v.pass+'합':''}</span>
        <span style="font-size:10px;color:var(--red)">${v.fail?' '+v.fail+'탈':''}</span>
        </div>`).join('')}
      </div></div>
    </div>
    <div>
      <div class="dash-section"><div class="dash-section-title">규모별 지원 현황</div>
      <div class="dash-card">
        ${indSorted.length?indSorted.map(([name,v])=>`
        <div class="bar-row"><span class="bar-label bar-label-wide">${name}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${pct(v.total,maxInd)}%;background:var(--accent)"></div></div>
        <span class="bar-count">${v.total}</span>
        ${v.pass?`<span style="font-size:10px;color:var(--green);margin-left:4px">${v.pass}합</span>`:''}
        ${v.fail?`<span style="font-size:10px;color:var(--red)">${v.fail}탈</span>`:''}</div>`).join('')
        :'<div class="no-data">산업군을 입력하면 표시됩니다.</div>'}
      </div></div>
    </div>
  </div>`;
}

// ── JOB DASHBOARD ─────────────────────────────────────
function renderJobDash(){
  const el=document.getElementById('job-dashboard');
  const groupMap=getJobGroupMap();const total=companies.length;
  if(!total){el.innerHTML='<div class="no-data">직무를 입력하면 분석이 표시됩니다.</div>';return;}
  const wordFreq={};
  for(const c of companies){if(!c.job)continue;
    c.job.split(/[\s,·\/]+/).forEach(w=>{if(w.length>=2)wordFreq[w]=(wordFreq[w]||0)+1;});
  }
  const topWords=Object.entries(wordFreq).sort((a,b)=>b[1]-a[1]).slice(0,20);
  const maxW=topWords[0]?.[1]||1;
  const sorted=Object.entries(groupMap).sort((a,b)=>b[1].items.length-a[1].items.length);
  el.innerHTML=`
  <div class="dash-section"><div class="dash-section-title">직무 키워드 클라우드</div>
  <div class="dash-card">
    ${topWords.length?`<div class="keyword-cloud">${topWords.map(([w,n])=>{
      const size=10+Math.round(n/maxW*8);
      return `<span class="kw-chip" style="font-size:${size}px;background:rgba(79,127,255,${0.08+n/maxW*0.2});color:var(--accent);border-color:rgba(79,127,255,${0.15+n/maxW*0.3})">${w} <span style="opacity:.6;font-size:10px">${n}</span></span>`;
    }).join('')}</div>`:'<div style="color:var(--text3)">직무를 입력하면 키워드가 표시됩니다.</div>'}
  </div></div>
  <div class="dash-section"><div class="dash-section-title">직군별 지원 현황</div>
  <div class="dash-grid-2">
    ${sorted.map(([gName,{group:g,items}])=>{
      const pass=items.filter(c=>c.steps[3]).length,fail=items.filter(c=>c.steps[4]).length,prog=items.length-pass-fail;
      const pctBar=Math.round(items.length/Math.max(sorted[0][1].items.length,1)*100);
      return `<div class="dash-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <span style="font-size:13px;font-weight:600;color:${g.color}">${gName}</span>
          <span style="font-size:20px;font-weight:700;font-family:'DM Mono',monospace;color:${g.color}">${items.length}</span>
        </div>
        <div class="bar-track" style="margin-bottom:10px"><div class="bar-fill" style="width:${pctBar}%;background:${g.color}"></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          ${pass?`<span class="rate-chip"><span style="color:var(--green)">${pass}합격</span></span>`:''}
          ${fail?`<span class="rate-chip"><span style="color:var(--red)">${fail}탈락</span></span>`:''}
          ${prog?`<span class="rate-chip"><span style="color:var(--amber)">${prog}진행중</span></span>`:''}
        </div>
        ${items.map(c=>{const st=c.steps[3]?'pass':c.steps[4]?'fail':'prog';const stLabel=c.steps[3]?'합격':c.steps[4]?'탈락':'진행';
          return `<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;padding:3px 0;border-bottom:1px solid var(--border)">
            <span style="color:var(--text2)">${esc(c.name)}</span><span class="group-affiliate-tag tag-${st}">${stLabel}</span></div>`;}).join('')}
      </div>`;
    }).join('')}
  </div></div>`;
}

// ── GROUP DASHBOARD ───────────────────────────────────
function renderGroupDash(){
  const el=document.getElementById('group-dashboard');
  if(!companies.length){el.innerHTML='<div class="no-data">기업을 추가하면 그룹사 현황이 표시됩니다.</div>';return;}
  const groupMap=getGroupMap();
  const groups=Object.entries(groupMap).filter(([k])=>k!=='__독립__').sort((a,b)=>b[1].items.length-a[1].items.length);
  const indeps=groupMap['__독립__']?.items||[];
  el.innerHTML=`
  <div class="dash-section"><div class="dash-section-title">그룹사별 지원 현황 <span style="font-weight:400;color:var(--text3);font-size:11px">(클릭하면 상세보기)</span></div>
  ${groups.length?groups.map(([gName,{group:g,items}])=>{
    const pass=items.filter(c=>c.steps[3]).length,fail=items.filter(c=>c.steps[4]).length,prog=items.length-pass-fail;
    const gid='grp-'+gName.replace(/\s/g,'');
    return `<div class="group-card">
      <div class="group-hdr" onclick="toggleGroup('${gid}')">
        <div class="group-hdr-left">
          <div style="width:10px;height:10px;border-radius:50%;background:${g.color}"></div>
          <span class="group-hdr-name">${gName} 그룹</span>
          <span class="group-hdr-count">계열사 ${items.length}개 지원</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          ${pass?`<span class="rate-chip"><span style="color:var(--green)">${pass}합격</span></span>`:''}
          ${fail?`<span class="rate-chip"><span style="color:var(--red)">${fail}탈락</span></span>`:''}
          ${prog?`<span class="rate-chip"><span style="color:var(--amber)">${prog}진행</span></span>`:''}
          <span class="group-arrow" id="arr-${gid}">▼</span>
        </div>
      </div>
      <div class="group-body" id="${gid}">
        ${items.map(c=>{const st=c.steps[3]?'pass':c.steps[4]?'fail':'prog';const stLabel=c.steps[3]?'최종합격':c.steps[4]?'탈락':'진행중';
          const stepNames=['서류','1차','2차','최종'];
          return `<div class="group-affiliate">
            <div><div class="group-affiliate-name">${esc(c.name)}</div>
            <div style="font-size:10px;color:var(--text3);margin-top:2px">${c.industry?esc(c.industry)+' · ':''}${c.job?esc(c.job):''}</div></div>
            <div class="group-affiliate-tags">
              ${c.steps.slice(0,4).map((done,i)=>done?`<span class="group-affiliate-tag" style="background:${['var(--teal-bg)','rgba(79,127,255,.12)','var(--purple-bg)','var(--green-bg)'][i]};color:${['var(--teal)','var(--accent)','var(--purple)','var(--green)'][i]}">${stepNames[i]}</span>`:'').join('')}
              <span class="group-affiliate-tag tag-${st}">${stLabel}</span>
            </div></div>`;}).join('')}
      </div></div>`;
  }).join(''):'<div class="no-data" style="margin-bottom:16px">인식된 그룹사가 없습니다. 삼성전자, 현대자동차 등 계열사명을 입력하면 자동 분류됩니다.</div>'}
  ${indeps.length?`<div class="dash-section"><div class="dash-section-title">독립 기업 / 스타트업</div>
  <div class="dash-card"><div style="display:flex;flex-wrap:wrap;gap:8px">
    ${indeps.map(c=>{const st=c.steps[3]?'pass':c.steps[4]?'fail':'prog';
      return `<div style="display:flex;align-items:center;gap:6px;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--rs);padding:6px 10px">
        <span style="font-size:12px;font-weight:500">${esc(c.name)}</span>
        ${c.job?`<span style="font-size:10px;color:var(--text3)">${esc(c.job)}</span>`:''}
        <span class="group-affiliate-tag tag-${st}">${c.steps[3]?'합격':c.steps[4]?'탈락':'진행'}</span></div>`;}).join('')}
  </div></div></div>`:''}
  </div>`;
}

function toggleGroup(id){
  document.getElementById(id).classList.toggle('open');
  document.getElementById('arr-'+id).classList.toggle('open');
}

// ── ANALYSIS ──────────────────────────────────────────
function renderAnaSelect(force=false){
  const sig = buildCompanySig(c => `${c.id}|${c.name}`);
  if (!force && __stepupViewCache.analysisCompanySig === sig) return;

  const optionHtml = '<option value="">기업 선택 (선택사항)</option>'+
    companies.map(c=>`<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('');

  ['ana-company','ana-pass-company','ana-motive-company'].forEach(id=>{
    const sel=document.getElementById(id);
    if(!sel) return;
    const prev = sel.value;
    sel.innerHTML = optionHtml;
    if(prev) sel.value = prev;
  });

  __stepupViewCache.analysisCompanySig = sig;
}

const ANA_FRAMEWORK=`
[자기소개서 평가 기준 — 아래 모든 기준을 반드시 적용. 1번이 절대적 1순위]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
★ [1순위 — 현재 채용 시장 최우선 기준] 이 사람을 이해할 수 있는 글인가
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SK 등 대기업 인사담당자가 실제로 가장 중요하게 보는 기준입니다.
이 기준을 1순위로 두고, 나머지 기준들은 이를 보완하는 방식으로 적용하세요.

① 지원자 본인의 맥락이 담겨 있는가
   - "어떤 기준으로 선택했는지"가 드러나는가
   - "무엇을 고민했는지"가 드러나는가
   - "그 과정에서 무엇을 바꾸었는지"가 드러나는가
   → 누구에게나 적용될 수 있는 표현이 반복되면 감점

② 경험의 과정이 생략되지 않았는가
   - 결과만 나열하지 않고 판단의 흐름이 보이는가
   - 사고의 흐름(왜 → 어떻게 → 무엇이 바뀌었나)이 자연스럽게 읽히는가
   → 문장이 조금 투박해도 본인의 맥락이 담기면 좋은 평가

③ AI 생성 문체 경계 — 아래 패턴이 보이면 반드시 지적
   - "~하며 성장할 수 있었습니다", "~을 통해 역량을 키웠습니다" 류의 일반화 표현
   - 경험의 디테일 없이 결론만 깔끔하게 정리된 문단
   - 누가 써도 해당될 수 있는 추상적 표현 반복
   → 이런 패턴 발견 시 "이 문장은 누구에게나 해당되는 표현입니다. 본인만의 구체적 맥락으로 교체 필요" 명시

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[2순위 이하 — 기존 기준 유지]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

2. 3단 구성 충족 여부
   ① 요약 한 줄: HR이 한눈에 파악할 핵심 1줄 존재 여부
   ② STAR 구조: 사건(1개)→문제→행동→배운점/역량 자연스러운 전개
   ③ 지원사 기여 방식: '어떤 역량을 어떤 방식으로' 실제 업무 기준 구체적 서술

3. 3C4P 경험 어필 구조 분석
   [3C — 그 경험을 왜 했어?]
   - Customer(고객): 혜택받는 대상과 그 니즈가 명확한지
   - Company(자사): 당시 나의 상황과 역할이 구체적인지
   - Competitor(경쟁사): 벤치마킹·조사·비교가 있는지
   [4P — 그 경험을 어떻게 했어?]
   - Product(결과물): 경험의 결과와 의미가 수치로 표현됐는지
   - Place(문제해결점): 핵심 문제 발견과 해결 과정이 있는지
   - Price(생산성): 효율을 높인 구체적 행동이 있는지
   - Promotion(소통): 협업·문서화·설명 등 커뮤니케이션이 있는지
   ※ 수치화 필수: '얼마나?'라는 질문에 답할 수 있어야 함

4. 지원동기 4가지 원칙 점검
   ① 회사·직무 사전 조사 기반 (팩트 나열 X, 인사이트 O)
   ② 나와 기업의 연결고리 (내 경험 → 기업 방향성 연결)
   ③ 직무 적합성 강조 (경험 나열 X, 역량 연결 O)
   ④ Why Us — 이 회사여야 하는 이유 (구체적 근거)

5. HR 관점 작성 규칙
   - 근거→결론 구조, 추상적·감정적 문장 최소화
   - 실무 가치(안전·품질·정확성·재발방지·협업·관찰력) 반영
   - 수식어 대신 수치·결과물로 대체

6. 합격 자소서 벤치마크: 잡코리아·자소설닷컴·캐치·링커리어 합격 자소서와 비교
`;

async function callClaude(prompt){
  // Supabase Edge Function을 통해 Claude API 호출 (API 키 불필요)
  const EDGE_URL = SUPABASE_URL + '/functions/v1/claude-proxy';
  const res = await fetch(EDGE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt, max_tokens: 6000 })
  });
  if(!res.ok){
    const err=await res.json().catch(()=>({}));
    throw new Error(err.error||`서버 오류 (${res.status})`);
  }
  const data=await res.json();
  if(data.error) throw new Error(data.error);
  return data.result||'';
}

function getCoachAgentContext(){
  const cName = document.getElementById('ana-company')?.value || '';
  const c = companies.find(x=>x.name===cName);
  const qaItems = getQAItems('single').map(item=>({
    question: item.question,
    answer: item.answer,
    type: item.typeValue,
    typeLabel: item.typeLabel
  }));

  return {
    company: {
      name: cName,
      size: c?.industry || '',
      jobTitle: document.getElementById('jd-title')?.value.trim() || c?.job || '',
    },
    jobPosting: {
      duties: document.getElementById('jd-duties')?.value.trim() || '',
      requirements: document.getElementById('jd-requirements')?.value.trim() || '',
      preferred: document.getElementById('jd-preferred')?.value.trim() || '',
    },
    additionalContext: document.getElementById('coach-extra-context')?.value.trim() || '',
    questions: qaItems,
  };
}

function setCoachAgentPhase(phase, message){
  const order = ['context','analysis','review','complete'];
  const progress = document.getElementById('coach-agent-progress');
  const status = document.getElementById('coach-agent-status');
  if(progress) progress.hidden = false;
  if(status && message) status.textContent = message;
  const activeIndex = order.indexOf(phase);
  document.querySelectorAll('[data-agent-phase]').forEach(el=>{
    const index = order.indexOf(el.dataset.agentPhase);
    el.classList.toggle('is-active', index === activeIndex);
    el.classList.toggle('is-done', activeIndex >= 0 && index < activeIndex);
  });
}

async function callCoachAgentJson(prompt){
  const agent = window.StepUpEssayAgent;
  if(!agent) throw new Error('코치 에이전트 모듈을 불러오지 못했습니다.');

  const raw = await callClaude(prompt);
  try{
    return agent.normalizeCoachResult(raw);
  }catch(firstError){
    setCoachAgentPhase('review', '응답 형식을 자동으로 복구하고 있습니다.');
    const repaired = await callClaude(agent.createJsonRepairPrompt(raw));
    return agent.normalizeCoachResult(repaired);
  }
}

function renderCoachAgentResult(result){
  const box = document.getElementById('result1');
  if(!box) return;
  const lines = value => esc(value).replace(/\n/g,'<br>');
  const scoreTone = score => score >= 80 ? 'good' : score >= 60 ? 'watch' : 'risk';
  const readiness = result.readiness.status === 'needs_context' && result.readiness.questions.length
    ? `<section class="coach-result-section coach-questions">
        <div class="coach-result-heading">추가로 알려주면 좋은 내용</div>
        <ol>${result.readiness.questions.map(q=>`<li>${lines(q)}</li>`).join('')}</ol>
        <p>위 내용을 ‘추가 맥락’에 적고 다시 실행하면 더 정확한 개선안을 받을 수 있습니다.</p>
      </section>` : '';

  box.className = 'result-box coach-result show';
  box.innerHTML = `
    <div class="coach-result-hero">
      <div class="coach-score ${scoreTone(result.overallScore)}"><strong>${result.overallScore}</strong><span>/ 100</span></div>
      <div><span class="coach-agent-badge">검수 완료</span><h3>자소서 코치 진단</h3><p>${lines(result.summary || '분석이 완료되었습니다.')}</p></div>
    </div>
    ${readiness}
    <section class="coach-result-section">
      <div class="coach-result-heading">평가 항목</div>
      <div class="coach-rubric-grid">${result.rubric.map(item=>`
        <div class="coach-rubric-item">
          <div><span>${esc(item.label)}</span><strong>${item.score}</strong></div>
          <div class="coach-score-track"><i style="width:${item.score}%"></i></div>
          <p>${lines(item.reason)}</p>
        </div>`).join('')}</div>
    </section>
    ${result.strengths.length ? `<section class="coach-result-section"><div class="coach-result-heading">유지할 강점</div><div class="coach-finding-list">${result.strengths.map(item=>`
      <article class="coach-finding strength"><blockquote>“${lines(item.quote)}”</blockquote><p>${lines(item.reason)}</p></article>`).join('')}</div></section>` : ''}
    ${result.issues.length ? `<section class="coach-result-section"><div class="coach-result-heading">근거 기반 개선점</div><div class="coach-finding-list">${result.issues.map(item=>`
      <article class="coach-finding issue-${item.severity}"><span class="coach-severity">${item.severity === 'high' ? '우선 수정' : item.severity === 'low' ? '다듬기' : '개선 권장'}</span>${item.quote ? `<blockquote>“${lines(item.quote)}”</blockquote>` : ''}<p>${lines(item.reason)}</p><div class="coach-suggestion">${lines(item.suggestion)}</div></article>`).join('')}</div></section>` : ''}
    ${result.priorities.length ? `<section class="coach-result-section"><div class="coach-result-heading">수정 우선순위</div><ol class="coach-priority-list">${result.priorities.map(item=>`
      <li><strong>${lines(item.title)}</strong><p>${lines(item.reason)}</p><span>${lines(item.action)}</span></li>`).join('')}</ol></section>` : ''}
    ${result.questionAnalyses.length ? `<section class="coach-result-section"><div class="coach-result-heading">문항별 코칭</div><div class="coach-question-list">${result.questionAnalyses.map(item=>`
      <article><div><strong>${lines(item.question || '자소서 문항')}</strong><span>${item.score}점</span></div><p>${lines(item.feedback)}</p>${item.revisedAnswer ? `<div class="coach-revision"><b>개선안</b><p>${lines(item.revisedAnswer)}</p></div>` : ''}</article>`).join('')}</div></section>` : ''}
    ${result.finalDraft ? `<section class="coach-result-section"><div class="coach-result-heading">최종 개선본</div><div class="coach-final-draft">${lines(result.finalDraft)}</div></section>` : ''}
    ${result.cautions.length ? `<section class="coach-result-section coach-cautions"><div class="coach-result-heading">확인 필요</div><ul>${result.cautions.map(item=>`<li>${lines(item)}</li>`).join('')}</ul></section>` : ''}
  `;
}

async function runCoachAgent(){
  const agent = window.StepUpEssayAgent;
  const context = getCoachAgentContext();
  if(!context.questions.length){
    alert('자소서 내용을 입력해주세요. 문항 아래 답변란에 내용을 작성해주세요.');
    return;
  }
  if(detectedJobPosting?.jobs.length && !context.company.jobTitle){
    alert('감지된 직무 중 분석할 직무를 선택해주세요.');
    document.getElementById('jd-title')?.focus();
    return;
  }
  if(!agent){
    alert('코치 에이전트 모듈을 불러오지 못했습니다. 페이지를 새로고침해주세요.');
    return;
  }

  const box = document.getElementById('result1');
  const btn = document.getElementById('btn-coach-agent');
  btn.disabled = true;
  btn.textContent = '코치가 분석 중입니다…';
  box.className = 'result-box coach-result show';
  box.innerHTML = '<span class="loading">입력 맥락을 정리하고 있습니다. ⏳</span>';

  try{
    setCoachAgentPhase('context', '기업·직무·문항 정보를 정리하고 있습니다.');
    await new Promise(resolve=>setTimeout(resolve, 120));

    setCoachAgentPhase('analysis', 'STAR·3C4P·직무 적합성을 진단하고 있습니다.');
    const draft = await callCoachAgentJson(agent.createCoachAnalysisPrompt(context, ANA_FRAMEWORK));

    setCoachAgentPhase('review', '인용 근거와 과장 여부를 자체 검수하고 있습니다.');
    const reviewedResult = await callCoachAgentJson(agent.createCoachReviewPrompt(context, draft));
    const finalResult = agent.validateCoachEvidence(reviewedResult, context);

    setCoachAgentPhase('complete', finalResult.readiness.status === 'needs_context'
      ? '분석을 마쳤습니다. 추가 질문에 답하면 더 정교하게 개선할 수 있습니다.'
      : '근거 검수를 포함한 코칭이 완료되었습니다.');
    renderCoachAgentResult(finalResult);
  }catch(e){
    box.className = 'result-box coach-result show';
    box.textContent = '오류: ' + e.message;
    setCoachAgentPhase('', '분석을 완료하지 못했습니다. 입력 내용을 유지한 채 다시 실행할 수 있습니다.');
  }finally{
    btn.disabled = false;
    btn.textContent = '코치 에이전트 다시 실행';
  }
}

async function runCompare(){
  const p=document.getElementById('cmp-pass').value.trim(),f=document.getElementById('cmp-fail').value.trim();
  if(!p||!f){alert('두 자소서를 모두 입력해주세요.');return;}
  const prompt=`당신은 10년 경력 채용 전문가이자 자기소개서 분석가입니다.

${ANA_FRAMEWORK}

=== 합격 자소서 (참고용) ===
${p}

=== 내 자소서 ===
${f}

[비교 분석 결과]
1. 합격 자소서의 핵심 강점 3가지 — 3C4P·STAR 기준, 본문 인용
2. 내 자소서의 핵심 약점 3가지 — 어느 문장/구조가 부족한지
3. 결정적 차이점 요약 — 합격 자소서 패턴 vs 내 자소서 패턴
4. 내 자소서 구체적 개선 제안 2~3가지 — 실제 수정 예시 문장 포함

각 항목은 번호와 소제목으로 구분하고 서술형으로 작성하세요.`;
  const box=document.getElementById('result2'),btn=document.getElementById('btn-cmp');
  btn.disabled=true;box.className='result-box show';box.innerHTML='<span class="loading">비교 분석 중... ⏳</span>';
  try{box.textContent=await callClaude(prompt);}catch(e){box.textContent='오류: '+e.message;}
  btn.disabled=false;
}

// ── 합격 자소서 분석 ──────────────────────────────────
async function runPassAnalysis(){
  const text=getQAText('pass');
  if(!text){alert('합격 자소서를 입력해주세요. 문항 아래 답변란에 내용을 작성해주세요.');return;}
  const cName=document.getElementById('ana-pass-company').value;
  const c=companies.find(x=>x.name===cName);
  const job=c?.job||'',industry=c?.industry||'';
  const meta=[cName?`지원 기업: ${cName}`:'',industry?`기업규모: ${industry}`:'',job?`지원 직무: ${job}`:''].filter(Boolean).join('\n');
  const prompt=`당신은 10년 경력 채용 전문가이자 자기소개서 분석가입니다.
${meta}
분석 유형: 합격 자소서 — 왜 합격했는가?

${ANA_FRAMEWORK}

---합격 자소서---
${text}
---

[합격 요인 분석 — 핵심만]
1. STAR+3단구성 강점 — 잘 된 부분 3가지 (본문 인용)
2. 합격을 이끈 핵심 문장 2개 인용 및 이유
3. 내 자소서에 바로 적용할 수 있는 패턴 2가지

번호와 소제목으로 구분, 서술형으로 간결하게 작성하세요.`;
  const box=document.getElementById('result-pass'),btn=document.getElementById('btn-pass');
  btn.disabled=true;box.className='result-box show';box.innerHTML='<span class="loading">합격 요인 분석 중... ⏳</span>';
  try{box.textContent=await callClaude(prompt);}catch(e){box.textContent='오류: '+e.message;}
  btn.disabled=false;
}

// ── 불합격 자소서 분석 ────────────────────────────────
async function runFailAnalysis(){
  const text=getQAText('fail');
  if(!text){alert('불합격 자소서를 입력해주세요. 문항 아래 답변란에 내용을 작성해주세요.');return;}
  const cName=document.getElementById('ana-fail-company').value;
  const c=companies.find(x=>x.name===cName);
  const job=c?.job||'',industry=c?.industry||'';
  const meta=[cName?`지원 기업: ${cName}`:'',industry?`기업규모: ${industry}`:'',job?`지원 직무: ${job}`:''].filter(Boolean).join('\n');
  const prompt=`당신은 10년 경력 채용 전문가이자 자기소개서 분석가입니다.
${meta}
분석 유형: 불합격 자소서 — 왜 떨어졌는가?

${ANA_FRAMEWORK}

---불합격 자소서---
${text}
---

[불합격 원인 진단 — 핵심만]
1. 핵심 약점 3가지 — STAR+3C4P 기준 (본문 인용)
2. 문제 문장 2개 인용 → 개선문 예시 제공
3. 가장 시급히 고쳐야 할 것 1가지

번호와 소제목으로 구분, 서술형으로 간결하게 작성하세요.`;
  const box=document.getElementById('result-fail'),btn=document.getElementById('btn-fail');
  btn.disabled=true;box.className='result-box show';box.innerHTML='<span class="loading">불합격 원인 분석 중... ⏳</span>';
  try{box.textContent=await callClaude(prompt);}catch(e){box.textContent='오류: '+e.message;}
  btn.disabled=false;
}

// ── 지원동기 작성기 ───────────────────────────────────
async function runMotiveGenerator(){
  const article=document.getElementById('motive-article').value.trim();
  const experience=document.getElementById('motive-experience').value.trim();
  const jobGoal=document.getElementById('motive-job').value.trim();
  const cName=document.getElementById('ana-motive-company').value;
  const c=companies.find(x=>x.name===cName);
  const job=c?.job||'',industry=c?.industry||'';
  if(!article||!experience){alert('기사/기업 정보와 본인 경험을 모두 입력해주세요.');return;}
  const meta=[cName?`지원 기업: ${cName}`:'',industry?`기업규모: ${industry}`:'',job?`지원 직무: ${job}`:'',jobGoal?`포부: ${jobGoal}`:''].filter(Boolean).join('\n');
  const prompt=`당신은 10년 경력 채용 전문가이자 자기소개서 코치입니다.
아래 정보를 바탕으로 설득력 있는 지원동기를 작성해주세요.

${meta}

[기사·기업 정보 스크랩]
${article}

[지원자의 관련 경험]
${experience}

[지원동기 작성 원칙]
1. A회사가 B기술/전략을 추진하고 있다
2. 나는 이것이 어떤 장점으로 시장에서 성장할 것이라 생각하며, 어떤 한계가 있다고 본다
3. 나는 내 경험(3C4P 구조)으로 이 문제를 해결하고 싶어 지원했다
4. Why Us — 이 기업이어야 하는 구체적 이유
5. 입사 후 1~3년 기여 계획

[출력 형식]
① 지원동기 예시문 (300~500자, 자연스러운 서술체)
② 핵심 포인트 설명 (왜 이 구조가 효과적인지 3줄)
③ 추가로 보강하면 좋을 내용 1~2가지

실제 지원자가 쓴 것처럼 자연스럽고 진정성 있게 작성해주세요.`;
  const box=document.getElementById('result-motive'),btn=document.getElementById('btn-motive');
  btn.disabled=true;box.className='result-box show';box.innerHTML='<span class="loading">지원동기 생성 중... ⏳</span>';
  try{box.textContent=await callClaude(prompt);}catch(e){box.textContent='오류: '+e.message;}
  btn.disabled=false;
}


// ── 채용공고 이미지 인식 ───────────────────────────────
let detectedJobPosting = null;

function compressJobPostingImage(file){
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'));
    reader.onload = e => {
      const img = new Image();
      img.onerror = () => reject(new Error('지원하지 않는 이미지입니다.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 1600;
        let width = img.width, height = img.height;
        if(width > MAX){ height = Math.round(height * MAX / width); width = MAX; }
        if(height > MAX){ width = Math.round(width * MAX / height); height = MAX; }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img,0,0,width,height);
        resolve(canvas.toDataURL('image/jpeg',0.88));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

async function callClaudeVision(prompt,image){
  const res = await fetch(SUPABASE_URL + '/functions/v1/claude-proxy',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({prompt,max_tokens:3500,image,image_type:'image/jpeg'})
  });
  if(!res.ok){
    const err = await res.json().catch(()=>({}));
    throw new Error(err.error||`서버 오류 (${res.status})`);
  }
  const data = await res.json();
  if(data.error) throw new Error(data.error);
  return data.result||'';
}

function setDetectedCompany(name){
  const select = document.getElementById('ana-company');
  if(!select) return;
  select.querySelectorAll('option[data-detected]').forEach(option=>option.remove());
  if(!name) return;
  const existing = Array.from(select.options).find(option=>option.value.trim().toLowerCase()===name.trim().toLowerCase());
  if(existing){
    select.value = existing.value;
  }else{
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name + ' (공고에서 감지)';
    option.dataset.detected = 'true';
    select.appendChild(option);
    select.value = name;
  }
  updateAnalysisContext();
}

function renderDetectedJobs(jobs){
  const select = document.getElementById('jd-title');
  if(!select) return;
  select.innerHTML = '';
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = jobs.length > 1 ? `${jobs.length}개 직무 감지됨 — 선택해주세요` : '직무를 선택해주세요';
  select.appendChild(placeholder);
  jobs.forEach(job=>{
    const option = document.createElement('option');
    option.value = job.title;
    option.textContent = job.title;
    select.appendChild(option);
  });
  select.disabled = jobs.length===0;
  if(jobs.length===1){
    select.value = jobs[0].title;
    applyDetectedJob(jobs[0].title);
  }
}

function applyDetectedJob(title){
  const job = detectedJobPosting?.jobs.find(item=>item.title===title);
  const fields = {
    'jd-duties':job?.duties,
    'jd-requirements':job?.requirements,
    'jd-preferred':job?.preferred,
  };
  Object.entries(fields).forEach(([id,items])=>{
    const field = document.getElementById(id);
    if(field) field.value = Array.isArray(items) ? items.map(item=>'• '+item).join('\n') : '';
  });
  if(job){
    const panel = document.getElementById('jd-panel');
    const icon = document.getElementById('jd-toggle-icon');
    if(panel) panel.style.display = 'block';
    if(icon) icon.textContent = '▲';
  }
}

function clearDetectedJobPosting(){
  detectedJobPosting = null;
  const input = document.getElementById('job-post-file');
  const preview = document.getElementById('job-image-preview');
  const status = document.getElementById('job-extract-status');
  const warning = document.getElementById('job-extract-warning');
  const jobSelect = document.getElementById('jd-title');
  if(input) input.value = '';
  if(preview) preview.hidden = true;
  if(status) status.textContent = '';
  if(warning){ warning.hidden = true; warning.textContent = ''; }
  if(jobSelect){ jobSelect.innerHTML = '<option value="">공고 이미지를 먼저 올려주세요</option>'; jobSelect.disabled = true; }
  ['jd-duties','jd-requirements','jd-preferred'].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; });
  const companySelect = document.getElementById('ana-company');
  companySelect?.querySelectorAll('option[data-detected]').forEach(option=>option.remove());
  if(companySelect) companySelect.value = '';
}

async function analyzeJobPostingImage(input){
  const file = input.files?.[0];
  const extractor = window.StepUpJobPostingExtractor;
  if(!file) return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
    alert('JPG, PNG, WEBP 이미지만 올릴 수 있습니다.');
    input.value = '';
    return;
  }
  if(file.size > 12*1024*1024){
    alert('이미지는 12MB 이하로 올려주세요.');
    input.value = '';
    return;
  }
  if(!extractor){ alert('공고 인식 모듈을 불러오지 못했습니다. 페이지를 새로고침해주세요.'); return; }

  const preview = document.getElementById('job-image-preview');
  const previewImage = document.getElementById('job-post-preview');
  const imageName = document.getElementById('job-image-name');
  const status = document.getElementById('job-extract-status');
  const warning = document.getElementById('job-extract-warning');
  const upload = document.getElementById('job-upload-zone');
  try{
    upload.disabled = true;
    const dataUrl = await compressJobPostingImage(file);
    preview.hidden = false;
    previewImage.src = dataUrl;
    imageName.textContent = file.name;
    status.textContent = '회사와 모집 직무를 감지하고 있습니다…';
    warning.hidden = true;

    const raw = await callClaudeVision(extractor.createJobPostingExtractionPrompt(),dataUrl.split(',')[1]);
    try{
      detectedJobPosting = extractor.normalizeJobPosting(raw);
    }catch(parseError){
      status.textContent = '추출 결과를 정리하고 있습니다…';
      detectedJobPosting = extractor.normalizeJobPosting(await callClaude(extractor.createJobPostingRepairPrompt(raw)));
    }
    if(!detectedJobPosting.jobs.length) throw new Error('이미지에서 모집 직무를 찾지 못했습니다. 공고 전체가 보이는 이미지로 다시 시도해주세요.');

    setDetectedCompany(detectedJobPosting.companyName);
    renderDetectedJobs(detectedJobPosting.jobs);
    status.textContent = `${detectedJobPosting.companyName||'회사명 미확인'} · 직무 ${detectedJobPosting.jobs.length}개 감지 완료`;
    const warnings = [...detectedJobPosting.warnings];
    if(!detectedJobPosting.companyName) warnings.unshift('회사명을 확인하지 못했습니다.');
    warning.textContent = warnings.join(' ');
    warning.hidden = warnings.length===0;
  }catch(e){
    detectedJobPosting = null;
    status.textContent = '인식 실패 — ' + e.message;
    renderDetectedJobs([]);
  }finally{
    upload.disabled = false;
  }
}

function initJobPostingDropZone(){
  const zone = document.getElementById('job-upload-zone');
  const input = document.getElementById('job-post-file');
  if(!zone||!input||zone.dataset.dropReady==='true') return;
  zone.dataset.dropReady = 'true';
  zone.addEventListener('dragover',event=>{ event.preventDefault(); zone.classList.add('is-dragging'); });
  zone.addEventListener('dragleave',()=>zone.classList.remove('is-dragging'));
  zone.addEventListener('drop',event=>{
    event.preventDefault();
    zone.classList.remove('is-dragging');
    const file = event.dataTransfer.files?.[0];
    if(!file) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    analyzeJobPostingImage(input);
  });
}

initJobPostingDropZone();


function formatDateInput(el){
  let v = el.value.replace(/[^0-9]/g,'');
  if(v.length > 4) v = v.slice(0,4) + '-' + v.slice(4);
  if(v.length > 7) v = v.slice(0,7) + '-' + v.slice(7);
  if(v.length > 10) v = v.slice(0,10);
  el.value = v;
}



// ── QA 입력 시스템 ────────────────────────────────────
const qaCounters = {single:0, pass:0, fail:0};

const QA_TYPES = [
  {value:'motive',    label:'💼 지원동기',       prompt:'지원동기 4원칙(Why Us·경험연결·직무적합성·차별성) 기준으로 평가. 기업 분석 기반인지, 팩트 나열 대신 본인 인사이트가 있는지, 이 회사여야 하는 이유가 명확한지 중점 평가.'},
  {value:'intro',     label:'👤 성장과정/자기소개', prompt:'가치관 형성 과정과 핵심 경험의 연결고리 평가. 단순 나열이 아닌 "왜 이 경험이 나를 만들었는지" 논리가 있는지, 직무와 연결되는지 평가.'},
  {value:'competency',label:'🎯 직무역량/경험',    prompt:'STAR 구조와 3C4P 집중 평가. Customer/Company/Competitor/4P 항목 충족 여부, 수치 근거, 행동의 구체성, 배운 역량의 직무 연결성 평가.'},
  {value:'personality',label:'💡 성격 장단점',     prompt:'장점은 직무 연결 구체성, 단점은 인지+극복 노력+현재 상태 3단계 서술 여부 평가. 추상적 표현(성실함, 책임감) 경계, 실제 사례 기반인지 평가.'},
  {value:'aspiration',label:'🚀 입사 후 포부',     prompt:'현실성과 구체성 중점 평가. 1~3년 단기 계획이 직무 기반인지, 회사 방향성과 연결됐는지, 막연한 열정보다 실행 가능한 기여 방안인지 평가.'},
  {value:'teamwork',  label:'🤝 팀워크/협업',      prompt:'역할 명확성, 갈등 상황 대처, 본인 기여 vs 팀 기여 구분 평가. 단순 "잘 협력했다"가 아닌 어떤 방식으로 팀을 이끌거나 기여했는지 구체성 평가.'},
  {value:'challenge', label:'⚡ 도전/실패 경험',    prompt:'실패 인정+원인 분석+재도전 과정 3단계 평가. 실패 자체보다 그 과정에서 무엇을 배우고 어떻게 적용했는지 성장 서사가 있는지 중점 평가.'},
  {value:'etc',       label:'📝 기타',             prompt:'3단 구성(요약·STAR·기여방식)과 HR 관점(근거→결론, 실무가치 반영) 기준으로 전반적 평가.'},
];

function addQA(type){
  const list = document.getElementById('qa-list-'+type);
  if(!list) return;
  const n = ++qaCounters[type];
  const div = document.createElement('div');
  div.className = 'qa-item';
  div.id = `qa-${type}-${n}`;
  const typeOpts = QA_TYPES.map(t=>`<option value="${t.value}">${t.label}</option>`).join('');
  div.innerHTML = `
    <button class="qa-remove" onclick="removeQA('${type}',${n})" style="${n===1?'display:none':''}">×</button>
    <div class="qa-num">문항 ${n}</div>
    <div style="display:flex;gap:8px;margin-bottom:10px;align-items:center">
      <select class="qa-type-sel" id="qt-${type}-${n}" style="background:var(--bg2);border:1px solid var(--border2);border-radius:var(--rs);padding:8px 12px;color:var(--text);font-size:12px;font-family:'Noto Sans KR',sans-serif;cursor:pointer;flex-shrink:0;min-width:140px">
        ${typeOpts}
      </select>
      <input id="qq-${type}-${n}" placeholder="문항 내용 입력 (예: 지원동기를 작성해주세요)" style="flex:1;min-width:0;background:var(--bg2);border:1px solid var(--border2);border-radius:var(--rs);padding:10px 14px;color:var(--text);font-size:13px;font-family:Noto Sans KR,sans-serif;outline:none;box-sizing:border-box">
    </div>
    <textarea id="qa-${type}-${n}-ans" rows="10" placeholder="자소서 답변을 여기에 붙여넣으세요..." style="width:100%;min-height:220px;background:var(--bg2);border:1px solid var(--border2);border-radius:var(--rs);padding:12px 14px;color:var(--text);font-size:13px;font-family:Noto Sans KR,sans-serif;outline:none;resize:vertical;line-height:1.75;box-sizing:border-box;display:block;margin-top:4px"></textarea>
  `;
  list.appendChild(div);
}

function removeQA(type, n){
  const el = document.getElementById(`qa-${type}-${n}`);
  if(el) el.remove();
}

function getQAText(type){
  const list = document.getElementById('qa-list-'+type);
  if(!list) return '';
  const items = list.querySelectorAll('.qa-item');
  if(!items.length) return '';
  return Array.from(items).map((item, i) => {
    const n = item.id.split('-').pop(); // qa-single-1 → 1
    const qEl = item.querySelector('input');
    const aEl = document.getElementById('qa-'+type+'-'+n+'-ans');
    const tEl = item.querySelector('select');
    const q = qEl?.value?.trim() || '';
    const a = aEl?.value?.trim() || '';
    const t = tEl?.value || 'etc';
    if(!a) return '';
    const typeLabel = QA_TYPES.find(x=>x.value===t)?.label || '';
    return `[문항 ${i+1} — ${typeLabel}]\n${q ? q+'\n' : ''}${a}`;
  }).filter(Boolean).join('\n\n---\n\n');
}

function getQAItems(type){
  const list = document.getElementById('qa-list-'+type);
  if(!list) return [];
  return Array.from(list.querySelectorAll('.qa-item')).map((item,i) => {
    const n = item.id.split('-').pop();
    const q = item.querySelector('input')?.value?.trim()||'';
    const a = document.getElementById('qa-'+type+'-'+n+'-ans')?.value?.trim()||'';
    const t = item.querySelector('select')?.value||'etc';
    const typeInfo = QA_TYPES.find(x=>x.value===t)||QA_TYPES[QA_TYPES.length-1];
    return {idx:i+1, question:q, answer:a, typeValue:t, typeLabel:typeInfo.label, typePrompt:typeInfo.prompt};
  }).filter(x=>x.answer);
}

// 초기 문항 1개 자동 추가
function initQA(){
  ['single','pass'].forEach(type => {
    const list = document.getElementById('qa-list-'+type);
    if(list && list.children.length === 0) addQA(type);
  });
}



// ── 파이프라인 필터 ────────────────────────────────────

function updatePipeFilterCounts(){
  const counts = {
    all:      companies.length,
    unsubmit: companies.filter(c=>!c.steps[0]&&!c.steps[5]).length,
    submit:   companies.filter(c=>c.steps[0]&&!c.steps[1]&&!c.steps[5]).length,
    doc:      companies.filter(c=>c.steps[1]&&!c.steps[2]&&!c.steps[3]&&!c.steps[4]&&!c.steps[5]).length,
    int:      companies.filter(c=>(c.steps[2]||c.steps[3])&&!c.steps[4]&&!c.steps[5]).length,
    pass:     companies.filter(c=>c.steps[4]).length,
    fail:     companies.filter(c=>c.steps[5]).length,
  };
  const labels = {
    all:'전체', unsubmit:'📋 미제출', submit:'📤 서류제출',
    doc:'✅ 서류합격', int:'🎤 면접중', pass:'🏆 최종합격', fail:'❌ 탈락'
  };
  document.querySelectorAll('.pipe-filter-btn').forEach(btn=>{
    const filter = btn.getAttribute('onclick').match(/'([^']+)'/)?.[1];
    if(filter && counts[filter] !== undefined){
      btn.textContent = labels[filter] + (counts[filter]>0?' ('+counts[filter]+')':'');
    }
  });
}

let currentPipeFilter = 'all';

function setPipeFilter(filter, btn){
  currentPipeFilter = filter;
  document.querySelectorAll('.pipe-filter-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  renderTable();
}

function getFilteredCompanies(){
  const hideExpired = document.getElementById('hide-expired')?.checked;
  const today = new Date(); today.setHours(0,0,0,0);

  let list;
  switch(currentPipeFilter){
    case 'unsubmit': list = companies.filter(c => !c.steps[0] && !c.steps[5]); break;
    case 'submit':   list = companies.filter(c =>  c.steps[0] && !c.steps[1] && !c.steps[5]); break;
    case 'doc':      list = companies.filter(c =>  c.steps[1] && !c.steps[2] && !c.steps[3] && !c.steps[4] && !c.steps[5]); break;
    case 'int':      list = companies.filter(c => (c.steps[2] || c.steps[3]) && !c.steps[4] && !c.steps[5]); break;
    case 'pass':     list = companies.filter(c =>  c.steps[4]); break;
    case 'fail':     list = companies.filter(c =>  c.steps[5]); break;
    default:         list = companies;
  }

  // 마감된 공고 숨기기 (마감일이 오늘보다 이전 + 아직 합격/탈락 아닌 것)
  if(hideExpired){
    list = list.filter(c => {
      if(!c.deadline) return true; // 마감일 없으면 표시
      if(c.steps[4] || c.steps[5]) return true; // 합격/탈락은 항상 표시
      const dl = new Date(c.deadline); dl.setHours(0,0,0,0);
      return dl >= today;
    });
  }

  return list;
}

// ── 문의 탭 레드닷 ────────────────────────────────────
async function updateFeedbackRedDot(){
  try {
    const { count } = await sb.from('feedbacks')
      .select('*', { count: 'exact', head: true })
      .eq('is_read', false);
    const dot = document.getElementById('feedback-red-dot');
    if(dot) dot.style.display = count > 0 ? 'block' : 'none';
  } catch(e){}
}


// ── 정렬 ─────────────────────────────────────────────
let currentSortOrder = 'none';

function setSortOrder(order){
  currentSortOrder = order;
  document.getElementById('sort-asc-btn').classList.toggle('active', order==='asc');
  document.getElementById('sort-desc-btn').classList.toggle('active', order==='desc');
  document.getElementById('sort-none-btn').style.display = order==='none' ? 'none' : 'inline-block';
  renderTable();
}

function getSortedCompanies(list){
  if(currentSortOrder === 'none') return list;
  return [...list].sort((a, b) => {
    const da = a.deadline ? new Date(a.deadline) : null;
    const db = b.deadline ? new Date(b.deadline) : null;
    // 마감일 없는 것은 항상 뒤로
    if(!da && !db) return 0;
    if(!da) return 1;
    if(!db) return -1;
    return currentSortOrder === 'asc' ? da - db : db - da;
  });
}

// ── SETTINGS FUNCTIONS ────────────────────────────────
function loadSettingsTab(){
  if(!currentUser) return;
  if(currentUser){
    const el = document.getElementById('profile-name');
    if(el) el.textContent = currentUser.name;
  }
  const goals = JSON.parse(localStorage.getItem('jt_goals_'+(currentUser?.key||'')) || '{}');
  const gc = document.getElementById('goal-companies');
  const gp = document.getElementById('goal-pass');
  const gj = document.getElementById('goal-job');
  if(gc) gc.value = goals.companies || '';
  if(gp) gp.value = goals.pass || '';
  if(gj) gj.value = goals.job || '';

  renderDeadlineAlerts();

  const companySig = buildCompanySig(c => `${c.id}|${c.name}`);
  const shouldRefreshEssayUi =
    __stepupViewCache.settingsCompanySig !== companySig ||
    document.getElementById('essay-list')?.dataset.ready !== '1';

  if (shouldRefreshEssayUi) {
    stepupScheduleTimeout('settings-essay-list', () => {
      if (!document.getElementById('tab-settings')?.classList.contains('active')) return;
      renderEssayList();
      updateEssayCompanySel();
      const list = document.getElementById('essay-list');
      if (list) list.dataset.ready = '1';
    }, 28);
    __stepupViewCache.settingsCompanySig = companySig;
  }
}

function saveGoals(){
  const goals = {
    companies: document.getElementById('goal-companies')?.value || '',
    pass: document.getElementById('goal-pass')?.value || '',
    job: document.getElementById('goal-job')?.value || '',
  };
  localStorage.setItem('jt_goals_'+(currentUser?.key||''), JSON.stringify(goals));
}

function renderDeadlineAlerts(force=false){
  const el = document.getElementById('deadline-alert-list');
  if(!el) return;

  const sig = buildCompanySig(c => [
    c.id,
    c.name,
    c.job || '',
    c.deadline || '',
    c.steps?.[4] ? 1 : 0,
    c.steps?.[5] ? 1 : 0
  ].join('|'));
  if (!force && __stepupViewCache.deadlineAlertSig === sig) return;

  const soon = companies
    .map(c => ({ ...c, deadlineDiff: deadlineDiffDays(c.deadline) }))
    .filter(c => {
      if(!c.deadline || c.steps[4] || c.steps[5]) return false;
      if(c.deadlineDiff===null) return false;
      return c.deadlineDiff >= 0 && c.deadlineDiff <= 7;
    })
    .sort((a,b) => {
      const aPinned = a.deadlineDiff <= 1 ? 0 : 1;
      const bPinned = b.deadlineDiff <= 1 ? 0 : 1;
      if(aPinned !== bPinned) return aPinned - bPinned;
      if(a.deadlineDiff !== b.deadlineDiff) return a.deadlineDiff - b.deadlineDiff;
      return String(a.name||'').localeCompare(String(b.name||''), 'ko');
    });

  if(!soon.length){
    el.innerHTML = '<div style="font-size:12px;color:var(--text3);padding:8px 0">마감 임박 기업이 없습니다.</div>';
    __stepupViewCache.deadlineAlertSig = sig;
    return;
  }
  el.innerHTML = soon.map(c => {
    const isPinned = c.deadlineDiff <= 1;
    const isCritical = c.deadlineDiff <= 3;
    const pinLabel = c.deadlineDiff === 0 ? '오늘 마감' : (c.deadlineDiff === 1 ? '내일 마감' : '');
    return `
    <div class="deadline-alert-item${isPinned ? ' is-pinned' : ''}${isCritical ? ' is-critical' : ''}">
      <div class="deadline-alert-main">
        <div class="deadline-alert-title">
          <span>${esc(c.name)}</span>
          ${pinLabel ? `<span class="deadline-alert-pin">${pinLabel}</span>` : ''}
        </div>
        <div class="deadline-alert-job">${esc(c.job)||'직무 미입력'}</div>
      </div>
      <div class="deadline-alert-meta">
        <span style="font-size:11px;color:var(--text2)">${c.deadline}</span>
        ${deadlineBadge(c.deadline)}
      </div>
    </div>`;
  }).join('');
  __stepupViewCache.deadlineAlertSig = sig;
}

// ── 자소서 보관함 ─────────────────────────────────────
function getEssays(){ return JSON.parse(localStorage.getItem('jt_essays_'+(currentUser?.key||'')) || '[]'); }
function saveEssays(list){ localStorage.setItem('jt_essays_'+(currentUser?.key||''), JSON.stringify(list)); }

function updateEssayCompanySel(){
  ['essay-company-sel','essay-modal-company'].forEach(id => {
    const sel = document.getElementById(id);
    if(!sel) return;
    sel.innerHTML = '<option value="">기업 선택</option>' +
      companies.map(c=>`<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('');
  });
}

function renderEssayList(){
  const el = document.getElementById('essay-list');
  if(!el) return;
  const essays = getEssays();
  const filterCo = document.getElementById('essay-company-sel')?.value || '';
  const filtered = filterCo ? essays.filter(e=>e.company===filterCo) : essays;
  if(!filtered.length){
    el.innerHTML = '<div style="font-size:12px;color:var(--text3);padding:8px 0">저장된 자소서가 없습니다.</div>';
    return;
  }
  el.innerHTML = filtered.map((e,i)=>`
    <div style="background:var(--bg3);border:1px solid var(--border2);border-radius:var(--rs);padding:12px 14px;margin-bottom:8px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <div>
          <span style="font-size:12px;font-weight:600;color:var(--text)">${esc(e.company)}</span>
          <span style="font-size:11px;color:var(--text3);margin-left:8px">${esc(e.question||'문항 없음')}</span>
        </div>
        <div style="display:flex;gap:6px">
          <button onclick="loadEssayToAnalysis(${i})" style="font-size:11px;padding:3px 8px;border-radius:4px;border:1px solid var(--accent);background:rgba(79,127,255,.1);color:var(--accent);cursor:pointer">분석에 불러오기</button>
          <button onclick="deleteEssay(${i})" style="font-size:11px;padding:3px 8px;border-radius:4px;border:none;background:none;color:var(--text3);cursor:pointer">삭제</button>
        </div>
      </div>
      <div style="font-size:11px;color:var(--text2);line-height:1.6;max-height:60px;overflow:hidden">${esc(e.content).slice(0,150)}...</div>
    </div>`).join('');
}

function openEssayModal(){
  updateEssayCompanySel();
  const filterCo = document.getElementById('essay-company-sel')?.value || '';
  const sel = document.getElementById('essay-modal-company');
  if(sel && filterCo) sel.value = filterCo;
  document.getElementById('essay-modal').classList.add('open');
}
function closeEssayModal(){ document.getElementById('essay-modal').classList.remove('open'); }

function saveEssay(){
  const company = document.getElementById('essay-modal-company').value;
  const question = document.getElementById('essay-modal-question').value.trim();
  const content = document.getElementById('essay-modal-content').value.trim();
  if(!company || !content){ alert('기업과 내용을 입력해주세요.'); return; }
  const essays = getEssays();
  essays.unshift({ company, question, content, savedAt: new Date().toLocaleDateString('ko-KR') });
  saveEssays(essays);
  closeEssayModal();
  document.getElementById('essay-modal-question').value = '';
  document.getElementById('essay-modal-content').value = '';
  renderEssayList();
}

function deleteEssay(idx){
  if(!confirm('삭제할까요?')) return;
  const essays = getEssays();
  essays.splice(idx,1);
  saveEssays(essays);
  renderEssayList();
}

function loadEssayToAnalysis(idx){
  const essays = getEssays();
  const e = essays[idx];
  if(!e) return;

  const analysisBtn = findTabButton('analysis');
  switchTab('analysis', analysisBtn);

  requestAnimationFrame(() => {
    const singleBtn = findAnaButton('single') || document.querySelector('.ana-tab');
    if (singleBtn) switchAna('single', singleBtn);
    initQA();

    requestAnimationFrame(() => {
      const q = document.getElementById('qq-single-1');
      const a = document.getElementById('qa-single-1-ans');
      const t = document.getElementById('qt-single-1');
      if(q) q.value = e.question || '';
      if(a) a.value = e.content || '';
      if(t && e.question){
        const lower = e.question.toLowerCase();
        if(lower.includes('지원동기')||lower.includes('지원 동기')) t.value='motive';
        else if(lower.includes('성장')||lower.includes('자기소개')) t.value='intro';
        else if(lower.includes('역량')||lower.includes('경험')||lower.includes('직무')) t.value='competency';
        else if(lower.includes('장단점')||lower.includes('성격')) t.value='personality';
        else if(lower.includes('포부')||lower.includes('계획')) t.value='aspiration';
        else if(lower.includes('팀')||lower.includes('협업')) t.value='teamwork';
        else if(lower.includes('도전')||lower.includes('실패')) t.value='challenge';
      }
    });
  });

  alert(`'${e.company}' 자소서를 분석 탭에 불러왔습니다.`);
}


function toggleJD(){
  const panel = document.getElementById('jd-panel');
  const icon  = document.getElementById('jd-toggle-icon');
  const open  = panel.style.display === 'none';
  panel.style.display = open ? 'block' : 'none';
  icon.textContent = open ? '▲' : '▼';
}

function updatePFLabel(){
  const isPass = document.querySelector('input[name="pf-result"]:checked').value === 'pass';
  document.getElementById('btn-pass').textContent = isPass ? '✅ 합격 분석 시작' : '❌ 불합격 원인 분석';
}

async function runPassFailAnalysis(){
  const isPass = document.querySelector('input[name="pf-result"]:checked').value === 'pass';
  const text = getQAText('pass');
  if(!text){ alert('자소서 내용을 입력해주세요.'); return; }
  const cName = document.getElementById('ana-pass-company').value;
  const c = companies.find(x=>x.name===cName);
  const job = c?.job||'', industry = c?.industry||'';
  const meta = [cName?`지원 기업: ${cName}`:'', industry?`기업규모: ${industry}`:'', job?`지원 직무: ${job}`:''].filter(Boolean).join('\n');

  const box = document.getElementById('result-pass');
  const btn = document.getElementById('btn-pass');
  btn.disabled = true;
  box.className = 'result-box show';
  box.textContent = isPass ? '✅ 합격 요인 분석 중... ⏳' : '❌ 불합격 원인 분석 중... ⏳';

  const prompt = isPass
    ? `당신은 채용 전문가입니다.
${meta}

---합격 자소서---
${text}
---

[합격 요인 분석]
1. STAR+3단구성 강점 — 잘 된 부분 3가지 (본문 인용)
2. 합격을 이끈 핵심 문장 2개 인용 및 이유
3. 내 자소서에 바로 적용할 수 있는 패턴 2가지

번호와 소제목으로 구분, 서술형으로 간결하게.`
    : `당신은 채용 전문가입니다.
${meta}

---불합격 자소서---
${text}
---

[불합격 원인 진단]
1. 핵심 약점 3가지 — STAR+3C4P 기준 (본문 인용)
2. 문제 문장 2개 인용 → 개선문 예시 제공
3. 가장 시급히 고쳐야 할 것 1가지

번호와 소제목으로 구분, 서술형으로 간결하게.`;

  try {
    box.textContent = await callClaude(prompt);
  } catch(e) {
    box.textContent = '오류: ' + e.message;
  }
  btn.disabled = false;
}


// ── 취업 뉴스 ─────────────────────────────────────────
let allNews = [];
let newsLoaded = false;

function initNewsTab(){
  if (newsLoaded && allNews.length) {
    renderNewsList(getActiveNewsCategory());
    return;
  }
  if (__stepupViewCache.news.loading) return;
  fetchNews();
}

function filterNews(cat, btn){
  document.querySelectorAll('.news-cat-btn').forEach(b=>b.classList.remove('active'));
  btn?.classList.add('active');
  renderNewsList(cat);
}

function renderNewsList(cat='all'){
  const list = document.getElementById('news-list');
  if (!list) return;

  const cached = __stepupViewCache.news.categoryHtml[cat];
  if (cached) {
    list.innerHTML = cached;
    return;
  }

  const filtered = cat==='all' ? allNews : allNews.filter(n=>n.category===cat);

  if(!filtered.length){
    list.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text3);font-size:13px">해당 카테고리의 뉴스가 없습니다.</div>';
    __stepupViewCache.news.categoryHtml[cat] = list.innerHTML;
    return;
  }

  const tagMap = {trend:'채용 트렌드', ai:'AI·디지털', market:'취업 시장', corp:'기업 채용'};

  const html = filtered.map(n => `
    <div class="news-card" data-cat="${n.category}">
      <div class="news-card-header">
        <div class="news-title">
          ${n.url ? `<a href="${n.url}" target="_blank" rel="noopener">${esc(n.title)}</a>` : esc(n.title)}
        </div>
        <span class="news-tag ${n.category}">${tagMap[n.category]||n.category}</span>
      </div>
      <div class="news-summary">${esc(n.summary)}</div>
      ${n.point ? `<div class="news-point"><strong>💡 취준생 포인트</strong> ${esc(n.point)}</div>` : ''}
      <div class="news-meta">
        <span>${esc(n.source||'')}</span>
        ${n.date ? `<span>· ${esc(n.date)}</span>` : ''}
      </div>
    </div>
  `).join('');

  __stepupViewCache.news.categoryHtml[cat] = html;
  list.innerHTML = html;
}

async function fetchNews(force=false){
  const btn = document.getElementById('btn-news-refresh');
  const list = document.getElementById('news-list');
  if (!btn || !list) return;

  if (__stepupViewCache.news.loading) return;
  if (!force && newsLoaded && allNews.length) {
    renderNewsList(getActiveNewsCategory());
    return;
  }

  __stepupViewCache.news.loading = true;
  __stepupViewCache.news.categoryHtml = {};

  btn.disabled = true;
  btn.textContent = '⏳ 가져오는 중...';
  list.innerHTML = '<div style="text-align:center;padding:60px;color:var(--text3);font-size:13px">취업 트렌드 분석 중... ⏳</div>';

  const today = new Date(); const yyyy = today.getFullYear(); const mm = today.getMonth()+1;
  const prompt = `현재 ${yyyy}년 ${mm}월 시점에서 유효한 채용·취업 트렌드 인사이트 8개를 JSON 배열로만 출력하세요.
지금 취업 시장에서 실제로 일어나고 있는 변화, 기업들의 채용 전략 변화, 주목해야 할 직무 트렌드를 다루세요.
과거에만 해당하는 뉴스는 제외하고, 현재 진행 중이거나 앞으로 영향을 줄 트렌드만 포함하세요.
앞뒤 텍스트 없이 [로 시작 ]로 끝내세요.
형식(필드명 정확히): [{"title":"제목","summary":"2문장 설명","point":"취준생 액션포인트 1문장","category":"trend|ai|market|corp","source":"출처","date":"${yyyy}-${String(mm).padStart(2,'0')}"}]`;

  try {
    const EDGE_URL = SUPABASE_URL + '/functions/v1/claude-proxy';
    const res = await fetch(EDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, max_tokens: 2500 })
    });
    if(!res.ok){
      const err = await res.json().catch(()=>({}));
      throw new Error(err.error || `서버 오류 (${res.status})`);
    }
    const data = await res.json();
    if(data.error) throw new Error(data.error);
    const raw = (data.result || '').replace(/```json|```/g,'').trim();
    const s = raw.indexOf('['), e = raw.lastIndexOf(']');
    if(s === -1 || e === -1) throw new Error('응답 파싱 실패 — 잠시 후 다시 시도해주세요');
    const parsed = JSON.parse(raw.slice(s, e+1));
    if(!Array.isArray(parsed) || !parsed.length) throw new Error('빈 응답');

    allNews = parsed;
    newsLoaded = true;
    __stepupViewCache.news.lastLoadedAt = Date.now();
    __stepupViewCache.news.categoryHtml = {};

    const now = new Date();
    document.getElementById('news-updated').textContent = `${now.getHours()}:${String(now.getMinutes()).padStart(2,'0')} 업데이트`;
    renderNewsList(getActiveNewsCategory());
  } catch(e) {
    list.innerHTML = `<div style="text-align:center;padding:40px;color:var(--red);font-size:13px">
      뉴스를 가져오지 못했습니다: ${e.message}<br>
      <button class="btn" onclick="fetchNews(true)" style="margin-top:12px;font-size:12px;padding:6px 14px">🔄 다시 시도</button>
    </div>`;
  } finally {
    __stepupViewCache.news.loading = false;
    btn.disabled = false;
    btn.textContent = '🔄 최신 뉴스 가져오기';
  }
}

// ── FEEDBACK ──────────────────────────────────────────
const ADMIN_KEY = '신지호_5251';
let allFeedbacks = [];
let currentFilter = 'all';

function isAdmin(){
  return currentUser && currentUser.key === ADMIN_KEY;
}

const FEEDBACK_CACHE_TTL = 60 * 1000;

function renderFeedbackTab(){
  if(isAdmin()){
    document.getElementById('feedback-user-view').style.display = 'none';
    document.getElementById('feedback-admin-view').style.display = 'block';

    const isFresh = allFeedbacks.length > 0 && (Date.now() - __stepupViewCache.feedback.lastLoadedAt) < FEEDBACK_CACHE_TTL;
    if (isFresh) {
      renderFeedbackList();
      return;
    }
    if (!__stepupViewCache.feedback.loading) loadFeedbacks();
  } else {
    document.getElementById('feedback-user-view').style.display = 'block';
    document.getElementById('feedback-admin-view').style.display = 'none';
  }
}

async function submitFeedback(){
  const title   = document.getElementById('fb-title').value.trim();
  const content = document.getElementById('fb-content').value.trim();
  const type    = document.getElementById('fb-type').value;
  const result  = document.getElementById('fb-result');

  if(!title || !content){ alert('제목과 내용을 입력해주세요.'); return; }

  const btn = document.getElementById('btn-feedback');
  btn.disabled = true;
  btn.textContent = '제출 중...';

  try {
    const { error } = await sb.from('feedbacks').insert({
      user_key: currentUser?.key || 'anonymous',
      user_name: currentUser?.name || '익명',
      type, title, content,
      is_read: false,
      created_at: new Date().toISOString()
    });
    if(error) throw error;

    document.getElementById('fb-title').value = '';
    document.getElementById('fb-content').value = '';
    result.style.display = 'block';
    result.style.color = 'var(--green)';
    result.textContent = '✓ 피드백이 전달되었습니다. 감사합니다!';
    setTimeout(() => result.style.display = 'none', 4000);
  } catch(e){
    result.style.display = 'block';
    result.style.color = 'var(--red)';
    result.textContent = '오류: ' + e.message;
  }
  btn.disabled = false;
  btn.textContent = '📨 피드백 제출';
}

async function loadFeedbacks(force=false){
  const list = document.getElementById('fb-list');
  if (!list) return;

  const isFresh = !force && allFeedbacks.length > 0 && (Date.now() - __stepupViewCache.feedback.lastLoadedAt) < FEEDBACK_CACHE_TTL;
  if (isFresh) {
    renderFeedbackList();
    return;
  }

  if (__stepupViewCache.feedback.loading) return;
  __stepupViewCache.feedback.loading = true;

  if (!allFeedbacks.length) {
    list.innerHTML = '<div style="color:var(--text3);font-size:13px;padding:20px 0">불러오는 중...</div>';
  }

  try {
    const { data, error } = await sb.from('feedbacks')
      .select('*')
      .order('created_at', { ascending: false });
    if(error) throw error;

    allFeedbacks = data || [];
    __stepupViewCache.feedback.lastLoadedAt = Date.now();

    const unread = allFeedbacks.filter(f => !f.is_read).length;
    const badge = document.getElementById('fb-unread-badge');
    if(unread > 0){
      badge.style.display = 'inline';
      badge.textContent = `미읽음 ${unread}`;
    } else {
      badge.style.display = 'none';
    }
    renderFeedbackList();
  } catch(e){
    list.innerHTML = `<div style="color:var(--red);font-size:13px">오류: ${e.message}</div>`;
  } finally {
    __stepupViewCache.feedback.loading = false;
  }
}

function filterFeedback(filter, btn){
  currentFilter = filter;
  document.querySelectorAll('.fb-filter').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderFeedbackList();
}

function renderFeedbackList(){
  const list = document.getElementById('fb-list');
  let items = allFeedbacks;
  if(currentFilter === 'unread') items = items.filter(f => !f.is_read);
  else if(currentFilter !== 'all') items = items.filter(f => f.type === currentFilter);

  if(!items.length){
    list.innerHTML = '<div class="no-data">해당 피드백이 없습니다.</div>';
    return;
  }

  const typeMap = {
    bug:'🐛 버그',feature:'✨ 기능요청',ux:'🎨 UI/UX',question:'❓ 문의',other:'💬 기타'
  };
  const clsMap = {
    bug:'fb-bug',feature:'fb-feature',ux:'fb-ux',question:'fb-question',other:'fb-other'
  };

  list.innerHTML = items.map(f => {
    const date = new Date(f.created_at).toLocaleDateString('ko-KR',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
    return `<div class="fb-card ${f.is_read?'':'unread'} ${f.type}" id="fb-${f.id}">
      <div class="fb-header">
        <div class="fb-title-row">
          ${!f.is_read?'<div class="fb-unread-dot"></div>':''}
          <span style="font-size:14px;font-weight:600;color:var(--text)">${esc(f.title)}</span>
          <span class="fb-badge ${clsMap[f.type]||'fb-other'}">${typeMap[f.type]||f.type}</span>
        </div>
        <div class="fb-meta">${esc(f.user_name)} · ${date}</div>
      </div>
      <div class="fb-content">${esc(f.content).replace(/\n/g,'<br>')}</div>
      <div class="fb-actions">
        ${!f.is_read?`<button class="btn btn-muted" onclick="markRead(${f.id})" style="font-size:11px;padding:4px 10px">✓ 읽음 처리</button>`:'<span style="font-size:11px;color:var(--text3)">✓ 읽음</span>'}
      </div>
    </div>`;
  }).join('');
}

async function markRead(id){
  try{
    await sb.from('feedbacks').update({is_read:true}).eq('id',id);
    const f = allFeedbacks.find(x=>x.id===id);
    if(f) f.is_read = true;
    renderFeedbackList();
    updateFeedbackRedDot();
    // 뱃지 업데이트
    const unread = allFeedbacks.filter(x=>!x.is_read).length;
    const badge = document.getElementById('fb-unread-badge');
    if(unread>0){badge.style.display='inline';badge.textContent=`미읽음 ${unread}`;}
    else badge.style.display='none';
  }catch(e){alert('오류: '+e.message);}
}

// ── SETTINGS ──────────────────────────────────────────
let keyVisible=false;
function toggleKeyVis(){
  keyVisible=!keyVisible;
  document.getElementById('api-key-inp').type=keyVisible?'text':'password';
  document.getElementById('key-vis-btn').textContent=keyVisible?'숨기기':'보기';
}
function saveApiKey(){
  const k=document.getElementById('api-key-inp').value.trim();
  if(!k){alert('API 키를 입력해주세요.');return;}
  localStorage.setItem(apiKeyStore(),k);loadKeyStatus();alert('저장되었습니다.');
}
function clearApiKey(){
  if(!confirm('API 키를 삭제할까요?')) return;
  localStorage.removeItem(apiKeyStore());
  document.getElementById('api-key-inp').value='';loadKeyStatus();
}
function loadKeyStatus(){
  const k=localStorage.getItem(apiKeyStore())||'';
  if(k) document.getElementById('api-key-inp').value=k;
  const el=document.getElementById('key-status');if(!el) return;
  el.textContent=k?'✓ API 키가 저장되어 있습니다.':'API 키가 없습니다.';
  el.style.color=k?'var(--green)':'var(--text3)';
}

// ── DATA MGMT ─────────────────────────────────────────
function exportData(){
  const blob=new Blob([JSON.stringify(companies,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='job_tracker_'+new Date().toISOString().slice(0,10)+'.json';a.click();
}
async function importData(inp){
  const file=inp.files[0];if(!file)return;
  const r=new FileReader();
  r.onload=async e=>{
    try{
      const d=JSON.parse(e.target.result);if(!Array.isArray(d)) throw new Error();
      setLoading('가져오는 중...');
      await sb.from('companies').delete().eq('user_key',currentUser.key);
      const rows=d.map((c,i)=>({user_key:currentUser.key,name:c.name,type:c.type||'target',
        industry:c.industry||'',job:c.job||'',job_detail:c.job_detail||'',
        memo:c.memo||'',deadline:c.deadline||'',sort_order:i,...stepsToDb(c.steps||[false,false,false,false,false])}));
      if(rows.length) await sb.from('companies').insert(rows);
      await fetchCompanies();clearLoading();render();alert('가져오기 완료!');
    }catch(ex){clearLoading();alert('오류: '+ex.message);}
  };
  r.readAsText(file);inp.value='';
}
async function resetData(){
  if(!currentUser||!confirm('모든 데이터를 삭제할까요?')) return;
  setLoading('초기화 중...');
  await sb.from('companies').delete().eq('user_key',currentUser.key);
  companies=[];clearLoading();render();
}

// ── INIT ──────────────────────────────────────────────

(function initApp(){
  initQA();
  document.documentElement.removeAttribute('data-theme');
  localStorage.removeItem('jt_theme');
  const last=localStorage.getItem('jt_last_user');
  if(last){
    try{
      const {name,phone}=JSON.parse(last);
      document.getElementById('login-name').value=name;
      document.getElementById('login-phone').value=phone;
    }catch(e){}
  }
})();

(() => {
  const mq = window.matchMedia('(max-width: 1279px)');
  const body = document.body;
  const header = document.querySelector('.header');
  const headerTop = document.querySelector('.header-top');
  const headerTabs = header?.querySelector('.header-tabs');
  if (!header || !headerTop) return;

  let toggleBtn = document.getElementById('mobile-nav-toggle');
  if (!toggleBtn) {
    toggleBtn = document.createElement('button');
    toggleBtn.id = 'mobile-nav-toggle';
    toggleBtn.className = 'mobile-nav-toggle';
    toggleBtn.type = 'button';
    toggleBtn.setAttribute('aria-label', '메뉴 열기');
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.innerHTML = '<span></span><span></span><span></span>';
    headerTop.appendChild(toggleBtn);
  }
  if (headerTabs) {
    if (!headerTabs.id) headerTabs.id = 'stepup-header-tabs';
    toggleBtn.setAttribute('aria-controls', headerTabs.id);
  }

  const navFocusables = () => Array.from(header.querySelectorAll('.header-tabs button, .header-tabs [href], .header-tabs input, .header-tabs select, .header-tabs textarea')).filter((el) => !el.disabled && el.offsetParent !== null);

  const setCollapsedState = (collapsed) => {
    const wasOpen = body.classList.contains('mobile-nav-open');
    if (!mq.matches) {
      body.classList.remove('mobile-nav-open', 'mobile-nav-collapsed');
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.setAttribute('aria-label', '메뉴 열기');
      return;
    }
    body.classList.toggle('mobile-nav-open', !collapsed);
    body.classList.toggle('mobile-nav-collapsed', collapsed);
    toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    toggleBtn.setAttribute('aria-label', collapsed ? '메뉴 열기' : '메뉴 닫기');
    if (!collapsed && !wasOpen) {
      requestAnimationFrame(() => {
        const firstFocusable = navFocusables()[0];
        if (firstFocusable) firstFocusable.focus({ preventScroll:true });
      });
    }
    if (collapsed && wasOpen && document.activeElement && header.contains(document.activeElement)) {
      requestAnimationFrame(() => toggleBtn.focus({ preventScroll:true }));
    }
  };

  const closeMobileNav = () => setCollapsedState(true);
  const toggleMobileNav = () => setCollapsedState(body.classList.contains('mobile-nav-open'));
  const syncNavMode = () => setCollapsedState(mq.matches ? !body.classList.contains('mobile-nav-open') : false);

  toggleBtn.addEventListener('click', toggleMobileNav);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mq.matches && body.classList.contains('mobile-nav-open')) closeMobileNav();
  });
  if (mq.addEventListener) mq.addEventListener('change', syncNavMode);
  else mq.addListener(syncNavMode);

  const enhanceTableWrap = (wrap) => {
    if (!wrap || wrap.dataset.mobileEnhanced === '1') return;
    wrap.dataset.mobileEnhanced = '1';
    const update = () => {
      const maxScroll = Math.max(0, wrap.scrollWidth - wrap.clientWidth - 2);
      wrap.classList.toggle('can-scroll-left', wrap.scrollLeft > 4);
      wrap.classList.toggle('can-scroll-right', wrap.scrollLeft < maxScroll);
    };
    wrap.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    requestAnimationFrame(update);
  };

  const refreshTableWraps = () => {
    const schedule = window.stepupScheduleRaf || ((key, cb) => requestAnimationFrame(cb));
    schedule('table-wrap-refresh', () => {
      document.querySelectorAll('.table-wrap').forEach(enhanceTableWrap);
      document.querySelectorAll('.table-wrap').forEach((wrap) => {
        const maxScroll = Math.max(0, wrap.scrollWidth - wrap.clientWidth - 2);
        wrap.classList.toggle('can-scroll-left', wrap.scrollLeft > 4);
        wrap.classList.toggle('can-scroll-right', wrap.scrollLeft < maxScroll);
      });
    });
  };

  window.stepupCloseMobileNav = closeMobileNav;
  window.stepupRefreshTableWraps = refreshTableWraps;

  const registerHook = window.stepupRegisterHook || (() => {});
  registerHook('afterTabChange', 'mobile-nav-close', (tab) => {
    if (mq.matches) {
      closeMobileNav();
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (tab === 'tracker') refreshTableWraps();
  });
  registerHook('afterTrackerRender', 'mobile-table-wrap-refresh', () => refreshTableWraps());

  syncNavMode();
  refreshTableWraps();
})();

(() => {
  if (window.__stepupTrackerTableOnlyPatched) return;
  window.__stepupTrackerTableOnlyPatched = true;

  const body = document.body;

  const ensureTableMode = () => {
    body.setAttribute('data-tracker-view', 'table');
    document.getElementById('tracker-viewbar')?.remove();
    document.getElementById('tracker-cards')?.remove();
    try {
      localStorage.setItem('stepup-tracker-view', 'table');
      localStorage.removeItem('stepup-tracker-view-explicit');
    } catch (_) {}
  };

  window.setTrackerView = function(){
    ensureTableMode();
  };

  window.renderTrackerCards = function(){
    ensureTableMode();
  };

  const scheduleTrackerEnhancement = (reason='general') => {
    const schedule = window.stepupScheduleRaf || ((key, cb) => requestAnimationFrame(cb));
    schedule('tracker-table-only', () => {
      ensureTableMode();
      const trackerActive = document.getElementById('tab-tracker')?.classList.contains('active');
      const wrap = document.querySelector('#tab-tracker .table-wrap');
      if (trackerActive && wrap) wrap.scrollTo({ left: 0, behavior: 'auto' });
      if (typeof window.stepupRefreshTableWraps === 'function') window.stepupRefreshTableWraps();
    });
  };

  window.__stepupScheduleTrackerEnhancement = scheduleTrackerEnhancement;
  window.postRenderTracker = function(reason='general'){
    scheduleTrackerEnhancement(reason);
    if (typeof window.stepupRunHooks === 'function') window.stepupRunHooks('afterTrackerRender', reason);
  };

  const registerHook = window.stepupRegisterHook || (() => {});
  registerHook('afterTabChange', 'tracker-table-only-tab-enter', (tab) => {
    if (tab === 'tracker') scheduleTrackerEnhancement('afterTabChange');
  });

  const init = () => {
    ensureTableMode();
    window.postRenderTracker('init');
  };

  if (typeof window.renderTable === 'function' && !window.__stepupRenderTableTableOnlyWrapped) {
    const originalRenderTable = window.renderTable;
    window.renderTable = function(){
      const result = originalRenderTable.apply(this, arguments);
      if (typeof window.postRenderTracker === 'function') window.postRenderTracker('renderTable');
      return result;
    };
    window.__stepupRenderTableTableOnlyWrapped = true;
  }

  window.addEventListener('resize', () => scheduleTrackerEnhancement('resize'));

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once:true });
  else init();
})();

(() => {
  if (window.__stepupMobilePolishFinal) return;
  window.__stepupMobilePolishFinal = true;

  const mobileMq = window.matchMedia('(max-width: 900px)');
  const scrollIntoViewX = (selector) => {
    const el = document.querySelector(selector);
    if (!el || !mobileMq.matches) return;
    try{
      el.scrollIntoView({ behavior:'auto', block:'nearest', inline:'center' });
    }catch(e){}
  };

  const registerHook = window.stepupRegisterHook || (() => {});
  registerHook('afterTabChange', 'mobile-polish-tab-scroll', (tab) => {
    requestAnimationFrame(() => {
      scrollIntoViewX('.tab-btn.active');
      if (tab === 'board') scrollIntoViewX('.dash-tab.active');
      if (tab === 'analysis') scrollIntoViewX('.ana-tab.active');
      if (tab === 'news') scrollIntoViewX('.news-cat-btn.active');
    });
  });
  registerHook('afterDashChange', 'mobile-polish-dash-scroll', () => {
    requestAnimationFrame(() => scrollIntoViewX('.dash-tab.active'));
  });
  registerHook('afterAnaChange', 'mobile-polish-ana-scroll', () => {
    requestAnimationFrame(() => scrollIntoViewX('.ana-tab.active'));
  });

  if (typeof window.filterNews === 'function' && !window.__stepupFilterNewsPolishWrapped) {
    const originalFilterNews = window.filterNews;
    window.filterNews = function(cat, btn){
      const result = originalFilterNews.call(this, cat, btn);
      requestAnimationFrame(() => scrollIntoViewX('.news-cat-btn.active'));
      return result;
    };
    window.__stepupFilterNewsPolishWrapped = true;
  }

  const mobileNavBtn = () => document.getElementById('mobile-nav-toggle');
  document.addEventListener('click', (e) => {
    if (!mobileMq.matches) return;
    const header = document.querySelector('.header');
    const toggle = mobileNavBtn();
    if (!header || !toggle) return;
    if (!document.body.classList.contains('mobile-nav-open')) return;
    if (header.contains(e.target) || toggle.contains(e.target)) return;
    document.body.classList.remove('mobile-nav-open');
    document.body.classList.add('mobile-nav-collapsed');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '메뉴 열기');
  }, true);

  document.addEventListener('focusin', (e) => {
    if (!mobileMq.matches) return;
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    if (!t.matches('input, textarea, select')) return;
    setTimeout(() => {
      try { t.scrollIntoView({ behavior:'auto', block:'center', inline:'nearest' }); } catch(err) {}
    }, 180);
  });

  requestAnimationFrame(() => {
    scrollIntoViewX('.tab-btn.active');
    scrollIntoViewX('.dash-tab.active');
    scrollIntoViewX('.ana-tab.active');
  });
})();

(() => {
  if (window.__stepupP0P1Hotfix) return;
  window.__stepupP0P1Hotfix = true;

  const mobileMq = window.matchMedia('(max-width: 900px)');
  const trackerViewKey = 'stepup-tracker-view';
  const trackerViewPrefKey = 'stepup-tracker-view-explicit';
  const scrollHintSessionKey = 'stepup-scroll-hint-seen';
  const scrollHintEligibleSelector = '.tab-nav, #pipe-filter-bar';
  const scrollerSelector = ['.tab-nav', '.dash-tabs', '.ana-nav', '.cal-legend', '#pipe-filter-bar', '.news-filter-row'].join(',');
  const hasSeenScrollHint = () => {
    try { return sessionStorage.getItem(scrollHintSessionKey) === '1'; } catch (err) { return false; }
  };
  const markScrollHintSeen = () => {
    try { sessionStorage.setItem(scrollHintSessionKey, '1'); } catch (err) {}
    document.querySelectorAll('.scroll-affordance-note.show').forEach((note) => note.classList.remove('show'));
  };
  const getPrimaryHintScroller = () => Array.from(document.querySelectorAll(scrollHintEligibleSelector)).find((candidate) => {
    if (!(candidate instanceof HTMLElement) || candidate.offsetParent === null) return false;
    return Math.max(0, candidate.scrollWidth - candidate.clientWidth - 2) > 12;
  }) || null;

  const updateScrollerState = (el) => {
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth - 2);
    const scrollable = maxScroll > 12;
    el.classList.toggle('scroll-affordance', scrollable);
    el.classList.toggle('has-left-fade', scrollable && el.scrollLeft > 4);
    el.classList.toggle('has-right-fade', scrollable && el.scrollLeft < maxScroll - 2);

    const note = el.nextElementSibling && el.nextElementSibling.classList.contains('scroll-affordance-note')
      ? el.nextElementSibling
      : null;
    if (!note) return;
    const shouldShow = mobileMq.matches
      && scrollable
      && !hasSeenScrollHint()
      && el.dataset.scrollHintDismissed !== '1'
      && getPrimaryHintScroller() === el;
    note.classList.toggle('show', shouldShow);
  };

  const enhanceScroller = (el) => {
    if (!el) return;
    if (el.dataset.scrollAffordanceBound !== '1') {
      el.dataset.scrollAffordanceBound = '1';
      const note = document.createElement('div');
      note.className = 'scroll-affordance-note';
      note.textContent = '좌우로 밀어 더 보기';
      el.insertAdjacentElement('afterend', note);

      const dismissHint = () => {
        el.dataset.scrollHintDismissed = '1';
        markScrollHintSeen();
        updateScrollerState(el);
      };

      el.addEventListener('scroll', () => {
        if (Math.abs(el.scrollLeft) > 12) dismissHint();
        updateScrollerState(el);
      }, { passive: true });
      el.addEventListener('pointerdown', dismissHint, { passive: true });
      window.addEventListener('resize', () => updateScrollerState(el));
    }
    requestAnimationFrame(() => updateScrollerState(el));
  };

  const refreshScrollAffordances = () => {
    const schedule = window.stepupScheduleRaf || ((key, cb) => requestAnimationFrame(cb));
    schedule('scroll-affordances', () => {
      document.querySelectorAll(scrollerSelector).forEach(enhanceScroller);
    });
  };

  const syncTrackerDefault = () => {
    if (typeof window.setTrackerView !== 'function') return;
    const stored = localStorage.getItem(trackerViewKey);
    const hasExplicit = localStorage.getItem(trackerViewPrefKey) === '1';
    const next = hasExplicit && stored ? stored : (mobileMq.matches ? 'cards' : 'table');
    window.setTrackerView(next, { persist:false });
  };
  const scheduleTrackerDefault = (force=false) => {
    const trackerActive = document.getElementById('tab-tracker')?.classList.contains('active');
    if (!force && !trackerActive) return;
    const schedule = window.stepupScheduleRaf || ((key, cb) => requestAnimationFrame(cb));
    schedule('tracker-default-sync', () => {
      const trackerVisible = document.getElementById('tab-tracker')?.classList.contains('active');
      if (!force && !trackerVisible) return;
      syncTrackerDefault();
      if (typeof window.__stepupScheduleTrackerEnhancement === 'function') window.__stepupScheduleTrackerEnhancement('tracker-default-sync');
    });
  };

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      scheduleTrackerDefault(false);
      refreshScrollAffordances();
    }, 120);
  });

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (target.closest('.pipe-filter-btn, .news-cat-btn, .dash-tab, .ana-tab, .tab-btn, .tracker-view-btn')) {
      refreshScrollAffordances();
    }
  }, true);

  window.stepupRefreshScrollAffordances = refreshScrollAffordances;

  const registerHook = window.stepupRegisterHook || (() => {});
  registerHook('afterTabChange', 'p0p1-after-tab', (tab) => {
    refreshScrollAffordances();
    if (tab === 'tracker') scheduleTrackerDefault(true);
  });
  registerHook('afterDashChange', 'p0p1-after-dash', () => refreshScrollAffordances());
  registerHook('afterAnaChange', 'p0p1-after-ana', () => refreshScrollAffordances());
  registerHook('afterTrackerRender', 'p0p1-after-tracker-render', () => {
    refreshScrollAffordances();
    scheduleTrackerDefault(false);
  });

  const init = () => {
    refreshScrollAffordances();
    scheduleTrackerDefault(true);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once:true });
  else init();
})();

(() => {
  if (window.__stepupHeaderDeadlinePopoverPatched) return;
  window.__stepupHeaderDeadlinePopoverPatched = true;

  let popover = null;
  let activeBadge = null;

  const getPopover = () => {
    if (popover) return popover;
    popover = document.createElement('div');
    popover.id = 'header-deadline-popover';
    popover.className = 'header-deadline-popover';
    popover.hidden = true;
    popover.setAttribute('role', 'tooltip');
    document.body.appendChild(popover);
    return popover;
  };

  const hidePopover = () => {
    const el = getPopover();
    el.hidden = true;
    el.classList.remove('is-visible');
    if (activeBadge) {
      activeBadge.removeAttribute('aria-describedby');
      activeBadge.removeAttribute('aria-expanded');
    }
    activeBadge = null;
  };

  const positionPopover = (badge) => {
    const el = getPopover();
    if (!badge || el.hidden) return;
    const rect = badge.getBoundingClientRect();
    const gap = 10;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    el.style.left = '12px';
    el.style.top = '-9999px';
    el.style.maxWidth = `${Math.min(360, Math.max(220, vw - 24))}px`;

    const box = el.getBoundingClientRect();
    const left = Math.min(
      Math.max(12, rect.left + (rect.width / 2) - (box.width / 2)),
      Math.max(12, vw - box.width - 12)
    );

    let top = rect.bottom + gap;
    if (top + box.height > vh - 12 && rect.top - gap - box.height >= 12) {
      top = rect.top - box.height - gap;
    }
    top = Math.max(12, Math.min(top, vh - box.height - 12));

    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  };

  const showPopover = (badge) => {
    const text = badge?.getAttribute('data-tooltip-text') || '';
    if (!badge || badge.hidden || !text.trim()) return;
    const el = getPopover();
    activeBadge = badge;
    el.textContent = text;
    el.hidden = false;
    badge.setAttribute('aria-describedby', 'header-deadline-popover');
    badge.setAttribute('aria-expanded', 'true');
    positionPopover(badge);
    requestAnimationFrame(() => {
      positionPopover(badge);
      el.classList.add('is-visible');
    });
  };

  const bindBadgePopover = () => {
    const badge = document.getElementById('header-deadline-badge');
    if (!badge || badge.dataset.popoverBound === '1') return;
    badge.dataset.popoverBound = '1';
    badge.addEventListener('mouseenter', () => showPopover(badge));
    badge.addEventListener('mouseleave', hidePopover);
    badge.addEventListener('focus', () => showPopover(badge));
    badge.addEventListener('blur', hidePopover);
    badge.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hidePopover();
    });
  };

  const refresh = () => {
    bindBadgePopover();
    if (activeBadge && !activeBadge.hidden) positionPopover(activeBadge);
  };

  window.addEventListener('resize', refresh);
  window.addEventListener('scroll', refresh, true);
  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (!target.closest('#header-deadline-badge')) hidePopover();
  }, true);

  const registerHook = window.stepupRegisterHook || (() => {});
  registerHook('afterTabChange', 'header-deadline-popover-hide', hidePopover);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', refresh, { once:true });
  } else {
    refresh();
  }
})();

// ─── TOAST SYSTEM ────────────────────────────────────
function showToast(title, desc, type='info', options={}){
  const container = document.getElementById('toast-container');
  if(!container) return;
  const icons = {info:'💡', warn:'⚠️', critical:'🔴', success:'🎉'};
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <div class="toast-icon">${options.icon || icons[type] || '💡'}</div>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      <div class="toast-desc">${desc}</div>
      ${options.actionLabel ? `<span class="toast-action" id="toast-action-${Date.now()}">${options.actionLabel}</span>` : ''}
    </div>
    <div class="toast-close" onclick="this.parentElement.classList.add('toast-out');setTimeout(()=>this.parentElement.remove(),300)">&times;</div>
  `;
  container.appendChild(toast);
  if(options.onAction){
    const actionEl = toast.querySelector('.toast-action');
    if(actionEl) actionEl.addEventListener('click', () => { options.onAction(); toast.classList.add('toast-out'); setTimeout(()=>toast.remove(),300); });
  }
  toast.addEventListener('click', (e) => {
    if(e.target.classList.contains('toast-close') || e.target.classList.contains('toast-action')) return;
    toast.classList.add('toast-out'); setTimeout(()=>toast.remove(),300);
  });
  const duration = options.duration || 4000;
  if(duration > 0) setTimeout(() => { if(toast.parentElement){ toast.classList.add('toast-out'); setTimeout(()=>toast.remove(),300); } }, duration);
  return toast;
}

// ─── DEADLINE AUTO-ALERT ─────────────────────────────
let _deadlineAlertShown = false;
function checkDeadlineAlerts(){
  if(_deadlineAlertShown) return;
  const today = new Date().toISOString().slice(0,10);
  const sessionKey = 'stepup_toast_shown_' + today;
  if(sessionStorage.getItem(sessionKey)) return;
  const urgent = companies
    .filter(c => c.deadline && !c.steps[4] && !c.steps[5])
    .map(c => ({ ...c, diff: deadlineDiffDays(c.deadline) }))
    .filter(c => c.diff !== null && c.diff >= 0 && c.diff <= 3)
    .sort((a,b) => a.diff - b.diff)
    .slice(0, 3);
  if(!urgent.length) return;
  _deadlineAlertShown = true;
  sessionStorage.setItem(sessionKey, '1');
  urgent.forEach((c, i) => {
    setTimeout(() => {
      const tag = c.diff === 0 ? 'D-Day 오늘 마감!' : `D-${c.diff} 마감 임박!`;
      const type = c.diff <= 1 ? 'critical' : 'warn';
      showToast(`${c.name} — ${tag}`, `${c.job || '직무 미입력'} · 마감일 ${c.deadline}`, type,
        { icon: c.diff === 0 ? '🚨' : '⏰', duration: 5000, actionLabel: '채용달력 보기',
          onAction: () => switchTab('calendar', document.querySelectorAll('.tab-btn')[2]) });
    }, i * 1500);
  });
}

// ─── CHECKLIST SYSTEM ────────────────────────────────
const CHECKLIST_ITEMS = ['지원한 직무의 핵심 역량 3가지 정리','해당 기업 최근 뉴스/이슈 검색','예상 질문 5개 + 답변 키워드 준비','1분 자기소개 연습','면접 복장/장소/시간 확인'];
let _checklistCompanyId = null;
function getChecklistKey(cid){ return 'stepup_checklist_' + (currentUser?.key||'') + '_' + cid; }
function loadChecklist(cid){ return JSON.parse(localStorage.getItem(getChecklistKey(cid)) || '[]'); }
function saveChecklist(cid, checks){ localStorage.setItem(getChecklistKey(cid), JSON.stringify(checks)); }
function showChecklist(cid){
  const c = companies.find(x => x.id === cid); if(!c) return;
  _checklistCompanyId = cid;
  document.getElementById('checklist-title').textContent = `📋 면접 준비 체크리스트 — ${c.name}`;
  const checks = loadChecklist(cid);
  document.getElementById('checklist-items').innerHTML = CHECKLIST_ITEMS.map((item, i) => {
    const checked = checks[i] || false;
    return `<div class="checklist-item${checked ? ' checked' : ''}"><input type="checkbox" id="ck-${i}" ${checked ? 'checked' : ''} onchange="toggleChecklistItem(${i}, this.checked)"><label for="ck-${i}">${item}</label></div>`;
  }).join('');
  updateChecklistProgress(cid);
  document.getElementById('checklist-overlay').classList.add('open');
}
function toggleChecklistItem(idx, val){
  if(_checklistCompanyId === null) return;
  const checks = loadChecklist(_checklistCompanyId);
  while(checks.length < CHECKLIST_ITEMS.length) checks.push(false);
  checks[idx] = val; saveChecklist(_checklistCompanyId, checks);
  const item = document.querySelectorAll('#checklist-items .checklist-item')[idx];
  if(item) item.classList.toggle('checked', val);
  updateChecklistProgress(_checklistCompanyId);
}
function updateChecklistProgress(cid){
  const checks = loadChecklist(cid); const done = checks.filter(Boolean).length; const total = CHECKLIST_ITEMS.length;
  const fill = document.getElementById('checklist-progress-fill');
  const text = document.getElementById('checklist-progress-text');
  if(fill) fill.style.width = Math.round((done/total)*100) + '%';
  if(text) text.textContent = `${done}/${total}`;
}
function closeChecklist(){ document.getElementById('checklist-overlay').classList.remove('open'); _checklistCompanyId = null; }

// ─── REVIEW SYSTEM ───────────────────────────────────
let _reviewCompanyId = null, _reviewStage = null;
function getReviewKey(cid, stage){ return 'stepup_review_' + (currentUser?.key||'') + '_' + cid + '_' + stage; }
function loadReview(cid, stage){ return JSON.parse(localStorage.getItem(getReviewKey(cid, stage)) || '{}'); }
function showReview(cid, stageIdx){
  const c = companies.find(x => x.id === cid); if(!c) return;
  _reviewCompanyId = cid; _reviewStage = stageIdx;
  document.getElementById('review-stage-badge').textContent = {2:'1차면접', 3:'2차면접'}[stageIdx] || '';
  document.getElementById('review-company-label').textContent = `${c.name} — ${c.job || '직무 미입력'}`;
  const saved = loadReview(cid, stageIdx);
  document.getElementById('review-good').value = saved.good || '';
  document.getElementById('review-bad').value = saved.bad || '';
  document.getElementById('review-unexpected').value = saved.unexpected || '';
  document.getElementById('review-improve').value = saved.improve || '';
  document.getElementById('review-overlay').classList.add('open');
}
function saveReview(){
  if(_reviewCompanyId === null) return;
  const data = { good: document.getElementById('review-good').value.trim(), bad: document.getElementById('review-bad').value.trim(),
    unexpected: document.getElementById('review-unexpected').value.trim(), improve: document.getElementById('review-improve').value.trim(), savedAt: new Date().toISOString() };
  localStorage.setItem(getReviewKey(_reviewCompanyId, _reviewStage), JSON.stringify(data));
  showToast('회고 저장 완료', '면접 회고가 저장되었습니다.', 'success', {duration: 3000});
  closeReview();
}
function closeReview(){ document.getElementById('review-overlay').classList.remove('open'); _reviewCompanyId = null; _reviewStage = null; }

// ─── STEP CHANGE HOOK ────────────────────────────────
function onStepChange(company, stepIdx, isActive){
  if(!isActive) return;
  switch(stepIdx){
    case 1: setTimeout(() => showChecklist(company.id), 400); break;
    case 2:
      showToast(`${company.name} — 1차면접 진행`, '면접 준비 체크리스트를 확인하세요!', 'info',
        { icon:'🎤', duration: 4000, actionLabel: '체크리스트 열기', onAction: () => showChecklist(company.id) });
      break;
    case 3:
      showToast(`${company.name} — 2차면접 진행`, '1차면접 회고를 남기고, 2차면접을 준비하세요!', 'info',
        { icon:'📝', duration: 5000, actionLabel: '1차면접 회고 작성', onAction: () => showReview(company.id, 2) });
      break;
    case 4:
      showToast(`🏆 ${company.name} 최종합격!`, '축하합니다! 취업 준비의 결실을 맺었습니다.', 'success', { icon:'🎊', duration: 6000 });
      break;
    case 5:
      showToast(`${company.name} — 아쉽지만 다음 기회로`, '불합격 원인을 분석하고 다음 지원에 반영해보세요.', 'warn',
        { icon:'💪', duration: 6000, actionLabel: '자소서 분석 탭으로 이동',
          onAction: () => { switchTab('analysis', document.querySelectorAll('.tab-btn')[4]); setTimeout(() => { const btn = document.querySelector('.ana-tab:nth-child(3)'); if(btn) btn.click(); }, 300); } });
      if(company.steps[2] || company.steps[3]){
        const last = company.steps[3] ? 3 : 2;
        setTimeout(() => { showToast('면접 회고를 남겨보세요', '회고를 통해 다음 면접에서 더 좋은 결과를 만들 수 있습니다.', 'info',
          { icon:'📝', duration: 5000, actionLabel: '면접 회고 작성', onAction: () => showReview(company.id, last) }); }, 1800);
      }
      break;
  }
}

// ─── NEWS AUTO-LOAD + BRIEFING ───────────────────────
function autoLoadNews(){
  const briefing = document.getElementById('news-briefing');
  if(!briefing) return;
  briefing.style.display = 'block';
  const cacheKey = 'stepup_news_last_load';
  const lastLoad = parseInt(localStorage.getItem(cacheKey) || '0');
  const oneHour = 60 * 60 * 1000;
  if(newsLoaded && allNews.length > 0 && (Date.now() - lastLoad < oneHour)){ renderNewsBriefing(); return; }
  if(!newsLoaded && Date.now() - lastLoad < oneHour){
    const cached = localStorage.getItem('stepup_news_cache');
    if(cached){ try{ allNews = JSON.parse(cached); newsLoaded = true; renderNewsBriefing(); return; }catch(e){} }
  }
  (async function(){
    try{ await fetchNews(true); localStorage.setItem(cacheKey, String(Date.now())); localStorage.setItem('stepup_news_cache', JSON.stringify(allNews)); renderNewsBriefing(); }
    catch(e){ const list = document.getElementById('news-briefing-list'); if(list) list.innerHTML = '<div class="news-briefing-loading">트렌드를 불러오지 못했습니다.</div>'; }
  })();
}
function renderNewsBriefing(){
  const list = document.getElementById('news-briefing-list');
  const briefing = document.getElementById('news-briefing');
  if(!list || !allNews || !allNews.length){ if(briefing) briefing.style.display = 'none'; return; }
  briefing.style.display = 'block';
  list.innerHTML = allNews.slice(0, 3).map(n => `<div><div class="news-briefing-item"><span>${esc(n.title)}</span></div>${n.point ? `<div class="news-briefing-point">💡 ${esc(n.point)}</div>` : ''}</div>`).join('');
}

// ─── AI HELPER (PIPELINE → ANALYSIS) ────────────────
function openAIHelper(companyId){
  const c = companies.find(x => x.id === companyId); if(!c) return;
  switchTab('analysis', document.querySelectorAll('.tab-btn')[4]);
  setTimeout(() => {
    const sel = document.getElementById('ana-company');
    if(sel){ sel.value = c.name; sel.dispatchEvent(new Event('change')); }
    const jdTitle = document.getElementById('jd-title');
    if(jdTitle && c.job) jdTitle.value = c.job;
    const motiveSel = document.getElementById('ana-motive-company');
    if(motiveSel) motiveSel.value = c.name;
    updateAnalysisContext();
    showToast(`${c.name} 맞춤 분석 준비 완료`, '기업 정보가 자동으로 채워졌습니다. 원하는 분석을 시작하세요.', 'info', { icon:'🤖', duration: 4000 });
  }, 200);
}

// ─── ANALYSIS CONTEXT CARD ───────────────────────────
function updateAnalysisContext(){
  const card = document.getElementById('ana-context-card'); if(!card) return;
  const sel = document.getElementById('ana-company');
  const name = sel ? sel.value : '';
  const c = companies.find(x => x.name === name);
  if(!c){ card.classList.remove('visible'); return; }
  card.classList.add('visible');
  const stageLabels = ['서류제출','서류합격','1차면접','2차면접','최종합격','탈락'];
  let currentStage = '미지원';
  for(let i = 5; i >= 0; i--){ if(c.steps[i]){ currentStage = stageLabels[i]; break; } }
  const typeBadge = c.type === 'target' ? '🎯' : (c.type === 'dream' ? '⭐' : '🛡');
  document.getElementById('ana-ctx-company').innerHTML = `${typeBadge} <span>${esc(c.name)}</span>` +
    (c.job ? `<span style="font-size:13px;font-weight:400;color:var(--text2)">· ${esc(c.job)}</span>` : '') +
    (c.industry ? `<span style="font-size:12px;font-weight:400;color:var(--text3)">· ${esc(c.industry)}</span>` : '');
  let metaHtml = `<span>📊 ${currentStage}</span>`;
  if(c.deadline){ const diff = deadlineDiffDays(c.deadline); if(diff !== null && diff >= 0) metaHtml += `<span>⏰ D-${diff}</span>`; else if(diff !== null) metaHtml += `<span style="color:var(--text3)">마감됨</span>`; }
  document.getElementById('ana-ctx-meta').innerHTML = metaHtml;
}
function syncMotiveCompany(){
  const sel = document.getElementById('ana-company');
  const motiveSel = document.getElementById('ana-motive-company');
  if(sel && motiveSel && sel.value) motiveSel.value = sel.value;
}

// ─── PATCHES ─────────────────────────────────────────
(function(){ const sel = document.getElementById('ana-company'); if(sel) sel.addEventListener('change', function(){ updateAnalysisContext(); syncMotiveCompany(); }); })();
(function(){
  const origRender = window.render || (typeof render === 'function' ? render : null);
  if(!origRender) return;
  let _firstRenderDone = false;
  window.render = function(){
    origRender();
    if(!_firstRenderDone && companies && companies.length > 0){
      _firstRenderDone = true;
      setTimeout(checkDeadlineAlerts, 800);
      setTimeout(autoLoadNews, 1200);
    }
  };
})();
