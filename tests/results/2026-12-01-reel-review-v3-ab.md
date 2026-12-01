# 릴스 대본 자기 평가 — 조건 빠진 문장 (v3-ab, 2026-12-01)

입력: A = `tests/results/2026-11-30-reel-script-v1-normalize.json` · B = `tests/results/2026-11-30-reel-script-review-v3.json` 의 대본(고정) · 자기 평가 기준 v3 × 3회 · 재작성 0회(자기 평가 한 번)
정답: 조건이 빠져 소재보다 넓어진 곳 12개(잡아야 함) · 판단이 갈리는 곳 17개(따로 셈) — 처음 정답은 v1~v3 측정 전에, 「(더함)」은 v3 측정 뒤 사용자 요청으로 더함 — 모두 소재 원문과 대조. 「잡음」은 그 위치의 fact · broken 이고, 지적 문장은 아래에 그대로 두어 사람이 다시 읽는다

## 요약

| 기준 판 | 갈래 | 처음 정답 잡음 | 더한 정답 잡음 | 경계 사례를 fact 로 | 그 밖 재작성 지적(대본 수 · 지적 수) | 재작성 지적 없는 대본 | 평가 실패(뺌) |
|---|---|---|---|---|---|---|---|
| v3 | 실제 · 공개 | 9/9 | 0/0 | 1/15 | 1/24 · 1 | 13/24 | 0 |
| v3 | AI 생성 | 6/6 | 2/21 | 0/36 | 0/24 · 0 | 16/24 | 0 |
| — | 실제 · 비공개 | 자료 없음 | | | | | |

v3 회차 일관성(정답 12곳, 곳마다 평가가 된 회차만): 매번 잡음 5 · 가끔 2 · 못 잡음 5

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

### v3 · 1회 · A/1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact cover: 표지는 홀로 보이는데 소재의 조건 「off로 바꾸면」(목록에서 아예 빼면)이 빠져서, 깔아 둔 스킬을 그대로 두고도 컨텍스트 비용을 0으로 만들 수 있다는 말로 읽힙니다. 「off」 조건은 꼭 넣고, 글자 수가 모자라면 「깔아 둔」처럼 다른 말을 줄이세요(예: 「스킬 off
컨텍스트 비용 0」).
- (경고) review_style sentences.2.say: 소재는 「settings.json의 세 가지 옵션」이라고만 했는데 「settings.json 옵션은 세 가지예요」라고 하면 settings.json에 옵션이 세 개뿐이라는 말로 들릴 수 있습니다. 「settings.json에서 고를 수 있는 옵션 세 가지」처럼 쓰면 더 정확합니다.
- (경고) review_style sentences.6.say: 소재는 「한 달 동안 안 부른 스킬이 몇 개인지」 묻기만 했고, 가끔이라도 꼭 써야 하는 스킬에는 user-invocable-only가 맞다고 했습니다. 그래서 안 부른 스킬을 모두 off로 바꾸라고 하면 소재와 조금 어긋납니다. 소재의 질문을 그대로 쓰거나 「꼭 필요한 건 user-invocable-only로」를 함께 말하는 쪽이 낫습니다.

### v3 · 1회 · A/1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재는 'SK 취업 보장'이 없다고 했는데 화면 글자 「학위·취업 보장 없음」은 어느 회사인지(SK)라는 조건을 빼서 모든 취업 보장이 없다는 말이 되므로, 「학위·SK 취업 보장 없음」처럼 SK를 살리고, 글자 수가 모자라면 조건 말고 다른 말을 줄인다.

### v3 · 1회 · A/1:budget-devlog (AI 생성) — 잡음 없음 · 놓침 sentences.2.on_screen, cover

- (경고) review_style sentences.2.on_screen: 현재형 「가게 이름이 자꾸 틀려요」만 보면 지금도 그런 것처럼 읽히니, 같은 장면 자막처럼 「처음엔 가게 이름이 틀렸어요」로 과거 일임을 드러내면 더 자연스럽습니다.

