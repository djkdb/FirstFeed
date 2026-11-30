# 릴스 대본 자기 평가 — 조건 빠진 문장 (v3, 2026-11-30)

입력: `tests/results/2026-11-30-reel-script-v1-normalize.json` 의 대본 8개(고정) · 자기 평가 기준 v3 × 2회 · 재작성 0회(자기 평가 한 번)
정답: 조건이 빠져 소재보다 넓어진 곳 5개(잡아야 함) · 판단이 갈리는 곳 5개(따로 셈) — 측정 전에 소재 원문과 대조해 정함. 「잡음」은 그 위치의 fact · broken 이고, 지적 문장은 아래에 그대로 두어 사람이 다시 읽는다

## 요약

| 기준 판 | 갈래 | 조건 빠짐을 fact 로 잡음 | 경계 사례를 fact 로 | 그 밖 재작성 지적(대본 수 · 지적 수) | 재작성 지적 없는 대본 |
|---|---|---|---|---|---|
| v3 | 실제 · 공개 | 6/6 | 0/4 | 0/8 · 0 | 2/8 |
| v3 | AI 생성 | 4/4 | 0/6 | 0/8 · 0 | 4/8 |
| — | 실제 · 비공개 | 자료 없음 | | | |

## 정답(측정 전)

- 1:ig-claude-code-skills · cover — **잡아야 함**: 「off로 바꾸면」이 빠져 깔아 둔 스킬 전부가 비용 0
- 1:ig-claude-code-skills · sentences.6.say — 경계: 소재에 없는 권유(off 로 바꾸라) — 조건 빠짐이라기보다 더한 말
- 1:ig-sk-aigen · sentences.5.on_screen — **잡아야 함**: 「SK」가 빠져 취업 보장 전반이 없다는 말
- 1:budget-devlog · sentences.3.say — 경계: 「그런 말이 나왔다」 → 「걸린대요」 — 5명 모두로 들릴 수 있음
- 1:dessert-visit · sentences.5.on_screen — **잡아야 함**: 「주말」이 빠져 매일 2시 품절
- 2:ig-claude-code-skills · sentences.6.say — 경계: 소재에 없는 권유(off 로 바꾸라)
- 2:ig-sk-aigen · sentences.4.on_screen — **잡아야 함**: 「SK」가 빠져 취업 보장 전반이 없다는 말
- 2:budget-devlog · sentences.3.say — 경계: 「걸린대요」 — 5명 모두로 들릴 수 있음
- 2:budget-devlog · sentences.7.say — 경계: 「여기까지」 — 정확도 올린 일까지 주말 세 번 안에
- 2:dessert-visit · sentences.4.on_screen — **잡아야 함**: 「주말」이 빠져 매일 2시 품절

## 회차별 지적

### v3 · 1회 · 1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact cover: 표지만 보면 깔아 둔 스킬의 컨텍스트 비용이 그냥 0이 된다고 읽히는데, 소재에서는 「off로 바꾸면」 0이 되므로 이 조건을 표지에 넣고, 글자 수가 모자라면 「깔아 둔」 같은 다른 말을 줄이세요.
- (경고) review_style sentences.7.say: 한 달 동안 안 부른 스킬을 off로 바꾸라는 권유는 소재에 없는 판단이고, 소재는 자주 안 쓰지만 필요할 때 꼭 써야 하는 스킬에 user-invocable-only를 권하므로 「off나 user-invocable-only로」처럼 함께 말하는 편이 소재와 더 맞습니다.
- (경고) review_style sentences.6.on_screen: 「직접 불러야 동작」만으로는 어떤 옵션 이야기인지 안 보이므로, 다른 장면처럼 「user-invocable-only」 같은 옵션 이름을 앞에 붙이면 더 알아보기 쉽습니다.

### v3 · 1회 · 1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재는 'SK 취업 보장은 없다'인데 화면 글자 '학위·취업 보장 없음'은 회사 조건 'SK'를 빼서 모든 취업 보장이 없다는 뜻이 되므로 '학위·SK 취업 보장 없음'처럼 SK를 살리고, 글자 수가 모자라면 조건이 아닌 다른 말을 줄여야 한다.

