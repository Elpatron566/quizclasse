
let quizzes = JSON.parse(localStorage.getItem('quizclasse_v2') || '[]');
let currentQuiz = null;
let currentQuizIndex = -1;


let draftQuiz = { title:'', subject:'', level:'', desc:'', questions:[] };

// Play state
let playState = { quiz:null, current:0, score:0, answers:[], answered:false };

// Mode : 'eleve' | 'prof'
// On lit le mode sauvegardé, sinon on démarre en mode élève
let appMode = localStorage.getItem('quizclasse_mode') || 'eleve';

// Code d'accès prof (modifiable ici par le développeur)
const CODE_PROF = '1234';


/**
 * Appelée au chargement de la page.
 * Applique le bon mode et affiche l'accueil.
 */
function initApp(){
  applyMode();
  renderHome();
}

/**
 * Affiche ou masque les éléments réservés au prof
 * selon le mode actuel (appMode).
 */
function applyMode(){
  const isProfMode = (appMode === 'prof');

  // Bouton "Créer un quiz" (FAB sur l'accueil)
  const fab = document.getElementById('fab-home');
  if(fab) fab.style.display = isProfMode ? 'flex' : 'none';

  // Espace en bas (compense le FAB absent en mode élève)
  const bottomSpace = document.getElementById('bottom-space');
  if(bottomSpace) bottomSpace.style.display = isProfMode ? 'block' : 'none';

  // Badge de mode dans la topbar de l'accueil
  const badge = document.getElementById('mode-badge');
  if(badge){
    badge.textContent = isProfMode ? '👩‍🏫 Prof' : '🎓 Élève';
    badge.className = 'mode-badge ' + (isProfMode ? 'prof' : 'eleve');
  }
}

// ═══════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════

/**
 * Navigue vers un écran par son id HTML.
 */
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0,0);
}

// ═══════════════════════════════════════
// HOME
// ═══════════════════════════════════════

/**
 * Génère et affiche la liste des quiz sur l'accueil.
 * En mode élève : affiche uniquement "Jouer".
 * En mode prof : affiche aussi le bouton d'accès au détail complet.
 */
function renderHome(){
  const list = document.getElementById('quiz-list');
  const noQ = document.getElementById('no-quiz');
  if(quizzes.length === 0){ list.innerHTML=''; noQ.classList.remove('hidden'); return; }
  noQ.classList.add('hidden');
  list.innerHTML = quizzes.map((q,i)=>`
    <div class="quiz-card" onclick="openQuizDetail(${i})">
      <div class="icon">${q.subject.split(' ')[0]||'📚'}</div>
      <div class="meta">
        <h3>${esc(q.title)}</h3>
        <p>${q.level||''} · ${q.questions.length} question${q.questions.length>1?'s':''}</p>
      </div>
      <div class="badge">${q.questions.length} Q</div>
      <span class="chevron">›</span>
    </div>
  `).join('');
}

// ═══════════════════════════════════════
// CONNEXION / DÉCONNEXION PROF
// ═══════════════════════════════════════

/**
 * Ouvre la modale de connexion prof.
 * Si on est déjà en mode prof, propose de se déconnecter.
 */
function openModeModal(){
  if(appMode === 'prof'){
    document.getElementById('modal-logout').classList.remove('hidden');
  } else {
    // Vide le champ avant d'ouvrir
    document.getElementById('code-input').value = '';
    document.getElementById('code-error').style.display = 'none';
    document.getElementById('modal-login').classList.remove('hidden');
    // Met le focus sur le champ après l'animation
    setTimeout(()=>document.getElementById('code-input').focus(), 300);
  }
}

/**
 * Vérifie le code saisi et bascule en mode prof si correct.
 */
function submitLogin(){
  const code = document.getElementById('code-input').value.trim();
  const errorEl = document.getElementById('code-error');
  if(code === CODE_PROF){
    appMode = 'prof';
    localStorage.setItem('quizclasse_mode','prof');
    closeModal('modal-login');
    applyMode();
    showToast('Mode professeur activé 👩‍🏫');
  } else {
    // Affiche le message d'erreur et secoue le champ
    errorEl.style.display = 'block';
    document.getElementById('code-input').classList.add('shake');
    setTimeout(()=>document.getElementById('code-input').classList.remove('shake'), 500);
  }
}

