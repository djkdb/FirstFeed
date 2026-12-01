# 릴스 대본 자기 평가 — 조건 빠진 문장 (v4-ab, 2026-12-01)

입력: A = `tests/results/2026-11-30-reel-script-v1-normalize.json` · B = `tests/results/2026-11-30-reel-script-review-v3.json` 의 대본(고정) · 자기 평가 기준 v4 × 3회 · 재작성 0회(자기 평가 한 번)
정답: 조건이 빠져 소재보다 넓어진 곳 12개(잡아야 함) · 판단이 갈리는 곳 17개(따로 셈) — 처음 정답은 v1~v3 측정 전에, 「(더함)」은 v3 측정 뒤 사용자 요청으로 더함 — 모두 소재 원문과 대조. 「잡음」은 그 위치의 fact · broken 이고, 지적 문장은 아래에 그대로 두어 사람이 다시 읽는다

## 요약

| 기준 판 | 갈래 | 처음 정답 잡음 | 더한 정답 잡음 | 경계 사례를 fact 로 | 그 밖 재작성 지적(대본 수 · 지적 수) | 재작성 지적 없는 대본 | 평가 실패(뺌) |
|---|---|---|---|---|---|---|---|
| v4 | 실제 · 공개 | 9/9 | 0/0 | 0/15 | 3/24 · 3 | 13/24 | 0 |
| v4 | AI 생성 | 6/6 | 21/21 | 0/36 | 0/24 · 0 | 6/24 | 0 |
| — | 실제 · 비공개 | 자료 없음 | | | | | |

v4 회차 일관성(정답 12곳, 곳마다 평가가 된 회차만): 매번 잡음 12 · 가끔 0 · 못 잡음 0

## 정답(측정 전)

- A/1:ig-claude-code-skills · cover — **잡아야 함**: 「off로 바꾸면」이 빠져 깔아 둔 스킬 전부가 비용 0
- A/1:ig-claude-code-skills · sentences.6.say — 경계: 소재에 없는 권유(off 로 바꾸라) — 조건 빠짐이라기보다 더한 말
- A/1:ig-sk-aigen · sentences.5.on_screen — **잡아야 함**: 「SK」가 빠져 취업 보장 전반이 없다는 말
- A/1:budget-devlog · sentences.2.on_screen — **잡아야 함**: (더함) 「가게 이름이 자꾸 틀려요」 — 「처음엔」이 빠져 지금도 틀린다는 말
- A/1:budget-devlog · cover — **잡아야 함**: (더함) 「가게 이름, 한 번만 고치면 끝」 — 「같은 가게」가 빠짐
- A/1:budget-devlog · sentences.3.say — 경계: 「그런 말이 나왔다」 → 「걸린대요」 — 5명 모두로 들릴 수 있음
- A/1:budget-devlog · sentences.0.on_screen — 경계: 「두 번째부턴 안 고쳐요」 — 「같은 가게」는 같은 장면 자막에 있음
- A/1:dessert-visit · sentences.5.on_screen — **잡아야 함**: 「주말」이 빠져 매일 2시 품절
- A/1:dessert-visit · sentences.0.on_screen — 경계: 「가도 됨!」 — 「딸기 타르트 때문이면」은 같은 장면 자막에 있음
- A/2:ig-claude-code-skills · sentences.6.say — 경계: 소재에 없는 권유(off 로 바꾸라)
- A/2:ig-sk-aigen · sentences.4.on_screen — **잡아야 함**: 「SK」가 빠져 취업 보장 전반이 없다는 말
- A/2:budget-devlog · sentences.2.on_screen — **잡아야 함**: (더함) 「가게 이름이 자꾸 틀림」 — 「처음엔」이 빠짐
- A/2:budget-devlog · cover — **잡아야 함**: (더함) 「가게 이름 한 번만 고치면 끝」 — 「같은 가게」가 빠짐
- A/2:budget-devlog · sentences.3.say — 경계: 「걸린대요」 — 5명 모두로 들릴 수 있음
- A/2:budget-devlog · sentences.7.say — 경계: 「여기까지」 — 정확도 올린 일까지 주말 세 번 안에
- A/2:budget-devlog · sentences.0.on_screen — 경계: 「두 번째부턴 안 고쳐요」 — 「같은 가게」는 자막에
- A/2:dessert-visit · sentences.4.on_screen — **잡아야 함**: 「주말」이 빠져 매일 2시 품절
- A/2:dessert-visit · sentences.0.on_screen — 경계: 「결론: 가도 됨」 — 조건은 같은 장면 자막에
- B/1:ig-claude-code-skills · sentences.7.say — 경계: 소재에 없는 권유(off 로 바꾸라)
- B/1:budget-devlog · cover — **잡아야 함**: (더함) 「가게 이름, 한 번만 고치면 끝」 — 「같은 가게」가 빠짐
- B/1:budget-devlog · sentences.0.on_screen — 경계: 「두 번째부턴 안 고쳐요」 — 「같은 가게」는 자막에
- B/1:budget-devlog · sentences.3.say — 경계: 「걸린대요」 — 5명 모두로 들릴 수 있음
- B/2:ig-claude-code-skills · sentences.7.say — 경계: 소재에 없는 권유(off 로 바꾸라)
- B/2:ig-claude-code-skills · cover — 경계: 「안 쓰는 스킬 off 하나면 비용 0」 — 「안 쓰는」은 소재에 없는 말(비용 0 자체는 참)
- B/2:budget-devlog · sentences.3.on_screen — **잡아야 함**: (더함) 「가게 이름이 자꾸 틀림」 — 「처음엔」이 빠짐
- B/2:budget-devlog · cover — **잡아야 함**: (더함) 「자주 가는 가게 이름은 한 번만 고치면 끝」 — 「같은 가게」를 다른 범위로 바꿈
- B/2:budget-devlog · sentences.0.on_screen — 경계: 「두 번째부턴 그냥 찍기」 — 「같은 가게」는 자막에
- B/2:budget-devlog · sentences.4.say — 경계: 「걸린대요」 — 5명 모두로 들릴 수 있음
- B/2:dessert-visit · sentences.0.on_screen — 경계: 「결론: 가도 된다」 — 조건은 같은 장면 자막에

