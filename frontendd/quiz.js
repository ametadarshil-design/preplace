/* ══════════════════════════════════════════════════════
   PrepPlace Quiz Engine  |  quiz.js
   Categories: Aptitude · Logical Reasoning · Programming
   Difficulties: Easy · Moderate · Hard

   Backend integration:
   - After quiz submission → POST /api/quiz/submit saves the result
   - Quiz still works fully offline (questions are in the local bank)
══════════════════════════════════════════════════════ */

// ── Backend URL
const API_BASE = "http://localhost:5000";

// ── Get user from localStorage (set during login)
const _quizUser = JSON.parse(localStorage.getItem("user"));
const _quizUserId = _quizUser ? _quizUser.id : null;


async function saveQuizResultToBackend(score, total) {
  if (!_quizUserId) return; // user not logged in — skip saving

  // Map difficulty from quiz.js format → backend format
  // quiz.js uses: easy / moderate / hard
  // backend ENUM accepts: easy / medium / hard
  const diffMap = { easy: "easy", moderate: "medium", hard: "hard" };
  const difficulty = diffMap[state.difficulty] || state.difficulty;

  try {
    // Uses /api/quiz/save-result — directly saves the pre-calculated score
    // This works because quiz questions come from the local JS bank (not the DB)
    await fetch(`${API_BASE}/api/quiz/save-result`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id:    _quizUserId,
        category:   state.category,  // e.g. "aptitude"
        difficulty: difficulty,       // e.g. "easy"
        score:      score,            // number correct
        total:      total,            // total questions
      }),
    });
    console.log(`Quiz result saved to backend: ${score}/${total}`);
  } catch (err) {
    // Silent fail — quiz remains fully usable offline
    console.warn("Could not save quiz result to backend:", err.message);
  }
}