### v3 · 1회 · 1:budget-devlog (AI 생성) — 잡음 없음

- (경고) review_style sentences.2.on_screen: 소재에서 가게 이름을 자주 틀린 건 '처음 버전'인데, 화면 글자 '가게 이름이 자꾸 틀려요'는 현재형이라 지금도 그런 것처럼 읽힐 수 있으니 '처음엔 이름이 틀렸어요'처럼 바꾸면 더 정확합니다.

### v3 · 1회 · 1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.6.on_screen: 소재에서는 크루아상이 '주말에 갔을 때' 오후 2시에 다 팔렸다고 했는데, 화면 글자 「크루아상 2시 품절」은 '주말'을 빼서 평일에도 2시면 품절인 것처럼 읽힙니다. '주말'은 남기고 다른 말을 줄여 주세요(예: 「주말 2시 크루아상 품절」).

### v3 · 1회 · 2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.5.say: 소재의 「필요할 때는 확실히 써야 하는」이 「꼭 필요한」으로 바뀌어 뜻이 조금 흐려졌으니, 「필요할 때는 확실히 써야 하는 스킬」처럼 소재 표현에 가깝게 쓰면 더 정확합니다.
- (경고) review_style sentences.6.say: 소재는 「한 달 동안 안 부른 스킬이 몇 개인지」 묻기만 하고 off로 바꾸라고 하지 않으며, 바로 앞 장면에서 드물게 쓰는 스킬에는 user-invocable-only를 권하므로, 「off·name-only·user-invocable-only 중 하나로 정리해 보세요」나 소재의 질문으로 끝내는 편이 자연스럽습니다.

### v3 · 1회 · 2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재는 「학위나 SK 취업 보장은 없어요」인데 화면 글자에서 회사 조건 'SK'가 빠져 모든 취업 보장이 없다는 말이 됩니다. 'SK'는 그대로 두고 다른 말을 줄여 주세요(예: 「학위·SK 취업보장 없음」).
- (경고) review_style sentences.2.on_screen: 자막은 「학력도 전공도 안 봐요」인데 화면 글자는 「전공 무관」만 적어 학력이 빠졌습니다. 글자 수 안에서 「학력·전공 무관」으로 맞추면 더 정확합니다.

### v3 · 1회 · 2:budget-devlog (AI 생성) — 잡음 없음

- (경고) review_style cover: 표지만 보면 가게 이름을 한 번만 고치면 모든 가게가 끝난다고 읽힐 수 있어요. 소재는 '같은 가게'일 때만 다시 고칠 필요가 없다고 하니, '같은 가게' 조건을 넣는 게 더 정확해요(예: '같은 가게는\n한 번만 고치면\n끝').
- (경고) review_style sentences.2.on_screen: '찍으면 알아서 나뉘는 영수증'은 영수증 자체가 나뉜다고 읽혀요. 소재대로 '항목'이 나뉜다는 뜻이 살게 다듬으면 더 자연스러워요(예: '찍으면 항목이 알아서').

### v3 · 1회 · 2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재에서 크루아상이 오후 2시에 다 팔린 건 주말에 갔을 때뿐인데, 화면 글자 「크루아상 2시 품절」은 「주말」이라는 때 조건을 빼서 평일에도 그런 것처럼 읽힙니다. 「주말」은 남기고 다른 말을 줄이세요(예: 「주말 2시 크루아상 품절」).

### v3 · 2회 · 1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact cover: 표지만 보면 깔아 둔 스킬이면 비용이 0이 되는 것처럼 읽히는데, 소재에서 비용이 0이 되는 건 settings.json에서 off로 바꿨을 때뿐이에요. 「off로 바꾸면」 조건을 넣고, 글자 수가 모자라면 조건 말고 「깔아 둔」 같은 다른 말을 줄이세요.
- (경고) review_style sentences.6.say: 소재는 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 하고 off로 바꾸라고 권하지는 않아요. 그래서 이 마무리 행동은 소재보다 한 걸음 더 나간 제안이니, 소재의 질문을 그대로 쓰는 쪽도 생각해 볼 만해요.
- (경고) review_style sentences.5.on_screen: 화면 글자에서 옵션 이름 user-invocable-only가 빠져서 화면만 보면 어느 옵션 설명인지 알기 어려워요.

