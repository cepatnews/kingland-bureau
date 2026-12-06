# 실시간 사무실 그림 — Higgsfield 없이 쓰기·바꾸기

> 결론부터: **설치에 Higgsfield는 필요 없습니다.** 사무실 그림과 캐릭터가 이미 패키지(`public/office/`)에 들어 있어서, 설치하면 그대로 나옵니다.
> 이 문서는 **그림을 내 취향으로 바꾸고 싶을 때만** 보세요. ChatGPT 이미지, Gemini 같은 무료·일반 도구로 충분합니다.

---

## 1. 세 가지 길

| | 방법 | 이미지 AI | 추천 |
|---|---|---|---|
| **A** | 아무것도 안 하고 기본 그림 그대로 | 필요 없음 | ✅ 대부분 이걸로 충분 |
| **B** | 오피스 화면 위쪽의 **📐 도면** 보기만 쓰기 (코드로 그린 도면) | 필요 없음 | 그림 없이 가볍게 쓰고 싶을 때 |
| **C** | 그림을 내 것으로 새로 만들기 | ChatGPT 이미지 / Gemini 등 | 회사 분위기에 맞추고 싶을 때 |

## 2. 어떤 이미지 AI를 쓸까 (C를 고른 경우)

핵심 조건 하나: **"기존 그림을 첨부하고 이 부분만 바꿔 줘"가 되는 도구**여야 합니다. (처음부터 새로 그리면 방 배치가 매번 달라집니다.)

| 도구 | 그림 첨부 후 수정 | 비고 (무료 한도는 자주 바뀌니 화면에서 확인) |
|---|---|---|
| **Gemini 앱 (Nano Banana)** | ✅ 가장 잘함 | 나머지는 그대로 두고 일부만 바꾸는 데 강합니다. 무료로 시작하기 좋습니다. |
| **ChatGPT 이미지** | ✅ | 배치와 글자 제한을 잘 지킵니다. 무료는 하루 몇 장 정도입니다. |
| Google Flow / Whisk | 일부 | Flow는 영상 도구라 이 용도에는 Gemini 앱이 낫습니다. |
| Bing Image Creator, Leonardo, Firefly | 약함 | 새로 그리기는 되지만 부분 수정은 약합니다. |

> 무료 한도가 모자라면 하루 쉬었다가 이어 하거나, 다른 도구로 번갈아 쓰세요. 한 장이 마음에 들 때까지 2~4번 다시 뽑는 것이 보통입니다.

## 3. 그림 규격 (꼭 지키기)

| 파일 | 내용 |
|---|---|
| `public/office/office-bg.webp` | 평면(위에서 내려다본) 1층 |
| `public/office/office-3d.webp` | 입체(비스듬히 내려다본 디오라마) 1층 |
| `public/office/office-2f.webp` | 평면 2층 (한강 패티오) |
| `public/office/office-2f-3d.webp` | 입체 2층 |

- 크기 **1024 × 640** (가로:세로 = 16:10), 형식 **webp**
- 도구가 다른 크기로 주면 AI 코딩 도구(Claude Code)에게 "1024×640 webp로 맞춰서 저 위치에 넣어 줘"라고 하세요. 같은 이름으로 덮어쓰면 됩니다.
- 그림에는 **사람·글자·라벨이 없어야** 합니다. 직원은 앱이 위에 따로 그립니다.

## 4. 1층 그림 만들기 (순서 그대로)

### 4-1. 기준 그림 준비 (평면 도면 스크린샷)
1. 앱을 켜고 **오피스 → 📐 도면** 보기로 바꿉니다.
2. 사무실 지도 부분만 화면 캡처합니다. (이게 "방 배치 기준 그림"입니다.)

### 4-2. 평면 그림 — 기준 그림을 첨부하고 이 문구를 보냅니다
```text
Redraw the reference floor plan as a cozy, slightly stylized top-down (straight overhead, orthographic, no perspective tilt) illustration of a modern open-plan tech office. KEEP THE EXACT LAYOUT, positions and proportions of the reference: every room, table, chair circle and object must stay in the same place so it lines up pixel-for-pixel. Left column: a glass-walled large meeting room on top with a long wooden table and chairs around it (one golden head chair at the top end), and a glass-walled small meeting room below with a round wooden table and 6 chairs. Center: a dark charcoal carpet open floor with NO partitions or cubicle walls; two long shared black desks (top one with a thin red-orange edge accent, bottom one with a thin blue edge accent) with monitors glowing soft blue and office chairs on both sides; between them a small black lead desk with a gold edge, a round wooden discussion table with stools and a whiteboard; a narrow dashed-outline desk with 3 empty chairs at top right of the floor; exposed-ceiling linear light strips seen from above; a printer and potted plants. Right column: a warm wooden-floor pantry on top with a counter, espresso machine, colorful mugs, fridge and a round snack table, and a wooden-floor lounge below with an L-shaped terracotta sofa, a soft rug, beanbags and a white daybed. Clean, warm, game-like illustration, soft shadows, muted dark office tones contrasted with warm wood. NO people, NO characters, NO text, NO letters, NO labels.
```
→ 결과를 `office-bg.webp`로 저장 (규격은 3번).