// ─────────────────────────────────────────────────────
//  QUESTION BANK
// ─────────────────────────────────────────────────────
const QUESTION_BANK = {

  aptitude: {
    easy: [
      { q: "What is 15% of 200?", opts: ["25","30","35","40"], ans: 1 },
      { q: "A train travels 180 km in 3 hours. What is its speed in km/h?", opts: ["50","55","60","65"], ans: 2 },
      { q: "If 8 workers can complete a job in 12 days, how many days will 12 workers take?", opts: ["6","8","9","10"], ans: 1 },
      { q: "The ratio of two numbers is 3:5 and their sum is 64. What is the larger number?", opts: ["36","40","44","48"], ans: 1 },
      { q: "A shopkeeper buys an item for Rs.500 and sells it for Rs.600. What is the profit percentage?", opts: ["15%","18%","20%","25%"], ans: 2 },
      { q: "Simple interest on Rs.2000 at 5% per annum for 3 years is:", opts: ["Rs.250","Rs.300","Rs.350","Rs.400"], ans: 1 },
      { q: "If 40% of a number is 160, what is the number?", opts: ["360","380","400","420"], ans: 2 },
      { q: "What is the LCM of 12 and 18?", opts: ["24","30","36","54"], ans: 2 },
      { q: "A pipe fills a tank in 10 hours. How much of the tank is filled in 4 hours?", opts: ["1/3","2/5","3/7","2/3"], ans: 1 },
      { q: "The average of 5 numbers is 20. If one number is removed, the average becomes 18. What was the removed number?", opts: ["24","26","28","30"], ans: 2 },
    ],
    moderate: [
      { q: "A and B together can do a piece of work in 12 days. B alone can do it in 30 days. In how many days can A alone do it?", opts: ["15","18","20","24"], ans: 2 },
      { q: "Two trains of length 120m and 80m run at 90 km/h and 54 km/h in opposite directions. Time to cross each other:", opts: ["4 sec","6 sec","8 sec","10 sec"], ans: 2 },
      { q: "The compound interest on Rs.8000 for 2 years at 10% p.a. is:", opts: ["Rs.1680","Rs.1760","Rs.1850","Rs.1600"], ans: 0 },
      { q: "A boat covers 20 km upstream in 5 hrs. Speed of current is 2 km/h. Speed of boat in still water (km/h):", opts: ["5","6","7","8"], ans: 1 },
      { q: "The HCF of two numbers is 12 and their LCM is 240. If one number is 48, what is the other?", opts: ["54","60","72","84"], ans: 1 },
      { q: "In a mixture of 60 litres, ratio of milk to water is 2:1. To make ratio 1:2, water to be added:", opts: ["40L","50L","55L","60L"], ans: 3 },
      { q: "A can finish work in 18 days, B in 15 days. B worked for 10 days then left. A alone finishes in:", opts: ["5 days","6 days","8 days","9 days"], ans: 1 },
      { q: "A sum doubles itself in 8 years at simple interest. Rate of interest:", opts: ["10%","11%","12.5%","15%"], ans: 2 },
      { q: "The diagonal of a rectangle is 13 cm, one side is 5 cm. Area of rectangle (sq cm):", opts: ["50","55","60","65"], ans: 2 },
      { q: "In what ratio should Rs.12/kg and Rs.18/kg tea be mixed to get a mixture worth Rs.14/kg?", opts: ["1:2","2:1","2:3","3:2"], ans: 1 },
    ],
    hard: [
      { q: "A contractor undertakes to complete a project in 50 days and employs 40 workers. After 30 days, only 2/5 of work is done. How many extra workers must be hired?", opts: ["20","25","30","35"], ans: 1 },
      { q: "Pipes A and B fill a cistern in 12 and 15 minutes. Pipe C empties it in 10 minutes. All opened simultaneously, the cistern fills in:", opts: ["1 hr 10 min","1 hr 20 min","1 hr 30 min","2 hrs"], ans: 1 },
      { q: "Two cyclists start from points 300 km apart and move towards each other at 25 and 35 km/h. A fly travels between them at 60 km/h until they meet. Distance flown by fly:", opts: ["240 km","280 km","300 km","320 km"], ans: 2 },
      { q: "A merchant sells goods at 20% profit. Had he bought at 20% less and sold at 10% more, profit % would be:", opts: ["45%","50%","55%","60%"], ans: 1 },
      { q: "Rs.6200 is divided among A, B, C. A gets Rs.200 more than B and B gets Rs.400 more than C. C gets:", opts: ["Rs.1400","Rs.1600","Rs.1800","Rs.1200"], ans: 0 },
      { q: "If log 2 = 0.3010, the number of digits in 2^50 is:", opts: ["15","16","17","18"], ans: 0 },
      { q: "A sphere of radius 6 cm is melted to form small balls of radius 0.5 cm each. Number of balls formed:", opts: ["1500","1728","2000","2048"], ans: 1 },
      { q: "Speed of a boat in still water is 15 km/h. It goes 30 km upstream and returns downstream in 4 hrs 30 min. Speed of stream (km/h):", opts: ["3","4","5","6"], ans: 2 },
      { q: "In an exam, 40% failed in English, 30% in Maths, 10% in both. Percentage who passed both:", opts: ["35%","40%","45%","50%"], ans: 1 },
      { q: "If x + 1/x = 3, find x^3 + 1/x^3:", opts: ["18","20","22","24"], ans: 0 },
    ],
  },

  logical: {
    easy: [
      { q: "Which number should come next in the series: 2, 4, 8, 16, ___?", opts: ["24","28","32","36"], ans: 2 },
      { q: "If FRIEND is coded as GSJFOE, how is ENEMY coded?", opts: ["FOFNZ","GOFMZ","FNEMZ","FOFMY"], ans: 0 },
      { q: "A is B's sister. C is B's mother. D is C's father. E is D's mother. How is A related to D?", opts: ["Granddaughter","Daughter","Niece","Sister"], ans: 0 },
      { q: "Find the odd one out: Apple, Mango, Potato, Banana", opts: ["Apple","Mango","Potato","Banana"], ans: 2 },
      { q: "Pointing to a photograph a woman says 'He is the only son of my father's wife.' What is she to the person?", opts: ["Sister","Aunt","Niece","Mother"], ans: 0 },
      { q: "All cats are animals. All dogs are animals. Conclusion: All cats are dogs. Is this valid?", opts: ["True","False","Uncertain","Partially true"], ans: 1 },
      { q: "In a row of 20 students, A is 8th from the left. B is 5th from the right. How many students are between A and B?", opts: ["5","6","7","8"], ans: 2 },
      { q: "Pointing to a man, a woman says 'His mother is the only daughter of my mother.' How is the woman related to the man?", opts: ["Mother","Grandmother","Aunt","Sister"], ans: 0 },
      { q: "If South-East becomes North and North-East becomes West, then West becomes:", opts: ["South-East","North-East","South-West","North-West"], ans: 0 },
      { q: "Choose the missing term: B2, D4, F6, H8, ___", opts: ["I9","J10","K11","L12"], ans: 1 },
      { q: "A clock shows 3:15. What is the angle between the hour and minute hand?", opts: ["0°","7.5°","15°","22.5°"], ans: 1 },
      { q: "If ROSE is coded as 6821, CHAIR is coded as 73456, PREACH is coded as:", opts: ["961473","961347","246173","246137"], ans: 0 },
    ],
    moderate: [
      { q: "In a class, 40 study Maths, 35 study Science, 20 study both. How many study at least one subject?", opts: ["50","55","60","65"], ans: 1 },
      { q: "Find the next term: 3, 7, 13, 21, 31, ___?", opts: ["38","43","45","50"], ans: 1 },
      { q: "A cube painted on all 6 faces is cut into 64 equal small cubes. How many have exactly 2 painted faces?", opts: ["12","16","20","24"], ans: 3 },
      { q: "Statements: All roses are flowers. Some flowers are red. Conclusion: Some roses are red. Valid?", opts: ["Yes","No","Uncertain","Partially valid"], ans: 1 },
      { q: "In a certain code: 5#3 = 16, 7#2 = 23, 6#4 = 22. Find 8#3:", opts: ["25","27","28","29"], ans: 1 },
      { q: "A man walks 6 km North, turns East 8 km, then South 6 km. How far is he from the start?", opts: ["6 km","8 km","10 km","14 km"], ans: 1 },
      { q: "Insert missing number: 4, 10, 28, 82, ___?", opts: ["216","244","246","250"], ans: 2 },
      { q: "A is heavier than B, lighter than C. D is heavier than A but lighter than E. Who is the lightest?", opts: ["A","B","D","C"], ans: 1 },
      { q: "If PAINT = 74128 and TIRE = 2896, how is RETAIN coded?", opts: ["892418","894218","982418","982481"], ans: 0 },
      { q: "Every 2nd person has glasses, every 3rd person is tall. What fraction has both?", opts: ["1/5","1/6","1/7","1/8"], ans: 1 },
      { q: "Five persons A–E sit in a row. A is not at either end. B is to the right of D. D is at the left end. C is exactly between A and E. Who is at the right end?", opts: ["A","B","C","E"], ans: 3 },
      { q: "A number when divided by 3, 4, 5 leaves remainder 2. Smallest such number:", opts: ["56","58","62","66"], ans: 2 },
    ],
    hard: [
      { q: "A committee of 5 chosen from 6 men and 4 women with at least 2 women. Number of ways:", opts: ["120","156","186","212"], ans: 2 },
      { q: "How many times do the hands of a clock form a right angle between 12 noon and 12 midnight?", opts: ["22","24","44","48"], ans: 2 },
      { q: "A farmer has cows, hens, and dogs. Total animals = 40, total legs = 100, cows + hens = 32. How many dogs?", opts: ["6","8","10","12"], ans: 1 },
      { q: "6 people sit around a circular table. In how many ways can they sit if two particular people always sit together?", opts: ["48","72","120","240"], ans: 0 },
      { q: "If * means +, + means /, / means *, − means −, evaluate: 18 * 5 + 5 / 2 − 3", opts: ["20","21","22","23"], ans: 0 },
      { q: "In a row of 30 persons, A is 20th from left and B is 15th from right. They exchange places. A becomes 27th from left. Where was B from left originally?", opts: ["11","13","14","16"], ans: 2 },
      { q: "The sum of ages of 5 children born at intervals of 4 years is 60. Age of youngest child:", opts: ["4","6","8","10"], ans: 0 },
      { q: "There are 8 points in a plane, no 3 collinear. Number of triangles formed:", opts: ["28","36","56","70"], ans: 2 },
      { q: "A box has 4 red, 5 blue, 6 green balls. Minimum balls to ensure picking 2 of the same colour:", opts: ["4","7","8","10"], ans: 0 },
      { q: "All M are N. No N are P. Some P are Q. Conclusion 1: No M is P. Conclusion 2: Some Q are not N. Both valid?", opts: ["Yes, both","No, neither","Only 1st","Only 2nd"], ans: 0 },
      { q: "In a class of 100, those who passed Maths: 65, Physics: 70, Chemistry: 72. Maximum who passed all three:", opts: ["65","67","68","70"], ans: 0 },
      { q: "There are 6 married couples. In how many ways can a group of 3 be selected with no married couple together?", opts: ["96","112","120","128"], ans: 1 },
    ],
  },

  programming: {
    easy: [
      { q: "Which data structure follows LIFO (Last In First Out)?", opts: ["Queue","Stack","Linked List","Tree"], ans: 1 },
      { q: "What is the time complexity of Binary Search?", opts: ["O(n)","O(n²)","O(log n)","O(n log n)"], ans: 2 },
      { q: "Which of the following is NOT a primitive data type in Java?", opts: ["int","char","String","boolean"], ans: 2 },
      { q: "Which loop is guaranteed to execute at least once?", opts: ["for","while","do-while","foreach"], ans: 2 },
      { q: "What is the output of: print(2 ** 3) in Python?", opts: ["6","8","9","5"], ans: 1 },
      { q: "Which sorting algorithm has the best average-case time complexity?", opts: ["Bubble Sort","Insertion Sort","Quick Sort","Selection Sort"], ans: 2 },
      { q: "What does SQL stand for?", opts: ["Structured Query Language","Standard Query List","Strong Query Language","Simple Query Logic"], ans: 0 },
      { q: "A class that cannot be instantiated is called a:", opts: ["Final class","Static class","Abstract class","Sealed class"], ans: 2 },
      { q: "What does HTTP stand for?", opts: ["HyperText Transfer Protocol","High Tech Transfer Protocol","Hyper Transfer Text Process","HyperText Technical Protocol"], ans: 0 },
      { q: "Which of these is a valid way to declare an array in C?", opts: ["int arr[5];","int arr = new int[5];","array int arr[5];","int[] arr;"], ans: 0 },
    ],
    moderate: [
      { q: "What is the space complexity of a recursive Fibonacci function without memoization?", opts: ["O(1)","O(n)","O(n²)","O(2^n)"], ans: 1 },
      { q: "In Python: list1=[1,2,3]; list2=list1; list2.append(4); print(list1) — output?", opts: ["[1,2,3]","[1,2,3,4]","Error","None"], ans: 1 },
      { q: "Which HTTP method is idempotent but NOT safe?", opts: ["GET","PUT","POST","DELETE"], ans: 1 },
      { q: "What is the result of XOR of a number with itself?", opts: ["1","The number itself","0","-1"], ans: 2 },
      { q: "Which design pattern ensures only one instance of a class exists?", opts: ["Factory","Observer","Singleton","Decorator"], ans: 2 },
      { q: "In a min-heap, the root element is always:", opts: ["Maximum","Minimum","Random","Median"], ans: 1 },
      { q: "What is a deadlock in operating systems?", opts: ["A program that runs infinitely","Processes waiting for each other indefinitely","Crash due to memory overflow","CPU scheduling error"], ans: 1 },
      { q: "What does the 'volatile' keyword in Java ensure?", opts: ["Thread safety through locks","Variable is not cached by threads","Variable is immutable","Variable is static"], ans: 1 },
      { q: "What is a foreign key in a relational database?", opts: ["A unique identifier within a table","A key that references the primary key of another table","An encrypted key","A composite key"], ans: 1 },
      { q: "In Big-O notation, which of these represents the slowest growth?", opts: ["O(log n)","O(n)","O(n log n)","O(n²)"], ans: 3 },
    ],
    hard: [
      { q: "What is the number of distinct Binary Search Trees with 4 nodes? (Catalan number)", opts: ["12","14","16","18"], ans: 1 },
      { q: "What is the worst-case time complexity of QuickSort?", opts: ["O(n log n)","O(n²)","O(n)","O(log n)"], ans: 1 },
      { q: "In a graph with V vertices and E edges, DFS has time complexity:", opts: ["O(V)","O(E)","O(V+E)","O(V×E)"], ans: 2 },
      { q: "What problem does the Dining Philosophers problem primarily illustrate?", opts: ["Race conditions","Deadlock and resource allocation","Memory leaks","Process starvation only"], ans: 1 },
      { q: "Which data structure is used for implementing an LRU Cache efficiently?", opts: ["Array + Binary Search","HashMap + Doubly Linked List","BST","Stack + Queue"], ans: 1 },
      { q: "What is tail recursion optimization?", opts: ["Compiler converts tail recursion to an iterative loop","Adds extra stack frames","Memoizes function calls","Converts to dynamic programming"], ans: 0 },
      { q: "In TCP/IP, which layer handles logical addressing (IP addresses)?", opts: ["Physical","Data Link","Network","Transport"], ans: 2 },
      { q: "In Java: int x=5; System.out.println(x++ + ++x); — output?", opts: ["11","12","13","14"], ans: 1 },
      { q: "The amortized time complexity of push/pop in a dynamic array (like ArrayList):", opts: ["O(n)","O(log n)","O(1)","O(n log n)"], ans: 2 },
      { q: "In a B-tree of order m, each internal node can have at most how many children?", opts: ["m","m-1","m+1","2m"], ans: 0 },
    ],
  },
};