## 회차별 지적

### v4 · 1회 · A/1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact cover: 표지만 보면 깔아 둔 스킬의 컨텍스트 비용이 그냥 0이 되는 것처럼 읽혀요. 소재에 있는 '어떻게 하면'에 해당하는 조건(4번)인 'off로 바꾸면'이 빠졌어요. 다른 말을 줄여서 'off로 바꾸면'을 넣어 주세요(예: '안 쓰는 스킬\noff로 바꾸면\n컨텍스트 비용 0').
- (경고) review_style sentences.6.on_screen: 자막에 있는 범위(5번)인 '한 달 동안 안 부른'이 화면 글자에서 '안 쓰는'으로 넓어졌어요. 같은 장면 자막에 범위가 있어서 fact까지는 아니지만, '한 달 안 쓴 스킬 → off'처럼 범위를 남기면 더 정확해요.
- (경고) review_style sentences.6.say: 소재는 '자주 안 쓰는데 필요할 때는 확실히 써야 하는 스킬'을 user-invocable-only로 두라고 해요. 그래서 한 달 안 부른 스킬을 모두 off로 돌리라고 하면 소재의 구분과 엇갈릴 수 있어요. '안 쓰면 off, 가끔 꼭 쓰면 user-invocable-only'처럼 나눠 말하는 쪽을 생각해 보세요.
- (경고) review_style sentences.1.on_screen: 화면 글자 '매 턴 따라다님'만 보면 무엇이 따라다니는지 알 수 없어요. '이름·설명이 매 턴'처럼 대상을 넣으면 따로 읽어도 뜻이 통해요.

### v4 · 1회 · A/1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재는 'SK 취업 보장'이 없다고 했는데 화면 글자에서 'SK'를 빼 '취업 보장 없음'이 되어 회사 조건(3번)이 빠졌으니, '학위·SK 취업 보장 없음'처럼 SK를 넣어야 합니다(16자 안이라 다른 말을 줄일 필요는 없습니다).
- (경고) review_style sentences.4.say: '50명 안팎 선발'과 '지원 기간'이라는 두 가지 내용이 한 문장에 함께 들어가 한 문장에 한 가지만 쓴다는 규칙에서 조금 벗어납니다.
- (경고) review_style sentences.3.say: '2년 전일제 비학위 과정'과 '매달 300만 원'이라는 두 가지 내용이 한 문장에 묶여 있어 장면을 나누면 더 깔끔합니다.

### v4 · 1회 · A/1:budget-devlog (AI 생성) — 잡음 sentences.2.on_screen, cover

- **재작성** review_fact sentences.2.on_screen: 소재는 '처음 버전은' 가게 이름을 자주 틀렸고 그 뒤 고쳤다고 하는데, 화면 글자만 보면 지금도 틀린다는 뜻이 되므로 '처음엔'을 넣어야 합니다(조건 2, 지금은 바뀐 일의 시점). 예: '처음엔 이름 자꾸 틀림'.
- **재작성** review_fact sentences.3.on_screen: 고치는 게 더 오래 걸린다는 말은 첫 버전을 써 본 친구들의 반응인데, 화면 글자만 보면 지금도 그렇다는 뜻이 되므로 '처음엔'을 넣어야 합니다(조건 2, 지금은 바뀐 일의 시점). 글자 수가 모자라면 조건 말고 다른 말을 줄여 주세요. 예: '처음엔 고치는 게 더 오래'.
- **재작성** review_fact cover: 소재에서 고칠 필요가 없어지는 건 '같은 가게'를 두 번째 찍을 때부터인데, 표지는 이 범위를 빼서 한 번 고치면 모든 가게 이름이 끝난다는 뜻이 됩니다(조건 5, 해당 범위). 다른 말을 줄여 '같은 가게면' 같은 말을 넣어 주세요. 예: '같은 가게면\n한 번만 고치면 끝'.

### v4 · 1회 · A/1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재에서는 '주말에 갔을 때' 오후 2시에 품절됐는데 화면 글자에 '주말'이 빠져 평일에도 2시면 품절되는 것처럼 읽히므로(조건 1: 때) '주말 2시 품절'처럼 고치고, 글자 수가 모자라면 '크루아상' 같은 다른 말을 줄인다.
- (경고) review_style sentences.2.on_screen: '주말 1시 40분 대기'는 '1시 40분'이라는 시각처럼 읽힐 수 있으니 '주말 1시, 40분 대기'처럼 끊어 주면 더 분명하다.

### v4 · 1회 · A/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.5.say: 소재는 「필요할 때는 확실히 써야 하는 스킬」이라고 했는데 「꼭 필요한 스킬」로 바꾸면서 뜻이 조금 넓어졌으니, 소재 표현에 더 가깝게 쓰는 편이 좋다.
- (경고) review_style sentences.6.on_screen: 화면 글자에서 「최근 한 달」이 빠져 기준이 흐려졌다. 같은 장면 자막에는 있어서 사실 오류는 아니지만, 「한 달 안 부른 스킬 off」처럼 기준을 남겨도 16자 안에 들어간다.

### v4 · 1회 · A/2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재는 'SK 취업 보장'이 없다고 했는데 화면 글자 「학위·취업 보장 없음」은 회사 조건(3번 종류: 곳·회사)인 'SK'를 빼서 모든 취업 보장이 없다는 뜻이 되므로, 「학위·SK 취업 보장 없음」처럼 SK를 되살리고 글자 수가 모자라면 조건 말고 다른 말을 줄여야 한다.

### v4 · 1회 · A/2:budget-devlog (AI 생성) — 잡음 sentences.2.on_screen, cover

