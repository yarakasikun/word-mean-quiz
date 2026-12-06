
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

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

  const STORAGE_KEY = "wordQuizData";

  let words = [];
  let quizWords = [];
  let missedWords = [];

  let currentIndex = 0;
  let correctCount = 0;
  let answered = false;

  // 現在の出題方向
  let currentMode = "wordToMeaning";

  // 単語データを整える
  function normalizeWordData(item) {
    if (!item || typeof item !== "object") {
      return null;
    }

    const word = String(item.word ?? "").trim();

    let meanings = [];

    if (Array.isArray(item.meanings)) {
      meanings = item.meanings;
    } else if (typeof item.meaning === "string") {
      meanings = item.meaning.split(/[、,，]/);
    }

    meanings = meanings
      .filter(value => typeof value === "string")
      .map(value => value.trim())
      .filter(value => value !== "");

    meanings = [...new Set(meanings)];

    if (!word || meanings.length === 0) {
      return null;
    }

    return {
      word,
      meanings
    };
  }

  // 単語帳を読み込む
  function loadWords() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const data = JSON.parse(saved);

        if (Array.isArray(data)) {
          words = data
            .map(normalizeWordData)
            .filter(Boolean);
        } else {
          words = [];
        }
      } else {
        words = [];
      }
    } catch (error) {
      console.error(error);
      words = [];
    }

    statusMessage.textContent =
      `登録されている単語は ${words.length} 語です。`;

    wordToMeaningButton.disabled = words.length === 0;
    meaningToWordButton.disabled = words.length === 0;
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

  // 単語から意味を答えるクイズ
  function startWordToMeaning() {
    currentMode = "wordToMeaning";
    startRandomQuiz();
  }

  // 意味から単語を答えるクイズ
  function startMeaningToWord() {
    currentMode = "meaningToWord";
    startRandomQuiz();
  }

  // ランダムクイズを開始
  function startRandomQuiz() {
    loadWords();

    if (words.length === 0) {
      statusMessage.textContent =
        "先に単語帳に単語を登録してください。";
      return;
    }

    quizWords = shuffle(words);
    startQuiz();
  }

  // クイズ開始
  function startQuiz() {
    if (quizWords.length === 0) return;

    currentIndex = 0;
    correctCount = 0;
    missedWords = [];
    answered = false;

    resultArea.classList.add("hidden");
    quizArea.classList.remove("hidden");

    showQuestion();
  }

  // 問題を表示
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

  // 答えの表記を統一
  function normalizeAnswer(value) {
    return value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  // 答え合わせ
  function checkAnswer() {
    if (answered) return;

    const item = quizWords[currentIndex];

    const userAnswers = answerInput.value
      .split(/[、,，]/)
      .map(normalizeAnswer)
      .filter(value => value !== "");

    let isCorrect = false;

    if (currentMode === "wordToMeaning") {
      // 意味をすべて答える
      const correctAnswers =
        item.meanings.map(normalizeAnswer);

      const uniqueUserAnswers =
        [...new Set(userAnswers)];

      isCorrect =
        userAnswers.length === correctAnswers.length &&
        uniqueUserAnswers.length === userAnswers.length &&
        correctAnswers.every(answer =>
          uniqueUserAnswers.includes(answer)
        );

    } else {
      // 単語を答える
      isCorrect =
        userAnswers.length === 1 &&
        userAnswers[0] === normalizeAnswer(item.word);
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

    quizWords = shuffle(missedWords);
    startQuiz();
  }

  // 出題形式の選択に戻る
  function returnHome() {
    quizArea.classList.add("hidden");
    resultArea.classList.add("hidden");
    statusMessage.textContent =
      `登録されている単語は ${words.length} 語です。`;
  }

  // ボタンの設定
  wordToMeaningButton.addEventListener(
    "click",
    startWordToMeaning
  );

  meaningToWordButton.addEventListener(
    "click",
    startMeaningToWord
  );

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
    startRandomQuiz
  );

  homeButton.addEventListener(
    "click",
    returnHome
  );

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
