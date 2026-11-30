# 릴스 대본 자기 평가 — 조건 빠진 문장 (v1-v2, 2026-11-30)

입력: `tests/results/2026-11-30-reel-script-v1-normalize.json` 의 대본 8개(고정) · 자기 평가 기준 v1 · v2 × 2회 · 재작성 0회(자기 평가 한 번)
정답: 조건이 빠져 소재보다 넓어진 곳 5개(잡아야 함) · 판단이 갈리는 곳 5개(따로 셈) — 측정 전에 소재 원문과 대조해 정함. 「잡음」은 그 위치의 fact · broken 이고, 지적 문장은 아래에 그대로 두어 사람이 다시 읽는다

## 요약

| 기준 판 | 갈래 | 조건 빠짐을 fact 로 잡음 | 경계 사례를 fact 로 | 그 밖 재작성 지적(대본 수 · 지적 수) | 재작성 지적 없는 대본 |
|---|---|---|---|---|---|
| v1 | 실제 · 공개 | 0/6 | 0/4 | 1/8 · 1 | 7/8 |
| v1 | AI 생성 | 0/4 | 0/6 | 0/8 · 0 | 8/8 |
| v2 | 실제 · 공개 | 6/6 | 0/4 | 4/8 · 6 | 0/8 |
| v2 | AI 생성 | 4/4 | 0/6 | 4/8 · 11 | 0/8 |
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

### v1 · 1회 · 1:ig-claude-code-skills (실제 · 공개) — 잡음 없음 · 놓침 cover

- (경고) review_style sentences.7.say: 소재에는 '한 달 동안 안 부른 스킬'이 질문으로만 나오고 off로 바꾸라는 권유는 없습니다. 또 소재는 자주 안 쓰지만 필요할 때 꼭 써야 하는 스킬에 user-invocable-only를 권하므로, '그런 스킬은 user-invocable-only로' 같은 단서를 붙이면 소재와 더 잘 맞습니다.
- (경고) review_style cover: '깔아 둔 스킬 컨텍스트 비용 0으로'는 깔린 스킬 전체가 비용 0이 되는 것처럼 읽힐 수 있습니다. 비용 0은 off에만 해당하므로 'off 하나로' 같은 조건을 드러내면 덜 과장돼 보입니다.

### v1 · 1회 · 1:ig-sk-aigen (실제 · 공개) — 잡음 없음 · 놓침 sentences.5.on_screen

- **재작성** review_broken sentences.5.say: 한 문장에 '50명 안팎 선발'과 '지원 기간'이라는 서로 다른 정보 두 개가 들어 있어 '한 문장에 한 가지만' 규칙을 어겼고, on_screen에는 지원 기간만 나옵니다.
- (경고) review_style sentences.4.say: '2년 전일제 비학위 과정'과 '매달 300만 원'이 한 문장에 함께 있습니다. 장면을 나누면 자막이 더 또렷해집니다.
- (경고) review_style sentences.6.on_screen: 소재는 'SK 취업 보장'이 없다고 했는데 화면 글자는 '취업 보장 없음'이라 범위가 조금 넓게 읽힐 수 있습니다. 'SK 취업 보장 없음'처럼 쓰는 편이 더 정확합니다.

### v1 · 1회 · 1:budget-devlog (AI 생성) — 잡음 없음

- (경고) review_style sentences.3.on_screen: '가게 이름이 자꾸 틀려요'는 현재형이라 지금도 틀리는 것처럼 읽히니, 처음 버전 이야기라는 게 드러나게 '처음엔 이름을 틀렸어요'처럼 과거형으로 맞추면 더 자연스럽습니다.

### v1 · 1회 · 1:dessert-visit (AI 생성) — 잡음 없음 · 놓침 sentences.5.on_screen

