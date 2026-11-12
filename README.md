# A/B Test Tool

전환율 A/B 테스트를 위한 계산기 웹앱 (Next.js App Router). 모든 계산은 브라우저에서 수행됩니다.

| 탭 | 경로 | 기능 |
| --- | --- | --- |
| Sample Size | `/sample-size` | variation당 필요 표본 수, 예상 실험 기간, MDE·기간 차트 |
| Power 역계산 | `/power` | ① 목표 α에서 보장되는 최소 검정력, ② 목표 검정력을 보장하는 최소 α, 최소 MDE |
| Chi-square 검정 | `/chi-square` | 독립성 χ² 검정, lift·신뢰구간, Yates 보정, SRM 점검 |

입력값은 URL 쿼리에 저장되어 링크로 공유할 수 있습니다.

## 개발

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # lib/stats 단위 테스트 (scipy 참조값 비교)
npm run build
```

통계 참조값 갱신: `python3 scripts/make_reference.py > lib/stats/__tests__/reference.json` (scipy 필요)

## 구조

- `lib/stats/` — 정규분포(Φ, Φ⁻¹ AS241), 카이제곱 분포, 표본 수·검정력 계산, χ² 검정 (UI와 분리된 순수 함수)
- `lib/url-state.ts` — 입력값 ↔ URL 쿼리 동기화, 탭 전환 시 입력 유지
- `components/` — 탭별 계산기와 차트 (Recharts, 일부 SVG)
