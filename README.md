# grandpark-community

**롯데캐슬그랑파르크 공간 구성 도구**

작은도서관과 스터디룸의 평면도·3D 배치, 가구 후보, 매트 수량과 구매 견적을 관리합니다.

처음 열면 **둘러보기**로 화면별 사용법을 볼 수 있고, 상단 **사용 안내**에서 다시 시작할 수 있습니다. 휴대폰에서는 하단 공간 메뉴, 접을 수 있는 견적, 도면 확대와 가구 이동 버튼이 표시됩니다.

## 내 컴퓨터에서 실행하기

1. Python 3.10 이상을 설치하고 ZIP을 모두 풉니다.
2. Windows에서는 `run-windows.cmd`를 더블클릭합니다. 또는 아래처럼 `server.py`가 있는 폴더에서 서버를 실행합니다.

   - Windows PowerShell 또는 명령 프롬프트

     ```powershell
     py -3 server.py
     ```

   - macOS 또는 Linux 터미널

     ```sh
     python3 server.py
     ```

3. 브라우저에서 <http://127.0.0.1:3000/>를 엽니다. 서버를 종료하려면 실행 창에서 Ctrl+C를 누릅니다.

Python 표준 라이브러리와 동봉된 Three.js를 사용합니다. 별도의 패키지 설치는 필요 없습니다. 상품 링크 자동 조회에는 인터넷 연결이 필요합니다.

## 기존 배치와 견적 옮기기

기존 미리보기 화면에서 **견적 백업 → 백업 내려받기**로 JSON 파일을 받습니다. 로컬 화면에서 **견적 백업 → 파일에서 복원**을 눌러 그 파일을 선택합니다. 현재 작업 중인 배치, 저장한 배치안, 견적, 앱에 추가한 현장 사진이 백업에 포함됩니다.

## 나중에 Render와 Supabase로 배포하기

`server.py`와 같은 폴더에 `index.html`, `assets/`, `vendor/`가 있도록 소스를 올린 뒤, Render에서 Python **Web Service**로 설정합니다.

- Build Command `python -m compileall -q .`
- Start Command `python server.py --host 0.0.0.0 --port "$PORT"`

이 버전은 편집 내용을 브라우저에 저장합니다. 여러 사람이 같은 배치안을 열고 수정하려면 Supabase 공동 저장소와 접근 권한을 연결해야 합니다.