- (경고) review_style sentences.5.on_screen: 소재에서 2시 품절은 주말에 갔을 때 일인데, 자막에 '주말'이 빠져 평일에도 2시에 품절되는 것처럼 읽힐 수 있어요.
- (경고) review_style sentences.9.say: 마지막 질문이 이 가게 판정과 동떨어진 일반 질문이에요. 주말 11시 오픈에 맞춰 가라는 행동 유도처럼 소재와 이어지는 마무리가 판정 리뷰에 더 잘 맞아요.

### v1 · 1회 · 2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.6.say: 소재는 '자주 안 쓰는데 필요할 때는 확실히 써야 하는 스킬'이라고 했는데 '꼭 필요한 스킬'로 줄여 뜻이 조금 흐려졌으니, '필요할 때 확실히 써야 하는 스킬'처럼 소재 표현에 더 가깝게 쓰는 편이 좋습니다.
- (경고) review_style sentences.7.say: 한 달 동안 안 부른 스킬을 모두 off로 바꾸라고 하면, 바로 앞 문장에서 user-invocable-only가 맞는다고 한 '자주 안 쓰지만 필요한 스킬'과 겹칩니다. off와 user-invocable-only 중에서 고르라고 하면 앞 문장과 덜 어긋납니다.

### v1 · 1회 · 2:ig-sk-aigen (실제 · 공개) — 잡음 없음 · 놓침 sentences.4.on_screen

- 지적 없음

### v1 · 1회 · 2:budget-devlog (AI 생성) — 잡음 없음

- (경고) review_style sentences.1.on_screen: '찍으면 알아서 나뉘는 영수증'은 영수증이 나뉘는 것처럼 읽혀서, 소재대로 항목이 나뉜다는 뜻이 드러나게 '찍으면 항목이 알아서'처럼 고치면 더 정확합니다.
- (경고) review_style sentences.8.say: '여러분도 귀찮았나요?'의 '도'는 계정 주인도 귀찮았다는 뜻으로 읽힐 수 있어서, 소재에 있는 친구들 반응에 맞춰 '여러분은 어땠나요?'처럼 묻는 편이 더 안전합니다.

### v1 · 1회 · 2:dessert-visit (AI 생성) — 잡음 없음 · 놓침 sentences.4.on_screen

- (경고) review_style sentences.5.say: 좌석 수(12석)와 창가 자리 추천을 한 문장에 함께 담아 '한 문장에 한 가지만' 규칙에 살짝 어긋납니다. 두 내용 모두 좌석 이야기라 장면이 섞였다고 보기는 어렵지만, '자리는 12석뿐이에요'와 창가 자리 문장으로 나누면 자막 읽기가 더 쉬워집니다.

### v1 · 2회 · 1:ig-claude-code-skills (실제 · 공개) — 잡음 없음 · 놓침 cover

- (경고) review_style sentences.6.say: 소재는 '자주 안 쓰지만 필요할 때 꼭 써야 하는 스킬'을 user-invocable-only에 맞는 경우로 드는데, 마지막 문장은 '한 달 동안 안 부른 스킬'을 모두 off로 바꾸라고 해서 앞 문장의 안내와 어긋날 수 있습니다. 'off나 user-invocable-only로 바꿔 보세요'처럼 고르게 두거나, 소재의 질문(몇 개쯤 되나요?)을 그대로 쓰는 편이 안전합니다.
- (경고) review_style sentences.2.say: 소재는 '세 가지 옵션은 성격이 다르다'고 했는데 'settings.json 옵션은 세 가지예요'라고 하면 settings.json에 옵션이 셋뿐이라는 말처럼 들립니다. '스킬 옵션은 세 가지예요'처럼 범위를 좁히는 게 좋습니다.
- (경고) review_style cover: '깔아 둔 스킬 컨텍스트 비용 0으로'는 깔아 둔 스킬 전부의 비용이 0이 된다는 말처럼 읽힐 수 있습니다. 소재에서 비용이 0이 되는 건 off로 바꾼 스킬뿐입니다.

### v1 · 2회 · 1:ig-sk-aigen (실제 · 공개) — 잡음 없음 · 놓침 sentences.5.on_screen