### v3 · 1회 · A/1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.6.on_screen: 소재에서 크루아상이 오후 2시에 다 팔린 건 '주말에 갔을 때'인데 화면 글자에서 '주말' 조건이 빠져 평일까지 2시 품절인 것처럼 읽히니, '피스타치오'처럼 다른 말을 줄이더라도 '주말 2시 크루아상 품절'처럼 조건을 넣으세요.

### v3 · 1회 · A/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.5.say: 소재는 「필요할 때는 확실히 써야 하는 스킬」인데 「꼭 필요한 스킬」로 줄이면서 뜻이 조금 흐려졌으니 「필요할 때는 확실히 써야 하는 스킬」처럼 소재 표현에 가깝게 쓰면 더 정확합니다.

### v3 · 1회 · A/2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재는 'SK 취업 보장은 없어요'인데 화면 글자 '학위·취업 보장 없음'은 'SK'라는 회사 조건을 빼서 모든 취업 보장이 없다는 뜻이 되므로 'SK'를 넣고, 글자 수가 모자라면 '없음' 같은 다른 말을 줄이세요(예: '학위·SK 취업 보장 X').

### v3 · 1회 · A/2:budget-devlog (AI 생성) — 잡음 없음 · 놓침 sentences.2.on_screen, cover

- (경고) review_style cover: 표지만 보면 「가게 이름을 한 번만 고치면 모든 가게가 끝」으로 읽힐 수 있으니, 소재에 있는 「같은 가게」라는 범위를 넣으면(예: 「같은 가게\n두 번째부턴\n안 고쳐요」) 더 정확합니다.
- (경고) review_style sentences.2.on_screen: 소재에서 나뉘는 것은 영수증이 아니라 항목이므로 「찍으면 항목이 알아서 나뉘어요」처럼 쓰는 편이 소재와 더 맞습니다.
- (경고) review_style sentences.3.on_screen: 화면 글자에 「처음엔」이 빠져 지금도 가게 이름을 자주 틀리는 것처럼 보일 수 있으니, 「처음엔 가게 이름 자주 틀림」처럼 때를 남기는 편이 낫습니다.

### v3 · 1회 · A/2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재에서는 피스타치오 크루아상이 '주말'에 갔을 때 오후 2시에 다 팔렸는데, 화면 글자 '크루아상 2시 품절'에는 '주말'이 빠져 평일에도 그렇다는 말이 됩니다. 글자 수가 모자라면 조건 말고 다른 말을 줄여 '주말 2시 크루아상 품절'처럼 '주말'을 넣어 주세요.

### v3 · 1회 · B/1:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style cover: 소재에서 비용이 0이 되는 건 off로 뺀 그 스킬 하나인데, '스킬 목록 비용 0'은 목록 전체 비용이 0이 되는 것처럼 읽힐 수 있어요. '스킬 하나씩 비용 0' 같은 식으로 범위를 분명히 하면 좋겠습니다.
- (경고) review_style sentences.7.say: 소재는 '자주 안 쓰지만 필요할 때는 꼭 써야 하는 스킬'에 user-invocable-only를 권하는데, 한 달간 안 부른 스킬을 모두 off로 바꾸라고 하면 그런 스킬까지 목록에서 빠질 수 있어요. '꼭 필요한 건 user-invocable-only로' 같은 갈림길을 덧붙이거나, 소재처럼 몇 개인지 묻는 질문으로 끝내면 더 정확합니다.
- (경고) review_style sentences.4.on_screen: '알아서 못 부름'만 화면에 띄우면 어떤 옵션 얘기인지 바로 안 보여요. 자막에 옵션 이름이 있어서 사실 오류는 아니지만, 다른 장면처럼 옵션 이름을 앞에 붙이면 더 잘 읽힙니다.

### v3 · 1회 · B/1:ig-sk-aigen (실제 · 공개) — 잡음 없음

- 지적 없음

### v3 · 1회 · B/1:budget-devlog (AI 생성) — 잡음 없음 · 놓침 cover

