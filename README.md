# 자소서.GG

취업 현황과 통계, 자소서를 한곳에서 관리하는 Vue 기반 취업 관리 플랫폼입니다.

## 실행

```bash
npm install
npm run dev
```

배포용 결과물은 `npm run build`로 생성합니다.

## 구조

- `index.html`: Vite 진입 문서
- `src/App.vue`: Vue 화면 템플릿과 shadcn-vue 컴포넌트 조합
- `src/styles.css`: 전역 테마, 반응형 레이아웃, 기존 화면 스타일
- `public/legacy.js`: Supabase 연동과 기존 취업 관리 기능
- `src/components/ui`: shadcn-vue UI 컴포넌트
