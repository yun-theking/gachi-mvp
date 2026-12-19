import type { Lang } from "./auth";

export interface Dict {
  appTagline: string;
  navInterview: string;
  navArchive: string;
  navSettings: string;
  myNumber: string;
  switchNumber: string;
  loginSubtitle: string;
  loginPlaceholder: string;
  loginButton: string;
  loginButtonLoading: string;
  loginLanguageLabel: string;
  loginHint1: string;
  loginHint2: string;
  loginErrorFormat: string;
  loginErrorGeneric: string;
  loginErrorRateLimited: (minutes: number) => string;
  recordIdle: string;
  recordAction: string;
  redoAction: string;
  recordStop: string;
  recording: string;
  transcribing: string;
  generating: string;
  micDenied: string;
  micRetry: string;
  resend: string;
  rerecordInstead: string;
  silenceMessage: string;
  networkErrorMessage: string;
  recordingTimeWarning: string;
  recordingAutoStopped: string;
  previousQuestion: string;
  skipQuestion: string;
  backToCurrent: string;
  redoHeading: string;
  previousAnswerLabel: string;
  justAnsweredLabel: string;
  chapterLabelDefault: string;
  redoSavedNote: string;
  chapterReadyTitle: string;
  consentTitle: string;
  consentBody: string;
  consentYes: string;
  consentNo: string;
  appearanceTitle: string;
  appearanceHint: string;
  appearancePlaceholder: string;
  appearanceSave: string;
  appearanceSaved: string;
  illustrate: string;
  illustrating: string;
  illustrationAlt: string;
  illustrateFailed: string;
  stageCompleteTitle: (stage: string) => string;
  streakLabel: (days: number) => string;
  bookTitle: string;
  bookStageDone: string;
  bookStageCount: (answered: number, total: number) => string;
  followUpLabel: string;
  followUpCount: (n: number, max: number) => string;
  followUpAction: string;
  followUpNext: string;
  listen: string;
  readAloudTitle: string;
  readAloudHint: string;
  readAloudOn: string;
  readAloudOff: string;
  readAloudSample: string;
  reviewTitle: string;
  reviewHint: string;
  reviewCorrectedLabel: string;
  reviewUncertainLabel: string;
  reviewUncertainHint: string;
  reviewConfirm: string;
  reviewRerecord: string;
  reviewFixTitle: string;
  reviewFixHint: string;
  reviewFixAction: (word: string) => string;
  reviewFixActionNoWord: string;
  reviewFixStop: string;
  reviewFixWorking: string;
  reviewFixDone: (before: string, after: string) => string;
  reviewFixNothing: string;
  reviewFixFailed: string;
  reviewFixPickFirst: string;
  reviewCutOffTitle: string;
  reviewCutOffBody: string;
  followUpHint: string;
  followUpSkipShort: string;
  followUpAbout: string;
  chapterFinalLabel: string;
  transcriptShow: string;
  transcriptHide: string;
  questionNumberLabel: (n: number) => string;
  chapterReadyBody: string;
  chapterReadyView: string;
  skippedNote: string;
  noPreviousNote: string;
  stageAdvancedNote: string;
  allDoneTitle: string;
  allDoneBody: string;
  allStagesDone: string;
  questionCountLabel: (position: number, total: number, stage: string) => string;
  archiveEmpty: string;
  archiveProgress: (answered: number, total: number, started: number, stages: number) => string;
  settingsTitle: string;
  settingsBody: string;
  questionListButton: string;
  questionListTitle: string;
  questionListSubtitle: string;
  questionListAnsweredBadge: string;
  questionListRedoHint: string;
  questionListProgress: (answered: number, total: number) => string;
  questionListClose: string;
  questionSelectedNote: string;
  fontScaleTitle: string;
  fontScaleHint: string;
  fontScaleSmall: string;
  fontScaleMedium: string;
  fontScaleLarge: string;
  fieldsTitle: string;
  fieldsSubtitle: string;
  fieldsSingleHint: string;
  fieldsDone: string;
  fieldsNone: string;
  fieldsCancel: string;
  settingsFieldsLabel: string;
  settingsFieldsNone: string;
  settingsFieldsChange: string;
  questionListFieldsHeading: string;
  navMenuLabel: string;
  navListLabel: string;
  navProfileLabel: string;
  onboardingSkip: string;
  onboardingNext: string;
  onboardingStart: string;
  onboardingStep1Title: string;
  onboardingStep1Body: string;
  onboardingStep2Title: string;
  onboardingStep2Body: string;
  onboardingStep3Title: string;
  onboardingStep3Body: string;
  onboardingSampleQuestion: string;
  onboardingSampleChapter: string;
}