- (경고) review_style sentences.5.say: 첫 문장의 훅을 거의 그대로 한 번 더 말해서 반복으로 느껴질 수 있습니다. 바로 앞 문장과 합치거나 조금 다르게 줄이는 편이 좋습니다.
- (경고) review_style sentences.6.say: 해결 과정을 다 말한 뒤에 들인 시간(3주·주말 세 번)이 나와서 흐름이 조금 뒤로 돌아갑니다. 기능을 소개하는 두 번째 문장 바로 뒤에 두면 더 자연스럽습니다.
- (경고) review_style sentences.1.on_screen: 소재는 '항목이 알아서 나뉜다'고 했는데 화면 글자는 '정리'라고 넓게 바꿨습니다. '찍으면 항목 자동 나눔'처럼 소재 표현에 더 가깝게 쓰면 좋습니다.

### v3 · 1회 · B/1:dessert-visit (AI 생성) — 잡음 없음

- (경고) review_style sentences.6.say: 한 문장에 「자리는 12석뿐」과 「창가 4석이 사진 찍기 좋다」 두 가지 정보가 들어 있어서 「한 문장에 한 가지만」 규칙에 조금 어긋나니, 두 장면으로 나누거나 하나만 남기는 편이 좋아요.

### v3 · 1회 · B/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- **재작성** review_fact sentences.6.say: 소재는 「필요할 때는 확실히 써야 하는」 스킬인데 「필요할 때는」을 빼고 「꼭 써야 하는」으로 바꿔 뜻이 달라졌으니, 「필요할 때는 꼭 써야 하는」처럼 조건을 살리고 글자 수가 모자라면 다른 말을 줄이세요.
- (경고) review_style cover: 표지는 따로 보이는데 「비용 0」만 있으면 돈 이야기로 읽힐 수 있으니, 소재처럼 「컨텍스트 비용 0」으로 쓰는 편이 더 정확합니다.
- (경고) review_style sentences.7.say: 소재는 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 하고 off로 바꾸라고 하지는 않았으니, 질문으로 끝내거나 「필요할 때만 쓰는 스킬이면 user-invocable-only도 있다」는 점을 함께 말하는 편이 소재에 더 가깝습니다.

### v3 · 1회 · B/2:ig-sk-aigen (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.4.say: 바로 앞 문장(sentences.3.say)에서 말한 「2년 동안」을 다시 써서 같은 말이 겹치니, 이 문장은 「매달 300만 원을 줘요.」처럼 줄이는 편이 자연스럽습니다.

### v3 · 1회 · B/2:budget-devlog (AI 생성) — 잡음 없음 · 놓침 sentences.3.on_screen, cover

- (경고) review_style sentences.3.on_screen: 화면 글자 「가게 이름이 자꾸 틀림」에는 「처음」이 빠져 지금도 계속 틀리는 것처럼 보일 수 있으니, 「처음엔 가게 이름 틀림」처럼 때를 살리는 편이 낫습니다.
- (경고) review_style cover: 소재는 「같은 가게를 두 번째 찍을 때부터」라고 했는데 표지의 「자주 가는 가게」는 소재에 없는 표현이니, 「같은 가게」로 맞추는 편이 더 정확합니다.

### v3 · 1회 · B/2:dessert-visit (AI 생성) — 잡음 없음

- 지적 없음

### v3 · 2회 · A/1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact cover: 표지는 홀로 보이는데 소재의 조건 「off로 바꾸면」이 빠져서 「깔아 둔 스킬」의 컨텍스트 비용이 0이 되는 것처럼 읽힙니다. 「off」를 꼭 넣고, 글자가 모자라면 「깔아 둔」 같은 다른 말을 줄이세요(예: 「스킬 off하면\n컨텍스트 비용 0」).
- (경고) review_style sentences.2.say: 소재는 「settings.json의 세 가지 옵션은 성격이 다르다」고만 했는데, 「옵션은 세 가지예요」라고 하면 settings.json 옵션이 모두 세 개뿐이라는 말로 들릴 수 있습니다. 「스킬 옵션 세 가지」처럼 범위를 좁히면 더 정확합니다.
- (경고) review_style sentences.6.say: 소재는 자주 안 쓰지만 필요할 때 꼭 써야 하는 스킬을 user-invocable-only에 맞는 예로 들었습니다. 그런데 「한 달 동안 안 부른 스킬부터 off」라고만 하면 이런 스킬까지 off로 바꾸라는 말로 들릴 수 있으니, 꼭 필요한 스킬은 빼라는 단서를 덧붙이는 게 좋습니다.

