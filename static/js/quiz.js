let quizQuestions = [];
let currentQuestionIndex = 0;
let userScore = 0;
let selectedOption = null;
let answered = false;

document.addEventListener('DOMContentLoaded', function () {
  const quizCard = document.getElementById('quizCard');
  if (!quizCard) return;

  const nextButton = document.getElementById('quizNextBtn');
  const retryButton = document.getElementById('quizRetryBtn');
  const restartButton = document.getElementById('quizRestartBtn');
  const nameInput = document.getElementById('certNameInput');
  const nameDisplay = document.getElementById('certNameDisplay');

  nextButton.addEventListener('click', function () {
    if (answered) {
      currentQuestionIndex++;
      if (currentQuestionIndex === quizQuestions.length) {
        showResults();
      } else {
        renderQuestion();
      }
      return;
    }

    if (selectedOption === null) {
      showQuizError('Please select an answer before continuing.');
      return;
    }
    checkAnswer();
  });

  retryButton.addEventListener('click', loadQuestions);
  restartButton.addEventListener('click', function () {
    currentQuestionIndex = 0;
    userScore = 0;
    selectedOption = null;
    answered = false;
    document.getElementById('quizResultsCard').classList.add('d-none');
    quizCard.classList.remove('d-none');
    loadQuestions();
  });

  if (nameInput && nameDisplay) {
    nameInput.addEventListener('input', function () {
      nameDisplay.textContent = this.value.trim() || 'Valued Participant';
    });
  }

  loadQuestions();
});

async function loadQuestions() {
  const nextButton = document.getElementById('quizNextBtn');
  const questionText = document.getElementById('quizQuestionText');
  const optionsContainer = document.getElementById('quizOptionsContainer');
  const feedbackBox = document.getElementById('quizFeedbackBox');
  const questionNumber = document.getElementById('quizQuestionNum');
  const errorBox = document.getElementById('quizErrorBox');
  const retryButton = document.getElementById('quizRetryBtn');

  nextButton.disabled = true;
  questionText.textContent = 'Loading question...';
  questionNumber.textContent = 'Loading quiz...';
  optionsContainer.replaceChildren();
  feedbackBox.classList.add('d-none');
  errorBox.classList.add('d-none');
  retryButton.classList.add('d-none');

  try {
    const response = await fetch('/api/quiz/questions', {
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) {
      throw new Error(`Question request failed (${response.status}).`);
    }

    const data = await response.json();
    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      throw new Error('No quiz questions are available right now.');
    }
    if (data.questions.some(question =>
      !question.question ||
      !Array.isArray(question.options) ||
      question.options.length !== 4 ||
      !Number.isInteger(question.answer) ||
      question.answer < 0 ||
      question.answer > 3
    )) {
      throw new Error('The quiz returned incomplete question data.');
    }

    quizQuestions = data.questions;
    currentQuestionIndex = 0;
    userScore = 0;
    renderQuestion();
  } catch (error) {
    quizQuestions = [];
    questionNumber.textContent = 'Quiz unavailable';
    questionText.textContent = 'Unable to load the quiz.';
    optionsContainer.replaceChildren();
    showQuizError(error.message || 'Unable to load quiz questions. Please try again.');
    retryButton.classList.remove('d-none');
  }
}