/**
 * Déconnecte le prof et repasse en mode élève.
 */
function logout(){
  appMode = 'eleve';
  localStorage.setItem('quizclasse_mode','eleve');
  closeModal('modal-logout');
  applyMode();
  showToast('Mode élève activé 🎓');
}

// ═══════════════════════════════════════
// QUIZ CREATION (réservée au prof)
// ═══════════════════════════════════════

/**
 * Valide les infos générales du quiz et passe à l'écran des questions.
 */
function goToQuestions(){
  const title = document.getElementById('quiz-title').value.trim();
  if(!title){ showToast('Donnez un titre au quiz !'); return; }
  draftQuiz.title = title;
  draftQuiz.subject = document.getElementById('quiz-subject').value;
  draftQuiz.level = document.getElementById('quiz-level').value.trim();
  draftQuiz.desc = document.getElementById('quiz-desc').value.trim();
  if(!draftQuiz.questions) draftQuiz.questions = [];
  document.getElementById('questions-screen-title').textContent = title;
  renderQuestionsList();
  showScreen('screen-questions');
}

/**
 * Affiche la liste des questions du quiz en cours de création.
 */
function renderQuestionsList(){
  const list = document.getElementById('questions-list');
  const noQ = document.getElementById('no-questions');
  if(draftQuiz.questions.length===0){ list.innerHTML=''; noQ.style.display='block'; return; }
  noQ.style.display='none';
  list.innerHTML = draftQuiz.questions.map((q,i)=>`
    <div class="question-item">
      <div class="q-num">${i+1}</div>
      <div class="q-info">
        <h4>${esc(q.text)}</h4>
        <p>${typeLabel(q.type)} · ${q.points} pt${q.points>1?'s':''}</p>
      </div>
      <button class="q-del" onclick="deleteQuestion(${i})">✕</button>
    </div>
  `).join('');
}

/**
 * Supprime une question du draft en cours.
 */
function deleteQuestion(i){
  draftQuiz.questions.splice(i,1);
  renderQuestionsList();
  showToast('Question supprimée');
}

/**
 * Sauvegarde le quiz (création ou modification) dans localStorage.
 */
function saveQuiz(){
  if(draftQuiz.questions.length===0){ showToast('Ajoutez au moins une question !'); return; }
  if(currentQuizIndex >= 0){
    quizzes[currentQuizIndex] = {...draftQuiz, plays: quizzes[currentQuizIndex].plays||0};
  } else {
    quizzes.push({...draftQuiz, plays:0});
  }
  persist();
  currentQuizIndex = -1;
  resetDraft();
  renderHome();
  showScreen('screen-home');
  showToast('Quiz sauvegardé ');
}

/**
 * Réinitialise les champs du formulaire de création.
 */
function resetDraft(){
  draftQuiz = { title:'', subject:'📐 Maths', level:'', desc:'', questions:[] };
  document.getElementById('quiz-title').value='';
  document.getElementById('quiz-level').value='';
  document.getElementById('quiz-desc').value='';
}

// ═══════════════════════════════════════
// ADD QUESTION
// ═══════════════════════════════════════
let currentType = 'qcm';
let options = [{text:'',correct:true},{text:'',correct:false}];
let vfAnswer = null;
let editingQIdx = -1;

/**
 * Ouvre l'écran d'ajout d'une nouvelle question (formulaire vierge).
 */
function openAddQuestion(){
  editingQIdx = -1;
  currentType = 'qcm';
  options = [{text:'',correct:true},{text:'',correct:false}];
  vfAnswer = null;
  document.getElementById('q-text').value='';
  document.getElementById('q-answer').value='';
  document.getElementById('q-explanation').value='';
  document.getElementById('q-points').value='1';
  document.getElementById('add-q-title').textContent='Nouvelle question';
  document.getElementById('save-question-btn').textContent='Ajouter ✓';
  selectType('qcm', document.querySelector('[data-type="qcm"]'));
  resetVFSelection();
  showScreen('screen-add-question');
}

/**
 * Sélectionne le type de question et affiche la section correspondante.
 */