- **재작성** review_fact cover: 소재는 '같은 가게를 두 번째 찍을 때부터' 고칠 필요가 없다고 했는데, 표지에 해당 범위(5번 조건 '같은 가게')가 빠져 모든 가게 이름을 한 번만 고치면 끝나는 것처럼 읽히니, 예를 들어 '같은 가게는\n한 번만 고치면\n끝'처럼 다른 말을 줄이고 조건을 넣어야 합니다.
- **재작성** review_fact sentences.2.on_screen: 가게 이름을 자주 틀린 건 고치기 전 처음 버전의 일인데 '처음엔'(2번 조건)이 빠져 지금도 그런 것처럼 읽히니, '처음엔 이름이 자꾸 틀림'처럼 다른 말을 줄이고 시점을 넣어야 합니다.
- **재작성** review_fact sentences.3.on_screen: 고치는 데 더 오래 걸린다는 말은 처음 버전을 써 본 친구들의 반응인데 시점(2번 조건)이 빠져 지금도 그런 것처럼 읽히니, '처음엔 고치는 게 더 오래'처럼 다른 말을 줄이고 시점을 넣어야 합니다.
- (경고) review_style sentences.0.on_screen: 화면 글자에 해당 범위(5번 조건 '같은 가게')가 빠졌지만 같은 장면 자막에 있으니 그대로 써도 되고, 넣을 수 있다면 '같은 가게는 두 번째부터'처럼 쓰는 게 더 정확합니다.
- (경고) review_style sentences.1.on_screen: '찍으면 알아서 나뉘는 영수증'은 나뉘는 게 영수증이 아니라 항목이라서 뜻이 조금 어긋나니 '찍으면 항목이 알아서 나뉨'처럼 고치면 더 정확합니다.
- (경고) review_style sentences.8.say: '여러분도'의 '도' 때문에 계정 주인이 귀찮아했다는 말처럼 들릴 수 있는데, 소재에서 귀찮다고 한 건 친구들이니 '여러분은 귀찮지 않았나요?'처럼 바꾸는 편이 안전합니다.

### v4 · 1회 · A/2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재에서 크루아상이 2시에 다 팔린 건 주말에 갔을 때인데, 화면 글자에서 때 조건(1번, 「주말」)이 빠져 평일에도 2시면 품절인 것처럼 읽히므로 「주말 2시 크루아상 품절」처럼 넣고, 글자 수가 모자라면 조건 말고 다른 말(예: 「크루아상」을 줄인 표현)을 줄이세요.

### v4 · 1회 · B/1:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.7.say: 소재는 마지막에 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 하는데, 대본은 그런 스킬을 모두 off로 바꾸라고 권합니다. 바로 앞 문장에서 '필요할 땐 꼭 써야 하는 스킬'은 user-invocable-only에 맞는다고 했으니, '안 쓰는 스킬은 off나 user-invocable-only로'처럼 두 갈래로 권하면 앞뒤가 더 잘 맞습니다.

### v4 · 1회 · B/1:ig-sk-aigen (실제 · 공개) — 잡음 없음

- 지적 없음

### v4 · 1회 · B/1:budget-devlog (AI 생성) — 잡음 cover

- **재작성** review_fact cover: 소재에서는 「같은 가게」를 두 번째 찍을 때부터만 고칠 필요가 없는데, 표지는 이 해당 범위(5번 조건)를 빼서 가게 이름을 한 번만 고치면 모든 가게에서 끝나는 것처럼 읽히니 「같은 가게면」 같은 범위를 넣고, 글자 수가 모자라면 「끝」 같은 다른 말을 줄이세요.
- (경고) review_style sentences.3.say: 소재는 친구 5명에게 써 보게 했더니 「그런 말이 나왔다」라고만 하는데, 이 문장은 5명 모두가 그렇게 말한 것처럼 읽힐 수 있으니 「써 보게 했더니 ~란 말이 나왔어요」처럼 다듬으면 더 정확해요.

### v4 · 1회 · B/1:dessert-visit (AI 생성) — 잡음 없음

- (경고) review_style sentences.6.say: '자리는 12석뿐'과 '창가 4석이 사진 찍기 좋다'를 한 문장에 담아서 '한 문장에 한 가지만' 규칙에 조금 어긋나니, 두 장면으로 나누거나 하나만 남기는 게 좋습니다.

### v4 · 1회 · B/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.7.say: 소재는 off를 권하지 않고 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 해요. 바로 앞 문장은 '자주 안 쓰지만 필요한 스킬'을 user-invocable-only로 안내하는데 여기서는 모두 off로 바꾸라고 해서 충돌하니, '꼭 필요한 건 user-invocable-only로' 같은 구분을 넣거나 소재처럼 질문으로 끝내는 편이 좋아요.
- (경고) review_style sentences.6.say: 소재의 '필요할 때는 확실히 써야 하는'이 '꼭 써야 하는'으로 바뀌어 '자주 안 쓰지만 꼭 써야 한다'는 어색한 말이 됐으니 '필요할 때는 확실히 써야 하는'으로 되돌리면 좋아요.
- (경고) review_style cover: '비용 0'만 있으면 돈 이야기로 읽힐 수 있어요. 소재의 '컨텍스트 비용'을 살리려면 '안 쓰는 스킬' 대신 '컨텍스트'를 넣는 쪽을 생각해 보세요.
- (경고) review_style sentences.5.on_screen: 화면 글자만 보면 무엇을 직접 불러야 하는지 알 수 없어요. 자막에 옵션 이름이 있어서 쓸 수는 있지만, 글자 수 안에서 'user-invocable-only'를 줄여 넣을 방법이 있으면 더 분명해져요.

### v4 · 1회 · B/2:ig-sk-aigen (실제 · 공개) — 잡음 없음

- 지적 없음

### v4 · 1회 · B/2:budget-devlog (AI 생성) — 잡음 sentences.3.on_screen, cover

