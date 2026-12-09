# 개성 캐릭터 추천 측정 — suggest-v1-1209 (2026-12-09)

- 프롬프트: character_suggest v1 · 모델 설정 opus · 실제 모델 claude-opus-5-5
- 입력: 프로필 스냅숏(tests/fixtures/*/profiles) + 브랜드 키트(tests/fixtures/*/brands) — me 실제·공개, doyun · seoyeon AI 생성. 실제·비공개 자료 없음

| 회 | 사람 | 결과 | 재작성 | 걸린 규칙 | 시간 | 입력 · 캐시 쓰기 · 캐시 읽기 · 출력 토큰 |
|---|---|---|---|---|---|---|
| 1 | me(실제·공개) | 통과 | 1 | ungrounded | 24초 | 4 · 10716 · 1877 · 2193 |
| 1 | doyun(AI 생성) | 통과 | 0 | 없음 | 19초 | 2 · 3829 · 1877 · 1497 |
| 1 | seoyeon(AI 생성) | 통과 | 0 | 없음 | 16초 | 2 · 3839 · 1877 · 1319 |

## 1회 · me(실제·공개) — 통과 · 재작성 1 · 24초

- **Tinker** — 새 도구를 하나씩 직접 눌러 보고 정리해 주는 작은 초록 로봇 / '직접 써 본 새 도구' 축과 쉽게 따라 하게 돕는 말투를 무난하고 친근한 로봇으로 담음  
  `object/robot/flat/clean/cel` · 소품 laptop, badge · 상징 code, spark · 성격 curious, cheerful · 색 primary/accent
- **Hoot** — 공식 문서를 꼼꼼히 읽고 핵심만 짚어 주는 안경 쓴 노란 부엉이 선배 / 원문으로 확인한 것만 말하는 말투와, 막 시작한 대학생·주니어를 이끄는 선배 느낌을 따름  
  `animal/owl/sticker/bold/flat` · 소품 book, pencil · 상징 book, chart · 성격 nerdy, calm · 색 accent/primary
- **Gloop** — 바이브코딩으로 뭐든 뚝딱 만들어 보는 네온빛 장난꾸러기 슬라임 / 'AI로 만든 것' 축의 만드는 재미와 대외활동의 활기를 과감한 네온 피규어 느낌으로 살림  
  `creature/slime/neon3d/none/soft` · 소품 headphones, laptop · 상징 code, bolt · 성격 playful, confident · 색 primary/accent

첫 안의 조립된 프롬프트(캐릭터 한 장):

```
an original object mascot character, shaped like a small robot, big round shiny eyes, a small sticker on its body, main color #10B981, holding a tiny laptop and a blank round badge, accent color #FDE047, code bracket </> symbols and sparkle stars as small floating symbols around it, in #FDE047. bold flat vector illustration, simple geometric shapes, limited brand palette, crisp edges, no gradients, strong readable silhouette, clean even outlines, two-tone cel shading. It has a curious, cheerful personality, showing a gentle smile, sitting and typing on a laptop. Set on plain #0B1220 background, square 1:1 composition. Illustrated character, not photorealistic. Clean silhouette, centered, full body visible, no text, no letters, no watermark, no logo. Avoid photorealistic rendering or real photos or extra limbs or a cropped head or a busy background.
```

## 1회 · doyun(AI 생성) — 통과 · 재작성 0 · 19초

- **Nibble** — 볼에 잔돈을 모으며 퇴근 후 노트북 앞에서 앱을 만드는 햄스터 / 혼자 만드는 앱 제작기의 축과, 친구처럼 가볍고 편한 말투를 무난하게 담았다  
  `animal/hamster/flat/clean/flat` · 소품 laptop, coffee · 상징 leaf, spark · 성격 cheerful, curious · 색 secondary/primary
