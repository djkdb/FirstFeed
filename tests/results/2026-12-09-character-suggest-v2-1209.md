# 개성 캐릭터 추천 측정 — suggest-v2-1209 (2026-12-09)

- 프롬프트: character_suggest v2 · 모델 설정 opus · 실제 모델 claude-opus-5-5
- 입력: 프로필 스냅숏(tests/fixtures/*/profiles) + 브랜드 키트(tests/fixtures/*/brands) — me 실제·공개, doyun · seoyeon AI 생성. 실제·비공개 자료 없음

| 회 | 사람 | 결과 | 재작성 | 걸린 규칙 | 시간 | 입력 · 캐시 쓰기 · 캐시 읽기 · 출력 토큰 |
|---|---|---|---|---|---|---|
| 1 | me(실제·공개) | 통과 | 1 | ungrounded, ungrounded | 30초 | 4 · 9345 · 3754 · 2859 |
| 1 | doyun(AI 생성) | 통과 | 0 | 없음 | 18초 | 2 · 4031 · 1877 · 1648 |
| 1 | seoyeon(AI 생성) | 통과 | 1 | ungrounded | 24초 | 4 · 9057 · 3754 · 2207 |

## 1회 · me(실제·공개) — 통과 · 재작성 1 · 30초

- **Zun** — 새 도구를 먼저 켜 보고 노트북으로 바로 따라 해 보이는 말랑한 꼬마 로봇 / 직접 써 본 새 도구와 바이브코딩 결과물이라는 축을 친근한 말랑 로봇으로 보여 주는 무난한 안  
  `object/robot/clay/none/soft` · 소품 laptop, badge · 상징 code, spark · 성격 curious, cheerful · 색 primary/accent
- **Hoot** — 공식 문서를 꼼꼼히 읽고 핵심 하나만 콕 짚어 주는 안경 쓴 부엉이 / 원문으로 확인한 것만 쉽게 정리해 입문 대학생에게 짚어 주는 말투를 굵은 플랫 그림으로 담음  
  `animal/owl/flat/bold/cel` · 소품 pencil, book · 상징 code, leaf · 성격 nerdy, calm · 색 text/primary
- **Blip** — 얼굴 대신 화면 밖에서 빼꼼 나타나 오늘 해 볼 하나를 던지는 픽셀 꼬마 유령 / 얼굴 노출 없이 캐릭터로 대신하는 방식과 그날 바로 해 보게 하는 마무리를 과감한 픽셀 유령으로 표현  
  `creature/ghost/pixel/none/flat` · 소품 headphones, laptop · 상징 bolt, spark · 성격 playful, confident · 색 accent/primary

첫 안의 조립된 프롬프트(캐릭터 한 장):

```
an original object mascot character, shaped like a small robot, big round shiny eyes, rosy cheek blush, main color #10B981, holding a tiny laptop and a blank round badge, accent color #FDE047, code bracket </> symbols and sparkle stars as small floating symbols around it, in #FDE047. soft rounded 3D figure like a squishy clay or plush toy, matte pastel materials with gentle subsurface glow, soft diffused lighting and soft contact shadows, cozy and cute mood. It has a curious, cheerful personality, showing a gentle smile, sitting and typing on a laptop. Set on bright airy #E2E8F0 background, square 1:1 composition. Stylized 3D character, not photorealistic. Clean silhouette, centered, full body visible, no text, no letters, no watermark, no logo. Avoid photorealistic rendering or real photos or extra limbs or a cropped head or a busy background.
```

## 1회 · doyun(AI 생성) — 통과 · 재작성 0 · 18초

- **Nibble** — 퇴근 후 노트북 앞에서 가계부 앱을 한 칸씩 채워 가는 말랑한 햄스터 / 모아 두는 햄스터로 돈 관리를 떠올리게 하고, 기능 제작기 축과 친구처럼 편한 말투를 따랐다  
  `animal/hamster/clay/none/soft` · 소품 laptop, badge · 상징 chart, spark · 성격 cheerful, curious · 색 secondary/accent