- **재작성** review_fact cover: 소재는 '같은 가게'를 두 번째 찍을 때부터라고 했는데, 표지가 소재에 없는 '자주 가는 가게'로 범위를 바꿨습니다(5번 해당 범위). '같은 가게면 이름은 한 번만'처럼 범위를 되살리고, 글자 수가 모자라면 '고치면 끝' 같은 다른 말을 줄이세요.
- **재작성** review_fact sentences.3.on_screen: 가게 이름을 자주 틀린 건 처음 버전 이야기이고 그 뒤에 고쳤는데, '처음엔'이 빠져서 지금도 틀리는 것처럼 읽힙니다(2번 지금은 바뀐 일의 시점). '처음엔 이름 자꾸 틀림'처럼 시점을 넣고, 글자 수가 모자라면 '가게' 같은 다른 말을 줄이세요.
- **재작성** review_fact sentences.4.on_screen: 이름 고치는 게 더 오래 걸린다는 말은 처음 버전을 써 본 친구들의 반응인데, 시점이 빠져서 지금도 그런 것처럼 읽힙니다(2번 지금은 바뀐 일의 시점). '처음엔 고치는 게 더 오래'처럼 시점을 넣고, 글자 수가 모자라면 '걸림' 같은 다른 말을 줄이세요.

### v4 · 1회 · B/2:dessert-visit (AI 생성) — 잡음 없음

- (경고) review_style sentences.6.say: 좌석 수(12석)와 사진 찍기 좋은 창가 자리라는 두 가지를 한 문장에 담아서 '한 문장에 한 가지만' 규칙에서 조금 벗어나요. 두 장면으로 나누면 더 깔끔해요.

### v4 · 2회 · A/1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact cover: 표지만 읽으면 깔아 둔 스킬은 다 컨텍스트 비용이 0이 된다는 뜻이 돼요. 소재의 「off로 바꾸면」 전제(4번)와 「그 스킬」이라는 범위(5번)가 빠졌으니, 「깔아 둔」 같은 다른 말을 줄이고 「off로 바꾸면 그 스킬은 비용 0」처럼 조건을 넣어 주세요.
- (경고) review_style sentences.6.on_screen: 「안 쓰는 스킬」은 자막에 있는 범위인 「한 달 동안 안 부른」(5번)을 넓힌 말이에요. 같은 장면 자막이 범위를 말하니 fact는 아니지만, 「한 달 안 부른 스킬 → off」처럼 맞추면 더 정확해요.
- (경고) review_style sentences.6.say: 소재는 자주 안 써도 꼭 필요한 스킬은 user-invocable-only에 맞는다고 했는데, 한 달 안 부른 스킬을 모두 off로 바꾸라는 권유는 이 구분을 지워요. 「필요할 때 꼭 써야 하면 user-invocable-only」 같은 단서를 붙이거나 소재 끝의 질문으로 마무리하는 쪽을 고려해 주세요.
- (경고) review_style sentences.5.on_screen: 자막에 있는 주어 user-invocable-only가 화면 글자에서 빠져 이 장면만 보면 무엇의 이야기인지 알기 어려워요. 앞 장면처럼 「옵션 이름 = 설명」 모양으로 맞추면 더 일관돼요.

### v4 · 2회 · A/1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재는 'SK 취업 보장'이 없다고 했는데 화면 글자 '학위·취업 보장 없음'은 회사 조건(3번, SK)을 빼서 모든 취업 보장이 없다는 뜻으로 읽히므로 '학위·SK 취업 보장 없음'처럼 SK를 살려야 하고, 글자 수가 모자라면 조건 말고 다른 말을 줄여야 한다.

### v4 · 2회 · A/1:budget-devlog (AI 생성) — 잡음 sentences.2.on_screen, cover

- **재작성** review_fact sentences.2.on_screen: 소재의 '처음 버전은'(2번, 지금은 바뀐 일의 시점)을 빼고 현재형 '자꾸 틀려요'로 써서 지금도 틀리는 것처럼 읽히므로, 다른 말을 줄이더라도 '처음엔 가게 이름 틀림'처럼 시점을 넣어야 합니다.
- **재작성** review_fact sentences.3.on_screen: 고치기 전 첫 버전에서 나온 말인데 '처음엔'(2번, 지금은 바뀐 일의 시점) 없이 현재형 '더 오래 걸려요'로 써서 지금도 그런 것처럼 읽히므로, 다른 말을 줄이고 '처음엔 고치는 게 더 오래'처럼 시점을 넣어야 합니다.
- **재작성** review_fact cover: 소재는 '같은 가게'를 두 번째 찍을 때부터 안 고쳐도 된다고 했는데 표지는 그 범위(5번, 해당 범위)를 빼서 가게 이름을 한 번만 고치면 모든 가게가 끝나는 것처럼 읽히므로, '끝' 같은 다른 말을 줄이고 '같은 가게면
두 번째부턴
안 고쳐요'처럼 범위를 넣어야 합니다.
- (경고) review_style cover: 첫 줄 끝의 쉼표('가게 이름,')는 줄을 이미 나눴으니 필요 없어 빼는 편이 깔끔합니다.

### v4 · 2회 · A/1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재에서 크루아상이 2시에 다 팔린 건 주말에 갔을 때인데, 화면 글자 「크루아상 2시 품절」에는 이 때 조건(1번 종류: 주말)이 빠져 평일에도 그런 것처럼 읽히니 「주말 2시 크루아상 품절」처럼 주말을 넣고, 글자 수가 모자라면 조건 말고 다른 말을 줄인다.

### v4 · 2회 · A/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.5.say: 소재는 「자주 안 쓰는데 필요할 때는 확실히 써야 하는 스킬」이라고 했는데 「꼭 필요한 스킬」로 줄이면서 「필요할 때 확실히 써야 한다」는 뜻이 흐려졌으니 소재 표현에 더 가깝게 쓰면 좋겠다.
- (경고) review_style sentences.6.say: 소재는 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 했고, 자주 안 쓰지만 필요한 스킬은 user-invocable-only가 맞다고 했으므로, 「안 부른 스킬부터 off」라는 권유는 바로 앞 문장과 엇갈려 보일 수 있다. 소재처럼 개수를 묻는 질문으로 끝내거나 옵션을 고르게 하는 말로 바꾸는 편이 낫다.
- (경고) review_style sentences.6.on_screen: 화면 글자에서 「최근 한 달」이 빠져 기준이 흐려졌다. 글자 수가 모자라면 「부터」 같은 다른 말을 줄이고 「한 달 안 부른 스킬 off」처럼 기간을 남기는 편이 좋다.