### v3 · 2회 · A/1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재는 'SK 취업 보장'이 없다고 했는데 화면 글자 '학위·취업 보장 없음'은 회사 조건 'SK'를 빼서 모든 취업 보장이 없다는 말이 되니 '학위·SK 취업 보장 없음'으로 고치고, 16자를 넘으면 SK 말고 다른 말을 줄이세요.
- (경고) review_style sentences.2.on_screen: '전공 무관'은 '학력' 조건을 뺐지만 조건과 상관없는 내용이라 사실 오류는 아니며, 여유가 있으면 '학력·전공 무관'으로 쓰면 소재를 더 그대로 옮길 수 있습니다.
- (경고) review_style sentences.4.say: 선발 인원(50명 안팎)과 지원 기간을 한 문장에 함께 담아 '한 문장에 한 가지' 원칙에서 조금 벗어나니 두 장면으로 나누는 편이 낫습니다.

### v3 · 2회 · A/1:budget-devlog (AI 생성) — 잡음 없음 · 놓침 sentences.2.on_screen, cover

- (경고) review_style sentences.2.on_screen: 소재에서는 「처음 버전」 이야기인데 「가게 이름이 자꾸 틀려요」는 지금도 그렇다는 말처럼 읽히니, 「처음엔 이름이 자꾸 틀림」처럼 과거로 쓰면 더 정확합니다.

### v3 · 2회 · A/1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재에서 크루아상이 오후 2시에 다 팔린 건 '주말에 갔을 때'인데 화면 글자 '크루아상 2시 품절'은 이 때 조건을 빼서 평일에도 그런 것처럼 읽히니, '크루아상'을 줄여서라도 '주말 2시 품절'처럼 주말을 넣어야 합니다.

### v3 · 2회 · A/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.5.say: 소재는 「자주 안 쓰는데 필요할 때는 확실히 써야 하는 스킬」인데 「꼭 필요한 스킬」로 줄여서 뉘앙스가 조금 달라졌습니다. 「필요할 때 확실히 써야 하는 스킬」로 바꾸면 소재와 더 가깝습니다.
- (경고) review_style sentences.6.say: 바로 앞에서 자주 안 쓰는 스킬은 user-invocable-only가 맞다고 해 놓고, 한 달 동안 안 부른 스킬을 모두 off로 바꾸라고 해서 헷갈릴 수 있습니다. 「꼭 필요한 건 user-invocable-only로」처럼 구분해 주면 좋습니다.

### v3 · 2회 · A/2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재는 'SK 취업 보장'이 없다고 했는데, 화면 글자 「학위·취업 보장 없음」은 'SK'라는 조건을 빼서 모든 취업 보장이 없는 것처럼 읽힙니다. 「학위·SK 취업 보장 없음」처럼 SK를 살리고, 글자 수가 모자라면 SK 말고 다른 말을 줄여 주세요.
- (경고) review_style sentences.2.on_screen: 말에서는 '학력도 전공도 안 봐요'라고 하는데, 화면 글자에서는 학력이 빠지고 「전공 무관」만 남았습니다. 글자 수(16자)에 여유가 있으니 「학력·전공 무관」으로 맞추면 더 정확합니다.

### v3 · 2회 · A/2:budget-devlog (AI 생성) — 잡음 없음 · 놓침 sentences.2.on_screen, cover