// Time limits in seconds per difficulty
const TIME_LIMITS = { easy: 600, moderate: 900, hard: 1200 };

// ─────────────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────────────
let state = {
  category: null,
  difficulty: null,
  questions: [],
  currentIndex: 0,
  answers: [],        // -1 = unanswered
  timerSeconds: 0,
  timerInterval: null,
};

// ─────────────────────────────────────────────────────
//  MODAL HELPERS
// ─────────────────────────────────────────────────────
function openModal(id) {
  const el = document.getElementById(id);
  el.style.display = 'flex';
  requestAnimationFrame(() => el.classList.add('active'));
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  const el = document.getElementById(id);
  el.classList.remove('active');
  setTimeout(() => { el.style.display = 'none'; }, 200);
  document.body.style.overflow = '';
}

function closeAllModals() {
  ['difficultyModal','quizModal','resultsModal'].forEach(id => closeModal(id));
  clearInterval(state.timerInterval);
}

// ─────────────────────────────────────────────────────
//  OPEN DIFFICULTY MODAL
// ─────────────────────────────────────────────────────
const CATEGORY_META = {
  aptitude:    { icon: '📊', label: 'Aptitude' },
  logical:     { icon: '🧩', label: 'Logical Reasoning' },
  programming: { icon: '💻', label: 'Programming Basics' },
};

