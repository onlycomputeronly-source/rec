# 용산철도고등학교 철도전자통신과 홈페이지

**대표 문구:** 레일 위에 내일이 있고 레일 위에 내 일이 있다.  
**영문 학과명:** Railroad Electronic Communication  
**메인 컬러:** `#182033` / **서브 컬러:** `#FFFFFF`

정적 웹사이트(HTML/CSS/JavaScript)이며 GitHub Pages에 배포할 수 있습니다. 게시물·갤러리·자료실과 다중 관리자 기능은 Supabase를 사용합니다.

## 폴더 구성

- `index.html` — 메인 페이지
- `about.html`, `education.html`, `life.html`, `career.html`, `news.html`, `resources.html` — 학과 하위 페이지
- `article.html` — 게시물 상세 페이지
- `admin.html` — 관리자 페이지
- `assets/css/style.css` — 공통 디자인 및 반응형 스타일
- `assets/js/config.js` — Supabase 프로젝트 설정
- `assets/js/` — 공통 UI, 데이터 조회, 관리자 기능
- `assets/images/yongsan-rail-high-school-logo.webp` — 제공받은 원본 색상 로고(투명 배경)
- `assets/images/yongsan-rail-high-school-logo-light.webp` — 어두운 배경에서 식별되도록 밝은 색으로 변환한 로고(투명 배경)
- `supabase/schema.sql` — 테이블·권한·스토리지 설정 SQL

## 1. Supabase 연결

1. Supabase에서 프로젝트를 새로 만듭니다.
2. 대시보드의 **SQL Editor**에서 `supabase/schema.sql` 파일 전체를 실행합니다.
3. **Project Settings → API**에서 Project URL과 anon/public key를 확인합니다.
4. `assets/js/config.js` 파일의 빈 값에 두 정보를 입력합니다.

```js
window.REC_CONFIG = {
  supabaseUrl: "https://YOUR_PROJECT.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_PUBLIC_KEY"
};
```

브라우저 코드에는 anon/public key만 입력하세요. `service_role` 키는 절대 GitHub에 올리거나 `config.js`에 넣으면 안 됩니다. 데이터 접근은 SQL에 정의한 RLS 정책으로 제어합니다.

## 2. 최초 최고 관리자 지정

1. 사이트를 배포한 뒤 `/admin.html`에 접속합니다.
2. **새 계정 등록**에서 본인의 계정을 만듭니다.
3. Supabase Auth에서 이메일 인증이 필요한 경우 메일 인증을 완료합니다.
4. Supabase SQL Editor에서 아래 SQL의 이메일을 본인 계정으로 바꾸어 실행합니다.

```sql
update public.profiles
set role = 'super_admin'
where id = (
  select id from auth.users
  where email = 'YOUR_EMAIL@example.com'
);
```

5. 관리자 페이지에 다시 로그인합니다. 이제 구성원 권한 관리 메뉴가 표시됩니다.

## 3. 여러 관리자 추가

각 관리자가 `/admin.html`에서 자신의 계정을 가입하도록 합니다. 가입 직후 권한은 자동으로 `viewer(열람자)`로 생성됩니다. 최고 관리자가 **관리자·구성원** 메뉴에서 필요한 계정의 권한을 `editor`, `admin` 또는 `super_admin`으로 변경하면 됩니다.

| 역할 | 권한 |
|---|---|
| 열람자 | 공개 홈페이지 열람. 관리자 기능 사용 불가 |
| 편집자 | 게시물·사진·자료 등록 및 수정 |
| 관리자 | 등록·수정·삭제 |
| 최고 관리자 | 전체 관리 및 구성원 권한 지정 |

누구나 계정을 만들 수 있도록 화면을 구성했지만, 가입만으로 편집 권한이 부여되지는 않습니다. 권한 변경은 최고 관리자만 할 수 있습니다.

## 4. GitHub Pages 배포

1. 이 폴더 안의 파일과 폴더를 GitHub 저장소 최상위(root)에 업로드합니다.
2. GitHub 저장소의 **Settings → Pages**로 이동합니다.
3. 배포 소스를 `Deploy from a branch`로 선택합니다.
4. 브랜치를 `main`, 폴더를 `/ (root)`로 지정하고 저장합니다.
5. 배포가 끝나면 `https://계정명.github.io/저장소명/`에서 확인합니다.

`config.js`의 Supabase 주소와 키를 먼저 입력한 뒤 업로드하는 편이 좋습니다. 변경 후 브라우저 캐시 때문에 바로 반영되지 않으면 강력 새로고침(Ctrl+F5)을 해주세요.

## 5. 콘텐츠 운영

- 공지사항·학과 뉴스: 관리자 페이지의 **공지·뉴스**에서 작성합니다.
- 학과 활동 사진: **사진 갤러리**에서 이미지 파일 또는 공개 이미지 URL을 등록합니다.
- 자료실: 공개 가능한 파일을 학교에서 승인한 위치나 안정적인 파일 호스팅에 올린 뒤 링크를 등록합니다.
- 공개 체크를 해제한 게시물은 일반 방문자에게 노출되지 않습니다.

사진 저장소는 SQL에서 `department-media` 버킷으로 생성합니다. 이미지 업로드 허용 형식은 JPG, PNG, WEBP이며 최대 5MB입니다.

## 6. 게시 전 확인 사항

이 첫 버전에는 학과의 공식 교육과정표, 교과목명, 학과 연혁, 실제 활동 사진과 연락처가 제공되지 않아 임의로 확정하지 않았습니다. 해당 정보는 학교·학과에서 확인한 자료로 교체해 주세요. 학교 로고와 학교 명칭을 외부 공개 사이트에 사용하는 경우 학교 담당 교사의 검토와 공개 승인을 먼저 받는 것을 권장합니다.

또한 학교 공식 홈페이지와 혼동되지 않도록 운영 주체와 문의 경로를 푸터에 명확히 표시해 주세요.


## 7. 문의·상담하기 설정

문의 창은 공통 상단 메뉴에 표시되며, 접수 내용은 Supabase `contact_inquiries` 테이블에 저장됩니다. 관리자 페이지의 **문의·상담** 메뉴에서 내용을 확인하고 처리 상태를 변경할 수 있습니다.

1. Supabase SQL Editor에서 `supabase/schema.sql`의 8번 문의 테이블 SQL을 실행합니다(기존 전체 스키마를 이미 적용했다면 8번 블록만 실행).
2. 이메일 알림은 Supabase Edge Function `notify-contact`와 Resend를 사용합니다. Supabase CLI로 함수를 배포한 뒤 다음 secrets를 설정하세요.
   - `RESEND_API_KEY`: Resend API 키
   - `CONTACT_NOTIFY_EMAIL`: 문의 알림을 받을 담당자 이메일
   - `CONTACT_FROM_EMAIL`: Resend에서 인증한 발신 이메일(예: `학과 문의 <notice@your-domain.kr>`)
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase 서버 측 service role 키(Edge Function secret에만 저장하며 브라우저 코드나 GitHub 파일에는 절대 넣지 않습니다.)
3. Edge Function을 `notify-contact` 이름으로 배포합니다. `SUPABASE_URL`과 `SUPABASE_ANON_KEY`는 Supabase 함수 환경에서 제공되는 값을 사용합니다.

이메일 설정이 아직 없더라도 문의 데이터는 먼저 저장됩니다. 이 경우 방문자에게 이메일 알림 미설정 안내가 표시되며, 관리자는 관리자 페이지에서 문의를 확인할 수 있습니다. 실제 운영 전에는 개인정보 수집·이용 안내와 보관·파기 기간을 학교 담당자와 검토해 주세요.