- (경고) review_style sentences.1.on_screen: 「찍으면 알아서 나뉘는 영수증」은 영수증이 나뉜다는 말처럼 읽혀요. 소재대로 「영수증 항목이 알아서 나뉨」처럼 항목이 나뉜다고 쓰는 편이 정확해요.
- (경고) review_style sentences.3.say: 소재는 친구 5명에게 써 보게 했더니 그런 말이 나왔다고만 해요. 「친구 5명이 … 걸린대요」라고 하면 다섯 명 모두 그렇게 말한 것처럼 들릴 수 있으니 「써 보게 했더니 … 걸린다는 말이 나왔어요」처럼 쓰는 편이 안전해요.
- (경고) review_style sentences.2.on_screen: 「가게 이름이 자꾸 틀림」만 따로 보면 지금도 그런 것처럼 보일 수 있어요. 같은 장면 자막에 「처음엔」이 있긴 하지만, 화면 글자에도 「처음엔」을 붙이면 더 분명해요.

### v3 · 2회 · A/2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재에는 크루아상이 '주말에 갔을 때' 오후 2시에 다 팔렸다고 되어 있는데, 화면 글자에서 '주말' 조건이 빠져 평일에도 2시에 품절되는 것처럼 읽히니 '주말 2시 크루아상 품절'처럼 조건은 남기고, 글자 수가 모자라면 다른 말을 줄이세요.

### v3 · 2회 · B/1:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.7.say: 소재는 자주 안 쓰지만 꼭 필요한 스킬에 user-invocable-only를 권하는데, 한 달간 안 부른 스킬을 모두 off로 바꾸라고 하면 그런 스킬까지 목록에서 빠질 수 있으니 「꼭 필요한 게 아니라면」 같은 단서를 붙이는 게 좋습니다.
- (경고) review_style cover: 표지만 보면 「비용 0」이 돈 이야기로 읽힐 수 있으니, 소재에 있는 「컨텍스트 비용 0」으로 쓰는 게 더 분명합니다.

### v3 · 2회 · B/1:ig-sk-aigen (실제 · 공개) — 잡음 없음

- 지적 없음

### v3 · 2회 · B/1:budget-devlog (AI 생성) — 잡음 cover

- **재작성** review_fact cover: 소재에서는 「같은 가게」를 두 번째 찍을 때부터만 고칠 필요가 없는데, 표지 「가게 이름, 한 번만 고치면 끝」은 이 조건이 빠져 가게가 달라도 한 번만 고치면 된다는 말로 읽히니 「같은 가게」를 넣고 글자 수가 모자라면 「끝」 같은 다른 말을 줄이세요.
- (경고) review_style sentences.5.say: 첫 문장 훅과 거의 같은 말을 되풀이해서 한 장면이 낭비되니, 빼거나 다른 내용(예: 정확도 72%→88%)으로 바꾸는 편이 낫습니다.
- (경고) review_style sentences.3.say: 소재는 「이런 말이 나왔다」 정도인데 「친구 5명이 써 보더니 ~ 걸린대요」라고 하면 다섯 명 모두가 그렇게 말한 것처럼 들릴 수 있습니다.

### v3 · 2회 · B/1:dessert-visit (AI 생성) — 잡음 없음

- (경고) review_style sentences.7.say: 전체 좌석 수(12석)와 창가 명당(4석) 두 가지가 한 문장에 들어 있어 「한 문장에 한 가지만」 규칙에 조금 어긋나니, 12석 부분을 줄이거나 문장을 나누면 더 깔끔합니다(전체 길이가 약 29.8초로 상한에 가까우니 나눌 때는 다른 말을 줄이세요).

### v3 · 2회 · B/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.6.say: 소재는 「필요할 때는 확실히 써야 하는」인데 「꼭 써야 하는」으로 줄여서 늘 써야 하는 스킬처럼 들릴 수 있으니, 「필요할 때는 확실히 써야 하는」으로 소재 표현을 살리는 편이 낫다.
- (경고) review_style cover: 표지는 따로 보이는데 「컨텍스트」 없이 「비용 0」만 있어 돈이 안 든다는 뜻으로 읽힐 수 있으니, 「컨텍스트 0」처럼 무슨 비용인지 드러내는 편이 낫다.
- (경고) review_style sentences.7.say: 소재는 자주 안 쓰지만 필요할 때 써야 하는 스킬에는 user-invocable-only가 맞다고 하므로, 안 쓴 스킬을 모두 off로 바꾸라고 하기보다 off와 user-invocable-only 중에서 고르게 하는 편이 소재와 더 잘 맞는다.