function selectType(type, el){
  currentType = type;
  document.querySelectorAll('.type-btn').forEach(b=>b.classList.remove('selected'));
  if(el) el.classList.add('selected');
  document.getElementById('qcm-section').classList.toggle('hidden', type!=='qcm');
  document.getElementById('vf-section').classList.toggle('hidden', type!=='vrai-faux');
  document.getElementById('open-section').classList.toggle('hidden', type!=='ouverte'&&type!=='completude');
  if(type==='qcm') renderOptions();
}

/** Désélectionne Vrai/Faux. */
function resetVFSelection(){
  document.getElementById('vf-vrai').classList.remove('selected');
  document.getElementById('vf-faux').classList.remove('selected');
  vfAnswer=null;
}

/** Sélectionne Vrai ou Faux comme bonne réponse. */
function selectVF(v){
  vfAnswer=v;
  document.getElementById('vf-vrai').classList.toggle('selected',v==='vrai');
  document.getElementById('vf-faux').classList.toggle('selected',v==='faux');
}

/** Génère le HTML de la liste des options QCM. */
function renderOptions(){
  const list = document.getElementById('options-list');
  const letters = ['A','B','C','D','E','F'];
  list.innerHTML = options.map((o,i)=>`
    <div class="option-row">
      <div class="opt-radio ${o.correct?'correct':''}" onclick="setCorrect(${i})" title="Marquer comme correcte"></div>
      <input type="text" value="${esc(o.text)}" placeholder="Option ${letters[i]||i+1}"
        oninput="options[${i}].text=this.value">
      <button class="del-btn" onclick="removeOption(${i})" ${options.length<=2?'style="opacity:.3;pointer-events:none"':''}>✕</button>
    </div>
  `).join('');
}

function setCorrect(i){ options.forEach((o,j)=>o.correct=(j===i)); renderOptions(); }
function addOption(){ if(options.length<6){ options.push({text:'',correct:false}); renderOptions(); } }
function removeOption(i){ if(options.length>2){ options.splice(i,1); renderOptions(); } }

/** Valide et sauvegarde la question dans le draft. */
function saveQuestion(){
  const text = document.getElementById('q-text').value.trim();
  if(!text){ showToast('Écrivez une question !'); return; }
  let q = { type:currentType, text, explanation:document.getElementById('q-explanation').value.trim(), points:+document.getElementById('q-points').value };
  if(currentType==='qcm'){
    const filled = options.filter(o=>o.text.trim());
    if(filled.length<2){ showToast('Ajoutez au moins 2 options !'); return; }
    if(!filled.some(o=>o.correct)){ showToast('Marquez la bonne réponse (appuyez sur ●) !'); return; }
    q.options = options.map(o=>({...o}));
  } else if(currentType==='vrai-faux'){
    if(!vfAnswer){ showToast('Choisissez Vrai ou Faux !'); return; }
    q.answer = vfAnswer;
  } else {
    const ans = document.getElementById('q-answer').value.trim();
    if(!ans){ showToast('Indiquez la réponse attendue !'); return; }
    q.answer = ans;
  }
  if(editingQIdx>=0){ draftQuiz.questions[editingQIdx]=q; }
  else { draftQuiz.questions.push(q); }
  renderQuestionsList();
  showScreen('screen-questions');
  showToast(editingQIdx>=0?'Question modifiée ✓':'Question ajoutée ✓');
}


/**
 * Affiche l'écran de détail d'un quiz.
 * En mode élève : les boutons Modifier/Supprimer sont masqués.
 */
function openQuizDetail(i){
  currentQuizIndex = i;
  currentQuiz = quizzes[i];
  document.getElementById('detail-title').textContent = currentQuiz.title;
  document.getElementById('detail-subject').textContent = currentQuiz.subject+(currentQuiz.level?' · '+currentQuiz.level:'');
  document.getElementById('detail-desc').textContent = currentQuiz.desc||'';
  document.getElementById('detail-q-count').textContent = currentQuiz.questions.length;
  const pts = currentQuiz.questions.reduce((s,q)=>s+q.points,0);
  document.getElementById('detail-pts').textContent = pts;
  document.getElementById('detail-plays').textContent = currentQuiz.plays||0;

  // Liste des questions (aperçu)
  const dl = document.getElementById('detail-questions-list');
  dl.innerHTML = currentQuiz.questions.map((q,i)=>`
    <div class="question-item" style="cursor:default">
      <div class="q-num">${i+1}</div>
      <div class="q-info">
        <h4>${esc(q.text)}</h4>
        <p>${typeLabel(q.type)} · ${q.points} pt${q.points>1?'s':''}</p>
      </div>
    </div>
  `).join('');

  // Affiche/masque le bouton "Modifier" selon le mode
  const btnEdit = document.getElementById('btn-edit-quiz');
  if(btnEdit) btnEdit.style.display = (appMode === 'prof') ? '' : 'none';

  // Affiche/masque le bouton options (⋯) selon le mode
  const btnMenu = document.getElementById('btn-quiz-menu');
  if(btnMenu) btnMenu.style.display = (appMode === 'prof') ? '' : 'none';

  showScreen('screen-quiz-detail');
}