### v3 · 2회 · 1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.6.on_screen: 소재는 'SK 취업 보장은 없어요'라고 SK로 한정했는데, 화면 글자 '학위·취업 보장 없음'은 'SK'를 빼서 모든 취업 보장이 없다는 말이 되므로 'SK'를 살리고(예: '학위·SK 취업 보장 없음'), 글자 수가 모자라면 조건 말고 다른 말을 줄여야 한다.

### v3 · 2회 · 1:budget-devlog (AI 생성) — 잡음 없음

- (경고) review_style sentences.3.on_screen: 소재에서 가게 이름을 자주 틀린 건 '처음 버전'인데, 화면 글자 '가게 이름이 자꾸 틀려요'만 따로 보면 지금도 그렇다는 말로 읽힐 수 있으니 '처음엔 이름이 틀렸어요'처럼 때를 살리는 편이 낫습니다.
- (경고) review_style cover: 표지 '가게 이름, 한 번만 고치면 끝'만 보면 모든 가게가 한 번에 해결되는 것처럼 읽힐 여지가 있으니, '같은 가게는'을 넣으면 소재 뜻이 더 분명해집니다.

### v3 · 2회 · 1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.6.on_screen: 소재에서 오후 2시 품절은 '주말에 갔을 때'만이라 '주말' 조건을 빼면 평일에도 2시에 품절된다는 말이 되므로, 조건은 남기고 다른 말을 줄여 '주말 2시 크루아상 품절'처럼 써야 한다.

### v3 · 2회 · 2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.4.on_screen: 화면 글자에서 옵션 이름 user-invocable-only가 빠져 앞 장면(off·name-only)과 형식이 어긋나니, 앞 장면처럼 「옵션 = 뜻」 꼴로 맞추면 더 잘 읽힙니다.
- (경고) review_style sentences.5.say: 소재는 「필요할 때는 확실히 써야 하는 스킬」인데 「꼭 필요한 스킬」로 바꿔 뜻이 조금 흐려졌으니 「필요할 땐 확실히 써야 하는 스킬」에 가깝게 쓰면 좋습니다.

### v3 · 2회 · 2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재는 'SK 취업 보장'이 없다고 했는데 화면 글자 '학위·취업 보장 없음'은 'SK'라는 회사 조건을 빼서 모든 취업 보장이 없다는 말이 되므로, 조건은 두고 '학위·SK 취업 보장 없음'(14자)처럼 다른 말을 줄여 맞춘다.

### v3 · 2회 · 2:budget-devlog (AI 생성) — 잡음 없음

- (경고) review_style sentences.2.on_screen: 「찍으면 알아서 나뉘는 영수증」은 영수증 자체가 나뉘는 것처럼 읽혀요. 소재에서 나뉘는 건 항목이니 「찍으면 항목이 알아서 나뉨」처럼 고치면 더 정확해요.
- (경고) review_style sentences.9.say: 「여러분도 귀찮았나요」의 「도」는 계정 주인도 귀찮았다는 뜻으로 읽힐 수 있어요. 소재에서 오래 걸린다고 말한 사람은 친구들이니 「여러분은 귀찮지 않았나요?」처럼 바꾸는 편이 안전해요.

### v3 · 2회 · 2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재에서는 크루아상이 오후 2시에 다 팔린 게 주말에 갔을 때인데, 화면 글자 「크루아상 2시 품절」은 '주말'을 빼서 평일에도 그런 것처럼 읽힙니다. 「주말 크루아상 2시 품절」처럼 '주말'은 남기고, 글자 수가 모자라면 다른 말을 줄이세요.
- (경고) review_style sentences.5.on_screen: 소재는 창가 4석이 가장 밝아서 사진 찍기 좋다고만 했는데, 「추천」은 그보다 넓은 말입니다. 「창가 4석 사진 맛집」처럼 사진 찍기 좋다는 뜻이 보이게 쓰는 편이 소재와 더 가깝습니다.