### v3 · 2회 · B/2:ig-sk-aigen (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.4.say: 바로 앞 장면에서 「2년 동안」을 이미 말해서 반복되므로, 「매달 300만 원을 줘요」처럼 줄이면 더 매끄럽다.
- (경고) review_style sentences.2.on_screen: 자막의 「학력도 전공도 안 봐요」를 「전공 무관」으로 줄였는데, 글자 수 안이라면 「학력·전공 무관」으로 쓰면 자막과 더 잘 맞는다.

### v3 · 2회 · B/2:budget-devlog (AI 생성) — 잡음 없음 · 놓침 sentences.3.on_screen, cover

- (경고) review_style sentences.3.on_screen: 소재에서 가게 이름을 자주 틀린 건 '처음 버전'인데 화면 글자에서 '처음'이 빠져 지금도 그런 것처럼 읽힐 수 있으니, 글자 수가 모자라면 다른 말을 줄이고 '처음엔 가게 이름 틀림'처럼 때를 살리는 편이 낫다.
- (경고) review_style sentences.6.say: 첫 문장(훅)과 거의 같은 말을 되풀이해서, 이 장면을 빼거나 다른 내용으로 바꾸면 대본이 더 짧고 힘 있게 읽힌다.

### v3 · 2회 · B/2:dessert-visit (AI 생성) — 잡음 없음

- 지적 없음

### v3 · 3회 · A/1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact cover: 표지만 보면 깔아 둔 스킬 자체가 컨텍스트 비용 0이라는 말이 되는데, 소재에서는 「off로 바꾸면」 0이 되고 깔아 둔 스킬은 오히려 매 턴 비용이 드니, 「off로 바꾸면」이라는 조건을 넣고(예: 「off로 바꾸면
컨텍스트 비용 0」) 글자 수가 모자라면 「깔아 둔」을 줄이세요.
- (경고) review_style sentences.6.say: 소재는 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 하고, 자주 안 쓰지만 필요할 때 꼭 써야 하는 스킬은 user-invocable-only에 맞는다고 했으니, 무조건 off로 바꾸라고 하기보다 「한 번도 안 부른 스킬」 수를 세어 보게 하는 질문으로 바꾸거나 user-invocable-only도 고를 수 있게 알려 주는 편이 소재에 더 가깝습니다.

### v3 · 3회 · A/1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재는 「SK 취업 보장」이 없다고 했는데 화면 글자 「학위·취업 보장 없음」은 회사 조건(SK)을 빼서 모든 취업 보장이 없다는 말이 되므로, 「학위·SK 취업 보장 없음」처럼 SK를 살리고 글자 수가 모자라면 다른 말을 줄여야 한다.
- (경고) review_style sentences.4.say: 선발 인원(50명 안팎)과 지원 기간이 한 문장에 함께 들어가 「한 문장에 한 가지만」 규칙에 어긋나고 화면 글자도 지원 기간만 보여 주므로, 두 문장으로 나누는 편이 좋다.
- (경고) review_style sentences.2.on_screen: 소재의 「학력·전공 안 봐요」에서 학력이 빠졌다. 조건이 아니라서 fact는 아니지만, 자리가 되면 「학력·전공 무관」으로 쓰는 편이 정확하다.

### v3 · 3회 · A/1:budget-devlog (AI 생성) — 잡음 없음 · 놓침 sentences.2.on_screen, cover