### 4-3. 입체 그림 — **4-2에서 만든 평면 그림**을 첨부하고 이 문구를 보냅니다
```text
Redraw the reference office as a charming 3D diorama illustration seen from a high-angle three-quarter view (camera in front, tilted about 55 degrees down, slight perspective), like a cutaway dollhouse: the front wall is removed so the whole interior is visible, the back wall and side walls are visible with height (windows with city view on the back wall, shelves, wall art), furniture has visible depth, volume and soft shadows. KEEP THE SAME ROOM ARRANGEMENT as the reference, left to right and back to front: left column = glass-walled large meeting room at the back (long wooden table with chairs on both sides and one golden head chair at the far end) and glass-walled small meeting room at the front (round wooden table with 6 chairs); center = dark charcoal carpet open floor with NO partitions: a long shared black desk at the back row (red-orange edge accent, monitors, chairs on both sides, one stool at its left end), in the middle a small black lead desk with gold edge plus a round wooden discussion table with stools and a whiteboard, a long shared black desk at the front row (blue edge accent, same chairs), and a narrow empty desk with 3 empty chairs at the back right of the floor; right column = warm wooden pantry at the back (counter, espresso machine, colorful mugs, fridge, round snack table) and wooden lounge at the front (L-shaped terracotta sofa, rug, beanbags, white daybed). The office fills the whole frame edge to edge, rectangular floor, warm cozy game-like 3D render style (like a polished mobile tycoon game), soft global illumination. NO people, NO characters, NO text, NO letters, NO labels.
```
→ 결과를 `office-3d.webp`로 저장.

### 4-4. 일부만 바꾸고 싶을 때 (예: 휴게실 크기, 가구)
기존 그림을 첨부하고 이 형식으로 보내면 나머지는 그대로 둡니다.
```text
Edit this exact [top-down / 3D diorama] office illustration. Keep EVERYTHING pixel-identical (all rooms, desks, chairs, positions, colors, style, framing) EXCEPT [바꿀 부분을 영어로, 예: the bottom-right lounge room: shrink it to the upper half and add a wooden staircase in the lower half]. Same style. NO people, NO text, NO letters.
```

## 5. 직원 자리 좌표 다시 맞추기 (그림을 바꿨다면 꼭)

새 그림은 의자 위치가 조금씩 다릅니다. 직원이 의자에 정확히 앉으려면 좌표를 다시 재야 합니다. 직접 하지 말고 Claude Code에 이렇게 말하세요.

```text
public/office/ 의 office-bg.webp(평면)와 office-3d.webp(입체)를 내가 새로 바꿨어.
lib/office-scene.ts 의 ART_LAYOUT, ISO_LAYOUT 좌표를 새 그림의 의자·책상·소파 위치에 맞게 다시 재서 고쳐 줘.
(2층 그림을 바꿨다면 각 레이아웃 안의 f2 좌표 — 안마의자·카페·베란다·영화관 자리 — 도 같이.)
- 각 자리에 빨간 점을 찍은 확인용 이미지를 만들어서, 점이 의자 위에 정확히 있는지 같이 보여 줘.
- 맞지 않는 자리는 고친 다음 다시 확인해 줘.
```
> 좌표가 틀리면 직원이 의자 옆이나 책상 위에 떠 있는 것처럼 보일 뿐, 앱 동작에는 문제가 없습니다. 맞을 때까지 반복하면 됩니다.

## 6. 캐릭터(직원 그림)

- 14개가 이미 들어 있습니다 (`public/office/agents/*.webp`, 128×128, 배경 투명. 키링 2개 포함). 직원 이름이 `VLagent` 같은 형식이면 자동으로 맞는 그림이 붙고, 나머지는 새싹 인턴 그림이 붙습니다.
- **새로 만들 필요는 거의 없습니다.** 정 바꾸고 싶다면 아래 문구로 한 장에 12개를 그리게 한 뒤, Claude Code에 "이 이미지를 4×3 칸으로 잘라서 배경을 지우고 128×128 webp로 저장해 줘"라고 하면 됩니다.
```text
A sprite sheet of 12 cute round blob mascot characters for an office game, arranged in an exact 4 columns x 3 rows grid, each character centered in its own equal cell with generous empty space between them, all facing the viewer, same size and same simple flat-shaded cartoon style, small dot eyes, soft shading, thin dark outline. Plain flat white background, no grid lines, no text, no letters.
Row 1: (1) green pickle-shaped commander blob wearing a small gold crown; (2) green pickle blob wearing a red-orange scarf; (3) green pickle blob wearing a blue scarf; (4) tiny pale-green sprout intern blob with a leaf on its head.
Row 2 (red-orange team): (5)-(8) four different blobs, each with a red-orange accent and a different small item.
Row 3 (blue team): (9)-(12) four different blobs, each with a blue accent and a different small item.
```
> ChatGPT·Gemini 무료 화면에서는 "투명 배경"이 안 되는 경우가 많아서 **흰 배경**으로 뽑고, 배경 지우기는 Claude Code가 합니다.