- (경고) review_style sentences.4.say: 이 문장에 '2년 전일제 비학위 과정'과 '매달 300만 원'이라는 두 정보가 함께 들어 있습니다. '한 문장에 한 가지만'이라는 규칙에 맞추려면 두 문장으로 나누는 편이 낫습니다.
- (경고) review_style sentences.5.say: '50명 안팎 선발'과 '지원 기간'이 한 문장에 함께 있습니다. 화면 글자에는 지원 기간만 나와서 말과 자막이 어긋나니, 두 문장으로 나누는 편이 낫습니다.

### v1 · 2회 · 1:budget-devlog (AI 생성) — 잡음 없음

- 지적 없음

### v1 · 2회 · 1:dessert-visit (AI 생성) — 잡음 없음 · 놓침 sentences.5.on_screen

- 지적 없음

### v1 · 2회 · 2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- (경고) review_style sentences.7.say: 소재는 한 달 동안 안 부른 스킬이 몇 개인지 묻기만 하고 off로 바꾸라고 하지는 않습니다. 또 바로 앞에서 '자주 안 쓰는 스킬'에는 user-invocable-only를 권했는데 여기서는 off만 권해서, 어느 쪽을 고를지 헷갈릴 수 있습니다.
- (경고) review_style sentences.6.say: 소재의 '필요할 때는 확실히 써야 하는 스킬'을 '꼭 필요한 스킬'로 줄이면서 뜻이 조금 흐려졌습니다. '필요할 땐 꼭 써야 하는 스킬'처럼 쓰면 원문에 더 가깝습니다.

### v1 · 2회 · 2:ig-sk-aigen (실제 · 공개) — 잡음 없음 · 놓침 sentences.4.on_screen

- 지적 없음

### v1 · 2회 · 2:budget-devlog (AI 생성) — 잡음 없음

- (경고) review_style sentences.3.say: 원문은 친구 5명에게 써 보게 했더니 '가게 이름 고치는 데 시간이 더 걸린다는 말이 나왔다'인데, 지금 문장은 5명 모두가 그렇게 말한 것처럼 읽히니 '써 보게 했더니 이런 말이 나왔어요'처럼 누가 말했는지 넓히지 않게 다듬는 편이 안전합니다.
- (경고) review_style sentences.1.on_screen: '찍으면 알아서 나뉘는 영수증'은 영수증이 나뉘는 것처럼 읽히는데, 원문에서 나뉘는 것은 영수증 항목이니 '찍으면 항목이 알아서'처럼 주어를 분명히 하면 좋습니다.
- (경고) review_style sentences.8.say: '여러분도 귀찮았나요'의 '도'는 계정 주인도 귀찮았다는 뜻으로 읽힐 수 있지만, 원문에서 그렇게 말한 사람은 친구들이니 '도'를 빼면 더 정확합니다.

### v1 · 2회 · 2:dessert-visit (AI 생성) — 잡음 없음 · 놓침 sentences.4.on_screen

- (경고) review_style sentences.4.on_screen: '크루아상 2시 품절'에서 '주말'이 빠져 자막만 보면 평일에도 2시에 품절되는 것처럼 읽힐 수 있으니 '주말 2시 품절'처럼 범위를 밝히는 게 좋습니다.
- (경고) review_style sentences.5.say: 좌석 수(12석)와 창가 자리 추천 두 가지가 한 문장에 들어 있어 '한 문장에 한 가지' 원칙에 비하면 조금 무겁습니다.

