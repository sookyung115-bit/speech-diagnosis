# 스피치 자가진단
보고, 말습관에 대해 자가진단할 수 있는 진단지입니다.


학습자용 진단 웹앱(보고 역량 자가진단 12문항 + 스피치 행동유형 72개 표현)과 비밀번호로 잠긴 관리자 화면입니다.

- 학습자: `https://<배포주소>/`
- 관리자: `https://<배포주소>/admin` (환경변수 `ADMIN_PASSWORD`)
- 저장: Vercel Blob **비공개(private)** 스토어의 `responses/<id>.json`

## 배포 (Windows, PowerShell)

```powershell
cd C:\projects\speech-diagnosis
npm install
git init; git add .; git commit -m "speech diagnosis app"
gh repo create speech-diagnosis --private --source . --push
npx vercel link            # 새 프로젝트 생성
```

Vercel 대시보드 → 프로젝트 → **Storage → Create → Blob → Access: Private** 로 스토어를 만들고 프로젝트에 연결
(`BLOB_READ_WRITE_TOKEN` 자동 등록). 이어서 관리자 비밀번호를 등록하고 운영 배포합니다.

```powershell
npx vercel env add ADMIN_PASSWORD production
npx vercel --prod
```

## 로컬 실행

`.env.local`에 `ADMIN_PASSWORD=...`를 적고 `npm run dev`. Blob 토큰이 없으면 `.data/` 폴더에 저장됩니다.

## 유형 매핑

워크시트 각 행의 4개 표현은 순서대로 O-R(리더형) · O-S(사교형) · I-S(온정형) · I-R(신중형)입니다.
학습자 화면에서는 유형이 드러나지 않도록 행마다 보기 순서를 섞어 보여줍니다.