- **Memo** — 돈 관리가 귀찮은 마음을 대신 투덜대 주는 졸린 눈의 메모지 / 귀찮아하는 20대 직장인의 마음과, 만들고 지우며 겪은 일을 솔직하게 털어놓는 말투를 따랐다  
  `object/note/flat/bold/flat` · 소품 pencil · 상징 chart · 성격 grumpy, calm · 색 secondary/primary
- **Boo** — 얼굴은 숨긴 채 밤마다 혼자 앱을 키우는 수줍은 꼬마 유령 / 얼굴을 보여 주지 않는다는 원칙과, 광고비 없이 퇴근 후 혼자 앱을 키우는 근황 축을 따랐다  
  `creature/ghost/pixel/none/flat` · 소품 laptop, coffee · 상징 leaf · 성격 shy, playful · 색 primary/secondary

첫 안의 조립된 프롬프트(캐릭터 한 장):

```
an original animal mascot character, shaped like a hamster, big round shiny eyes, rosy cheek blush, main color #F2B84B, wearing a hoodie in #E86A4F, holding a tiny laptop and a blank round badge, accent color #E86A4F, rising bar chart icons and sparkle stars as small floating symbols around it and as a small patch on its outfit, in #E86A4F. soft rounded 3D figure like a squishy clay or plush toy, matte pastel materials with gentle subsurface glow, soft diffused lighting and soft contact shadows, cozy and cute mood. It has a cheerful, curious personality, showing a gentle smile, sitting and typing on a laptop. Set on bright airy #FAF7F0 background, square 1:1 composition. Stylized 3D character, not photorealistic. Clean silhouette, centered, full body visible, no text, no letters, no watermark, no logo. Avoid photorealistic rendering or real photos or extra limbs or a cropped head or a busy background.
```

## 1회 · seoyeon(AI 생성) — 통과 · 재작성 1 · 24초

- **Mochi** — 볼 가득 디저트를 물고 줄 서는 곳마다 맛을 먼저 보러 가는 말랑 햄스터 / 주말 카페를 찾는 20~30대가 편하게 다가올 수 있게, 친구처럼 편한 말투를 무난한 말랑 캐릭터로 담았어요  
  `animal/hamster/clay/none/soft` · 소품 coffee · 상징 food, heart · 성격 cheerful, curious · 색 secondary/primary
- **Verdict** — 한 모금 맛보고 갈지 말지를 단칼에 판정하는 시큰둥한 머그컵 심사위원 / 솔직하게 판정하고 결론부터 말하는 말투와 두 번 가 본 판정 리뷰 축을 과감한 캐릭터로 살렸어요  
  `object/mug/sticker/bold/flat` · 소품 badge, pencil · 상징 food, spark · 성격 grumpy, confident · 색 primary/accent
- **Dottie** — 백팩 메고 동네를 걸으며 디저트 가게를 손으로 그린 지도에 콕콕 찍어 가는 꼬마 탐험가 / 직접 그린 동네 디저트 지도와 디저트 일상 기록 축을 손그림 느낌의 수채 그림책 그림체로 담았어요  
  `human/round/storybook/sketchy/grain` · 소품 backpack, pencil · 상징 coffee, food · 성격 curious, cheerful · 색 accent/primary

첫 안의 조립된 프롬프트(캐릭터 한 장):

```
an original animal mascot character, shaped like a hamster, big round shiny eyes, rosy cheek blush, main color #F2B8C0, wearing a knitted scarf in #B0304A, holding a coffee cup, accent color #B0304A, fork and spoon icons and small hearts as small floating symbols around it and as a small patch on its outfit, in #B0304A. soft rounded 3D figure like a squishy clay or plush toy, matte pastel materials with gentle subsurface glow, soft diffused lighting and soft contact shadows, cozy and cute mood. It has a cheerful, curious personality, showing a gentle smile, holding up its item proudly. Set on bright airy #FFF8F0 background, square 1:1 composition. Stylized 3D character, not photorealistic. Clean silhouette, centered, full body visible, no text, no letters, no watermark, no logo. Avoid photorealistic rendering or real photos or extra limbs or a cropped head or a busy background.
```

사람이 읽은 판정은 devlog 에 적는다.
