# 청주청호FC 앱 설치 방법

## 1. Firebase 프로젝트 만들기 (무료 Spark 요금제로 충분)
1. https://console.firebase.google.com 에서 프로젝트 추가
2. 프로젝트 설정 > 내 앱 > 웹(</>) 앱 추가 > 나온 설정값(apiKey, authDomain, projectId, appId)을 `firebase-config.js`에 붙여넣기
3. Build > Authentication > 시작하기 > 로그인 방법에서 **익명**과 **이메일/비밀번호** 사용 설정
4. Authentication > 사용자 > 사용자 추가: 사무국장 이메일/비밀번호 등록
5. Build > Firestore Database > 데이터베이스 만들기 (서울 asia-northeast3, 프로덕션 모드)
6. Firestore > 규칙 탭에 아래를 붙여넣고 `사무국장@이메일` 부분을 4번의 이메일로 바꾼 뒤 게시

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() { return request.auth != null && request.auth.token.get('email', '') in ['총괄관리자@이메일', 'secretary@id.cheongho.invalid']; }
    function myMember() { return get(/databases/$(database)/documents/links/$(request.auth.uid)).data.memberId; }
    match /notices/{id} { allow read: if request.auth != null; allow write: if isAdmin(); }
    match /ledger/{id}  { allow read: if request.auth != null; allow write: if isAdmin(); }
    match /photos/{id}  {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.img.size() < 950000;
      allow delete: if isAdmin();
    }
    match /members/{id}    { allow read: if request.auth != null; allow write: if isAdmin(); }
    match /memberKeys/{id} { allow read, write: if isAdmin(); }
    match /files/{id} {
      allow read: if isAdmin();
      allow create, update: if isAdmin() && request.resource.data.data.size() < 990000;
      allow delete: if isAdmin();
    }
    match /contacts/{id} {
      allow read: if request.auth != null && (isAdmin() || exists(/databases/$(database)/documents/links/$(request.auth.uid)));
      allow write: if isAdmin();
    }
    match /settings/{id}   { allow read: if request.auth != null; allow write: if isAdmin(); }
    match /board/{id} {
      allow read: if request.auth != null;
      allow write: if isAdmin();
      allow update: if request.auth != null
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['views'])
        && request.resource.data.views == resource.data.get('views', 0) + 1;
    }
    match /stats/{id} {
      allow read: if request.auth != null;
      allow write: if isAdmin();
      allow create: if request.auth != null && request.resource.data.visits <= 1 && request.resource.data.visitors <= 1;
      allow update: if request.auth != null
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['visits', 'visitors', 'updatedAt'])
        && request.resource.data.visits >= resource.data.visits && request.resource.data.visits <= resource.data.visits + 1
        && request.resource.data.visitors >= resource.data.visitors && request.resource.data.visitors <= resource.data.visitors + 1
        && (request.resource.data.visitors == resource.data.visitors || !exists(/databases/$(database)/documents/visitors/$(request.auth.uid)));
    }
    match /visitDays/{day} {
      allow read: if request.auth != null;
      allow write: if isAdmin();
      allow create: if request.auth != null && request.resource.data.visits <= 1 && request.resource.data.visitors <= 1;
      allow update: if request.auth != null
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['visits', 'visitors', 'day'])
        && request.resource.data.visits >= resource.data.visits && request.resource.data.visits <= resource.data.visits + 1
        && request.resource.data.visitors >= resource.data.visitors && request.resource.data.visitors <= resource.data.visitors + 1;
    }
    match /visitors/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || isAdmin());
      allow create, update: if request.auth != null && request.auth.uid == uid;
    }
    match /receipts/{id} {
      allow read: if request.auth != null;
      allow create: if isAdmin() && request.resource.data.img.size() < 950000;
      allow delete: if isAdmin();
    }
    match /albums/{id} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.thumb.size() < 200000;
      allow update: if isAdmin() && request.resource.data.thumb.size() < 200000;
      allow delete: if isAdmin();
    }
    match /albumPhotos/{id} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.img.size() < 950000;
      allow delete: if isAdmin();
    }
    match /events/{id}     { allow read: if request.auth != null; allow write: if isAdmin(); }
    match /eventFiles/{id} {
      allow read: if request.auth != null;
      allow create, update: if isAdmin() && request.resource.data.data.size() < 990000;
      allow delete: if isAdmin();
    }
    match /links/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || isAdmin());
      allow create, update: if request.auth != null && request.auth.uid == uid
        && get(/databases/$(database)/documents/memberKeys/$(request.resource.data.memberId)).data.last4 == request.resource.data.last4;
    }
    match /rsvp/{id} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null
        && id == request.resource.data.noticeId + '_' + request.resource.data.memberId
        && (isAdmin() || request.resource.data.memberId == myMember());
      allow delete: if request.auth != null && (isAdmin() || resource.data.memberId == myMember());
    }
  }
}
```
7. Authentication > 설정 > 승인된 도메인에 `koalla-glitch.github.io` 추가

## 2. GitHub Pages에 올리기
1. github.com/koalla-glitch 에서 저장소 `cjfc` 생성 (Public)
2. 이 폴더의 파일 전부(index.html, sw.js, manifest.webmanifest, firebase-config.js, 아이콘들)를 업로드
3. 저장소 Settings > Pages > Branch: main / (root) 저장
4. 1~2분 뒤 https://koalla-glitch.github.io/cjfc/ 접속

## 사용
- 사무국장: 우측 상단 "사무국장" 버튼으로 이메일 로그인 > 공지, 출납 기록 작성
- 회원: 접속만 하면 공지, 회비, 사진 열람, 사진 올리기 가능
- 알림: 앱이 열려 있는 동안 미확인 공지를 1시간마다 알림 (처음 한 번 "알림 켜기" 허용 필요)
- 사진은 900px로 줄여 저장해 무료 요금제 안에서 쓰도록 했습니다. 무료 한도(저장 1GiB)가 차면 오래된 사진을 삭제하세요.

## 회원 명단과 본인 확인
- 사무국장: 사무국장 로그인 후 위쪽에 나타나는 "회원" 메뉴(명단 확인, 뒷 4자리 확인, 삭제)에서 엑셀의 이름/전화번호/연령대(40대·50대·60대) 칸을 붙여넣고 (연령대는 명단에서 바로 바꿀 수도 있음) "등록/갱신" (전화번호는 사무국장만 볼 수 있게 저장)
- 회원: 처음 접속할 때 공지 탭 위쪽에서 이름 선택 + 뒷 4자리 입력, 한 번만 하면 그 폰이 기억
- 참석/불참을 누르면 이름으로 기록되고, 공지의 "참석·불참 명단 보기"에서 이름 목록 확인 (사무국장은 미응답자도 표시)

## 대회일정
- 사무국장: "대회일정" 메뉴에서 대회 날짜, 대회명, 주최를 입력하고 상세 일정 문서를 1개 첨부 (700KB 이하, PDF·사진·한글·워드·엑셀 등). 큰 파일은 구글드라이브 등의 링크를 붙여넣기
- 회원: 대회 카드의 "상세 일정 문서 보기"를 누르면 PDF·사진은 새 창에서 열리고, 그 외 문서는 내려받기

## 사진첩
- 같은 행사 사진은 한 번에 최대 20장까지 올리면 한 묶음(앨범)이 됩니다. 첫 번째로 고른 사진이 대표사진이 되어 목록에는 대표사진만 보입니다.
- 묶음을 누르면 대표사진이 크게 나오고 나머지 사진은 아래에 나열되며, 사진을 눌러 크게 볼 수 있습니다.

## 회비 영수증
- 사무국장이 출납 기록에서 "지출"을 고르면 영수증 사진을 최대 5장까지 첨부할 수 있습니다.
- 회비 목록의 해당 지출 옆 "🧾 영수증 N장"을 누르면 사진이 펼쳐지고, 사진을 누르면 크게 볼 수 있습니다.

## 수정
- 사무국장은 공지와 대회 카드의 ✏️ 버튼으로 내용을 고칠 수 있습니다. 공지 수정 때 "수정 내용을 회원에게 다시 알림"을 체크하면 모든 회원에게 다시 새 공지로 표시되고 알림이 갑니다.
- 대회 수정 때는 첨부 문서를 새 파일로 교체하거나 삭제할 수 있습니다.

## 정렬 (최신이 위)
- 공지: 일정 날짜가 늦은(최신) 순, 날짜가 없는 공지는 등록한 시각 기준
- 대회일정: 날짜가 늦은 순, 연도별로 구분
- 회비: 날짜가 늦은 순, 같은 날은 나중에 입력한 것이 위

## 사진 삭제
- 사무국장은 앨범 안에서 대표사진을 뺀 나머지 사진 오른쪽 위의 🗑 버튼으로 한 장씩 삭제할 수 있습니다 (한 번 더 눌러 확인). 대표사진은 앨범 전체를 삭제해야 지워집니다.

## 메뉴 구성
- 공지(맨 앞): 날짜·제목 목록, 제목을 누르면 내용이 펼쳐짐. 사무국장은 글쓰기, 수정, 📌 상단 고정/해제, 삭제 가능. 안 읽은 글은 NEW 표시와 1시간 알림 대상
- 친선경기(예전의 "공지"): 일정, 장소, 참석/불참
- 대회일정, 회비, 사진, (사무국장만) 회원

## 관리자 로그인 (총괄 = 이메일, 사무국장 = 아이디)
- 오른쪽 위 "관리자" 버튼 → 로그인 창에서 "총괄 관리자(이메일)" 또는 "사무국장(아이디)" 탭을 고릅니다. 폰의 비밀번호 저장을 쓰면 다음부터 자동 입력됩니다.
- 총괄: Firebase Authentication에 만든 이메일 계정. 비밀번호 재설정 메일 사용 가능.
- 사무국장: 이메일 대신 아이디(영문 소문자·숫자·. _ - 3~20자). 내부적으로 `아이디@id.cheongho.invalid` 주소로 연결됩니다. Firebase 콘솔 → Authentication → 사용자 추가에서 이메일 칸에 `secretary@id.cheongho.invalid` (아이디가 secretary일 때)와 비밀번호를 넣어 만드세요. 가짜 주소라 재설정 메일은 못 받으니, 비밀번호를 잊으면 총괄이 콘솔에서 비밀번호를 다시 정해 주세요.
- 규칙 파일 firestore.rules 맨 위 isAdmin()의 `'총괄관리자@이메일'`을 총괄의 실제 이메일로 바꾸고, 사무국장 주소(`secretary@id.cheongho.invalid`)가 만든 계정과 같은지 확인한 뒤 게시하세요.
- 로그인하면 회원 메뉴에 "🔑 내 계정" 카드가 나와 비밀번호를 바꿀 수 있습니다.
- 한 번 로그인한 폰은 로그아웃하기 전까지 유지됩니다.

## 회원 전화번호
- 관리자의 "회원" 메뉴 명단에는 전화번호 전체가 보입니다. 일반 회원에게는 본인 확인(이름+뒷 4자리)을 한 경우에만 보입니다.
- 엑셀 불러오기·붙여넣기를 하면 회원 화면용 전화번호(contacts)도 자동 저장되므로 별도의 "반영하기" 버튼은 없습니다. 예전에 등록한 회원은 엑셀을 한 번 다시 불러오면 됩니다.

## 회원 엑셀 불러오기
- 사무국장의 "회원" 메뉴 → "엑셀로 불러오기"에서 청호FC회원명단.xlsx를 선택 (열 순서: name, birth, tel, position, size, number, 첫 줄은 제목이어도 됨)
- 빈 칸은 빈 칸 그대로 저장, 같은 이름은 새 내용으로 덮어쓰기, 엑셀에 없는 회원은 그대로 유지
- 연령대는 birth의 출생 연도로 자동 계산 (기준은 회원 명단 아래에 표시): 1~6월 60대 ≥59 / 50대 ≥49, 9~12월 60대 ≥58 / 50대 ≥48 (7~8월은 1~6월 기준, 40대는 ≥39 / ≥38)
- 번호(number)는 이름 옆 동그라미, position·size는 연령대 뒤에 표시

## 연령대 방식 (전국대회 / 충청북도)
- Y = 현재 연도 − 출생 연도. 사무국장 "회원" 메뉴의 "연령대 구분 기준"에서 방식을 고르면 모든 화면(회원 명단, 참석 명단)에 반영됩니다.
- 전국대회 방식(연중 동일): 60대 Y≥60 (전반 <65, 후반 ≥65), 50대 Y≥50 (전반 <55, 후반 ≥55), 40대 Y≥40 (전반 <45, 후반 ≥45)
- 충청북도 방식: 1~6월 60대 Y≥59 (전반 <64, 후반 ≥64), 50대 Y≥49 (<54 / ≥54), 40대 Y≥39 (<44 / ≥44) · 7~12월은 모두 1씩 내려가 60대 Y≥58 (<63 / ≥63), 50대 Y≥48 (<53 / ≥53), 40대 Y≥38 (<43 / ≥43)
- 동명이인은 엑셀 이름에 (O), (Y)처럼 구분해 두면 각각 다른 회원으로 불러옵니다. "엑셀에 없는 기존 회원은 삭제"를 체크하면 예전에 등록된 이름만 있는 회원이 정리됩니다.

- 방식 전환은 엑셀을 다시 불러오지 않아도 "회원" 메뉴 명단 맨 위의 두 버튼(전국대회 방식 / 충청북도 방식)으로 바로 할 수 있습니다. 서버(Firestore settings 규칙)에 저장되어 모든 회원 화면에 적용되고, 규칙 게시 전에는 사무국장 폰에서만 적용됩니다.
- 회원 명단의 40대·50대·60대 사이에는 "▼ 50대 시작 · Y ≥ 49"처럼 경계 기준을 적은 가로선이, 전반과 후반 사이에는 "후반 시작 · Y ≥ 64" 점선이 표시됩니다.

## 메뉴 이름과 회칙
- 메뉴: 공지 · 친선경기 · 대회일정 · 회비 · 사진 · 회칙 · (사무국장만) 회원
- 회칙 메뉴: FC청호 축구 클럽 회칙 전문을 장(章)별로 펼쳐 볼 수 있고, 검색창으로 조문을 찾을 수 있습니다. 회칙을 고치려면 개정된 회칙 파일을 주시면 반영합니다.

## 메뉴 순서와 회원 메뉴
- 메뉴: 공지 · 회칙 · 친선 · 대회 · 사진 · 회원 · 회비
- 회원 메뉴는 모든 회원이 볼 수 있습니다. 일반 회원에게는 이름, 등번호, 연령대(전반/후반), 포지션, 사이즈만 보이고, 출생연도·전화번호·삭제·엑셀 불러오기·추가/갱신은 사무국장 화면에만 나타납니다. 연령대 계산 기준표는 모두에게 숨겼습니다.
- 연령대 방식 버튼은 모두에게 보입니다. 일반 회원이 누르면 자기 화면에만 적용되고, 사무국장이 누르면 모든 회원 화면의 기본 방식으로 저장됩니다.

## 회원 메뉴: 전화번호와 연령대 소메뉴
- 이름 옆에 전화번호가 나옵니다(누르면 전화). 전화번호는 본인 확인(이름 + 뒷 4자리)을 마친 회원과 사무국장에게만 보입니다 (Firestore 규칙: contacts).
- 위쪽 소메뉴 [전체 | 40대 | 50대 | 60대]로 연령대별 명단을 볼 수 있습니다.
- 예전에 등록한 회원의 전화번호를 회원 화면에 보이게 하려면 사무국장 화면의 "전화번호 반영하기"를 한 번 누르세요. 이후 엑셀 불러오기/붙여넣기는 자동 반영됩니다.

## 메뉴 개편 (공지 · 청호 · 친선 · 대회 · 사진 · 회원 · 회비)
- 청호: 소메뉴 [연혁 | 조직도 | 회칙]. 연혁과 조직도는 내용이 정해질 때까지 "준비 중" 화면입니다.
- 친선 입력: 제목, 날짜, 시간, 장소, 내용 (시간은 비워 둘 수 있음). "👥 투표 명단 보기" 큰 버튼으로 참석/불참 명단을 펼칩니다.
- 대회 입력: 대회명, 기간(시작일 ~ 종료일, 종료일은 비워 둘 수 있음), 주최. 기간 중에는 "진행 중"으로 표시됩니다.

## 친선 타임제와 조직도
- 친선 입력의 시간은 2시간 단위 "타임"을 눌러 고릅니다: 1타임 06:30~08:30, 2타임 08:30~10:30 … 8타임 20:30~22:30. 이어서 여러 타임(예: 1~2타임 = 06:30~10:30)도 선택할 수 있고, 타임에 없는 시간은 "직접 입력"을 씁니다.
- 청호 > 조직도: 회장 문현돌 / 감사 홍길동 / 50대 부회장 임꺽정(50대 감독 아무개) / 사무국장 미쓰리 / 60대 부회장 임헌묵(60대 감독 김돈일). 이름은 index.html의 ORG 값에서 바꿉니다.

- 친선의 "투표 명단 보기"는 참석·불참(사무국장은 미응답도) 각각을 "40대: 이름, 이름 / 50대: … / 60대: …"처럼 연령대별로 이름만 나열합니다. 연령대를 알 수 없는 회원은 "연령 미지정"에 나옵니다.

## 화면 모드 (라이트 / 다크)
- 오른쪽 위 🌓 버튼이나 화면 맨 아래 "화면 모드" 버튼을 누를 때마다 자동 → 라이트 → 다크 순으로 바뀌고, 고른 값은 그 폰에 저장됩니다. "라이트"를 고르면 폰이나 브라우저의 강제 다크 모드가 있어도 밝은 화면으로 고정됩니다.

## 사진 관리 (사무국장)
- 앨범 안에서: "✏️ 설명 수정", 나머지 사진의 "⭐ 대표로"(대표사진 교체), "🗑 삭제", "사진 추가"(최대 20장), "이 앨범 삭제".
- 사진첩 목록에서: "↕ 앨범 순서 바꾸기"를 켜고 ◀ ▶로 앨범 순서를 옮깁니다. 새로 올린 앨범은 맨 앞에 나옵니다.
- 큰 사진을 보면 위쪽에 큰 "← 앨범으로 / ✕ 닫기" 버튼이 있고, 앨범 화면 위쪽에는 "← 사진첩 목록" 버튼이 따라다닙니다.
## 청호 > 소개 및 연혁
- 클럽 소개글 아래에 연혁이 연도별로 나옵니다. 연혁은 index.html의 HIST 목록에 한 줄씩 추가합니다.

## 관리자 계정 두 개 (총괄 관리자 + 사무국장)
1. Firebase 콘솔 > Authentication > 사용자 > 사용자 추가에서 사무국장의 이메일과 임시 비밀번호를 등록합니다. (이메일은 소문자)
2. Firestore 규칙의 `isAdmin()` 줄에 있는 두 이메일 자리에 총괄 관리자와 사무국장의 이메일을 넣고 게시합니다. 한 명만 쓰면 두 번째 자리는 그대로 두세요.
3. 사무국장은 앱의 로그인 창에서 "처음이거나 비밀번호를 잊었어요"를 눌러 받은 메일로 자기 비밀번호를 정합니다.
- 두 계정의 권한은 같습니다. 로그인하면 화면 위쪽에 로그인한 이메일이 표시됩니다.

## 방문 통계, 대회 성적, 공지 조회수
- 공지(홈) 맨 위에 누적 접속자·오늘 접속자·누적 방문 횟수가 나오고, 사무국장의 회원 메뉴에는 최근 14일 그래프가 있습니다. 접속자는 폰(브라우저) 1대를 1명으로 셉니다.
- 대회 카드의 ✏️ 수정에서 "성적 추가"로 연령대(40/50/60대)별 우승·준우승·3위·4강·8강·16강을 여러 개 넣을 수 있습니다. 금색 우승 배지를 누르면 축포가 터집니다.
- 공지 목록 날짜 아래 👁 숫자는 읽은 폰의 수입니다(사무국장 열람은 제외).

- 청호 > 소개 및 연혁: 소개글 카드에 청호 마크를 엷은 워터마크로 깔고, 위쪽 네이비 띠에 큼직한 제목, 친목·우정·건강·단결 배지, 마지막 문장 강조 박스를 넣었습니다.

## 회원자료 엑셀 보관함 / 대회 장소
- 사무국장의 회원 메뉴 맨 위쪽 "📁 회원자료 엑셀 보관함"에서 어디서든 ⬇ 다운로드 → 고친 뒤 "보관함에 올리기"로 교체합니다. 교체할 때 직전 파일이 "직전 파일 받기"용으로 한 번 남습니다.
- "엑셀로 불러오기"를 하면서 "보관함에도 저장"을 체크해 두면 불러온 파일이 그대로 보관함의 새 파일이 됩니다. (파일은 사무국장·총괄 관리자만 읽을 수 있습니다 — Firestore 규칙 files)
- 대회 입력에 "장소"가 추가되었고, 카드의 주최 아래에 노란 상자로 크게 나오며 누르면 네이버 지도 검색이 열립니다.