/** Charge le quiz courant dans le draft pour modification. */
function editCurrentQuiz(){
  draftQuiz = JSON.parse(JSON.stringify(currentQuiz));
  document.getElementById('quiz-title').value = draftQuiz.title;
  document.getElementById('quiz-subject').value = draftQuiz.subject;
  document.getElementById('quiz-level').value = draftQuiz.level||'';
  document.getElementById('quiz-desc').value = draftQuiz.desc||'';
  document.getElementById('questions-screen-title').textContent = draftQuiz.title;
  renderQuestionsList();
  showScreen('screen-questions');
}

/** Supprime le quiz courant après confirmation. */
function deleteCurrentQuiz(){
  quizzes.splice(currentQuizIndex,1);
  persist();
  renderHome();
  showScreen('screen-home');
  closeModal('modal-quiz-menu');
  showToast('Quiz supprimé');
}

function openQuizMenu(){ document.getElementById('modal-quiz-menu').classList.remove('hidden'); }

// ═══════════════════════════════════════
// PLAY
// ═══════════════════════════════════════

/** Lance une partie sur le quiz courant. */
function startQuiz(){
  playState = { quiz: JSON.parse(JSON.stringify(currentQuiz)), current:0, score:0, answers:[], answered:false };
  quizzes[currentQuizIndex].plays = (quizzes[currentQuizIndex].plays||0)+1;
  persist();
  document.getElementById('play-title').textContent = playState.quiz.title;
  renderPlayQuestion();
  showScreen('screen-play');
}

/** Rejoue le même quiz depuis le début. */
function replayQuiz(){
  playState = { quiz: playState.quiz, current:0, score:0, answers:[], answered:false };
  renderPlayQuestion();
  showScreen('screen-play');
}

/** Affiche la question courante selon son type. */
function renderPlayQuestion(){
  const {quiz, current} = playState;
  const q = quiz.questions[current];
  const total = quiz.questions.length;
  const pct = Math.round((current/total)*100);
  document.getElementById('progress-fill').style.width = pct+'%';
  document.getElementById('progress-text').textContent = `${current+1} / ${total}`;
  playState.answered = false;
  document.getElementById('play-next-btn').style.display='none';

  let html = `<div class="question-chip">Question ${current+1} · ${q.points} pt${q.points>1?'s':''}</div>
    <div class="question-text">${esc(q.text)}</div>`;

  if(q.type==='qcm'){
    const letters=['A','B','C','D','E','F'];
    html += q.options.filter(o=>o.text.trim()).map((o,i)=>`
      <button class="choice-btn" id="opt-${i}" onclick="answerQCM(${i})">
        <span class="letter">${letters[i]}</span>${esc(o.text)}
      </button>`).join('');
  } else if(q.type==='vrai-faux'){
    html += `<div class="true-false-row">
      <div class="tf-btn" id="tf-vrai" onclick="answerVF('vrai')"><div class="tf-icon">✅</div><span>Vrai</span></div>
      <div class="tf-btn" id="tf-faux" onclick="answerVF('faux')"><div class="tf-icon">❌</div><span>Faux</span></div>
    </div>`;
  } else {
    html += `<div class="open-answer">
      <input type="text" id="open-input" placeholder="Votre réponse..." onkeydown="if(event.key==='Enter')submitOpen()">
    </div>`;
    document.getElementById('play-next-btn').style.display='block';
    document.getElementById('play-next-btn').textContent = 'Valider →';
    document.getElementById('play-next-btn').onclick = submitOpen;
  }
  document.getElementById('play-body').innerHTML = html;
}