## 7. 2층 한강 패티오 그림

2층은 평면·입체 두 장입니다 (`office-2f.webp`, `office-2f-3d.webp`). 1층과 같은 방식으로, **1층 그림을 함께 첨부**해서 화풍을 맞춥니다.

**평면 2층** — 첨부: ① 1층 도면 스크린샷(배치 기준), ② 만들어 둔 1층 평면 그림(화풍 기준)
```text
Draw the SECOND FLOOR of the same office as a top-down (straight overhead, orthographic) illustration, in exactly the same art style, colors and quality as the second reference (the first floor). Follow the LAYOUT of the first reference (floor plan) exactly so positions line up: TOP strip = panoramic view of Seoul's Han River at golden hour seen beyond a glass railing (river water, a long bridge, city skyline on the far bank). LEFT HALF below = an open-air rooftop veranda patio on warm wooden decking: two large cream canvas tarp/sail canopies stretched over it on poles (shelter from rain), outdoor sofas with cushions, small round coffee tables, terracotta lounge cushions, potted plants along the glass railing facing the river. RIGHT HALF below = an indoor glass-walled staff lounge on wood floor: in its upper part a row of 4 premium massage chairs facing the river view, in its lower part a staff cafe with a coffee bar counter (espresso machine, colorful mugs) and small round standing tables, plants. BOTTOM-RIGHT corner = the top of a wooden staircase coming up from the first floor. A glass partition with an opening between the veranda and the indoor lounge. Clean, warm, cozy, game-like illustration with soft shadows. NO people, NO characters, NO text, NO letters, NO labels.
```

**입체 2층** — 첨부: ① 위에서 만든 2층 평면 그림, ② 1층 입체 그림
```text
Redraw the FIRST reference (a top-down second-floor rooftop patio) as a charming 3D diorama illustration with EXACTLY the same camera angle, cutaway-dollhouse framing, side walls, lighting and cozy game-like 3D render style as the SECOND reference (the first floor in 3D). KEEP THE SAME LAYOUT as the first reference: across the back (top) a glass railing with a wide panoramic view of Seoul's Han River at golden hour (river, long lit bridge, city skyline) instead of a back wall; left half = open-air wooden deck veranda with two large cream canvas tarp/sail canopies on poles over two sofas with cushions and round coffee tables, two terracotta benches in front, potted plants along the railing; right half = indoor glass-walled staff lounge on wood floor with a row of 4 dark premium massage chairs facing the river, below them a cafe coffee bar counter (espresso machine, colorful mugs) and small round standing tables; front-right corner = top of the wooden staircase coming up from below with handrail; glass partition between veranda and indoor lounge. The scene fills the frame edge to edge. NO people, NO characters, NO text, NO letters.
```

**한강 대신 우리 동네로:** 두 문구의 "Han River … Seoul" 부분만 내 도시 풍경(예: "Busan Gwangan Bridge at sunset", "a calm lake with mountains")으로 바꾸면 됩니다. 롯데월드타워·N서울타워 같은 랜드마크는 이렇게 넣습니다.
```text
Only redraw the skyline strip at the top: on the far bank at sunset, make [랜드마크 이름과 생김새를 영어로] the clear centerpiece. Keep EVERYTHING below the glass railing exactly identical.
```

## 8. 자주 막히는 곳

| 증상 | 해결 |
|---|---|
| 방 배치가 기준 그림과 달라짐 | 문구 앞에 "KEEP THE EXACT LAYOUT … pixel-for-pixel"이 들어 있는지 확인하고, 2~4번 다시 뽑기. 한 번에 한 부분만 수정하는 것이 가장 안정적입니다. |
| 그림에 글자·사람이 생김 | 문구 끝의 "NO people, NO text, NO letters, NO labels"를 확인하고 다시 뽑기 |
| 가로세로 비율이 다름 | Claude Code에게 1024×640으로 맞춰 달라고 하기 (조금 늘려도 괜찮습니다) |
| 직원이 의자에서 벗어나 보임 | 5번 좌표 맞추기를 다시 |
| 무료 한도 소진 | 다른 도구로 바꾸거나 다음 날 이어서. 이미 만든 그림은 그대로 쓰입니다. |
| 그림이 마음에 안 들어 원래대로 | `git checkout -- public/office` (또는 설치 패키지에서 같은 이름 파일 다시 복사) |