function renderQuestion() {
  answered = false;
  selectedOption = null;
  const question = quizQuestions[currentQuestionIndex];
  const progressPercent = ((currentQuestionIndex + 1) / quizQuestions.length) * 100;
  const progressBar = document.getElementById('quizProgressBar');
  progressBar.style.width = `${progressPercent}%`;
  progressBar.setAttribute('aria-valuenow', progressPercent);

  document.getElementById('quizQuestionNum').textContent =
    `Question ${currentQuestionIndex + 1} of ${quizQuestions.length}`;
  document.getElementById('quizQuestionText').textContent = question.question;

  const optionsContainer = document.getElementById('quizOptionsContainer');
  optionsContainer.replaceChildren();
  question.options.forEach(function (option, index) {
    const optionButton = document.createElement('button');
    optionButton.type = 'button';
    optionButton.className = 'quiz-option';
    optionButton.setAttribute('aria-pressed', 'false');

    const letter = document.createElement('span');
    letter.className = 'badge bg-secondary rounded-circle px-2 py-1';
    letter.textContent = String.fromCharCode(65 + index);
    const text = document.createElement('span');
    text.textContent = option;
    optionButton.append(letter, text);

    optionButton.addEventListener('click', function () {
      if (answered) return;
      optionsContainer.querySelectorAll('.quiz-option').forEach(function (button) {
        button.classList.remove('selected');
        button.setAttribute('aria-pressed', 'false');
      });
      optionButton.classList.add('selected');
      optionButton.setAttribute('aria-pressed', 'true');
      selectedOption = index;
      document.getElementById('quizErrorBox').classList.add('d-none');
    });
    optionsContainer.appendChild(optionButton);
  });

  document.getElementById('quizFeedbackBox').classList.add('d-none');
  const nextButton = document.getElementById('quizNextBtn');
  nextButton.disabled = false;
  nextButton.textContent = 'Submit Answer';
  nextButton.className = 'btn btn-success px-4';
}

function checkAnswer() {
  answered = true;
  const question = quizQuestions[currentQuestionIndex];
  const options = document.querySelectorAll('#quizOptionsContainer .quiz-option');
  const isCorrect = selectedOption === question.answer;

  if (isCorrect) {
    userScore++;
    options[selectedOption].classList.add('correct');
  } else {
    options[selectedOption].classList.add('incorrect');
    options[question.answer].classList.add('correct');
  }
  options.forEach(function (option) {
    option.disabled = true;
  });

  const feedbackBox = document.getElementById('quizFeedbackBox');
  const alert = document.createElement('div');
  alert.className = `alert ${isCorrect ? 'alert-success' : 'alert-warning'} mb-0`;
  const heading = document.createElement('h6');
  heading.className = 'fw-bold mb-1';
  heading.textContent = isCorrect ? 'Correct!' : 'Incorrect';
  const explanation = document.createElement('p');
  explanation.className = 'mb-0 small';
  explanation.textContent = question.explanation;
  alert.append(heading, explanation);
  feedbackBox.replaceChildren(alert);
  feedbackBox.classList.remove('d-none');

  const nextButton = document.getElementById('quizNextBtn');
  nextButton.textContent = currentQuestionIndex === quizQuestions.length - 1
    ? 'View Final Results'
    : 'Next Question';
  nextButton.className = 'btn btn-primary px-4';
}

function showResults() {
  document.getElementById('quizCard').classList.add('d-none');
  document.getElementById('quizResultsCard').classList.remove('d-none');
  document.getElementById('quizFinalScore').textContent =
    `${userScore} / ${quizQuestions.length}`;
  const percentage = Math.round((userScore / quizQuestions.length) * 100);
  document.getElementById('quizFinalPercentage').textContent = `${percentage}%`;

  const title = document.getElementById('quizBadgeTitle');
  const message = document.getElementById('quizBadgeMessage');
  if (percentage >= 80) {
    title.textContent = 'Master Eco-Champion';
    message.textContent = 'Outstanding! You have a strong understanding of e-waste management.';
  } else if (percentage >= 60) {
    title.textContent = 'Green Guardian';
    message.textContent = 'Great work! Keep learning about responsible e-waste management.';
  } else {
    title.textContent = 'Environmental Learner';
    message.textContent = 'Good effort! Review the disposal guidance and try again.';
  }

  const dateDisplay = document.getElementById('certDateDisplay');
  dateDisplay.textContent = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function showQuizError(message) {
  const errorBox = document.getElementById('quizErrorBox');
  document.getElementById('quizErrorMessage').textContent = message;
  errorBox.classList.remove('d-none');
}