function openDifficultyModal(category) {
  state.category = category;
  const meta = CATEGORY_META[category];
  document.getElementById('diffModalIcon').textContent  = meta.icon;
  document.getElementById('diffModalTitle').textContent = meta.label + ' Quiz';
  document.getElementById('diffModalSubtitle').textContent = 'Select a difficulty level to begin';
  openModal('difficultyModal');
}

// ─────────────────────────────────────────────────────
//  SELECT DIFFICULTY → START QUIZ
// ─────────────────────────────────────────────────────
function selectDifficulty(diff) {
  state.difficulty = diff;
  closeModal('difficultyModal');

  state.questions = [...QUESTION_BANK[state.category][diff]];
  state.answers   = new Array(state.questions.length).fill(-1);
  state.currentIndex = 0;
  state.timerSeconds = TIME_LIMITS[diff];

  // Update UI badges
  const meta = CATEGORY_META[state.category];
  document.getElementById('quizCatBadge').textContent = meta.icon + ' ' + meta.label;

  const pillEl = document.getElementById('quizDiffBadge');
  pillEl.textContent = diff.charAt(0).toUpperCase() + diff.slice(1);
  pillEl.className = 'diff-badge-pill ' + diff + '-pill';

  openModal('quizModal');
  renderQuestion();
  startTimer();
}

