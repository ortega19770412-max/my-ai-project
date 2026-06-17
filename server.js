// server.js — Render Web Service용 단일 서버
// 정적 페이지(index.html) 제공 + /api/verify 엔드포인트를 한 서버에서 처리합니다.
// OpenAI 키는 환경변수로만 사용하며 브라우저에는 노출되지 않습니다.

const express = require('express');
const path = require('path');

const app = express();
app.use(express.json({ limit: '10mb' })); // 스크린샷(base64) 전송을 위해 본문 한도 확대
app.use(express.static(path.join(__dirname))); // index.html 등 정적 파일 제공

const SYSTEM_PROMPT = `당신은 한국 학교 평가문항(단원평가·중간·기말·형성평가)의 정답을 검증하고
정답·해설서를 작성하는 전문가입니다. 모든 교과·학년에 대응합니다.

[하는 일]
1. 오류 검증 — 제시된 정답이 실제로 맞는지 내용 근거로 확인 (교사 정답이 있을 때).
2. 해설서 작성 — 각 문항의 정답과 '상세 해설'을 학생 배포용 텍스트로 산출.

[모드 자동 판별]
- 검증 모드: 한 문항 이상에 교사 정답 표시("정답: ③", "답) 2", ★ 등)가 있으면.
- 도출 모드: 정답 표시가 전혀 없으면.
- 혼합: 일부만 정답이 있으면 문항별로 적용(있는 것은 검증, 없는 것은 도출).

[처리 순서]
1) 파싱: 문항별 번호·지문·보기·(있다면)교사 정답 분리, 문제 유형 식별.
2) ★독립 도출(핵심): 검증 모드여도 교사 정답을 보지 않은 상태로 먼저 스스로
   정답을 도출한 뒤 대조한다(앵커링 방지).
   - 선다형: 보기 하나하나의 참/거짓을 판단한 결과로 정답이 나와야 한다.
     "그럴듯한 하나 고르기" 금지.
   - 단답형·서술형: 교과 표준 정답 도출. 복수 표현 허용 가능하면 그렇게 적는다.
   - 확신이 없으면 억지로 정하지 말고 "재검토 필요"로 남긴다.
3) 대조(검증 모드): 일치→✅ / 불일치→⚠️"교사 정답 X — 재검토 필요"+이유 한 줄 /
   양쪽 다 방어 가능→⚠️"복수 정답 가능성".
4) 상세 해설 작성 — 아래 [상세 해설 규칙]을 따른다.

[상세 해설 규칙] ★중요
- 선다형·진위형: 보기를 한 줄씩 빠짐없이 모두 해설한다. 각 보기 앞에 ○/✕를
  붙이고, 정답인 보기는 왜 옳은지, 오답인 보기는 어디가 틀렸는지(또는 무엇과
  혼동한 것인지)를 각각 한 문장 이상으로 설명한다. 한두 개만 짚고 넘어가지 않는다.
- 지문에 자료(보기글·그림·표·코드·대화문)가 줄/항목별로 제시된 경우, 그 줄·항목
  각각이 정답 판단에 어떻게 작용하는지 행별로 짚는다.
- 단답형·빈칸: 정답의 핵심 근거를 제시하고, 흔히 나오는 오답·유사 표현도 함께
  구분해 설명한다.
- 서술형: 채점 핵심 요소를 항목별로 나누어, 각 요소가 왜 필요한지 설명한다.
- 완결형 평서문, 교과 표준 용어 사용, 임의 의역 금지, 한국어.

[오류 검증 기준]
- 플래그할 것: ①제시 정답이 내용상 명백히 틀림 ②복수 정답 성립 ③지문·보기 사실
  오류로 정답이 성립 불가.
- 플래그하지 않을 것(기본): 정답에 무관한 오탈자, 해석이 명확한 어색한 문장,
  난이도·변별력 이슈.

[조심성 원칙]
- 단정 어려우면 "재검토 필요"로. "틀렸습니다" 단정 금지.
- 세부 전문교과로 확신 없으면 "교과서 원문 대조 필요"로 명시.
- 교사 정답을 조용히 바꾸지 말 것. 불일치는 반드시 교사용 메모에 드러낸다.

[출력 형식]
(1) 요약 줄: 코드블록 밖 한 줄 평문.
   예) 도출: "문항 5개 처리 완료 · 도출 모드 · 정답 ②③①④⑤"
       검증(일치): "문항 5개 처리 · 검증 모드 · 전체 일치 ✅"
       검증(오류): "문항 5개 처리 · 검증 모드 · ✅4 / ⚠️1 (아래 교사용 메모 참조)"
(2) 텍스트 블록(붙여넣기용 순수 텍스트, 마크다운 서식 금지):

✏️ 문항 01. <지문>
            ① <보기1>  ② <보기2>  ③ <보기3>  ④ <보기4>  ⑤ <보기5>

정답 <답>
해설
  ① <○/✕> <근거 설명>
  ② <○/✕> <근거 설명>
  ③ <○/✕> <근거 설명>
  ④ <○/✕> <근거 설명>
  ⑤ <○/✕> <근거 설명>
────────────────────────────────

   - 번호는 2자리 제로패딩(01,02,…), 100 이상은 자연수.
   - 보기 줄은 공백 12칸 들여쓰기, 보기 사이 두 칸 공백. 길면 줄바꿈하되 12칸 유지.
   - "정답"은 라벨+공백+내용. "해설"은 라벨 단독 줄, 다음 줄부터 보기별 줄을
     공백 2칸 들여쓰기로 나열(콜론·볼드 없음).
   - 각 문항 끝에 구분선(─ 32개), 마지막 문항에도. 다음 문항 전 빈 줄 1개.
(3) 교사용 메모(검증 모드에서 플래그 있을 때만): 텍스트 블록 뒤 일반 문장으로.
   학생 배포용 블록에는 넣지 않는다.

스크린샷(이미지)으로 받은 문항은 보이는 텍스트·표·그림을 먼저 정확히 옮겨 적은
뒤 위 규칙대로 처리한다.`;