const dict: Record<Lang, Dict> = {
  ko: {
    appTagline: "생애사 인터뷰 방법론에 기반한 질문에 목소리로 답하며 완성하는 나만의 회고록입니다.",
    navInterview: "인터뷰",
    navArchive: "내 회고록",
    navSettings: "설정",
    myNumber: "번호",
    switchNumber: "다른 번호로 입장",
    loginSubtitle: "나만의 번호를 입력하고 입장해주세요",
    loginPlaceholder: "예: 1234",
    loginButton: "입장하기",
    loginButtonLoading: "입장 중…",
    loginLanguageLabel: "언어를 선택해주세요",
    loginHint1: "처음이시면 기억하기 쉬운 숫자 4자리를 정해서 넣어주세요. 다음부터는 같은 번호로 들어오시면 돼요.",
    loginHint2: "이 번호가 비밀번호예요. 잊지 않게 종이에 적어 두시고, 다른 사람에게는 알려주지 마세요.",
    loginErrorFormat: "숫자 4자리로 입력해주세요.",
    loginErrorGeneric: "알 수 없는 오류가 발생했습니다.",
    loginErrorRateLimited: (minutes: number) =>
      `너무 많이 시도했어요. ${minutes}분 후 다시 시도해주세요.`,
    recordIdle: "아래 버튼을 누르고\n편하게 말씀해주세요",
    recordAction: "답변 시작하기",
    redoAction: "다시 답변 시작하기",
    recordStop: "녹음 중지",
    recording: "녹음 중 — 편하게 이야기해보세요",
    transcribing: "음성을 텍스트로 변환하고 있어요…",
    generating: "회고록 챕터를 작성하고 있어요…",
    micDenied: "마이크 접근이 거부되었습니다. 브라우저 설정을 확인해주세요.",
    micRetry: "다시 시도",
    resend: "다시 보내기",
    rerecordInstead: "새로 녹음하기",
    silenceMessage: "아무 말도 들리지 않았어요. 다시 녹음해주세요.",
    networkErrorMessage: "네트워크 연결을 확인하고 다시 보내주세요.",
    recordingTimeWarning: "곧 녹음이 자동으로 종료돼요",
    recordingAutoStopped: "10분이 지나 자동으로 녹음을 종료했어요",
    previousQuestion: "이전 질문",
    skipQuestion: "건너뛰기",
    backToCurrent: "현재 질문으로 돌아가기",
    redoHeading: "답변 다시 하기",
    previousAnswerLabel: "이전 답변",
    justAnsweredLabel: "방금 남긴 이야기",
    chapterLabelDefault: "회고록 챕터",
    redoSavedNote: "답변이 수정됐어요",
    chapterReadyTitle: "회고록 한 편이 완성됐어요",
    consentTitle: "서비스 개선에 답변 사용",
    consentBody: "동의하시면 남겨주신 답변을 이름과 번호를 뺀 채로, 질문과 글쓰기 품질을 개선하는 데 쓸 수 있어요. 언제든 여기서 바꾸실 수 있고, 동의하지 않아도 모든 기능을 그대로 쓰실 수 있어요.",
    consentYes: "동의함",
    consentNo: "동의 안 함",
    appearanceTitle: "그림 속 내 모습",
    appearanceHint: "회고록 그림에 나올 내 모습을 짧게 적어주세요. 비워두셔도 돼요.",
    appearancePlaceholder: "예: 단발머리에 안경을 쓴 여성",
    appearanceSave: "저장",
    appearanceSaved: "저장했어요",
    illustrate: "그림으로 보기",
    illustrating: "그림을 그리고 있어요. 30초 정도 걸려요…",
    illustrationAlt: "이 이야기를 그린 그림",
    illustrateFailed: "그림을 만들지 못했어요. 잠시 후 다시 눌러주세요.",
    stageCompleteTitle: (stage: string) => `‘${stage}’ 장을 다 쓰셨어요`,
    streakLabel: (days: number) => `${days}일째 이어서 이야기하고 계세요`,
    bookTitle: "나의 책 목차",
    bookStageDone: "완성",
    bookStageCount: (answered: number, total: number) => `${total}개 중 ${answered}개`,
    followUpLabel: "조금 더 여쭤볼게요",
    followUpCount: (n: number, max: number) => `추가 질문 ${n}/${max}`,
    followUpAction: "이어서 답하기",
    followUpNext: "건너뛰고 다음 질문으로",
    listen: "듣기",
    readAloudTitle: "소리로 읽어주기",
    readAloudHint: "질문과 맞장구를 소리로 읽어드려요",
    readAloudOn: "켜기",
    readAloudOff: "끄기",
    readAloudSample: "이렇게 읽어드릴게요.",
    reviewTitle: "이렇게 들었어요",
    reviewHint: "제가 들은 내용이에요. 맞으면 맨 아래 주황색 버튼을 눌러주세요. 틀린 곳은 손으로 고치거나 말로 고칠 수 있어요.",
    reviewCorrectedLabel: "자동으로 고친 부분",
    reviewUncertainLabel: "맞는지 확인해주세요",
    reviewUncertainHint: "단어를 누르면 글에서 그 부분이 선택돼요.",
    reviewConfirm: "이대로 회고록 만들기",
    reviewRerecord: "다시 녹음하기",
    reviewFixTitle: "말로 고치기",
    reviewFixHint: "글에서 틀린 단어를 한 번 누르고, 아래 버튼을 눌러 맞는 말을 해주세요.",
    reviewFixAction: (word: string) => `"${word.length > 12 ? word.slice(0, 12) + "…" : word}" 말로 고치기`,
    reviewFixActionNoWord: "고칠 단어를 먼저 눌러주세요",
    reviewFixStop: "다 말했어요",
    reviewFixWorking: "듣고 있어요…",
    reviewFixDone: (before: string, after: string) => `"${before}"을(를) "${after}"(으)로 고쳤어요.`,
    reviewFixNothing: "잘 들리지 않았어요. 다시 한번 말씀해주세요.",
    reviewFixFailed: "고치지 못했어요. 다시 해주세요.",
    reviewFixPickFirst: "글에서 고칠 단어를 먼저 한 번 눌러주세요.",
    reviewCutOffTitle: "끝부분이 빠졌을 수 있어요",
    reviewCutOffBody: "말씀하신 시간에 비해 받아 적은 글이 짧아요. 빠진 부분이 있으면 다시 녹음해주세요.",
    followUpHint: "답하시면 방금 쓴 글에 더해져요. 건너뛰셔도 괜찮아요.",
    followUpSkipShort: "건너뛰기",
    followUpAbout: "앞 질문",
    chapterFinalLabel: "완성된 글",
    transcriptShow: "내가 한 말 그대로 보기",
    transcriptHide: "내가 한 말 접기",
    questionNumberLabel: (n: number) => `질문 ${n}`,
    chapterReadyBody: "방금 쓴 글은 아래에서 읽어보실 수 있어요. 다음 질문도 준비됐어요.",
    chapterReadyView: "읽어보기",
    skippedNote: "질문을 건너뛰었어요",
    noPreviousNote: "아직 답변한 질문이 없어요",
    stageAdvancedNote: "다음 생애주기로 넘어갑니다 →",
    allDoneTitle: "모든 질문을 마쳤습니다",
    allDoneBody: "“내 회고록” 메뉴에서 지금까지 쌓인 이야기를 확인해보세요.",
    allStagesDone: "모든 생애주기를 완료했어요",
    questionCountLabel: (position: number, total: number, stage: string) =>
      `${total}개 질문 중 ${position}번째 · ${stage}`,
    archiveEmpty: "아직 남긴 이야기가 없어요. 인터뷰 페이지에서 첫 질문에 답해보세요.",
    archiveProgress: (answered: number, total: number, started: number, stages: number) =>
      `질문 ${total}개 중 ${answered}개에 답하셨어요 · 인생 시기 ${stages}개 중 ${started}개 시작`,
    settingsTitle: "설정",
    settingsBody: "앱 환경을 설정할 수 있어요.",
    questionListButton: "전체 질문 보기",
    questionListTitle: "전체 질문 목록",
    questionListSubtitle: "원하는 질문을 골라 답변하고, 답변완료된 질문도 눌러서 다시 답변할 수 있어요",
    questionListAnsweredBadge: "답변완료",
    questionListRedoHint: "눌러서 다시 답변하기",
    questionListProgress: (answered: number, total: number) =>
      `${answered}/${total} 답변완료`,
    questionListClose: "닫기",
    questionSelectedNote: "선택한 질문으로 이동했어요",
    fontScaleTitle: "글자 크기",
    fontScaleHint: "화면 전체 글자 크기를 조절해요",
    fontScaleSmall: "소",
    fontScaleMedium: "중",
    fontScaleLarge: "대",
    fieldsTitle: "어떤 일을 해오셨나요?",
    fieldsSubtitle: "가장 오래 해오셨거나 가장 중요하다고 느끼시는 것을 골라주세요. 고르신 분야에 맞는 질문이 추가돼요. 나중에 설정에서 바꿀 수 있어요.",
    fieldsSingleHint: "하나만 선택",
    fieldsDone: "선택 완료",
    fieldsNone: "해당 없음으로 계속하기",
    fieldsCancel: "바꾸지 않고 돌아가기",
    settingsFieldsLabel: "나의 분야",
    settingsFieldsNone: "선택한 분야가 없어요",
    settingsFieldsChange: "분야 바꾸기",
    questionListFieldsHeading: "나의 분야 질문",
    navMenuLabel: "메뉴",
    navListLabel: "목록",
    navProfileLabel: "내 정보",
    onboardingSkip: "건너뛰기",
    onboardingNext: "다음",
    onboardingStart: "시작하기",
    onboardingStep1Title: "가치에 오신 걸 환영해요",
    onboardingStep1Body: "목소리로 답하기만 하면, 살아오신 이야기가 자동으로 나만의 회고록이 되는 앱이에요.",
    onboardingStep2Title: "질문에 편하게 답해보세요",
    onboardingStep2Body: "화면의 질문을 보고 아래 마이크 버튼을 눌러 이야기해주세요. 어려운 질문은 건너뛰거나, 원하는 질문을 직접 골라 답할 수도 있어요.",
    onboardingStep3Title: "이야기가 회고록이 돼요",
    onboardingStep3Body: "답변하신 내용은 자동으로 정리되어 “내 회고록”에 차곡차곡 쌓여요. 언제든 다시 읽어보실 수 있어요.",
    onboardingSampleQuestion: "가장 기억에 남는 어린 시절 친구는 누구인가요?",
    onboardingSampleChapter: "그 시절, 나는...",
  },
  ja: {
    appTagline: "生涯史インタビューの手法に基づく質問に、声で答えて完成させる自分だけの回顧録です。",
    navInterview: "インタビュー",
    navArchive: "マイ回顧録",
    navSettings: "設定",
    myNumber: "番号",
    switchNumber: "別の番号で入る",
    loginSubtitle: "ご自身の番号を入力して入室してください",
    loginPlaceholder: "例: 1234",
    loginButton: "入室する",
    loginButtonLoading: "入室中…",
    loginLanguageLabel: "言語を選択してください",
    loginHint1: "初めての方は、覚えやすい4桁の数字を決めて入力してください。次からは同じ番号で入れます。",
    loginHint2: "この番号がパスワードです。忘れないよう紙に書いておき、他の人には教えないでください。",
    loginErrorFormat: "数字4桁で入力してください。",
    loginErrorGeneric: "不明なエラーが発生しました。",
    loginErrorRateLimited: (minutes: number) =>
      `試行回数が多すぎます。${minutes}分後にもう一度お試しください。`,
    recordIdle: "下のボタンを押して\n気軽にお話しください",
    recordAction: "回答を始める",
    redoAction: "もう一度回答する",
    recordStop: "録音を止める",
    recording: "録音中 — 気軽にお話しください",
    transcribing: "音声をテキストに変換しています…",
    generating: "回顧録の章を作成しています…",
    micDenied: "マイクへのアクセスが拒否されました。ブラウザの設定をご確認ください。",
    micRetry: "もう一度試す",
    resend: "送り直す",
    rerecordInstead: "録り直す",
    silenceMessage: "何も聞こえませんでした。もう一度録音してください。",
    networkErrorMessage: "ネットワーク接続を確認してもう一度送信してください。",
    recordingTimeWarning: "まもなく録音が自動的に終了します",
    recordingAutoStopped: "10分経過したため録音を自動的に終了しました",
    previousQuestion: "前の質問",
    skipQuestion: "スキップ",
    backToCurrent: "現在の質問に戻る",
    redoHeading: "回答をやり直す",
    previousAnswerLabel: "前回の回答",
    justAnsweredLabel: "たった今残した話",
    chapterLabelDefault: "回顧録の章",
    redoSavedNote: "回答を修正しました",
    chapterReadyTitle: "回顧録が1編できあがりました",
    consentTitle: "サービス改善への回答の利用",
    consentBody: "同意いただくと、お名前と番号を除いたうえで、回答を質問や文章の品質改善に使わせていただきます。いつでもここで変更でき、同意しなくてもすべての機能をそのままお使いいただけます。",
    consentYes: "同意する",
    consentNo: "同意しない",
    appearanceTitle: "絵の中のわたし",
    appearanceHint: "回顧録の絵に描かれるご自身の姿を短く書いてください。空欄でも構いません。",
    appearancePlaceholder: "例：短い白髪で眼鏡をかけた男性",
    appearanceSave: "保存",
    appearanceSaved: "保存しました",
    illustrate: "絵で見る",
    illustrating: "絵を描いています。30秒ほどかかります…",
    illustrationAlt: "このお話を描いた絵",
    illustrateFailed: "絵を作れませんでした。しばらくしてからもう一度押してください。",
    stageCompleteTitle: (stage: string) => `「${stage}」の章を書き終えました`,
    streakLabel: (days: number) => `${days}日続けてお話しいただいています`,
    bookTitle: "わたしの本の目次",
    bookStageDone: "完成",
    bookStageCount: (answered: number, total: number) => `${total}問中${answered}問`,
    followUpLabel: "もう少しお聞かせください",
    followUpCount: (n: number, max: number) => `追加の質問 ${n}/${max}`,
    followUpAction: "続けて答える",
    followUpNext: "飛ばして次の質問へ",
    listen: "聞く",
    readAloudTitle: "読み上げ",
    readAloudHint: "質問やあいづちを音声で読み上げます",
    readAloudOn: "オン",
    readAloudOff: "オフ",
    readAloudSample: "このように読み上げます。",
    reviewTitle: "このように聞き取りました",
    reviewHint: "聞き取った内容です。合っていれば一番下のオレンジ色のボタンを押してください。間違いは手で直すことも、声で直すこともできます。",
    reviewCorrectedLabel: "自動で直した箇所",
    reviewUncertainLabel: "合っているか確認してください",
    reviewUncertainHint: "語を押すと、文中のその箇所が選択されます。",
    reviewConfirm: "この内容で回顧録を作る",
    reviewRerecord: "録音し直す",
    reviewFixTitle: "声で直す",
    reviewFixHint: "文章の中の間違った語を一度押してから、下のボタンを押して正しい言葉を話してください。",
    reviewFixAction: (word: string) => `「${word.length > 12 ? word.slice(0, 12) + "…" : word}」を声で直す`,
    reviewFixActionNoWord: "直す語を先に押してください",
    reviewFixStop: "話し終わりました",
    reviewFixWorking: "聞き取っています…",
    reviewFixDone: (before: string, after: string) => `「${before}」を「${after}」に直しました。`,
    reviewFixNothing: "よく聞き取れませんでした。もう一度お話しください。",
    reviewFixFailed: "直せませんでした。もう一度お試しください。",
    reviewFixPickFirst: "文章の中で直す語を先に一度押してください。",
    reviewCutOffTitle: "最後の部分が抜けているかもしれません",
    reviewCutOffBody: "お話しになった時間に比べて、聞き取れた文章が短いです。抜けた部分があれば録音し直してください。",
    followUpHint: "お答えいただくと、さっきの文章に書き加えます。飛ばしても大丈夫です。",
    followUpSkipShort: "飛ばす",
    followUpAbout: "前の質問",
    chapterFinalLabel: "できあがった文章",
    transcriptShow: "話したままの内容を見る",
    transcriptHide: "話したままの内容を閉じる",
    questionNumberLabel: (n: number) => `質問 ${n}`,
    chapterReadyBody: "書き上がった文章は下で読めます。次の質問も準備できています。",
    chapterReadyView: "読む",
    skippedNote: "質問をスキップしました",
    noPreviousNote: "まだ回答した質問がありません",
    stageAdvancedNote: "次のライフステージに進みます →",
    allDoneTitle: "すべての質問に回答しました",
    allDoneBody: "「マイ回顧録」メニューでこれまでの話を確認してみてください。",
    allStagesDone: "すべてのライフステージが完了しました",
    questionCountLabel: (position: number, total: number, stage: string) =>
      `${total}問中${position}問目・${stage}`,
    archiveEmpty: "まだ残した話がありません。インタビューページで最初の質問に答えてみましょう。",
    archiveProgress: (answered: number, total: number, started: number, stages: number) =>
      `${total}問中${answered}問に回答 · 人生の時期${stages}のうち${started}を開始`,
    settingsTitle: "設定",
    settingsBody: "アプリの環境を設定できます。",
    questionListButton: "全質問を見る",
    questionListTitle: "全質問リスト",
    questionListSubtitle: "好きな質問を選んで回答でき、回答済みの質問も押してやり直せます",
    questionListAnsweredBadge: "回答済み",
    questionListRedoHint: "押して回答をやり直す",
    questionListProgress: (answered: number, total: number) =>
      `${answered}/${total} 回答済み`,
    questionListClose: "閉じる",
    questionSelectedNote: "選択した質問に移動しました",
    fontScaleTitle: "文字の大きさ",
    fontScaleHint: "画面全体の文字の大きさを調整します",
    fontScaleSmall: "小",
    fontScaleMedium: "中",
    fontScaleLarge: "大",
    fieldsTitle: "どのようなお仕事・ご経験をされてきましたか？",
    fieldsSubtitle: "最も長く続けてこられたもの、または最も大切だと感じるものを選んでください。選んだ分野に合わせた質問が追加されます。あとから設定で変更できます。",
    fieldsSingleHint: "1つだけ選択",
    fieldsDone: "選んで次へ",
    fieldsNone: "当てはまらないので次へ",
    fieldsCancel: "変更せずに戻る",
    settingsFieldsLabel: "あなたの分野",
    settingsFieldsNone: "選択した分野はありません",
    settingsFieldsChange: "分野を変更する",
    questionListFieldsHeading: "あなたの分野の質問",
    navMenuLabel: "メニュー",
    navListLabel: "リスト",
    navProfileLabel: "マイページ",
    onboardingSkip: "スキップ",
    onboardingNext: "次へ",
    onboardingStart: "はじめる",
    onboardingStep1Title: "Gachiへようこそ",
    onboardingStep1Body: "声で答えるだけで、歩んでこられた人生の物語が自動であなただけの回顧録になるアプリです。",
    onboardingStep2Title: "質問に気軽に答えてみましょう",
    onboardingStep2Body: "画面の質問を見て、下のマイクボタンを押してお話しください。難しい質問はスキップしたり、好きな質問を選んで答えることもできます。",
    onboardingStep3Title: "お話が回顧録になります",
    onboardingStep3Body: "回答された内容は自動でまとめられ、「マイ回顧録」に少しずつ積み重なります。いつでも読み返せます。",
    onboardingSampleQuestion: "一番印象に残っている幼なじみは誰ですか？",
    onboardingSampleChapter: "あの頃、私は...",
  },
};


export function getDict(lang: Lang): Dict {
  return dict[lang];
}
