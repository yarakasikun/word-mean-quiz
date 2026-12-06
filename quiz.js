
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // HTMLの要素
  const statusMessage = $("statusMessage");
  const wordToMeaningButton = $("wordToMeaningButton");
  const meaningToWordButton = $("meaningToWordButton");
  const retryButton = $("retryButton");

  const quizArea = $("quizArea");
  const modeLabel = $("modeLabel");
  const progress = $("progress");
  const question = $("question");
  const answerInstruction = $("answerInstruction");
  const answerInput = $("answerInput");
  const checkButton = $("checkButton");
  const feedback = $("feedback");
  const nextButton = $("nextButton");

  const resultArea = $("resultArea");
  const resultMode = $("resultMode");
  const score = $("score");
  const accuracy = $("accuracy");
  const missedCount = $("missedCount");
  const restartButton = $("restartButton");
  const homeButton = $("homeButton");

  // 設定
  const STORAGE_KEY = "wordQuizData";
  const MAX_WORD_LENGTH = 100;
  const MAX_MEANING_LENGTH = 300;
  const MAX_MEANINGS = 20;
  const MAX_WORDS = 5000;

  // クイズの状態
  let words = [];
  let quizWords = [];
  let missedWords = [];

  let currentIndex = 0;
  let correctCount = 0;
  let answered = false;
  let currentMode = "wordToMeaning";

  // 単語データを検査する
  function normalizeWordData(item) {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item)
    ) {
      return null;
    }

    if (typeof item.word !== "string") {
      return null;
    }

    const word = item.word.trim();

    if (!word || word.length > MAX_WORD_LENGTH) {
      return null;
    }

    let meanings = [];

    if (Array.isArray(item.meanings)) {
      meanings = item.meanings;
    } else if (typeof item.meaning === "string") {
      meanings = item.meaning.split(/[、,，]/);
    } else {
      return null;
    }

    if (
      meanings.length === 0 ||
      meanings.length > MAX_MEANINGS ||
      meanings.some(value => typeof value !== "string")
    ) {
      return null;
    }

    meanings = meanings.map(value => value.trim());

    if (
      meanings.some(value =>
        !value || value.length > MAX_MEANING_LENGTH
      )
    ) {
      return null;
    }

    meanings = [...new Set(meanings)];

    if (meanings.length === 0) {
      return null;
    }

    return { word, meanings };
  }

  // 単語帳を読み込む
  function loadWords() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (!saved) {
        words = [];
      } else {
        const data = JSON.parse(saved);

        if (!Array.isArray(data) || data.length > MAX_WORDS) {
          throw new Error("保存データの形式が正しくありません。");
        }

        const normalized = data.map(normalizeWordData);

        if (normalized.some(item => item === null)) {
          throw new Error("不正な単語データがあります。");
        }

        const names = normalized.map(item => item.word);

        if (new Set(names).size !== names.length) {
          throw new Error("重複した単語があります。");
        }

        words = normalized;
      }

      statusMessage.textContent =
        `登録されている単語は ${words.length} 語です。`;

    } catch (error) {
      console.error("単語帳の読み込みエラー:", error);

      words = [];

      statusMessage.textContent =
        "単語帳を読み込めませんでした。単語帳の保存データを確認してください。";
    }

    const hasWords = words.length > 0;

    wordToMeaningButton.disabled = !hasWords;
    meaningToWordButton.disabled = !hasWords;
    retryButton.disabled = true;
  }

  // ランダムに並べ替える
  function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [result[i], result[j]] =
        [result[j], result[i]];
    }

    return result;
  }

  // クイズを開始する
  function startQuiz(mode, retryOnly = false) {
    currentMode = mode;

    const sourceWords = retryOnly ? missedWords : words;

    if (sourceWords.length === 0) {
      statusMessage.textContent =
        "出題できる単語がありません。";
      return;
    }

    quizWords = shuffle(sourceWords);

    currentIndex = 0;
    correctCount = 0;
    missedWords = [];
    answered = false;

    // ここが重要：hiddenクラスを外して表示する
    quizArea.classList.remove("hidden");
    resultArea.classList.add("hidden");

    showQuestion();
  }

  // 問題を表示する
  function showQuestion() {
    const item = quizWords[currentIndex];

    if (!item) {
      showResult();
      return;
    }

    answered = false;

    progress.textContent =
      `問題 ${currentIndex + 1} / ${quizWords.length}`;

    answerInput.value = "";
    answerInput.disabled = false;

    feedback.textContent = "";
    feedback.className = "";

    checkButton.disabled = false;
    checkButton.classList.remove("hidden");

    // 次の問題ボタンは最初は隠す
    nextButton.classList.add("hidden");

    if (currentMode === "wordToMeaning") {
      modeLabel.textContent = "単語から意味を答える";

      question.textContent = item.word;

      answerInstruction.textContent =
        `意味を ${item.meanings.length} 個すべて入力してください。`;

      answerInput.placeholder =
        "複数の意味は「、」で区切ってください";

    } else {
      modeLabel.textContent = "意味から単語を答える";

      question.textContent =
        item.meanings.join("、");

      answerInstruction.textContent =
        "この意味を持つ単語を入力してください。";

      answerInput.placeholder =
        "単語を入力してください";
    }

    answerInput.focus();
  }

  // 答えの表記を統一する
  function normalizeAnswer(value) {
    return value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  // 意味の回答を判定する
  function checkMeaningAnswer(input, meanings) {
    const userAnswers = input
      .split(/[、,，]/)
      .map(normalizeAnswer)
      .filter(value => value !== "");

    const correctAnswers =
      meanings.map(normalizeAnswer);

    const uniqueAnswers = [...new Set(userAnswers)];

    return (
      userAnswers.length === correctAnswers.length &&
      uniqueAnswers.length === userAnswers.length &&
      correctAnswers.every(answer =>
        uniqueAnswers.includes(answer)
      )
    );
  }

  // 答え合わせ
  function checkAnswer() {
    if (answered) return;

    const item = quizWords[currentIndex];

    const answer = answerInput.value.trim();

    if (!answer) {
      feedback.textContent = "答えを入力してください。";
      return;
    }

    let isCorrect = false;

    if (currentMode === "wordToMeaning") {
      isCorrect = checkMeaningAnswer(
        answer,
        item.meanings
      );

    } else {
      isCorrect =
        normalizeAnswer(answer) ===
        normalizeAnswer(item.word);
    }

    answered = true;

    answerInput.disabled = true;
    checkButton.disabled = true;

    if (isCorrect) {
      correctCount++;

      feedback.textContent = "正解です！";
      feedback.className = "correct";

    } else {
      missedWords.push(item);

      if (currentMode === "wordToMeaning") {
        feedback.textContent =
          "不正解です。\n正しい意味：" +
          item.meanings.join("、");

      } else {
        feedback.textContent =
          "不正解です。\n正しい単語：" +
          item.word;
      }

      feedback.className = "incorrect";
    }

    checkButton.classList.add("hidden");
    nextButton.classList.remove("hidden");

    nextButton.textContent =
      currentIndex === quizWords.length - 1
        ? "結果を見る"
        : "次の問題";
  }

  // 次の問題
  function nextQuestion() {
    if (!answered) return;

    currentIndex++;

    if (currentIndex >= quizWords.length) {
      showResult();
    } else {
      showQuestion();
    }
  }

  // 結果表示
  function showResult() {
    quizArea.classList.add("hidden");
    resultArea.classList.remove("hidden");

    const total = quizWords.length;

    const percentage =
      total === 0
        ? 0
        : Math.round((correctCount / total) * 100);

    resultMode.textContent =
      currentMode === "wordToMeaning"
        ? "出題形式：単語から意味"
        : "出題形式：意味から単語";

    score.textContent =
      `正解数：${correctCount} / ${total} 問`;

    accuracy.textContent =
      `正答率：${percentage}%`;

    missedCount.textContent =
      `間違えた問題：${missedWords.length} 問`;

    retryButton.disabled = missedWords.length === 0;

    statusMessage.textContent =
      missedWords.length === 0
        ? "全問正解です！"
        : "間違えた問題に再挑戦できます。";
  }

  // 間違えた問題だけ再挑戦
  function retryMissedQuestions() {
    if (missedWords.length === 0) return;

    startQuiz(currentMode, true);
  }

  // 最初から同じ形式で再挑戦
  function restartQuiz() {
    startQuiz(currentMode);
  }

  // 出題形式の選択に戻る
  function returnHome() {
    quizArea.classList.add("hidden");
    resultArea.classList.add("hidden");

    loadWords();
  }

  // ボタンの設定
  wordToMeaningButton.addEventListener("click", () => {
    startQuiz("wordToMeaning");
  });

  meaningToWordButton.addEventListener("click", () => {
    startQuiz("meaningToWord");
  });

  retryButton.addEventListener(
    "click",
    retryMissedQuestions
  );

  checkButton.addEventListener(
    "click",
    checkAnswer
  );

  nextButton.addEventListener(
    "click",
    nextQuestion
  );

  restartButton.addEventListener(
    "click",
    restartQuiz
  );

  homeButton.addEventListener(
    "click",
    returnHome
  );

  // Enterキーでも回答できる
  answerInput.addEventListener("keydown", event => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !answered
    ) {
      event.preventDefault();
      checkAnswer();
    }
  });

  // 最初の読み込み
  loadWords();
});