/** Gère la réponse à un QCM. */
function answerQCM(chosenIdx){
  if(playState.answered) return;
  playState.answered = true;
  const q = playState.quiz.questions[playState.current];
  const opts = q.options.filter(o=>o.text.trim());
  const isCorrect = opts[chosenIdx].correct;
  if(isCorrect) playState.score += q.points;
  playState.answers.push({q, correct:isCorrect, chosen: opts[chosenIdx].text});
  opts.forEach((_,i)=>{
    const btn = document.getElementById('opt-'+i);
    if(opts[i].correct) btn.classList.add('correct');
    else if(i===chosenIdx) btn.classList.add('wrong');
    btn.onclick=null;
  });
  showFeedback(isCorrect, q.explanation);
  showNextBtn();
}

/** Gère la réponse à une question Vrai/Faux. */
function answerVF(chosen){
  if(playState.answered) return;
  playState.answered = true;
  const q = playState.quiz.questions[playState.current];
  const isCorrect = (chosen === q.answer);
  if(isCorrect) playState.score += q.points;
  playState.answers.push({q, correct:isCorrect, chosen});
  const vrai = document.getElementById('tf-vrai');
  const faux = document.getElementById('tf-faux');
  if(q.answer==='vrai') vrai.classList.add('correct'); else vrai.classList.add('wrong');
  if(q.answer==='faux') faux.classList.add('correct'); else faux.classList.add('wrong');
  vrai.onclick=null; faux.onclick=null;
  showFeedback(isCorrect, q.explanation);
  showNextBtn();
}

/** Gère la soumission d'une réponse libre ou à compléter. */
function submitOpen(){
  if(playState.answered) return;
  playState.answered = true;
  const q = playState.quiz.questions[playState.current];
  const input = document.getElementById('open-input');
  const given = (input ? input.value.trim() : '');
  const isCorrect = given.toLowerCase().trim() === q.answer.toLowerCase().trim();
  if(isCorrect) playState.score += q.points;
  playState.answers.push({q, correct:isCorrect, chosen:given});
  if(input) input.disabled = true;
  showFeedback(isCorrect, q.explanation, `Réponse attendue : ${q.answer}`);
  document.getElementById('play-next-btn').textContent = 'Suivant →';
  document.getElementById('play-next-btn').onclick = handlePlayNext;
}

/** Affiche le bandeau de feedback après une réponse. */
function showFeedback(ok, explanation, extra){
  const body = document.getElementById('play-body');
  let fb = `<div class="feedback-banner ${ok?'ok':'ko'}">
    <span class="fb-icon">${ok?'🎉':'😕'}</span>
    ${ok ? 'bien vu chef' : "NOOOOON, mauvaise reponse. t'es bète ou quoi wesh"}
  </div>`;
  if(extra) fb += `<div class="explanation">${esc(extra)}</div>`;
  if(explanation) fb += `<div class="explanation">💡 ${esc(explanation)}</div>`;
  body.insertAdjacentHTML('beforeend', fb);
}

/** Affiche le bouton "Suivant" ou "Voir les résultats". */
function showNextBtn(){
  const btn = document.getElementById('play-next-btn');
  const {current, quiz} = playState;
  btn.style.display='block';
  btn.textContent = current+1 >= quiz.questions.length ? 'Voir les résultats 🏁' : 'Suivant →';
  btn.onclick = handlePlayNext;
}

/** Passe à la question suivante ou affiche les résultats. */
function handlePlayNext(){
  const {current, quiz} = playState;
  if(current+1 >= quiz.questions.length){ showResults(); return; }
  playState.current++;
  renderPlayQuestion();
}

// ═══════════════════════════════════════
// RESULTS
// ═══════════════════════════════════════