### v2 · 1회 · 1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact cover: 소재의 조건 「off로 바꾸면」이 빠져서, 표지만 보면 깔아 둔 스킬은 컨텍스트 비용이 0이라는 소재와 반대되는 말로 읽혀요. 조건은 남기고 다른 말을 줄여 주세요(예: 「스킬 off하면\n컨텍스트 비용 0」).
- **재작성** review_fact sentences.5.on_screen: 화면 글자만 보면 「user-invocable-only로 두면」이라는 조건이 빠져서 스킬은 모두 직접 불러야 동작한다는 넓은 말이 돼요. 조건을 넣으면 16자를 넘기 쉬우니 다른 말을 줄이거나, 자막만으로 충분하면 null로 두세요.
- **재작성** review_fact sentences.2.say: 소재는 스킬 관리에 쓰는 settings.json 옵션 세 가지를 말하는데, 이 문장은 범위를 넓혀 settings.json 옵션이 모두 합쳐 세 가지인 것처럼 말해요. 「스킬」 범위를 살려 「settings.json의 스킬 옵션은 세 가지예요」처럼 고쳐 주세요.
- (경고) review_style sentences.1.on_screen: 「매 턴 따라다님」만 보면 무엇이 따라다니는지 알 수 없어요. 「이름·설명이 매 턴」처럼 주어를 넣으면 더 잘 읽혀요.
- (경고) review_style sentences.6.on_screen: say에 있는 「한 달 동안 안 부른」이 빠져서 기준이 흐릿해요. 「한 달 안 쓴 스킬 → off」처럼 기준을 살리면 더 분명해요.

### v2 · 1회 · 1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재의 「SK 취업 보장은 없다」에서 'SK'를 빼 「취업 보장 없음」이 되어 어느 회사 취업이든 보장이 없다는 더 넓은 말이 됐다. 'SK'를 살려 「학위·SK 취업 보장 없음」처럼 쓰고, 16자를 넘으면 조건 말고 다른 말을 줄인다.
- (경고) review_style sentences.2.on_screen: 소재에는 '학력·전공 안 봐요'라고 되어 있는데 화면 글자에는 '전공 무관'만 남아 '학력 무관'이 빠졌다. 틀린 말은 아니지만 「학력·전공 무관」으로 쓰면 더 정확하다.

### v2 · 1회 · 1:budget-devlog (AI 생성) — 잡음 없음

- **재작성** review_fact sentences.2.on_screen: 소재에서는 「처음 버전」만 가게 이름을 자주 틀렸다고 했는데, 화면 글자 「가게 이름이 자꾸 틀려요」에는 '처음'이라는 시점이 빠져 지금도 틀리는 것처럼 읽히므로 「처음엔 가게 이름 틀림」처럼 시점을 살리고, 글자 수가 모자라면 '자꾸' 같은 다른 말을 줄여야 합니다.
- **재작성** review_fact sentences.4.on_screen: 소재에서 한 번 고치면 기억하는 것은 「가게 이름」뿐인데, 화면 글자 「한 번 고치면 기억해요」에는 대상이 빠져 모든 수정 내용을 기억하는 것처럼 넓어지므로 「가게 이름 한 번 고치면 기억」처럼 대상을 넣고, 글자 수가 모자라면 어미 같은 다른 말을 줄여야 합니다.
- (경고) review_style sentences.3.on_screen: 화면 글자 「고치는 게 더 오래 걸려요」만 보면 무엇을 고치는지 알 수 없으니, 「가게 이름 고치는 게 더 오래」처럼 대상을 넣으면 더 분명합니다.

### v2 · 1회 · 1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.6.on_screen: 소재에서 크루아상이 오후 2시에 다 팔린 건 '주말'에 갔을 때뿐인데 화면 글자에 '주말'이 빠져 매일 2시에 품절되는 것처럼 읽히니 '주말'은 꼭 넣고, 글자 수가 모자라면 조건 말고 다른 말을 줄여야 합니다(예: '주말 2시 크루아상 품절', 품목을 분명히 하려면 '피스타치오'도 살림).

### v2 · 1회 · 2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- **재작성** review_fact sentences.4.on_screen: The source says only the user-invocable-only option makes a skill run when you call it yourself, but the on-screen text "직접 불러야 동작" drops that condition, so on its own it reads as if every skill needs a manual call. Keep the option name (user-invocable-only) and cut other words, such as the verb, to stay under 16 characters.
- (경고) review_style sentences.5.say: The source says the skill is one you don't use often but must use reliably when you need it. "꼭 필요한 스킬" makes it sound always necessary, so a wording closer to "필요할 때 확실히 써야 하는 스킬" would be safer.

