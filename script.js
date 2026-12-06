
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

  let words = [];

  // 古い形式のデータにも対応する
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

    return { word, meanings };
  }

  function loadWords() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const data = JSON.parse(saved);

        if (Array.isArray(data)) {
          words = data
            .map(normalizeWordData)
            .filter(Boolean);
        }
      }
    } catch (error) {
      console.error("単語帳の読み込みに失敗しました:", error);
      words = [];
    }

    saveWords();
    showWords();
  }

  function saveWords() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
  }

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

    if (words.some(item => item.word === word)) {
      registerMessage.textContent =
        "その単語はすでに登録されています。";
      return;
    }

    words.push({
      word: word,
      meanings: uniqueMeanings
    });

    saveWords();
    showWords();

    wordInput.value = "";
    meaningInput.value = "";
    registerMessage.textContent = "単語を登録しました。";
  }

  function deleteWord(index) {
    const item = words[index];

    if (!item) return;

    if (!confirm(`「${item.word}」を削除しますか？`)) {
      return;
    }

    words.splice(index, 1);
    saveWords();
    showWords();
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
    const blob = new Blob([json], {
      type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "単語帳.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    fileMessage.textContent =
      `${words.length}語をJSONファイルに保存しました。`;
  }

  // JSONファイルを読み込む
  function importWords(file) {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);

        let importedList;

        // 新しい形式と、単語配列だけの形式の両方に対応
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

        const importedWords = importedList
          .map(normalizeWordData)
          .filter(Boolean);

        if (importedWords.length === 0) {
          throw new Error("読み込める単語がありません。");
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

        words = importedWords;
        saveWords();
        showWords();

        fileMessage.textContent =
          `${words.length}語を読み込みました。`;

      } catch (error) {
        console.error("ファイルの読み込みに失敗しました:", error);
        fileMessage.textContent =
          "読み込みに失敗しました。正しいJSONファイルか確認してください。";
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
    const file = fileInput.files[0];
    importWords(file);
  });

  loadWords();
});
