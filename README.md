# 📝 자소서.GG

[![Deploy to GitHub Pages](https://github.com/jihosheesh/jasoseo.gg/actions/workflows/deploy.yml/badge.svg)](https://github.com/jihosheesh/jasoseo.gg/actions/workflows/deploy.yml)

> 채용공고 이미지를 올리고 자소서를 넣으면, 공고에 맞춰 근거와 함께 고칠 점을 알려 주는 웹 서비스

**바로 써 보기: https://jihosheesh.github.io/jasoseo.gg/**


## 🌟 Highlights

- 채용공고 이미지를 끌어다 놓으면 회사, 직무, 담당업무, 자격요건, 우대사항을 자동으로 채웁니다
- 다섯 가지 기준(질문 직접성, 직무 키워드, STAR 경험, 성과, 면접 설명 가능성)의 체크리스트로 진단합니다
- 점수는 AI가 정하지 않고, 충족한 체크리스트 개수를 코드가 환산합니다
- 강점과 개선점을 자소서 원문 인용과 함께 보여 줍니다
- 문항별 코칭, 수정 우선순위, 최종 개선본까지 한 번에 받습니다


## ℹ️ Overview

공고마다 자소서를 고쳐 쓰는 취업 준비생을 위해 만든 서비스입니다. AI가 초안 진단을 만들면 같은 내용을 한 번 더 검수한 뒤 화면에 보여 줍니다. 원문에 없는 사실, 수치, 성과는 만들지 않도록 평가 기준에 정해 두었습니다.

입력한 공고 이미지와 자소서는 분석을 위해 Supabase Edge Function을 거쳐 Claude로 전송됩니다.

### 🧱 Built With

- Vue 3, Element Plus, Vite 7
- Supabase Edge Function (Claude API 호출)
- GitHub Actions, GitHub Pages

### 🗂️ Project Structure

- `src/App.vue`: 화면
- `src/lib/`: 자소서 진단과 채용공고 추출 로직, 테스트
- `public/legacy.js`: 분석 요청과 결과 표시
- `.github/workflows/`: 배포 설정

### ✍️ Authors

- 신지호 ([@jihosheesh](https://github.com/jihosheesh))


## 🚀 Usage

1. 채용공고 이미지(JPG, PNG, WEBP, 최대 12MB)를 올립니다.
2. 지원 회사와 직무를 고르고, 자동으로 채워진 공고 내용을 확인합니다.
3. 문항과 답변을 넣고 **자소서 분석하기**를 누릅니다.


## ⬇️ Installation

Node.js 22가 필요합니다.

```bash
git clone https://github.com/jihosheesh/jasoseo.gg.git
cd jasoseo.gg
npm install
npm run dev
```

브라우저에서 http://localhost:5173/jasoseo.gg/ 을 엽니다. 분석 기능은 배포된 Supabase Edge Function을 호출하며, 그 함수의 코드는 이 저장소에 없습니다.


## 🧪 Testing

```bash
npm test
```

진단 결과 정리와 채용공고 추출 로직을 확인하는 테스트 17개가 있습니다.


## 💭 Feedback and Contributing

버그 제보와 제안은 [Issues](https://github.com/jihosheesh/jasoseo.gg/issues)로 남겨 주세요.


## 📖 Further reading

- [자소서 평가 방식과 작성 전략](자소서특강_평가방식과작성전략.md)