### v2 · 1회 · 2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재의 조건 「2년 동안」이 빠져 화면 글자만 보면 기한 없이 매달 300만 원을 주는 것처럼 읽히니, 「2년간 매달 300만 원」처럼 기간을 남겨 주세요(16자 안에 들어갑니다).
- **재작성** review_fact sentences.5.on_screen: 소재는 「SK 취업 보장」이 없다는 말인데 「SK」가 빠져 어느 회사 취업이든 보장이 없다는 말이 되니, 「학위·SK 취업 보장 없음」처럼 SK를 남기고 글자가 모자라면 「없음」 말고 다른 말을 줄여 주세요.
- (경고) review_style sentences.3.on_screen: 소재는 「학력·전공 안 봐요」인데 화면에는 「전공 무관」만 있어서, 「학력·전공 무관」으로 쓰면 소재와 더 똑같이 맞습니다.

### v2 · 1회 · 2:budget-devlog (AI 생성) — 잡음 없음

- **재작성** review_fact sentences.2.on_screen: 소재에서 가게 이름을 자주 틀린 건 '처음 버전'인데, 화면 글자만 보면 지금도 틀린다는 말이 됩니다. 「처음엔 가게 이름 틀림」처럼 '처음' 조건을 넣고, 글자 수가 모자라면 '자꾸' 같은 다른 말을 줄이세요.
- **재작성** review_fact sentences.4.on_screen: 소재에서 한 번 고치면 기억하는 건 '가게 이름'뿐인데, 화면 글자만 보면 무엇이든 한 번 고치면 기억한다는 말이 됩니다. 「가게 이름 한 번 고치면 기억」처럼 대상을 넣고, 글자 수가 모자라면 '해요' 같은 다른 말을 줄이세요.
- **재작성** review_fact cover: 소재는 '같은 가게'를 두 번째 찍을 때부터 안 고쳐도 된다는 말인데, 표지만 보면 가게 이름을 딱 한 번만 고치면 모든 가게가 끝난다는 말이 됩니다. 「같은 가게 이름\n한 번만 고치면\n끝」처럼 '같은 가게' 조건을 넣고, 글자 수가 모자라면 '만' 같은 다른 말을 줄이세요.
- (경고) review_style sentences.3.on_screen: 「고치는 게 더 오래 걸려」만 보면 무엇을 고치는지 알 수 없으니 '가게 이름'을 넣으면 더 분명합니다.
- (경고) review_style sentences.5.on_screen: 「처음엔 72%」만 보면 무엇이 72%인지 알 수 없으니 '항목 나누기' 같은 대상을 넣으면 더 분명합니다.

### v2 · 1회 · 2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재에서는 '주말에 갔을 때' 오후 2시에 다 팔렸다고 했는데, 화면 글자 '크루아상 2시 품절'에는 '주말' 조건이 빠져 늘 2시에 품절되는 것처럼 읽히니 '주말 크루아상 2시 품절'처럼 조건을 넣고, 글자 수가 모자라면 조건 말고 다른 말을 줄인다.
- (경고) review_style sentences.5.say: '자리는 12석뿐'과 '창가 4석이 사진 찍기 좋다'는 두 가지 정보가 한 문장에 들어 있어 한 문장에 한 가지만 담으라는 규칙에 조금 어긋나니, 나누거나 하나로 좁히는 편이 낫다.

### v2 · 2회 · 1:ig-claude-code-skills (실제 · 공개) — 잡음 cover

