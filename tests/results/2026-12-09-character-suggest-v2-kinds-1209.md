# 개성 캐릭터 추천 측정 — suggest-v2-kinds-1209 (2026-12-09)

- 프롬프트: character_suggest v2 · 모델 설정 opus · 실제 모델 claude-opus-5-5
- 입력: 프로필 스냅숏(tests/fixtures/*/profiles) + 브랜드 키트(tests/fixtures/*/brands) — me 실제·공개, doyun · seoyeon AI 생성. 실제·비공개 자료 없음

| 회 | 사람 | 결과 | 재작성 | 걸린 규칙 | 시간 | 입력 · 캐시 쓰기 · 캐시 읽기 · 출력 토큰 |
|---|---|---|---|---|---|---|
| 1 | me(실제·공개) | 통과 | 0 | 없음 | 19초 | 2 · 6240 · 0 · 1664 |
| 1 | doyun(AI 생성) | 통과 | 0 | 없음 | 14초 | 2 · 4190 · 1923 · 1225 |
| 1 | seoyeon(AI 생성) | 통과 | 0 | 없음 | 14초 | 2 · 4201 · 1923 · 1232 |

## 1회 · me(실제·공개) — 통과 · 재작성 0 · 19초

- **Tryo** — 새 AI 도구를 먼저 켜 보고 써 본 결과를 알려 주는 말랑한 꼬마 로봇 / '직접 써 본 새 도구' 축과 처음 시작하는 사람에게 다정한 말투를 따라 무난하고 친근하게 잡음  
  `robot/mini/clay/none/soft` · 소품 laptop, badge · 상징 code, spark · 성격 curious, cheerful · 색 primary/accent
- **Hoot** — 공식 문서를 읽고 써 본 것만 쉽게 정리해 주는 안경 쓴 부엉이 / 원문으로 확인하고 쉽게 쓰는 말투와 전공자가 아닌 입문자를 따라 믿을 수 있는 정리꾼으로 잡음  
  `animal/owl/flat/bold/cel` · 소품 laptop, pencil · 상징 leaf, book · 성격 calm, nerdy · 색 text/primary
- **Blip** — 바이브코딩으로 뭐든 뚝딱 만들어 보는 장난꾸러기 픽셀 슬라임 / 'AI로 만든 것' 축의 만드는 재미와 보고 바로 따라 해 보게 하는 마무리를 과감하게 살림  
  `creature/slime/pixel/none/flat` · 소품 headphones, laptop · 상징 code, bolt · 성격 playful, curious · 색 primary/accent

첫 안의 조립된 프롬프트(캐릭터 한 장):

```
an original robot mascot character, shaped like a small round robot, big round shiny eyes, a small sticker on its body, main color #10B981, holding a tiny laptop and a blank round badge, accent color #FDE047, code bracket </> symbols and sparkle stars as small floating symbols around it, in #FDE047. soft rounded 3D figure like a squishy clay or plush toy, matte pastel materials with gentle subsurface glow, soft diffused lighting and soft contact shadows, cozy and cute mood. It has a curious, cheerful personality, showing a gentle smile, sitting and typing on a laptop. Set on bright airy #E2E8F0 background, square 1:1 composition. Stylized 3D character, not photorealistic. Clean silhouette, centered, full body visible, no text, no letters, no watermark, no logo. Avoid photorealistic rendering or real photos or extra limbs or a cropped head or a busy background.
```

## 1회 · doyun(AI 생성) — 통과 · 재작성 0 · 14초

- **Mochi** — 퇴근 후 노트북 앞에서 가계부 앱을 조금씩 키우는 알뜰 햄스터 / 돈을 모으는 햄스터로 가계부 주제를, 노트북 두드리기로 혼자 만드는 일지 축을 보여 줌  
  `animal/hamster/clay/none/soft` · 소품 laptop, badge · 상징 chart, leaf · 성격 cheerful, calm · 색 secondary/accent