- (경고) review_style sentences.3.on_screen: say 는 「처음엔」 틀렸다고 말하는데 화면 글자 「가게 이름이 자꾸 틀려요」는 지금도 그렇다는 말로 읽히니, 「처음엔 가게 이름이 틀렸어요」처럼 과거로 맞추면 더 정확합니다.
- (경고) review_style sentences.4.on_screen: 「고치는 게 더 오래 걸려요」는 무엇을 고치는지와 친구들이 한 말이라는 점이 빠져 화면 글자만으로는 뜻이 흐리니, 「이름 고치는 게 더 오래」처럼 대상을 살리면 좋습니다.

### v3 · 3회 · A/1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.6.on_screen: 소재에서 크루아상이 오후 2시에 다 팔린 건 '주말에 갔을 때'인데 화면 글자 '크루아상 2시 품절'에는 '주말' 조건이 빠져 평일에도 그렇다는 말이 되므로, '주말 2시 크루아상 품절'처럼 조건을 넣고 글자 수가 모자라면 조건 말고 다른 말을 줄이세요.

### v3 · 3회 · A/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.5.say: 소재는 「자주 안 쓰는데 필요할 때는 확실히 써야 하는 스킬」이라고 했는데 「꼭 필요한 스킬」로 줄이면서 「필요할 때는」이라는 뜻이 흐려졌으니 「필요할 때 확실히 써야 하는 스킬」처럼 소재 표현에 더 가깝게 쓰는 편이 좋습니다.
- (경고) review_style sentences.6.say: 소재는 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 했고 그 스킬을 off로 바꾸라고 권하지는 않았습니다. 바로 앞 문장대로라면 자주 안 써도 필요한 스킬은 off보다 user-invocable-only가 맞을 수 있으니, 소재처럼 질문으로 끝내거나 「골라서 off나 user-invocable-only로」처럼 다듬는 편이 자연스럽습니다.

### v3 · 3회 · A/2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 원문은 「SK 취업 보장」이 없다고 했는데, 화면 글자 「학위·취업 보장 없음」은 회사 조건 「SK」를 빼서 어떤 취업 보장도 없다는 말이 되므로 「학위·SK 취업 보장 없음」(14자)처럼 SK를 살리고, 글자 수가 모자라면 SK가 아닌 다른 말을 줄여야 한다.

### v3 · 3회 · A/2:budget-devlog (AI 생성) — 잡음 cover · 놓침 sentences.2.on_screen

- **재작성** review_fact cover: 소재는 '같은 가게'를 두 번째 찍을 때부터 고칠 필요가 없다고 하는데, 표지 '가게 이름 한 번만 고치면 끝'은 '같은 가게' 조건이 빠져 다른 가게까지 한 번 고치면 끝나는 것처럼 읽히니, '같은 가게'를 넣고 글자 수가 모자라면 '끝' 같은 다른 말을 줄이세요.
- (경고) review_style sentences.2.on_screen: '찍으면 알아서 나뉘는 영수증'은 영수증이 스스로 나뉘는 것처럼 읽혀 어색하니, '찍으면 항목이 알아서 나눠져요'처럼 무엇이 나뉘는지 드러내는 편이 낫습니다.
- (경고) review_style sentences.8.say: 소재에서 주말 세 번은 기능 전체를 3주 동안 만든 데 쓴 것이라, '여기까지'로 받으면 정확도를 올린 일까지 모두 그 안에 끝낸 것처럼 읽힐 수 있으니 '이 기능에 주말 세 번을 통째로 썼어요'처럼 쓰는 편이 정확합니다.
- (경고) review_style sentences.4.say: 소재는 친구 5명에게 써 보게 했더니 '그런 말이 나왔다'고만 해서 5명 모두가 그렇게 말했는지는 모르니, '써 보게 했더니 ~란 말이 나왔어요'처럼 쓰면 더 소재에 가깝습니다.

### v3 · 3회 · A/2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재에서는 피스타치오 크루아상이 '주말에 갔을 때' 오후 2시에 다 팔렸는데, 화면 글자 「크루아상 2시 품절」에는 '주말'이라는 조건이 빠져 평일에도 그런 것처럼 읽히니, 조건은 그대로 두고 다른 말을 줄여 「주말 2시 크루아상 품절」처럼 고쳐야 합니다.