// ─────────────────────────────────────────────────────
//  RENDER QUESTION
// ─────────────────────────────────────────────────────
function renderQuestion() {
  const idx   = state.currentIndex;
  const q     = state.questions[idx];
  const total = state.questions.length;

  document.getElementById('qNumber').textContent = 'Q' + (idx + 1);
  document.getElementById('qText').textContent   = q.q;

  const pct = ((idx + 1) / total) * 100;
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('progressText').textContent = `Question ${idx+1} of ${total}`;

  // Options
  const grid = document.getElementById('optionsGrid');
  grid.innerHTML = '';
  const letters = ['A','B','C','D'];

  q.opts.forEach((opt, i) => {
    const div = document.createElement('div');
    div.className = 'option-item' + (state.answers[idx] === i ? ' selected' : '');
    div.innerHTML = `
      <span class="option-letter">${letters[i]}</span>
      <span class="option-text">${opt}</span>
    `;
    div.onclick = () => selectOption(i);
    grid.appendChild(div);
  });

  // Nav buttons
  document.getElementById('prevBtn').disabled = (idx === 0);
  document.getElementById('nextBtn').disabled = (idx === total - 1);

  buildDotNav();
  updateAnsweredStatus();
}

function selectOption(optIndex) {
  state.answers[state.currentIndex] = optIndex;
  renderQuestion();
}