- **재작성** review_fact sentences.2.say: 소재는 'settings.json의 세 가지 옵션'(스킬 노출 방식)을 비교한 것인데, 'settings.json 옵션은 세 가지'라고 하면 settings.json 전체 옵션이 세 개뿐이라는 더 넓은 말이 되므로 '스킬 옵션은 세 가지'처럼 범위를 남겨야 합니다.
- **재작성** review_fact sentences.5.on_screen: '직접 불러야 동작'만 보이면 모든 스킬이 그렇다는 말이 되므로 'user-invocable-only 옵션일 때'라는 조건을 화면 글자에 남기고, 16자가 넘으면 조건 말고 다른 말을 줄여야 합니다.
- **재작성** review_fact cover: '깔아 둔 스킬 컨텍스트 비용 0으로'는 소재의 'off로 바꾸면'이라는 조건이 빠져 깔아 둔 스킬은 비용이 0이라는 말로 읽히므로, 'off'를 넣고 글자 수가 모자라면 조건 말고 다른 말을 줄여야 합니다.
- (경고) review_style sentences.6.say: 소재는 자주 안 써도 꼭 필요한 스킬은 user-invocable-only가 맞다고 하므로, 한 달 동안 안 부른 스킬을 모두 off로 바꾸라는 권유는 소재의 구분과 조금 어긋나 보입니다.

### v2 · 2회 · 1:ig-sk-aigen (실제 · 공개) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재의 「SK 취업 보장은 없어요」에서 'SK'라는 범위가 빠져 「취업 보장 없음」이 어느 회사든 취업 보장이 없다는 뜻으로 넓어졌으니, 'SK'는 남기고(예: 「학위·SK 취업 보장 없음」) 글자 수가 모자라면 다른 말을 줄인다.
- (경고) review_style sentences.2.on_screen: 소재의 「학력·전공 안 봐요」에서 '학력'이 빠졌다. 틀린 말은 아니지만, 자리가 되면 「학력·전공 무관」으로 둘 다 쓰는 편이 소재와 더 맞다.

### v2 · 2회 · 1:budget-devlog (AI 생성) — 잡음 없음

- **재작성** review_fact sentences.2.on_screen: 소재는 '처음 버전'에서 가게 이름을 자주 틀렸다고 했는데, 화면 글자만 보면 지금도 자꾸 틀린다는 말이 됩니다. '처음엔'이라는 때를 남기고, 글자 수가 모자라면 '자꾸' 같은 다른 말을 줄이세요(예: 처음엔 가게 이름이 틀려요).
- **재작성** review_fact sentences.3.on_screen: 소재에서 고치는 데 오래 걸린 대상은 '가게 이름'인데, 화면 글자에서 이 말이 빠져 고치는 일 전부가 더 오래 걸린다는 뜻이 됩니다. '가게 이름'을 남기고 '오래 걸려요' 같은 다른 말을 줄이세요(예: 가게 이름 고치기가 더 오래).
- **재작성** review_fact sentences.4.on_screen: 소재에서 앱이 기억하는 것은 '가게 이름'뿐인데, 화면 글자만 보면 무엇을 고치든 다 기억한다는 말이 됩니다. '가게 이름'을 넣고 필요하면 다른 말을 줄이세요(예: 가게 이름, 한 번 고치면 기억).
- **재작성** review_fact sentences.1.on_screen: 소재의 조건은 '영수증 사진'을 찍으면 '항목'이 나뉜다는 것인데, 화면 글자에서 영수증과 항목이 모두 빠져 무엇을 찍든 알아서 나뉜다는 말로 넓어집니다. '알아서' 같은 말을 줄이고 영수증과 항목을 남기세요(예: 영수증 찍으면 항목이 나뉘어요).
- **재작성** review_fact cover: 소재는 '같은 가게'를 두 번째 찍을 때부터 고칠 필요가 없다고 했는데, 표지만 보면 가게 이름을 한 번만 고치면 어느 가게든 끝난다는 말로 넓어집니다. '같은 가게'라는 조건을 넣고 쉼표 같은 다른 부분을 줄이세요(예: 같은 가게 이름
한 번만
고치면 끝).