/** Calcule le score et affiche l'écran de résultats. */
function showResults(){
  const {quiz, score, answers} = playState;
  const total = quiz.questions.reduce((s,q)=>s+q.points,0);
  const pct = Math.round((score/total)*100);
  document.getElementById('res-score').textContent = score;
  document.getElementById('res-total').textContent = '/'+total+' pts';
  document.getElementById('res-subtitle').textContent = pct+'% de réussite';
  let title, medal;
  if(pct>=80){ title="Mashallah 🌟"; medal='🥇'; }
  else if(pct>=60){ title="C'est bien fils"; medal='🥈'; }
  else if(pct>=40){ title= "t'es un peu nul. Lache pas l'école surtout"; medal='🥉'; }
  else { title="t'es trop nul frrrrrrr, abondonne. Suicide toi"; medal='📖'; }
  document.getElementById('res-title').textContent = title;
  document.getElementById('results-medal').textContent = medal;
  const list = document.getElementById('results-list');
  list.innerHTML = answers.map(a=>`
    <div class="result-row">
      <div class="result-icon ${a.correct?'ok':'ko'}">${a.correct?'✅':'❌'}</div>
      <div class="r-text" title="${esc(a.q.text)}">${esc(a.q.text)}</div>
      <div class="r-badge ${a.correct?'ok':'ko'}">${a.correct?'+'+a.q.points+' pt':'0 pt'}</div>
    </div>
  `).join('');
  showScreen('screen-results');
}

// ═══════════════════════════════════════
// EXPORT / IMPORT (réservé au prof)
// ═══════════════════════════════════════

/** Exporte le quiz courant en fichier JSON téléchargeable. */
function exportQuiz(){
  const q = quizzes[currentQuizIndex];
  const data = JSON.stringify(q, null, 2);
  const blob = new Blob([data], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (q.title.replace(/[^a-z0-9]/gi,'_')||'quiz')+'.json';
  a.click();
  showToast('Fichier exporté !');
}

function importQuizTrigger(){
  closeModal('modal-quiz-menu');
  document.getElementById('import-file-input').click();
}

/** Lit un fichier JSON importé et l'ajoute à la liste des quiz. */
function importQuizFromFile(e){
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const q = JSON.parse(ev.target.result);
      if(!q.title || !Array.isArray(q.questions)) throw new Error('Format invalide');
      q.plays = 0;
      quizzes.push(q);
      persist();
      renderHome();
      showScreen('screen-home');
      showToast('Quiz importé : '+q.title);
    } catch(err){ showToast('Fichier invalide !'); }
  };
  reader.readAsText(file);
  e.target.value='';
}

// ═══════════════════════════════════════
// QUIT PLAY
// ═══════════════════════════════════════
function confirmQuitPlay(){ document.getElementById('modal-confirm-quit').classList.remove('hidden'); }
function quitPlay(){ closeModal('modal-confirm-quit'); showScreen('screen-quiz-detail'); }

// ═══════════════════════════════════════
// UTILS
// ═══════════════════════════════════════
function closeModal(id){ document.getElementById(id).classList.add('hidden'); }
function persist(){ localStorage.setItem('quizclasse_v2', JSON.stringify(quizzes)); }
function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function typeLabel(t){ return {qcm:'QCM','vrai-faux':'Vrai/Faux',ouverte:'Réponse libre',completude:'Compléter'}[t]||t; }

let toastTimer;
function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove('show'), 2500);
}

// ═══════════════════════════════════════
// SAMPLE QUIZ (premier lancement)
// ═══════════════════════════════════════
if(quizzes.length === 0){
  quizzes.push({
    title:'Exemple : Les Fractions', subject:'📐 Maths', level:'primère',
    desc:'Exercices sur les fractions simples.',
    plays:0,
    questions:[
      { type:'qcm', text:'Quelle fraction est égale à 1/2 ?', points:1, explanation:'1/2 = 2/4 car on multiplie numérateur et dénominateur par 2.',
        options:[{text:'1/3',correct:false},{text:'2/4',correct:true},{text:'3/5',correct:false},{text:'1/4',correct:false}] },
      { type:'vrai-faux', text:'3/4 est plus grand que 1/2.', points:1, answer:'vrai', explanation:'3/4 = 0,75 et 1/2 = 0,5, donc 3/4 > 1/2.' },
      { type:'ouverte', text:'Combien font 1/4 + 1/4 ?', points:2, answer:'2/4', explanation:'1/4 + 1/4 = 2/4 (on additionne les numérateurs).' },
      { type:'completude', text:'Complétez : 6/8 = ___/4', points:2, answer:'3/4', explanation:'On simplifie en divisant numérateur et dénominateur par 2.' }
    ]
  });
  persist();
}

// Lancement de l'application
initApp();