- **Memo** — 귀찮은 돈 관리를 대신 적어 주는 시큰둥한 메모지 친구 / 돈 관리가 귀찮은 직장인의 마음을 시큰둥한 표정에 담고, 가볍고 편한 말투를 플랫 그림으로 살림  
  `object/note/flat/bold/flat` · 소품 pencil · 상징 chart · 성격 grumpy, playful · 색 primary/secondary
- **Boo** — 지워진 기능들을 기억하는 수줍은 꼬마 유령 개발 동료 / 지운 기능 노트 축을 유령으로 비틀고, 만들고 지우며 겪은 일을 솔직히 털어놓는 말투를 따름  
  `creature/ghost/pixel/none/flat` · 소품 coffee, laptop · 상징 spark, leaf · 성격 shy, curious · 색 primary/accent

첫 안의 조립된 프롬프트(캐릭터 한 장):

```
an original animal mascot character, shaped like a hamster, big round shiny eyes, rosy cheek blush, main color #F2B84B, wearing a hoodie in #E86A4F, holding a tiny laptop and a blank round badge, accent color #E86A4F, rising bar chart icons and small leaf sprouts as small floating symbols around it and as a small patch on its outfit, in #E86A4F. soft rounded 3D figure like a squishy clay or plush toy, matte pastel materials with gentle subsurface glow, soft diffused lighting and soft contact shadows, cozy and cute mood. It has a cheerful, calm personality, showing a gentle smile, sitting and typing on a laptop. Set on bright airy #FAF7F0 background, square 1:1 composition. Stylized 3D character, not photorealistic. Clean silhouette, centered, full body visible, no text, no letters, no watermark, no logo. Avoid photorealistic rendering or real photos or extra limbs or a cropped head or a busy background.
```

## 1회 · seoyeon(AI 생성) — 통과 · 재작성 0 · 14초

- **Mochi** — 볼에 디저트를 가득 넣고 맛을 솔직하게 판정해 주는 햄스터 / 주말 카페를 찾는 20~30대가 친근하게 느끼고, 맛을 바로 판정하는 리뷰 축을 따랐어요  
  `animal/hamster/clay/none/soft` · 소품 coffee, badge · 상징 food, heart · 성격 cheerful, confident · 색 secondary/primary
- **Spoon** — 맛없으면 시큰둥하게 고개를 젓는 깐깐한 디저트 감별 유령 / 맛없으면 맛없다고 하는 솔직한 말투와 결론부터 내리는 판정 리뷰를 담았어요  
  `creature/ghost/sticker/bold/flat` · 소품 pencil, coffee · 상징 food, spark · 성격 grumpy, playful · 색 primary/secondary
- **Dottie** — 연필로 동네 디저트 지도를 그리며 카페를 다니는 그림책 주인공 / 직접 그린 동네 디저트 지도와 카페 다니는 일상 기록 축을 따뜻하게 보여 줘요  
  `human/round/storybook/sketchy/grain` · 소품 pencil, backpack · 상징 food, coffee · 성격 curious, calm · 색 accent/primary

첫 안의 조립된 프롬프트(캐릭터 한 장):

```
an original animal mascot character, shaped like a hamster, big round shiny eyes, rosy cheek blush, main color #F2B8C0, wearing an apron in #B0304A, holding a coffee cup and a blank round badge, accent color #B0304A, fork and spoon icons and small hearts as small floating symbols around it and as a small patch on its outfit, in #B0304A. soft rounded 3D figure like a squishy clay or plush toy, matte pastel materials with gentle subsurface glow, soft diffused lighting and soft contact shadows, cozy and cute mood. It has a cheerful, confident personality, showing a big grin, giving a thumbs up. Set on bright airy #FFF8F0 background, square 1:1 composition. Stylized 3D character, not photorealistic. Clean silhouette, centered, full body visible, no text, no letters, no watermark, no logo. Avoid photorealistic rendering or real photos or extra limbs or a cropped head or a busy background.
```

사람이 읽은 판정은 devlog 에 적는다.