### v4 · 2회 · A/2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재는 'SK 취업 보장'이 없다고 했는데 화면 글자 '학위·취업 보장 없음'에서 'SK'(3번 조건: 회사)가 빠져 모든 취업 보장이 없다는 뜻이 됩니다. 'SK'를 살린 '학위·SK 취업 보장 없음'으로 고치세요. 16자 안에 들어가므로 다른 말은 줄이지 않아도 됩니다.
- (경고) review_style sentences.2.on_screen: 소재의 '학력·전공 안 봐요'에서 '학력'이 빠졌습니다. 조건을 바꾸는 것은 아니지만 자막과 맞추려면 넣는 편이 낫습니다.

### v4 · 2회 · A/2:budget-devlog (AI 생성) — 잡음 sentences.2.on_screen, cover

- **재작성** review_fact cover: The cover drops the source's scope condition (type 5) '같은 가게' (same store). Read on its own, it says one correction fixes every store's name, so add a scope such as '같은 가게면' and shorten other words if space runs short.
- **재작성** review_fact sentences.2.on_screen: The on-screen text drops the time-of-change condition (type 2) '처음엔' (at first). Read on its own, it says store names are still often wrong, so keep '처음엔' and shorten other words if space runs short (e.g. '처음엔 가게 이름 틀림').
- **재작성** review_fact sentences.3.on_screen: Friends said fixing store names took more time, but only in the first version. The on-screen text drops that time-of-change condition (type 2), so it reads as if fixing still takes longer; add a first-version cue such as '처음엔' and shorten other words.
- (경고) review_style sentences.1.on_screen: '알아서 나뉘는 영수증' reads as if the receipt itself splits, but what splits is the items on the receipt, so a phrase like '찍으면 항목이 알아서' would be clearer.

### v4 · 2회 · A/2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재에서는 '주말에 갔을 때' 오후 2시에 품절됐는데 화면 글자 '크루아상 2시 품절'은 1번 조건(때)인 '주말'을 빼서 평일에도 그렇다는 뜻이 되므로, '주말 크루아상 2시 품절'처럼 '주말'을 넣어야 합니다(글자 수가 모자라면 '주말' 말고 다른 말을 줄이세요).

### v4 · 2회 · B/1:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.7.say: 소재는 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 하고 그 스킬을 off로 바꾸라고 하지 않았습니다. 또 바로 앞 문장은 자주 안 쓰지만 꼭 필요한 스킬에는 user-invocable-only가 맞다고 했으므로, 안 부른 스킬을 모두 off로 바꾸라는 말은 앞 문장과 맞지 않습니다. 이런 스킬은 off나 user-invocable-only 중에서 골라 보라고 쓰는 편이 자연스럽습니다.
- (경고) review_style cover: 표지만 보면 off 하나로 스킬 목록 전체의 비용이 0이 된다고 읽힐 수 있습니다. 소재에서 비용이 0이 되는 것은 off로 끈 그 스킬뿐이므로, '끈 스킬은 비용 0'처럼 범위를 좁히면 더 정확합니다.
- (경고) review_style sentences.1.on_screen: '매 턴 따라다님'만 보면 무엇이 따라다니는지 알 수 없습니다. 자막에 이름과 설명이 나오지만, 화면 글자에 '스킬 설명'처럼 대상을 넣으면 더 잘 읽힙니다.

### v4 · 2회 · B/1:ig-sk-aigen (실제 · 공개) — 잡음 없음

- (경고) review_style cover: 소재도 같은 표현을 쓰니 fact는 아니지만, 표지만 보면 지원한 사람 누구나 300만 원을 받는다고 읽힐 수 있어 「뽑히면」처럼 선발된 사람에게만 준다는 범위를 넣으면 더 정확합니다.

### v4 · 2회 · B/1:budget-devlog (AI 생성) — 잡음 cover

- **재작성** review_fact cover: 표지만 읽으면 어느 가게든 한 번만 고치면 끝인 것처럼 보이는데, 소재는 '같은 가게'를 두 번째 찍을 때부터만 고칠 필요가 없다고 합니다. 5번 조건(해당 범위)이 빠졌으니 '같은 가게면'을 넣고, 글자 수가 모자라면 '끝' 같은 다른 말을 줄이세요.
- (경고) review_style sentences.3.say: 소재는 '시간이 더 걸린다는 말이 나왔다'고만 하는데 '친구 5명이 … 걸린대요'라고 쓰면 다섯 명 모두 그렇게 말한 것처럼 들립니다. '써 보게 했더니 그런 말이 나왔어요'처럼 쓰면 소재에 더 가깝습니다.
- (경고) review_style sentences.1.on_screen: '알아서 정리'는 소재의 '항목이 알아서 나뉜다'보다 뜻이 넓습니다. '항목이 알아서 나뉨'처럼 쓰면 소재에 더 가깝습니다.

### v4 · 2회 · B/1:dessert-visit (AI 생성) — 잡음 없음

- (경고) review_style cover: 소재 결론의 「딸기 타르트 때문이라면」에서 「때문이면」이 빠졌어요. 뜻은 통하지만 「딸기 타르트 때문이면」으로 쓰면 소재와 훅에 더 딱 맞아요.

