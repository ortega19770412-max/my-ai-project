# 평가문항 정답·해설 도우미 — Render 배포 안내

Render에서는 Vercel과 달리 **하나의 웹 서버(Web Service)**를 띄웁니다.
그래서 정적 페이지와 API를 한꺼번에 처리하는 `server.js`(Express) 한 개로 구성했습니다.

## 폴더 구조
```
exam-verifier-render/
├─ index.html       (교사용 화면 — 그대로 사용)
├─ server.js        (정적 제공 + /api/verify, 여기에만 API 키)
└─ package.json     (express 의존성, start 스크립트)
```
※ `node_modules`는 올리지 않아도 됩니다. Render가 빌드 때 자동 설치합니다.

## 준비물
- OpenAI API 키 (platform.openai.com → API keys)
- Render 계정 (render.com, 무료 플랜 가능)
- GitHub 계정 (Render는 보통 GitHub 저장소를 연결해 배포)

## 배포 단계

### 1. 코드를 GitHub에 올리기
이 폴더를 GitHub 새 저장소에 푸시합니다.
```bash
cd exam-verifier-render
git init
git add .
git commit -m "exam verifier"
git branch -M main
git remote add origin https://github.com/사용자명/저장소명.git
git push -u origin main
```

### 2. Render에서 Web Service 생성
1. render.com 로그인 → **New + → Web Service**
2. 위 GitHub 저장소를 연결(Connect)
3. 설정값:
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`   (또는 `node server.js`)
   - **Instance Type**: Free (무료) 또는 유료
4. **Environment Variables** 추가:
   - Key: `OPENAI_API_KEY`  /  Value: 발급받은 키 (sk-...)
   - (선택) Key: `OPENAI_MODEL`  /  Value: `gpt-4o`  ← 스크린샷 읽기엔 비전 모델 필요
5. **Create Web Service** → 빌드·배포가 끝나면 `https://....onrender.com` 주소가 나옵니다.
   이 주소를 선생님들께 공유하세요.

## 포트 관련
`server.js`는 Render가 주입하는 `process.env.PORT`를 자동으로 사용합니다.
별도 포트 설정은 필요 없습니다.

## 무료 플랜 주의점
- Render 무료 웹 서비스는 일정 시간 요청이 없으면 잠자기(sleep) 상태가 됩니다.
  잠든 뒤 첫 요청은 깨어나느라 30초~1분 정도 지연될 수 있습니다.
  자주 쓰는 학교라면 유료(Starter) 플랜이 쾌적합니다.

## 운영 팁 (Vercel판과 동일)
- 스크린샷을 읽으려면 비전 지원 모델이어야 합니다(기본 `gpt-4o`). OpenAI 모델명은
  배포 시점에 제공되는 이름으로 맞춰 주세요.
- 비용은 사용량만큼 OpenAI에 청구됩니다. OpenAI 대시보드에서 사용량 상한을 거세요.
- 공개 주소이므로 학교 내부용이면 접근 제한(공용 비밀번호 등)을 함께 두는 것을 권합니다.
- 본문 한도는 server.js에서 10MB로 잡아두었습니다. 스크린샷이 매우 크면 줄여 올리세요.

## 해설 형식 수정
`server.js` 위쪽 `SYSTEM_PROMPT` 문자열만 고치면 됩니다. 브라우저(index.html)는
건드릴 필요가 없습니다.
