# 청주청호FC 앱 설치 방법

## 1. Firebase 프로젝트 만들기 (무료 Spark 요금제로 충분)
1. https://console.firebase.google.com 에서 프로젝트 추가
2. 프로젝트 설정 > 내 앱 > 웹(</>) 앱 추가 > 나온 설정값(apiKey, authDomain, projectId, appId)을 `firebase-config.js`에 붙여넣기
3. Build > Authentication > 시작하기 > 로그인 방법에서 **익명**과 **이메일/비밀번호** 사용 설정
4. Authentication > 사용자 > 사용자 추가: 총무 이메일/비밀번호 등록
5. Build > Firestore Database > 데이터베이스 만들기 (서울 asia-northeast3, 프로덕션 모드)
6. Firestore > 규칙 탭에 아래를 붙여넣고 `총무@이메일` 부분을 4번의 이메일로 바꾼 뒤 게시

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() { return request.auth != null && request.auth.token.get('email', '') == '총무@이메일'; }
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
- 총무: 우측 상단 "총무" 버튼으로 이메일 로그인 > 공지, 출납 기록 작성
- 회원: 접속만 하면 공지, 회비, 사진 열람, 사진 올리기 가능
- 알림: 앱이 열려 있는 동안 미확인 공지를 1시간마다 알림 (처음 한 번 "알림 켜기" 허용 필요)
- 사진은 900px로 줄여 저장해 무료 요금제 안에서 쓰도록 했습니다. 무료 한도(저장 1GiB)가 차면 오래된 사진을 삭제하세요.

## 회원 명단과 본인 확인
- 총무: 총무 로그인 후 위쪽에 나타나는 "회원" 메뉴(명단 확인, 뒷 4자리 확인, 삭제)에서 엑셀의 이름/전화번호/연령대(40대·50대·60대) 칸을 붙여넣고 (연령대는 명단에서 바로 바꿀 수도 있음) "등록/갱신" (전화번호는 뒷 4자리만 저장)
- 회원: 처음 접속할 때 공지 탭 위쪽에서 이름 선택 + 뒷 4자리 입력, 한 번만 하면 그 폰이 기억
- 참석/불참을 누르면 이름으로 기록되고, 공지의 "참석·불참 명단 보기"에서 이름 목록 확인 (총무는 미응답자도 표시)

## 대회일정
- 총무: "대회일정" 메뉴에서 대회 날짜, 대회명, 주최를 입력하고 상세 일정 문서를 1개 첨부 (700KB 이하, PDF·사진·한글·워드·엑셀 등). 큰 파일은 구글드라이브 등의 링크를 붙여넣기
- 회원: 대회 카드의 "상세 일정 문서 보기"를 누르면 PDF·사진은 새 창에서 열리고, 그 외 문서는 내려받기