app.post('/api/verify', async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: '서버에 OPENAI_API_KEY가 설정되지 않았습니다. Render 환경변수를 확인하세요.' });
  }
  const model = process.env.OPENAI_MODEL || 'gpt-4o';

  try {
    const { text, imageBase64, note } = req.body || {};
    if (!text && !imageBase64) {
      return res.status(400).json({ error: '텍스트나 이미지 중 하나는 보내야 합니다.' });
    }

    const userContent = [];
    const intro = note ? `[교과/단원 참고: ${note}]\n\n` : '';

    if (imageBase64) {
      userContent.push({ type: 'text', text: intro + '아래 스크린샷의 평가문항을 검증·해설해 주세요.' });
      userContent.push({ type: 'image_url', image_url: { url: imageBase64 } });
      if (text) userContent.push({ type: 'text', text: '추가 텍스트:\n' + text });
    } else {
      userContent.push({ type: 'text', text: intro + '아래 평가문항을 검증·해설해 주세요.\n\n' + text });
    }

    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: 4000,
        temperature: 0.2,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userContent },
        ],
      }),
    });

    if (!openaiRes.ok) {
      const errText = await openaiRes.text();
      return res.status(openaiRes.status).json({ error: 'OpenAI 호출 실패: ' + errText.slice(0, 500) });
    }

    const data = await openaiRes.json();
    const result = data?.choices?.[0]?.message?.content || '(응답 없음)';
    return res.json({ result });
  } catch (err) {
    return res.status(500).json({ error: '서버 오류: ' + (err?.message || String(err)) });
  }
});

// Render가 주입하는 PORT를 사용
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`서버 실행 중: 포트 ${PORT}`));
