
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const wordInput = $("wordInput");
  const meaningInput = $("meaningInput");
  const addButton = $("addButton");
  const registerMessage = $("registerMessage");
  const wordCount = $("wordCount");
  const wordList = $("wordList");

  const exportButton = $("exportButton");
  const importButton = $("importButton");
  const fileInput = $("fileInput");
  const fileMessage = $("fileMessage");

  const STORAGE_KEY = "wordQuizData";

  // セキュリティ上の上限
  const MAX_WORD_LENGTH = 100;
  const MAX_MEANING_LENGTH = 300;
  const MAX_MEANINGS = 20;
  const MAX_WORDS = 5000;
  const MAX_FILE_SIZE = 1024 * 1024; // 1MB

  let words = [];

  // 入力欄にも文字数制限を設定
  wordInput.maxLength = MAX_WORD_LENGTH;
  meaningInput.maxLength =
    MAX_MEANING_LENGTH * MAX_MEANINGS + MAX_MEANINGS;

  // 単語データの検査と整理
  function normalizeWordData(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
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
        value.length === 0 ||
        value.length > MAX_MEANING_LENGTH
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
          throw new Error("保存データに不正な単語があります。");
        }

        words = normalized;
      }
    } catch (error) {
      console.error("単語帳の読み込みに失敗しました:", error);
      words = [];
      registerMessage.textContent =
        "保存データを読み込めませんでした。バックアップを確認してください。";
    }

    showWords();
  }

  // 保存に失敗した場合は false を返す
  function saveWords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
      return true;
    } catch (error) {
      console.error("保存に失敗しました:", error);
      registerMessage.textContent =
        "保存できませんでした。ブラウザの保存容量を確認してください。";
      return false;
    }
  }

  // 単語一覧を表示
  function showWords() {
    wordList.replaceChildren();
    wordCount.textContent = words.length;

    if (words.length === 0) {
      const message = document.createElement("p");
      message.className = "empty-message";
      message.textContent = "まだ単語が登録されていません。";
      wordList.appendChild(message);
      return;
    }

    words.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "word-item";

      const info = document.createElement("div");
      info.className = "word-info";

      const word = document.createElement("strong");
      word.textContent = item.word;

      const meanings = document.createElement("span");
      meanings.textContent = "意味：" + item.meanings.join("、");

      info.append(word, meanings);

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete-button";
      deleteButton.textContent = "削除";

      deleteButton.addEventListener("click", () => {
        deleteWord(index);
      });

      row.append(info, deleteButton);
      wordList.appendChild(row);
    });
  }

  // 単語を登録
  function addWord() {
    const word = wordInput.value.trim();

    const meanings = meaningInput.value
      .split(/[、,，]/)
      .map(value => value.trim())
      .filter(value => value !== "");

    const uniqueMeanings = [...new Set(meanings)];

    if (!word || uniqueMeanings.length === 0) {
      registerMessage.textContent =
        "単語と意味の両方を入力してください。";
      return;
    }

    if (word.length > MAX_WORD_LENGTH) {
      registerMessage.textContent =
        `単語は${MAX_WORD_LENGTH}文字以内にしてください。`;
      return;
    }

    if (uniqueMeanings.length > MAX_MEANINGS) {
      registerMessage.textContent =
        `意味は${MAX_MEANINGS}個以内にしてください。`;
      return;
    }

    if (uniqueMeanings.some(value => value.length > MAX_MEANING_LENGTH)) {
      registerMessage.textContent =
        `意味はそれぞれ${MAX_MEANING_LENGTH}文字以内にしてください。`;
      return;
    }

    if (words.length >= MAX_WORDS) {
      registerMessage.textContent =
        `登録できる単語は${MAX_WORDS}語までです。`;
      return;
    }

    if (words.some(item => item.word === word)) {
      registerMessage.textContent =
        "その単語はすでに登録されています。";
      return;
    }

    words.push({ word, meanings });

    if (!saveWords()) {
      words.pop();
      return;
    }

    showWords();

    wordInput.value = "";
    meaningInput.value = "";
    registerMessage.textContent = "単語を登録しました。";
  }

  // 単語を削除
  function deleteWord(index) {
    const item = words[index];

    if (!item) return;

    if (!confirm(`「${item.word}」を削除しますか？`)) {
      return;
    }

    const removed = words.splice(index, 1)[0];

    if (!saveWords()) {
      words.splice(index, 0, removed);
      return;
    }

    showWords();
    registerMessage.textContent = "単語を削除しました。";
  }

  // JSONファイルとして保存
  function exportWords() {
    if (words.length === 0) {
      fileMessage.textContent = "保存する単語がありません。";
      return;
    }

    const exportData = {
      format: "word-quiz-data",
      version: 1,
      exportedAt: new Date().toISOString(),
      words: words
    };

    const json = JSON.stringify(exportData, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "単語帳.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    fileMessage.textContent =
      `${words.length}語をJSONファイルに保存しました。`;
  }

  // JSONファイルを読み込む
  function importWords(file) {
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      fileMessage.textContent =
        "ファイルが大きすぎます。1MB以下のJSONを選んでください。";
      fileInput.value = "";
      return;
    }

    if (
      file.type !== "application/json" &&
      !file.name.toLowerCase().endsWith(".json")
    ) {
      fileMessage.textContent = "JSONファイルを選んでください。";
      fileInput.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);

        let importedList;

        if (
          data &&
          typeof data === "object" &&
          !Array.isArray(data) &&
          Array.isArray(data.words)
        ) {
          importedList = data.words;
        } else if (Array.isArray(data)) {
          importedList = data;
        } else {
          throw new Error("ファイルの形式が正しくありません。");
        }

        if (
          importedList.length === 0 ||
          importedList.length > MAX_WORDS
        ) {
          throw new Error("単語数が範囲外です。");
        }

        const importedWords = importedList.map(normalizeWordData);

        if (importedWords.some(item => item === null)) {
          throw new Error("不正な単語データが含まれています。");
        }

        const wordNames = importedWords.map(item => item.word);

        if (new Set(wordNames).size !== wordNames.length) {
          throw new Error("同じ単語が複数登録されています。");
        }

        if (
          !confirm(
            `${importedWords.length}語を読み込みます。\n` +
            "現在の単語帳は読み込んだ内容に置き換わります。\n" +
            "続けますか？"
          )
        ) {
          fileMessage.textContent = "読み込みをキャンセルしました。";
          return;
        }

        const previousWords = words;
        words = importedWords;

        if (!saveWords()) {
          words = previousWords;
          return;
        }

        showWords();
        fileMessage.textContent =
          `${words.length}語を読み込みました。`;

      } catch (error) {
        console.error("ファイルの読み込みに失敗しました:", error);
        fileMessage.textContent =
          "読み込みに失敗しました。不正なJSONか、対応していないデータです。";
      } finally {
        fileInput.value = "";
      }
    };

    reader.onerror = () => {
      fileMessage.textContent = "ファイルを読み取れませんでした。";
      fileInput.value = "";
    };

    reader.readAsText(file, "UTF-8");
  }

  // ボタンの設定
  addButton.addEventListener("click", addWord);

  wordInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      addWord();
    }
  });

  exportButton.addEventListener("click", exportWords);

  importButton.addEventListener("click", () => {
    fileInput.click();
  });

  fileInput.addEventListener("change", () => {
    importWords(fileInput.files[0]);
  });

  loadWords();
});