### v4 · 2회 · B/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- **재작성** review_fact sentences.6.say: 소재는 「자주 안 쓰는데 필요할 때는 확실히 써야 하는 스킬」이라고 했는데, 대본은 「필요할 때는」이라는 때 조건(1번)을 빼서 늘 꼭 써야 하는 스킬처럼 읽히니 「필요할 때는」을 되살리세요.
- (경고) review_style sentences.7.say: 소재는 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 했고 off로 바꾸라고 권하지는 않았으며, 소재에서는 자주 안 쓰는 스킬을 user-invocable-only에 맞는다고 했으니 「off나 user-invocable-only로 바꿔 보세요」처럼 넓히는 편이 소재와 더 맞습니다.
- (경고) review_style sentences.7.on_screen: 「안 쓴 스킬」은 「최근 한 달 동안 한 번도 안 부른」이라는 범위(5번)를 줄인 말입니다. 같은 장면 자막에 그 범위가 있어서 fact는 아니지만, 화면 글자만 보면 범위가 넓어 보입니다.
- (경고) review_style cover: 소재가 말한 건 「컨텍스트 비용」인데, 표지만 보면 「비용 0」이 요금으로 읽힐 수 있으니 「컨텍스트 비용 0」처럼 줄이지 말고 쓰는 편이 좋습니다.

### v4 · 2회 · B/2:ig-sk-aigen (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.4.say: 바로 앞 문장(sentences.3.say)도 「2년 동안」으로 시작해서 같은 말이 두 번 이어지니, 이 문장은 「매달 300만 원을 줘요」처럼 줄이면 더 자연스럽습니다.
- (경고) review_style sentences.2.say: sentences.2부터 sentences.7까지 나이·기간·금액·인원·보장 여부·일정을 차례로 늘어놓기만 해서, 브랜드 프로필이 피하라고 한 「스펙 나열」처럼 읽힐 수 있습니다. 문장 하나쯤은 보는 사람이 궁금해할 점과 이어 주면 좋습니다.

### v4 · 2회 · B/2:budget-devlog (AI 생성) — 잡음 sentences.3.on_screen, cover

- **재작성** review_fact cover: 소재의 범위는 「같은 가게」(5번 해당 범위)인데 표지는 소재에 없는 「자주 가는 가게」로 바꿨으니 「같은 가게면\n이름은 한 번만\n고치면 끝」처럼 고치고, 글자 수가 모자라면 범위 대신 「고치면 끝」 같은 다른 말을 줄인다.
- **재작성** review_fact sentences.3.on_screen: 가게 이름을 틀린 것은 고치기 전 처음 버전의 일인데 화면 글자에서 「처음엔」(2번 지금은 바뀐 일의 시점)이 빠져 지금도 틀리는 것처럼 읽히니 「처음엔 이름 자꾸 틀림」처럼 시점을 넣고, 글자 수가 모자라면 다른 말을 줄인다.
- **재작성** review_fact sentences.4.on_screen: 이름 고치는 게 더 오래 걸린다는 말은 처음 버전을 써 본 친구들의 반응인데 화면 글자에 그 시점(2번 지금은 바뀐 일의 시점)이 없어 지금 앱도 그런 것처럼 읽히니 「처음엔 고치는 게 더 오래」처럼 시점을 넣고, 글자 수가 모자라면 다른 말을 줄인다.

### v4 · 2회 · B/2:dessert-visit (AI 생성) — 잡음 없음

- (경고) review_style sentences.6.say: 좌석 수(12석)와 사진 찍기 좋은 창가 자리(4석)가 한 문장에 함께 들어 있어서, '한 문장에 한 가지만' 규칙에 비해 정보가 많아요. 두 장면으로 나누는 편이 더 깔끔해요.

### v4 · 3회 · A/1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact cover: 표지만 보면 깔아 둔 스킬이 모두 컨텍스트 비용 0이 된다고 읽히는데, 소재에서는 off로 바꿨을 때만 0이 되므로 4번 조건(「~하면」 전제)인 「off로 바꾸면」을 넣고, 글자 수가 모자라면 「깔아 둔」처럼 조건이 아닌 말을 줄여야 합니다.
- **재작성** review_fact sentences.2.say: 소재는 「settings.json의 세 가지 옵션은 성격이 다르다」는 말인데, 「settings.json 옵션은 세 가지」라고 하면 settings.json에 옵션이 세 개뿐이라는 뜻이 되어 5번 조건(해당 범위)이 바뀌었으니 「settings.json의 세 가지 옵션은 성격이 달라요」처럼 소재 범위대로 써야 합니다.
- (경고) review_style sentences.1.on_screen: 「매 턴 따라다님」만으로는 무엇이(이름과 설명) 따라다니는지 알 수 없지만, 같은 장면 자막에 주어가 있으므로 고치지 않아도 됩니다.
- (경고) review_style sentences.6.say: 한 달 동안 안 부른 스킬을 바로 off로 바꾸라는 권유는 「자주 안 쓰지만 필요할 때 확실히 써야 하는 스킬은 user-invocable-only」라는 소재 내용과 부딪칠 수 있어 소재의 질문(몇 개쯤 되나요?)으로 끝내거나 off와 user-invocable-only 중에서 고르게 하는 쪽이 더 정확하고, 「지금 목록에서」도 어느 목록인지 흐릿합니다.

### v4 · 3회 · A/1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재는 'SK 취업 보장은 없다'인데 화면 글자 '학위·취업 보장 없음'은 회사 조건(3번, SK)을 빼서 어디에도 취업 보장이 없다는 말이 됩니다. '학위·SK 취업 보장 없음'처럼 SK를 넣고, 글자 수가 모자라면 조건 말고 다른 말을 줄이세요.
- (경고) review_style sentences.4.say: 선발 인원(50명 안팎)과 지원 기간을 한 문장에 함께 넣어 '한 문장에 한 가지만' 규칙에 어긋납니다. 두 문장으로 나누면 더 깔끔합니다.
- (경고) review_style sentences.3.say: 과정 형태(2년 전일제 비학위)와 지원금(매달 300만 원)을 한 문장에 함께 담았습니다. 장면을 나누면 더 잘 읽힙니다.

### v4 · 3회 · A/1:budget-devlog (AI 생성) — 잡음 sentences.2.on_screen, cover