// ─────────────────────────────────────────────────────
//  DOT NAVIGATION
// ─────────────────────────────────────────────────────
function buildDotNav() {
  const container = document.getElementById('dotNav');
  container.innerHTML = '';

  state.questions.forEach((_, i) => {
    const dot = document.createElement('div');
    let cls = 'q-dot';
    if (state.answers[i] !== -1) cls += ' answered';
    if (i === state.currentIndex) cls += ' current';
    dot.className = cls;
    dot.title = 'Question ' + (i + 1);
    dot.onclick = () => { state.currentIndex = i; renderQuestion(); };
    container.appendChild(dot);
  });
}

function updateAnsweredStatus() {
  const answered = state.answers.filter(a => a !== -1).length;
  document.getElementById('answeredStatus').textContent =
    `${answered} / ${state.questions.length} answered`;
}

// ─────────────────────────────────────────────────────
//  NAVIGATION
// ─────────────────────────────────────────────────────
function nextQuestion() {
  if (state.currentIndex < state.questions.length - 1) {
    state.currentIndex++;
    renderQuestion();
  }
}

function prevQuestion() {
  if (state.currentIndex > 0) {
    state.currentIndex--;
    renderQuestion();
  }
}

// ─────────────────────────────────────────────────────
//  TIMER
// ─────────────────────────────────────────────────────
function startTimer() {
  clearInterval(state.timerInterval);
  updateTimerDisplay();

  state.timerInterval = setInterval(() => {
    state.timerSeconds--;
    updateTimerDisplay();

    if (state.timerSeconds <= 0) {
      clearInterval(state.timerInterval);
      submitQuiz(true); // auto-submit on time up
    }
  }, 1000);
}

function updateTimerDisplay() {
  const s    = state.timerSeconds;
  const mins = Math.floor(s / 60).toString().padStart(2, '0');
  const secs = (s % 60).toString().padStart(2, '0');
  document.getElementById('timerDisplay').textContent = `${mins}:${secs}`;

  const block = document.getElementById('timerBlock');
  block.className = 'timer-block';
  if (s <= 60)       block.classList.add('danger');
  else if (s <= 180) block.classList.add('warning');
}

// ─────────────────────────────────────────────────────
//  SUBMIT QUIZ
// ─────────────────────────────────────────────────────

function submitQuiz(auto = false) {
  clearInterval(state.timerInterval);

const btn = document.getElementById("submitBtn");

if (btn) {
  btn.disabled = true;
  btn.innerText = "Submitting...";
}

  const total = state.questions.length;
  const answered = state.answers.filter(a => a !== -1).length;

  // ⚠️ Prevent empty submit
  if (!auto && answered === 0) {
    alert("Please answer at least one question!");
    startTimer();
    return;
  }

  // ⚠️ Confirm if unanswered questions exist
  if (!auto) {
    const unanswered = total - answered;
    if (unanswered > 0) {
      const ok = confirm(`You have ${unanswered} unanswered questions. Submit anyway?`);
      if (!ok) {
        startTimer();
        return;
      }
    }
  }

  // ✅ Calculate score BEFORE closing
  let correct = 0;

  state.questions.forEach((q, i) => {
    if (state.answers[i] === q.ans) {
      correct++;
    }
  });

  // 🔥 SEND TO BACKEND (optional but recommended)
  saveQuizResultToBackend(correct, total);

  // ✅ UI FLOW
  closeModal('quizModal');
  showResults();
}