- **Memo** — 돈 관리가 귀찮아 졸린 눈으로 시큰둥하게 버티는 가계부 메모지 / 돈 관리를 귀찮아하는 직장인의 마음을 대신하고, 만들고 지운 일을 솔직히 털어놓는 말투를 따랐다  
  `object/note/sticker/bold/cel` · 소품 pencil, coffee · 상징 cloud, heart · 성격 grumpy, calm · 색 accent/primary
- **Hoard** — 보물 대신 지운 기능 쪽지와 가계부를 끌어안고 지키는 아기 용 / 기능 제작기와 지운 기능 노트를 과감한 그림체로 보여 주되, 앱 광고 대신 기록하는 모습에 맞췄다  
  `creature/dragon/riso/sketchy/grain` · 소품 book, badge · 상징 chart, bolt · 성격 nerdy, playful · 색 primary/secondary

첫 안의 조립된 프롬프트(캐릭터 한 장):

```
an original animal mascot character, shaped like a hamster, big round shiny eyes, rosy cheek blush, main color #F2B84B, wearing a hoodie in #1F2A44, holding a tiny laptop and holding a coffee cup, accent color #1F2A44, small leaf sprouts and sparkle stars as small floating symbols around it and as a small patch on its outfit, in #1F2A44. bold flat vector illustration, simple geometric shapes, limited brand palette, crisp edges, no gradients, strong readable silhouette, clean even outlines, flat colors without shading. It has a cheerful, curious personality, showing a gentle smile, sitting and typing on a laptop. Set on plain #FAF7F0 background, square 1:1 composition. Illustrated character, not photorealistic. Clean silhouette, centered, full body visible, no text, no letters, no watermark, no logo. Avoid photorealistic rendering or real photos or extra limbs or a cropped head or a busy background.
```

## 1회 · seoyeon(AI 생성) — 통과 · 재작성 0 · 16초

- **Mochi** — 볼 가득 디저트를 물고 직접 먹어 본 뒤 엄지로 판정해 주는 햄스터 / 두 번 가 보고 갈지 말지 결론부터 알려 주는 판정 리뷰 축을 친근하게 담은 무난한 안  
  `animal/hamster/clay/none/soft` · 소품 coffee, badge · 상징 food, heart · 성격 cheerful, curious · 색 secondary/primary
- **Crumb** — 맛없으면 맛없다고 딱 잘라 말하는 시큰둥한 아기 공룡 판정단 / 솔직하게 실망도 말하고 결론부터 짚는 말투 규칙을 캐릭터 성격으로 살린 과감한 안  
  `creature/dino/riso/bold/grain` · 소품 pencil, badge · 상징 food, bolt · 성격 grumpy, confident · 색 accent/primary
- **Sunny** — 주말마다 백팩 메고 동네 디저트 가게를 손으로 지도에 그려 넣는 산책러 / 동네 디저트 지도와 디저트 일상 기록 축, 주말 카페를 찾는 보는 사람을 따랐다  
  `human/slim/storybook/sketchy/grain` · 소품 backpack, pencil · 상징 travel, leaf · 성격 calm, curious · 색 primary/accent

첫 안의 조립된 프롬프트(캐릭터 한 장):

```
an original animal mascot character, shaped like a hamster, big round shiny eyes, rosy cheek blush, main color #F2B8C0, wearing an apron in #B0304A, holding a coffee cup and a blank round badge, accent color #B0304A, fork and spoon icons and small hearts as small floating symbols around it and as a small patch on its outfit, in #B0304A. soft rounded 3D figure like a squishy clay or plush toy, matte pastel materials with gentle subsurface glow, soft diffused lighting and soft contact shadows, cozy and cute mood. It has a cheerful, curious personality, showing a big grin, giving a thumbs up. Set on bright airy #FFF8F0 background, square 1:1 composition. Stylized 3D character, not photorealistic. Clean silhouette, centered, full body visible, no text, no letters, no watermark, no logo. Avoid photorealistic rendering or real photos or extra limbs or a cropped head or a busy background.
```

사람이 읽은 판정은 devlog 에 적는다.
