const STORAGE_KEY = "ai_student_buddy_history";

const form = document.getElementById("explain-form");
const conceptInput = document.getElementById("concept-input");
const submitBtn = document.getElementById("submit-btn");
const loadingEl = document.getElementById("loading");
const errorBox = document.getElementById("error-box");
const resultsEl = document.getElementById("results");

const badgeLevel = document.getElementById("badge-level");
const explanationText = document.getElementById("explanation-text");
const exampleText = document.getElementById("example-text");
const takeawayText = document.getElementById("takeaway-text");
const quizQuestion = document.getElementById("quiz-question");
const quizOptions = document.getElementById("quiz-options");
const quizFeedback = document.getElementById("quiz-feedback");

const historySection = document.getElementById("history-section");
const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history");

async function fetchExplanation(concept, level) {
  const response = await fetch("/api/explain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ concept, level })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Server Error (${response.status})`);
  }

  return data;
}

function renderCards(data, level) {
  badgeLevel.textContent = level;
  explanationText.textContent = data.simple_explanation;
  exampleText.textContent = data.real_world_example;
  takeawayText.textContent = data.key_takeaway;

  quizQuestion.textContent = data.quiz.question;
  quizOptions.innerHTML = "";
  quizFeedback.textContent = "";
  quizFeedback.classList.add("hidden");

  data.quiz.options.forEach((optionText, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-btn";
    btn.textContent = optionText;

    btn.addEventListener("click", () => {
      const allBtns = quizOptions.querySelectorAll(".quiz-btn");
      allBtns.forEach((b) => (b.disabled = true));

      const isCorrect = index === data.quiz.answer_index;
      btn.classList.add(isCorrect ? "correct" : "wrong");

      if (!isCorrect && allBtns[data.quiz.answer_index]) {
        allBtns[data.quiz.answer_index].classList.add("correct");
      }

      quizFeedback.textContent = `${isCorrect ? "Correct! " : "Not quite. "}${data.quiz.explanation}`;
      quizFeedback.classList.remove("hidden");
    });

    quizOptions.appendChild(btn);
  });

  resultsEl.classList.remove("hidden");
}

function saveToHistory(concept, level, data) {
  const history = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  const filtered = history.filter(
    (item) => !(item.concept.toLowerCase() === concept.toLowerCase() && item.level === level)
  );
  filtered.unshift({ concept, level, data });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered.slice(0, 8)));
  renderHistory();
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (history.length === 0) {
    historySection.classList.add("hidden");
    return;
  }

  historyList.innerHTML = "";
  history.forEach((item) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = `${item.concept} (${item.level})`;
    chip.addEventListener("click", () => {
      conceptInput.value = item.concept;
      renderCards(item.data, item.level);
      errorBox.classList.add("hidden");
    });
    historyList.appendChild(chip);
  });

  historySection.classList.remove("hidden");
}

function setLoading(isLoading) {
  loadingEl.classList.toggle("hidden", !isLoading);
  submitBtn.disabled = isLoading;
  if (isLoading) {
    resultsEl.classList.add("hidden");
    errorBox.classList.add("hidden");
  }
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const concept = conceptInput.value.trim();
  const level = document.querySelector('input[name="level"]:checked').value;
  if (!concept) return;

  setLoading(true);
  try {
    const result = await fetchExplanation(concept, level);
    renderCards(result, level);
    saveToHistory(concept, level, result);
  } catch (err) {
    showError(err.message);
  } finally {
    setLoading(false);
  }
});

document.querySelectorAll(".sample-topics .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    conceptInput.value = chip.dataset.topic;
    form.requestSubmit();
  });
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  renderHistory();
});

renderHistory();