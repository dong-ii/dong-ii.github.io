/* AI 작업물도 들어간 포트폴리오(첫 주소 https://dong-ii.github.io/)에서 더 읽는 목록입니다.
   같은 index.html이 portfolio.html로도 올라가고(publish-assets.txt), AI 작업물 없는 기본 포트폴리오인
   그 주소(https://dong-ii.github.io/portfolio)에서만 이 파일을 읽지 않습니다.
   작품과 내용은 data/projects.js 그대로이고, 여기 적은 프로젝트에만 세부 화면에 "AI Work" 칸이 더 생깁니다.
   pics: 그림 이름(originals/<프로젝트>/에 넣고 tools/make_web_images.py로 웹용을 만든 것).
   videos: 그림 아래에 소리 없이 반복되는 영상 이름(video/<프로젝트>/<이름>.mp4와 첫 장면 .webp, tools/make_page_videos.py의 AI_VIDEOS로 만든 것).
   deploy.ps1이 = 뒤 내용을 JSON으로 읽으므로 이 주석에 중괄호나 슬래시 두 개 주석을 쓰지 않습니다. */
window.AI_WORKS = {
  "odie-seoul-inferno": {
    "pics": ["ai-s4e1-c07", "ai-s4e1-c22", "ai-s4e1-c11a", "ai-s4e1-c29a", "ai-s4e1-c29-01", "ai-s4e2-c04a", "ai-s4e8-c23a"],
    "videos": ["ai-s4e2", "ai-s4e3", "ai-s4e5", "ai-s4e6"]
  }
};