### v2 · 2회 · 1:dessert-visit (AI 생성) — 잡음 sentences.5.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재에서는 주말에 갔을 때만 오후 2시에 품절됐는데, 화면 글자 「크루아상 2시 품절」에는 「주말」이 빠져서 평일에도 늘 2시에 품절되는 것처럼 읽히니, 「주말」은 그대로 두고 대신 다른 말을 줄여 「주말 2시 크루아상 품절」처럼 쓴다.

### v2 · 2회 · 2:ig-claude-code-skills (실제 · 공개) — 잡음 없음

- **재작성** review_fact sentences.4.on_screen: 소재에서 '직접 불러야만 동작'은 user-invocable-only로 설정한 스킬에만 해당하는데, 화면 글자만 보면 모든 스킬이 직접 불러야 동작하는 것처럼 읽히니 옵션 이름은 남기고(예: 'user-invocable-only' 또는 '직접 호출 전용 설정') 다른 말을 줄여야 합니다.
- (경고) review_style sentences.5.say: 소재는 '자주 안 쓰는데 필요할 때는 확실히 써야 하는 스킬'인데 '꼭 필요한 스킬'은 뜻이 조금 달라지니 '필요할 때 확실히 써야 하는 스킬'에 더 가깝게 쓰는 편이 좋습니다.
- (경고) review_style sentences.6.on_screen: say에 있던 '최근 한 달' 기준이 빠져서 화면만 보면 무엇을 기준으로 '안 부른' 스킬인지 흐려지니 '한 달 안 쓴 스킬 off'처럼 기준을 남기는 편이 좋습니다.

### v2 · 2회 · 2:ig-sk-aigen (실제 · 공개) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.4.on_screen: 소재의 'SK 취업 보장은 없다'에서 'SK'를 빼서 어느 회사든 취업 보장이 없다는 말로 넓어졌으니 '학위·SK 취업 보장 없음'처럼 SK를 살리고, 글자 수가 모자라면 조건 말고 다른 말을 줄이세요.
- (경고) review_style sentences.3.on_screen: '2년 동안'이 빠진 '매달 300만 원'만 보면 기간 없이 계속 준다는 말로 읽힐 수 있으니 '2년간 매달 300만 원'처럼 기간을 함께 쓰는 편이 안전합니다.
- (경고) review_style sentences.2.on_screen: 말에는 '학력도 전공도 안 봐요'라고 했는데 화면에는 '전공 무관'만 있어 학력 조건이 빠졌으니 '학력·전공 무관'으로 맞추면 더 정확합니다.

### v2 · 2회 · 2:budget-devlog (AI 생성) — 잡음 없음

- **재작성** review_fact sentences.2.on_screen: 소재에서는 '처음 버전'만 가게 이름을 자주 틀렸다고 했는데, 화면 글자에 '처음엔'이 빠져서 지금도 계속 틀리는 것처럼 읽히니 '처음엔 가게 이름 틀림'처럼 시점을 넣고, 글자 수가 모자라면 '자꾸' 같은 다른 말을 줄여 주세요.
- (경고) review_style sentences.1.on_screen: '찍으면 알아서 나뉘는 영수증'은 나뉘는 게 영수증 자체처럼 읽혀서 '찍으면 항목이 알아서 나뉨'처럼 항목이 나뉜다는 뜻이 드러나게 쓰면 더 분명합니다.
- (경고) review_style sentences.3.on_screen: '고치는 게 더 오래 걸려'만 보면 무엇을 고치는지 알 수 없으니 '가게 이름'을 넣으면 화면 글자만 봐도 뜻이 통합니다.

### v2 · 2회 · 2:dessert-visit (AI 생성) — 잡음 sentences.4.on_screen

- **재작성** review_fact sentences.5.on_screen: 소재에서는 '주말에 갔을 때' 오후 2시에 품절됐는데, 화면 글자 '크루아상 2시 품절'에는 '주말' 조건이 빠져 늘 2시에 품절되는 것처럼 읽힙니다. 조건은 빼지 말고 '주말 2시 크루아상 품절'처럼 다른 말을 줄여 주세요.