// ─────────────────────────────────────────────────────
//  RESULTS
// ─────────────────────────────────────────────────────
function showResults() {
  const qs = state.questions;
  let correct = 0, wrong = 0, skipped = 0;

  qs.forEach((q, i) => {
    if      (state.answers[i] === -1)    skipped++;
    else if (state.answers[i] === q.ans) correct++;
    else                                  wrong++;
  });

  const total = qs.length;
  const pct   = Math.round((correct / total) * 100);

  // Choose trophy & title by score
  let trophy, title, sub;
  if (pct >= 80) {
    trophy = '🏆'; title = 'Excellent!'; sub = 'Outstanding — you nailed it!';
  } else if (pct >= 60) {
    trophy = '🎯'; title = 'Good Job!'; sub = 'Solid effort — keep pushing!';
  } else if (pct >= 40) {
    trophy = '📈'; title = 'Keep Going!'; sub = 'Room for improvement — try again!';
  } else {
    trophy = '💪'; title = 'Keep Practicing!'; sub = "Don't give up — every attempt builds skill!";
  }

  document.getElementById('trophyEmoji').textContent    = trophy;
  document.getElementById('resultsTitle').textContent   = title;
  document.getElementById('resultsSubtitle').textContent= sub;
  document.getElementById('scorePercent').textContent   = pct + '%';
  document.getElementById('correctNum').textContent     = correct;
  document.getElementById('wrongNum').textContent       = wrong;
  document.getElementById('skipNum').textContent        = skipped;

  // Animate score ring
  const circumference = 314; // 2π × 50
  const offset = circumference - (pct / 100) * circumference;
  const ring   = document.getElementById('ringFill');
  ring.style.strokeDashoffset = circumference;
  ring.style.stroke = pct >= 60 ? '#5b4fcf' : pct >= 40 ? '#f59e0b' : '#ef4444';
  setTimeout(() => { ring.style.strokeDashoffset = offset; }, 120);

  // Build question review list
  const reviewList = document.getElementById('reviewList');
  reviewList.innerHTML = '';
  const letters = ['A','B','C','D'];

  qs.forEach((q, i) => {
    const userAns   = state.answers[i];
    const isSkipped = userAns === -1;
    const isCorrect = !isSkipped && userAns === q.ans;

    const item = document.createElement('div');
    item.className = 'review-item ' + (isSkipped ? 'skip-item' : isCorrect ? 'correct-item' : 'wrong-item');

    const statusIcon = isSkipped ? '⏭' : isCorrect ? '✅' : '❌';

    let ansHtml;
    if (isSkipped) {
      ansHtml = `<div class="rv-skipped">Your answer: <b>Not answered</b></div>`;
    } else if (isCorrect) {
      ansHtml = `<div class="rv-correct-ans">Your answer: <b>${letters[userAns]}. ${q.opts[userAns]}</b> ✓</div>`;
    } else {
      ansHtml = `
        <div class="rv-your-ans">Your answer: <b>${letters[userAns]}. ${q.opts[userAns]}</b></div>
        <div class="rv-correct-ans">Correct answer: <b>${letters[q.ans]}. ${q.opts[q.ans]}</b></div>
      `;
    }

    item.innerHTML = `
      <div class="rv-header">
        <span class="rv-status">${statusIcon}</span>
        <span class="rv-q">Q${i+1}. ${q.q}</span>
      </div>
      <div class="rv-answers">${ansHtml}</div>
    `;
    reviewList.appendChild(item);
  });

  openModal('resultsModal');

  // ── Save quiz result to backend ──────────────────────────────
  // This runs silently — quiz still works even if server is offline
  saveQuizResultToBackend(correct, total);
}

// ─────────────────────────────────────────────────────
//  RETRY & RANDOM QUIZ
// ─────────────────────────────────────────────────────
function retryQuiz() {
  closeModal('resultsModal');
  selectDifficulty(state.difficulty);
}

function startRandomQuiz() {
  const cats  = ['aptitude','logical','programming'];
  const diffs = ['easy','moderate','hard'];
  state.category = cats[Math.floor(Math.random() * cats.length)];
  selectDifficulty(diffs[Math.floor(Math.random() * diffs.length)]);
}

// ─────────────────────────────────────────────────────
//  CLOSE ON OVERLAY CLICK (only difficulty modal)
// ─────────────────────────────────────────────────────
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay && overlay.id === 'difficultyModal') {
      closeModal('difficultyModal');
    }
  });
});