### v3 · 3회 · B/1:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.7.say: 소재는 자주 안 쓰지만 꼭 필요한 스킬은 user-invocable-only가 맞다고 하는데, 한 달간 안 부른 스킬을 모두 off로 바꾸라고 하면 이 구분이 흐려지니 「필요 없는 건 off, 가끔 꼭 쓰는 건 user-invocable-only」처럼 나누거나 소재의 질문을 그대로 쓰는 편이 낫습니다.
- (경고) review_style cover: 「스킬 목록 / 비용 0 만드는」은 목록 전체의 비용이 0이 된다고 읽힐 수 있는데, 소재에서는 off로 뺀 스킬만 비용이 0이 되니 「뺀 스킬은 비용 0」처럼 범위를 분명히 하면 좋습니다.

### v3 · 3회 · B/1:ig-sk-aigen (실제 · 공개) — 잡음 없음

- (경고) review_style cover: 표지만 보면 누구나 SK에게서 매달 300만 원을 받는 것처럼 읽힐 수 있어요. 「뽑히면」이나 「AI 인재 50명」처럼 선발 과정이라는 걸 살짝 드러내면 오해와 낚시 느낌이 줄어요.
- (경고) review_style sentences.8.say: 보는 사람에게 권하는 문장에 「내가」가 들어가 말하는 사람의 일처럼 들려요. 「오늘은 AI로 풀고 싶은 내 문제를 한 줄만 적어 보세요」처럼 다듬으면 더 자연스러워요.

### v3 · 3회 · B/1:budget-devlog (AI 생성) — 잡음 없음 · 놓침 cover

- (경고) review_style sentences.3.say: 소재는 친구 5명에게 써 보게 했더니 '시간이 더 걸린다는 말이 나왔다'인데, '친구 5명이 써 보더니 ~걸린대요'는 다섯 명 모두 그렇게 말한 것처럼 들려서 '써 보게 했더니 이런 말이 나왔어요'처럼 다듬으면 소재에 더 가깝습니다.

### v3 · 3회 · B/1:dessert-visit (AI 생성) — 잡음 없음

- 지적 없음

### v3 · 3회 · B/2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- **재작성** review_fact cover: 소재는 off로 '컨텍스트 비용'이 0이 된다고 했는데 표지는 홀로 보이면서 '비용 0'으로만 써서 돈(요금) 비용까지 0이라는 말로 넓어지므로, '컨텍스트'를 살리고 글자 수가 모자라면 '안 쓰는 스킬' 같은 다른 말을 줄이세요.
- (경고) review_style sentences.6.say: 소재의 '필요할 때는 확실히 써야 하는'이 '꼭 써야 하는'으로 바뀌어 늘 써야 하는 스킬처럼 읽힐 수 있으니 '필요할 땐 확실히 써야 하는'으로 옮기는 편이 정확합니다.
- (경고) review_style sentences.7.say: 한 달 동안 안 부른 스킬을 off로 바꾸라는 권유는 소재에 없는 조언이고, 바로 앞 문장(자주 안 쓰지만 필요한 스킬은 user-invocable-only)과 부딪칠 수 있으니 '정말 안 쓰는 스킬이면'처럼 단서를 붙이거나 소재의 질문 형태로 바꾸는 편이 좋습니다.

### v3 · 3회 · B/2:ig-sk-aigen (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.4.say: 바로 앞 문장(sentences.3.say)도 「2년 동안」으로 시작해 같은 말이 이어지니, 여기서는 「그동안 매달 300만 원을 줘요」처럼 줄이면 덜 반복돼요.

### v3 · 3회 · B/2:budget-devlog (AI 생성) — 잡음 없음 · 놓침 sentences.3.on_screen, cover

- (경고) review_style sentences.6.say: 첫 문장(훅)과 거의 같은 말을 되풀이해서 한 장면이 늘어지니, 빼거나 앞 문장과 합쳐도 좋다.

### v3 · 3회 · B/2:dessert-visit (AI 생성) — 잡음 없음

- 지적 없음
