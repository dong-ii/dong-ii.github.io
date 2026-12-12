/* 2D 애니메이터 작화 포트폴리오(https://dong-ii.github.io/animation)에서만 더 읽는 첫 화면 카드 목록입니다.
   같은 index.html이 animation.html로도 올라가고(publish-assets.txt), 그 주소에서만 이 파일을 읽습니다. AI 작업물 목록은 읽지 않습니다.
   작품 내용은 data/projects.js 그대로이고, 여기서는 첫 화면에 어떤 카드를 어떤 크기로 둘지만 정합니다.
   모양은 assets/home.js의 CARDS와 같습니다. w x h = 칸 수 x 반 줄 수, clip = video/tiles/의 움직이는 카드 영상,
   title = 카드 이름(작품 이름 대신), open gallery = 세부 창에 그림이 여러 장 한꺼번에 줄지어 보이고 아래로 넘겨 봄(12/12 사용자),
   shape = 세부 창을 이 작품 카드와 같은 모양·크기로(Drawing 카드는 납작해서 Acting Reel 창과 같게),
   more = 그 그림들 뒤에 적은 순서대로 이어 붙일 것. 작품 이름이면 그 작품 그림 전부, 작품/그림 이름이면 그 그림 한 장, 같은 그림은 한 번만.
   Drawing 카드는 드로잉 다음에 색이 없는 캐릭터 스케치를 먼저, 그다음 나머지 캐릭터 디자인 11/29 사용자. 12/12에 준 그림도 같은 규칙으로 스케치 5장은 앞, 색 있는 1장은 뒤.
   deploy.ps1이 = 뒤 내용을 JSON으로 읽으므로 이 주석에 대괄호를 쓰지 않습니다. */
window.VERSION_CARDS = [
  { "parts": ["acting-reel"], "cat": "animation", "clip": "acting-reel", "pic": "video/tiles/acting-reel.webp", "w": 2, "h": 3 },
  { "parts": ["asteroid"], "cat": "animation", "clip": "asteroid", "pic": "img/asteroid/scene-moon-s.webp", "w": 1, "h": 2 },
  { "parts": ["snow-goblin"], "cat": "animation", "clip": "snow-goblin", "pic": "img/snow-goblin/scene-forest-s.webp", "w": 1, "h": 2 },
  { "parts": ["drawing"], "title": "Drawing", "more": ["drawing/glaive-seated", "drawing/horn-cup", "drawing/curly-jacket", "drawing/fluffy-hair", "drawing/spear-sketch", "character-design/yunbok-diary-01", "character-design/yunbok-diary-02", "character-design/goblin-kid-01", "character-design/goblin-kid-02", "character-design/sixties-kids", "drawing/library-tree", "character-design"], "cat": "drawing", "pic": "img/drawing/drawing-main.webp", "w": 2, "h": 2, "open": "gallery", "shape": "acting-reel" },
  { "parts": ["odie-seoul-inferno"], "cat": "animation", "clip": "odie-seoul-inferno", "pic": "img/odie-seoul-inferno/background-02-s.webp", "w": 2, "h": 3 },
  { "parts": ["circus-wonderland", "circus-world"], "at": [0, 8], "cat": "animation", "clip": "circus", "pic": "img/circus-wonderland/scene-giant-s.webp", "w": 1, "h": 2 },
  { "parts": ["monggae-monggae", "myoya-gokdong"], "at": [0, 5], "cat": "animation", "clip": "monggae-myoya", "pic": "img/monggae-monggae/scene-underwater-s.webp", "w": 1, "h": 2 }
];