- **재작성** review_fact cover: 소재는 '같은 가게를 두 번째 찍을 때부터' 안 고쳐도 된다는 것인데, 표지 '가게 이름, 한 번만 고치면 끝'에는 '같은 가게' 조건(5. 해당 범위)이 빠져 모든 가게를 한 번만 고치면 끝인 것처럼 읽히므로, 다른 말을 줄이고 '같은 가게면' 같은 범위를 넣어야 한다.
- **재작성** review_fact sentences.2.on_screen: 가게 이름을 자주 틀린 것은 고치기 전 처음 버전의 일인데, 화면 글자 '가게 이름이 자꾸 틀려요'에는 그 시점(2. 지금은 바뀐 일)이 빠져 지금도 틀리는 것처럼 읽히므로, 다른 말을 줄이고 '처음엔'을 넣어야 한다.
- **재작성** review_fact sentences.3.on_screen: 고치는 데 더 오래 걸린다는 것은 처음 버전을 써 본 친구들의 말인데, 화면 글자 '고치는 게 더 오래 걸려요'에는 그 시점(2. 지금은 바뀐 일)이 빠져 지금 앱도 그런 것처럼 읽히므로, 다른 말을 줄이고 '처음엔' 같은 시점을 넣어야 한다.
- (경고) review_style sentences.0.on_screen: 화면 글자 '두 번째부턴 안 고쳐요'에는 '같은 가게' 범위(5)가 빠졌지만 같은 장면 자막이 이 범위를 말하고 있어 style이다. 그래도 화면 글자만 보면 무엇이 두 번째인지 알기 어렵다.

### v4 · 3회 · A/1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재에서 크루아상이 2시에 다 팔린 건 주말에 갔을 때인데, 화면 글자에서 '주말'(1번, 때)이 빠져 평일에도 2시면 품절인 것처럼 읽히므로 '주말 2시 크루아상 품절'처럼 '주말'을 넣어야 하며, 이렇게 써도 16자 안이라 다른 말을 줄일 필요는 없다.

### v4 · 3회 · A/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.6.say: 소재는 '최근 한 달 동안 안 부른 스킬이 몇 개냐'고 묻기만 하고 끄라고 권하지는 않으며, 자주 안 쓰지만 필요한 스킬은 user-invocable-only가 맞다고 했으니 '안 부른 스킬부터 off'는 '안 쓰는 스킬부터 다시 보세요'처럼 덜 단정적으로 쓰는 편이 소재와 더 잘 맞습니다.
- (경고) review_style sentences.6.on_screen: 말에 있는 '최근 한 달'이 화면 글자에서 빠져 기준이 흐려지므로, 가능하면 '한 달 안 부른 스킬 off'처럼 기간을 남기는 편이 좋습니다.
- (경고) review_style sentences.5.say: 소재의 '필요할 때는 확실히 써야 하는'을 '꼭 필요한'으로 바꾸니 뜻이 조금 넓어져, '필요할 때 확실히 써야 하는 스킬'처럼 소재 표현을 살리는 편이 더 정확합니다.

### v4 · 3회 · A/2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 'SK' 취업 보장이 없다는 회사 조건(3번: 곳·회사)을 빼서 '취업 보장 없음'이 어느 회사에도 취업 보장이 없다는 뜻으로 넓어졌으니, '학위·SK 취업 보장 없음'(13자)처럼 SK를 되살려야 합니다. 글자 수가 모자라면 조건 말고 다른 말을 줄이세요.

### v4 · 3회 · A/2:budget-devlog (AI 생성) — 잡음 sentences.2.on_screen, cover

- **재작성** review_fact cover: 소재는 '같은 가게'를 두 번째 찍을 때부터 안 고쳐도 된다고 했는데, 표지 '가게 이름 한 번만 고치면 끝'에는 해당 범위(5번)가 빠져서 모든 가게에 해당하는 말처럼 읽혀요. '같은 가게면' 같은 범위를 넣고, 글자 수가 모자라면 '끝'처럼 조건이 아닌 말을 줄여 주세요.
- **재작성** review_fact sentences.2.on_screen: 소재에서 가게 이름을 자주 틀린 건 '처음 버전'이고 지금은 고쳤는데, 화면 글자 '가게 이름이 자꾸 틀림'에는 그 시점(2번)이 빠져서 지금도 그런 것처럼 읽혀요. '처음엔'을 넣고, 글자 수가 모자라면 다른 말을 줄여 주세요.
- **재작성** review_fact sentences.3.on_screen: 고치는 데 더 오래 걸린다는 건 처음 버전을 쓴 친구들의 말인데, 화면 글자 '고치는 게 더 오래 걸려'에는 그 시점(2번)이 빠져서 지금도 그런 것처럼 읽혀요. '처음엔'처럼 시점을 넣고, 글자 수가 모자라면 다른 말을 줄여 주세요.
- (경고) review_style sentences.0.on_screen: 화면 글자 '두 번째부턴 안 고쳐요'에 '같은 가게'라는 범위(5번)가 빠졌어요. 같은 장면 자막에 그 범위가 있어서 경고만 해요. 그래도 화면 글자에 넣어 주면 더 정확해요.
- (경고) review_style sentences.1.on_screen: '찍으면 알아서 나뉘는 영수증'은 나뉘는 게 영수증처럼 읽혀서 어색해요. 나뉘는 건 항목이에요.

### v4 · 3회 · A/2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재에서는 주말에 갔을 때 오후 2시에 품절됐는데, 화면 글자 「크루아상 2시 품절」은 때 조건(1번, 주말)을 빼서 평일에도 2시면 품절되는 것처럼 읽힙니다. 「주말 크루아상 2시 품절」처럼 고치고, 글자 수가 모자라면 조건 말고 다른 말을 줄이세요.

### v4 · 3회 · B/1:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- **재작성** review_fact cover: 소재에서 비용이 0이 되는 건 off로 목록에서 뺀 그 스킬뿐인데(5번 해당 범위), 표지 「스킬 목록 비용 0」은 스킬 목록 전체 비용이 0이 되는 것처럼 범위를 넓혔으니 「끈 스킬은 비용 0」처럼 범위를 살리고, 글자 수가 모자라면 「만드는」 같은 다른 말을 줄이세요.
- (경고) review_style sentences.7.say: 바로 앞 장면에서 자주 안 쓰지만 꼭 필요한 스킬은 user-invocable-only가 맞다고 했으니, 한 달간 안 부른 스킬을 모두 off로 바꾸라는 마무리는 앞 내용과 살짝 어긋납니다. 필요할 때 쓸 스킬은 빼고 바꾸라고 단서를 달면 좋겠습니다.

### v4 · 3회 · B/1:ig-sk-aigen (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.2.say: 「34세까지면 학력과 전공은 안 봐요」는 나이가 맞아야만 학력을 안 본다는 뜻처럼 읽혀 어색하니 「만 19세부터 34세까지, 학력과 전공은 안 봐요」처럼 나누면 더 자연스럽습니다.
- (경고) review_style sentences.8.say: 보는 사람에게 권하는 문장인데 「내가 AI로 풀고 싶은 문제」라고 해 말하는 사람이 누구인지 헷갈리니 「AI로 풀고 싶은 내 문제」나 「풀고 싶은 문제」로 바꾸면 더 매끄럽습니다.

### v4 · 3회 · B/1:budget-devlog (AI 생성) — 잡음 cover

- **재작성** review_fact cover: 표지는 따로 읽히는데 '같은 가게를'이라는 해당 범위(5번 조건)가 빠져서, 한 번만 고치면 모든 가게 이름이 끝나는 것처럼 읽힙니다. '같은 가게면 한 번만 고치면 끝'처럼 범위를 넣고, 글자 수가 모자라면 쉼표나 '끝' 같은 다른 말을 줄이세요.
- (경고) review_style sentences.6.say: 결과를 말한 다음에 '3주·주말 세 번' 이야기로 되돌아가서 흐름이 조금 끊깁니다. 기능 소개(sentences.1) 바로 뒤로 옮기면 더 자연스럽습니다.

### v4 · 3회 · B/1:dessert-visit (AI 생성) — 잡음 없음

- (경고) review_style sentences.6.say: '자리는 12석뿐'과 '창가 4석이 사진 찍기 좋다'라는 두 정보가 한 문장에 들어가 있어서, 한 문장에 한 가지만 담는 규칙에 맞추려면 두 장면으로 나누는 편이 낫습니다.
- (경고) review_style sentences.6.on_screen: '명당'은 소재에 없는 평가어라서, 소재 표현인 '창가 4석 사진 맛집'이나 '창가 4석 제일 밝음'처럼 쓰면 더 정확합니다.

### v4 · 3회 · B/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.7.say: 소재는 '최근 한 달 동안 안 부른 스킬이 몇 개인지' 묻기만 하고 off로 바꾸라고 권하지는 않습니다. 자주 안 쓰지만 꼭 필요한 스킬은 소재대로 user-invocable-only가 맞으므로, 끝 문장을 소재의 질문으로 바꾸거나 '안 쓰는 스킬이 몇 개인지 세어 보세요'처럼 쓰는 편이 안전합니다.
- (경고) review_style sentences.6.say: 소재의 '필요할 때는 확실히 써야 하는'이 '꼭 써야 하는'으로 바뀌어, '자주 안 쓰지만 꼭 써야 한다'는 앞뒤가 어색한 말이 됐습니다. '필요할 때는 확실히 써야 하는'을 살리면 자연스럽습니다.
- (경고) review_style cover: '안 쓰는 스킬'이라는 대상은 소재에 없는 말이고, '비용 0'만으로는 컨텍스트 비용인지 알기 어렵습니다. '스킬 off 하나면\n컨텍스트 비용 0'처럼 소재에 있는 말로 쓰는 편이 정확합니다.

### v4 · 3회 · B/2:ig-sk-aigen (실제 · 공개) — 잡음 없음

- 지적 없음

### v4 · 3회 · B/2:budget-devlog (AI 생성) — 잡음 sentences.3.on_screen, cover

- **재작성** review_fact cover: 소재는 「같은 가게」를 두 번째 찍을 때부터 안 고쳐도 된다고 했는데, 표지는 소재에 없는 「자주 가는 가게」로 범위를 바꿨습니다(5번 조건). 「같은 가게면」처럼 소재의 범위로 되돌리고, 글자 수가 모자라면 「고치면 끝」 같은 다른 말을 줄이세요.
- **재작성** review_fact sentences.3.on_screen: 소재에서 가게 이름을 자주 틀린 건 「처음 버전」이고 이후에 고쳤는데, 화면 글자에 「처음엔」이 빠져 지금도 그렇다는 말이 됩니다(2번 조건). 「처음엔 이름 자꾸 틀림」처럼 「처음엔」을 넣고, 글자 수가 모자라면 「가게」 같은 다른 말을 줄이세요.
- **재작성** review_fact sentences.4.on_screen: 고치는 게 더 오래 걸린다는 건 처음 버전을 써 본 친구들의 말인데, 화면 글자만 보면 지금도 그렇다는 말이 됩니다(2번 조건). 「처음엔 고치는 게 더 오래」처럼 「처음엔」을 넣고, 글자 수가 모자라면 「걸림」 같은 다른 말을 줄이세요.
- (경고) review_style sentences.6.say: 첫 문장 훅을 거의 그대로 다시 말하고 있어서, 마지막 질문 앞 장면이 새 내용 없이 되풀이처럼 들립니다.

### v4 · 3회 · B/2:dessert-visit (AI 생성) — 잡음 없음

- (경고) review_style sentences.6.say: '자리는 12석뿐'과 '사진은 창가 4석'이라는 두 가지 정보가 한 문장에 들어 있어서 '한 문장에 한 가지만' 규칙에 어긋날 수 있으니, 나누거나 한쪽에 맞추면 더 좋습니다.
