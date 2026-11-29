const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const screens = ['home','diet','workout','scan','profile'];
const defaultMeals = [
  {name:'Café da manhã',time:'08:15',kcal:320,icon:'☕'},
  {name:'Almoço',time:'12:30',kcal:540,icon:'♧'},
  {name:'Lanche da tarde',time:'16:00',kcal:180,icon:'◉'},
  {name:'Jantar',time:'20:15',kcal:400,icon:'♨'}
];
const storedMeals = readStorage('tecfood-meals', null);
let meals = Array.isArray(storedMeals) && storedMeals.every(meal =>
  meal && typeof meal.name === 'string' && Number.isFinite(Number(meal.kcal)) && Number(meal.kcal) > 0
) ? storedMeals : defaultMeals;
let goal = Number(readStorage('tecfood-calorie-goal', 2000));
if (!Number.isFinite(goal) || goal < 500 || goal > 6000) goal = 2000;
const waterScaleMax = 8000;
let waterGoal = Number(readStorage('tecfood-water-goal', 2000));
if (!Number.isFinite(waterGoal) || waterGoal < 500 || waterGoal > 6000) waterGoal = 2000;
const today = new Date();
const todayKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
const savedWater = readStorage('tecfood-water', null);
let waterMl = savedWater?.date === todayKey && Number.isFinite(savedWater.ml) && savedWater.ml >= 0 ? savedWater.ml : 0;
const storedHydrationRecords = readStorage('tecfood-hydration-history', []);
let hydrationRecords = Array.isArray(storedHydrationRecords)
  ? storedHydrationRecords.filter(record =>
    record && /^\d{4}-\d{2}-\d{2}$/.test(record.date) && Number.isFinite(record.ml) && record.ml >= 0
  )
  : [];
const defaultProfile = {name:'Daniel Bertoldin',handle:'danielbertoldin',email:'',height:'',weight:''};
let profileData = {...defaultProfile,...readStorage('tecfood-profile', {})};
let reminderTimers = [];
let workoutTab = 'Treinos';
let exercises = [
  {id:'squat',name:'Agachamento',sets:'3×15',done:true},
  {id:'push-up',name:'Flexão de braço',sets:'3×10',done:true},
  {id:'sit-up',name:'Abdominal',sets:'3×20',done:true},
  {id:'plank',name:'Prancha isométrica',sets:'3×30s',done:false},
  {id:'stretch',name:'Alongamento',sets:'5 min',done:false},
  {id:'walk',name:'Caminhada leve',sets:'10 min',done:false}
];
let workoutStarted = false;
let workoutStartedAt = null;
const storedWorkoutHistory = readStorage('tecfood-workout-history', []);
let workoutHistory = Array.isArray(storedWorkoutHistory)
  ? storedWorkoutHistory.filter(record =>
    record && typeof record.startedAt === 'string' && Number.isFinite(Date.parse(record.startedAt))
    && typeof record.endedAt === 'string' && Number.isFinite(Date.parse(record.endedAt))
    && Number.isFinite(record.durationSeconds) && record.durationSeconds >= 0
    && Number.isInteger(record.completedExercises) && record.completedExercises >= 0
    && Number.isInteger(record.totalExercises) && record.totalExercises >= record.completedExercises
  )
  : [];
let toastTimer;
let previewUrl;

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch (error) {
    console.error(`Não foi possível carregar "${key}" do armazenamento local.`, error);
    return fallback;
  }
}
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Não foi possível salvar "${key}" no armazenamento local.`, error);
    notify('Não foi possível salvar os dados neste navegador.');
    return false;
  }
}
function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function goTo(name) {
  screens.forEach(s => $(`#${s}-screen`)?.classList.toggle('active', s === name));
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.go === name));
  const reducedMotion = document.documentElement.classList.contains('reduce-motion')
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({top:0,behavior:reducedMotion ? 'auto' : 'smooth'});
}
function totalCalories() { return meals.reduce((sum, meal) => sum + Number(meal.kcal), 0); }
function renderCalories() {
  const total = totalCalories();
  $('#consumed-kcal').textContent = total;
  $('#remaining-kcal').textContent = Math.max(0, goal-total);
  $('#meal-total').textContent = `${total} kcal`;
  $('#goal-display').textContent = goal;
  $('#profile-goal-display').textContent = goal;
  $('#home-goal-display').textContent = goal;
  const pct = Math.min(100, total / goal * 100);
  $('#progress-ring').style.background = `conic-gradient(var(--green) ${pct*3.6}deg,rgba(255,255,255,.06) ${pct*3.6}deg 360deg)`;
}
function renderWater() {
  $('#water-total').textContent = `${waterMl} ml registrados · Meta diária: ${waterGoal} ml`;
  const slider = $('#water-slider');
  slider.value = Math.min(waterMl, waterScaleMax);
  slider.style.setProperty('--water-progress',`${Math.min(100,waterMl/waterScaleMax*100)}%`);
  $('#remove-water').disabled = waterMl === 0;
}
function renderHydrationHistory() {
  const list = $('#hydration-list');
  const fragment = document.createDocumentFragment();
  const records = [...hydrationRecords].sort((a,b) => b.date.localeCompare(a.date));
  if (!records.length) {
    const emptyState = document.createElement('p');
    emptyState.className = 'empty-state';
    emptyState.textContent = 'Nenhum registro de hidratação salvo ainda.';
    fragment.append(emptyState);
  } else {
    records.forEach(record => {
      const row = document.createElement('div');
      row.className = 'hydration-row';
      const date = document.createElement('strong');
      date.textContent = new Date(`${record.date}T12:00:00`).toLocaleDateString('pt-BR', {
        day:'2-digit', month:'long', year:'numeric'
      });
      const volume = document.createElement('span');
      volume.textContent = `${record.ml.toLocaleString('pt-BR')} ml`;
      row.append(date, volume);
      fragment.append(row);
    });
  }
  list.replaceChildren(fragment);
}
function renderProfile() {
  $('#profile-name').textContent = profileData.name || defaultProfile.name;
  $('#profile-handle').textContent = `@${profileData.handle || defaultProfile.handle}`;
  const firstName = (profileData.name || defaultProfile.name).trim().split(/\s+/)[0];
  $('#home-user-name').textContent = `${firstName}!`;
  $('#profile-avatar-fallback').textContent = firstName.charAt(0).toUpperCase();
  const savedAvatar = readStorage('tecfood-profile-avatar','');
  $('#profile-avatar').hidden = !savedAvatar;
  $('#profile-avatar').src = savedAvatar;
  $('#profile-avatar-fallback').hidden = Boolean(savedAvatar);
  const languages = { 'pt-BR':'Português (Brasil)' };
  $('#profile-language-display').textContent = languages[readStorage('tecfood-language','pt-BR')] || 'Português';
}
function setReducedMotion(enabled) {
  document.documentElement.classList.toggle('reduce-motion', enabled);
}
function startReminderSchedule(preferences) {
  reminderTimers.forEach(timer => clearTimeout(timer));
  reminderTimers = [];
  const interval = Number(preferences.interval);
  if (!Number.isFinite(interval) || interval <= 0) return;
  [['water','Hora de beber água e cuidar da sua hidratação.'],['meal','Lembrete para registrar sua refeição.']].forEach(([key,message]) => {
    if (!preferences[key]) return;
    const timer = setTimeout(function remind() {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('TecFood', {body:message});
      } else {
        notify(message);
      }
      reminderTimers.push(setTimeout(remind, interval * 60 * 1000));
    }, interval * 60 * 1000);
    reminderTimers.push(timer);
  });
}
function renderMeals() {
  const list = $('#meal-list');
  const fragment = document.createDocumentFragment();
  if (!meals.length) {
    const emptyState = document.createElement('p');
    emptyState.className = 'empty-state';
    emptyState.textContent = 'Nenhuma refeição registrada. Adicione sua primeira refeição.';
    fragment.append(emptyState);
  } else {
    meals.forEach((meal, index) => {
      const row = document.createElement('div');
      row.className = 'meal-row';
      const symbol = document.createElement('span');
      symbol.className = 'meal-symbol'; symbol.textContent = meal.icon || '♧';
      const info = document.createElement('div'); info.className = 'meal-info';
      const name = document.createElement('strong'); name.textContent = meal.name;
      const time = document.createElement('small'); time.textContent = meal.time || 'Agora';
      info.append(name,time);
      const kcal = document.createElement('span'); kcal.className = 'meal-kcal'; kcal.textContent = `${meal.kcal} kcal`;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-meal';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Remover ${meal.name}`);
      remove.addEventListener('click', () => {
        meals.splice(index, 1);
        writeStorage('tecfood-meals', meals);
        renderMeals();
        notify(`${meal.name} removida.`);
      });
      row.append(symbol,info,kcal,remove);
      fragment.append(row);
    });
  }
  list.replaceChildren(fragment);
  renderCalories();
}
function renderExercises() {
  const list = $('#exercise-list');
  list.innerHTML = '';
  if (workoutTab === 'Histórico') {
    const fragment = document.createDocumentFragment();
    if (!workoutHistory.length) {
      const emptyState = document.createElement('p');
      emptyState.className = 'empty-state';
      emptyState.textContent = 'Seu histórico aparecerá aqui após você parar um treino.';
      fragment.append(emptyState);
    } else {
      [...workoutHistory].sort((a,b) => Date.parse(b.endedAt) - Date.parse(a.endedAt)).forEach(record => {
        const row = document.createElement('div');
        row.className = 'workout-history-row';
        const details = document.createElement('div');
        details.className = 'workout-history-details';
        const date = document.createElement('strong');
        date.textContent = new Date(record.endedAt).toLocaleString('pt-BR', {
          day:'2-digit', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit'
        });
        const summary = document.createElement('small');
        const duration = record.durationSeconds < 60
          ? 'menos de 1 min'
          : `${Math.floor(record.durationSeconds / 60)} min`;
        summary.textContent = `Duração: ${duration} · Exercícios concluídos: ${record.completedExercises} de ${record.totalExercises}`;
        details.append(date,summary);
        const symbol = document.createElement('span');
        symbol.className = 'workout-history-icon';
        symbol.textContent = '✓';
        row.append(symbol,details);
        fragment.append(row);
      });
    }
    list.replaceChildren(fragment);
    $('#start-workout').textContent = '↻  Voltar aos treinos';
    $('#start-workout').hidden = false;
    $('#stop-workout').hidden = !workoutStarted;
    return;
  }
  const items = workoutTab === 'Exercícios' ? exercises : exercises.slice(0,4);
  items.forEach((exercise, i) => {
    const row = document.createElement('div'); row.className = 'exercise-row';
    const copy = document.createElement('div'); copy.className = 'exercise-copy';
    const name = document.createElement('strong'); name.textContent = exercise.name;
    const sets = document.createElement('small'); sets.textContent = exercise.sets;
    copy.append(name,sets);
    const check = document.createElement('button'); check.type = 'button'; check.className = `exercise-check${exercise.done?' done':''}`;
    check.textContent = exercise.done ? '✓' : ''; check.setAttribute('aria-label', `${exercise.done?'Desmarcar':'Concluir'} ${exercise.name}`);
    check.addEventListener('click', () => {
      const original = exercises.find(item => item.id === exercise.id);
      if (!original) return;
      original.done = !original.done;
      renderExercises();
      notify(original.done ? `${original.name} marcado como concluído.` : `${original.name} desmarcado.`);
    });
    row.append(copy,check); list.append(row);
  });
  $('#start-workout').textContent = '▷  Iniciar treino';
  $('#start-workout').hidden = workoutStarted;
  $('#stop-workout').hidden = !workoutStarted;
}
document.addEventListener('click', event => {
  const nav = event.target.closest('[data-go]');
  if (nav) goTo(nav.dataset.go);
});
const profilePages = {
  'user-data':['profile-user-data.html','Dados do usuário'],
  language:['profile-language.html','Idioma'],
  notifications:['profile-notifications.html','Notificações'],
  privacy:['profile-privacy.html','Privacidade']
};
$$('[data-profile-page]').forEach(button => button.addEventListener('click', () => {
  const [src,title] = profilePages[button.dataset.profilePage] || [];
  if (!src) return;
  $('#profile-dialog-title').textContent = title;
  $('#profile-page-frame').src = src;
  $('#profile-page-dialog').showModal();
}));
$('#close-profile-page').addEventListener('click', () => $('#profile-page-dialog').close());
$$('[data-close-dialog]').forEach(button => button.addEventListener('click', () => {
  $(`#${button.dataset.closeDialog}`).close();
}));
window.addEventListener('message', event => {
  if (event.source !== $('#profile-page-frame').contentWindow) return;
  if (event.data?.type === 'profile-updated') {
    profileData = {...defaultProfile,...readStorage('tecfood-profile', {})};
    renderProfile();
  } else if (event.data?.type === 'language-updated') {
    renderProfile();
  } else if (event.data?.type === 'reminders-updated') {
    startReminderSchedule(readStorage('tecfood-notifications', {}));
    notify('Preferências de notificação salvas.');
  } else if (event.data?.type === 'close-profile-page') {
    $('#profile-page-dialog').close();
  } else if (event.data?.type === 'profile-data-reset') {
    location.reload();
  } else if (event.data?.type === 'motion-preference') {
    setReducedMotion(Boolean(event.data.enabled));
  }
});
$('#profile-logout').addEventListener('click', () => {
  notify('Esta versão não usa login. Seus dados continuam salvos neste navegador.');
});
$('#avatar-upload').addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    notify('Selecione um arquivo de imagem.');
    event.target.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    notify('A imagem deve ter no máximo 5 MB.');
    event.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => notify('Não foi possível carregar esta imagem.');
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => notify('Não foi possível abrir esta imagem.');
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1,320 / Math.max(image.naturalWidth,image.naturalHeight));
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      const context = canvas.getContext('2d');
      if (!context) {
        notify('Não foi possível preparar esta imagem.');
        return;
      }
      context.drawImage(image,0,0,canvas.width,canvas.height);
      try {
        localStorage.setItem('tecfood-profile-avatar',JSON.stringify(canvas.toDataURL('image/jpeg',.78)));
      } catch (error) {
        console.error('Não foi possível salvar a foto do perfil.',error);
        notify('Não foi possível salvar a foto neste navegador.');
        return;
      }
      renderProfile();
      notify('Foto de perfil atualizada.');
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});
$('#profile-reduce-motion').checked = readStorage('tecfood-reduce-motion',false);
setReducedMotion($('#profile-reduce-motion').checked);
$('#profile-reduce-motion').addEventListener('change', event => {
  const enabled = event.target.checked;
  try {
    localStorage.setItem('tecfood-reduce-motion',JSON.stringify(enabled));
    setReducedMotion(enabled);
    $('#profile-page-frame').contentWindow.postMessage({type:'motion-preference',enabled},'*');
  } catch (error) {
    console.error('Não foi possível salvar a preferência de animações.',error);
    event.target.checked = !enabled;
    notify('Não foi possível salvar esta preferência.');
    return;
  }
  notify(enabled ? 'Animações reduzidas.' : 'Animações ativadas.');
});
$('#edit-profile-goals').addEventListener('click', () => {
  $('#goal-input').value = goal;
  $('#water-goal-input').value = waterGoal;
  $('#profile-goal-dialog').showModal();
});
$('#home-edit-goal').addEventListener('click', () => {
  $('#goal-input').value = goal;
  $('#water-goal-input').value = waterGoal;
  $('#profile-goal-dialog').showModal();
});
$('#profile-goal-form').addEventListener('submit', event => {
  event.preventDefault();
  const calorieGoal = Number($('#goal-input').value);
  const dailyWaterGoal = Number($('#water-goal-input').value);
  if (!Number.isFinite(calorieGoal) || calorieGoal < 500 || calorieGoal > 6000) {
    notify('Digite uma meta entre 500 e 6000 kcal.');
    return;
  }
  if (!Number.isFinite(dailyWaterGoal) || dailyWaterGoal < 500 || dailyWaterGoal > 6000) {
    notify('Digite uma meta de água entre 500 e 6000 ml.');
    return;
  }
  goal = calorieGoal;
  waterGoal = dailyWaterGoal;
  writeStorage('tecfood-calorie-goal',goal);
  writeStorage('tecfood-water-goal',waterGoal);
  renderCalories();
  renderWater();
  $('#profile-goal-dialog').close();
  notify('Metas diárias atualizadas.');
});
$('#add-meal').addEventListener('click', () => {
  $('#meal-form').reset();
  $('#meal-dialog').showModal();
});
$('#meal-dialog .close-dialog').addEventListener('click', () => $('#meal-dialog').close());
$('#meal-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#meal-name').value.trim();
  const kcal = Number($('#meal-kcal').value);
  if (!name || !Number.isFinite(kcal) || kcal <= 0) return;
  meals.push({name,time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),kcal,icon:'♧'});
  writeStorage('tecfood-meals', meals);
  renderMeals(); $('#meal-dialog').close(); notify('Refeição adicionada à sua lista.');
});
$('#meal-form').addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.tagName !== 'BUTTON') {
    event.preventDefault();
    $('#save-meal').click();
  }
});
$$('[data-diet-tab]').forEach(button => button.addEventListener('click', () => {
  const hydrationSelected = button.dataset.dietTab === 'hydration';
  $$('[data-diet-tab]').forEach(tab => {
    const selected = tab === button;
    tab.classList.toggle('selected', selected);
    tab.setAttribute('aria-selected', String(selected));
  });
  $('#food-panel').hidden = hydrationSelected;
  $('#hydration-panel').hidden = !hydrationSelected;
  if (hydrationSelected) renderHydrationHistory();
}));
$$('[data-workout-tab]').forEach(button => button.addEventListener('click', () => {
  workoutTab = button.dataset.workoutTab;
  $$('[data-workout-tab]').forEach(b => b.classList.toggle('selected', b === button));
  $('#workout-card-title').textContent = workoutTab === 'Treinos' ? 'Treino de hoje' : workoutTab;
  renderExercises();
}));
$('#start-workout').addEventListener('click', () => {
  if (workoutTab === 'Histórico') {
    workoutTab='Treinos';
    $$('[data-workout-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.workoutTab==='Treinos'));
    $('#workout-card-title').textContent='Treino de hoje';
    renderExercises();
    return;
  }
  workoutStarted = true;
  workoutStartedAt = Date.now();
  renderExercises();
  notify('Treino iniciado. Bom exercício!');
});
$('#stop-workout').addEventListener('click', () => {
  if (!workoutStarted || workoutStartedAt === null) return;
  const endedAt = Date.now();
  const nextHistory = [...workoutHistory, {
    startedAt:new Date(workoutStartedAt).toISOString(),
    endedAt:new Date(endedAt).toISOString(),
    durationSeconds:Math.max(0, Math.floor((endedAt - workoutStartedAt) / 1000)),
    completedExercises:exercises.filter(exercise => exercise.done).length,
    totalExercises:exercises.length
  }];
  if (!writeStorage('tecfood-workout-history',nextHistory)) return;
  workoutHistory = nextHistory;
  workoutStarted = false;
  workoutStartedAt = null;
  renderExercises();
  notify('Treino parado e registrado no histórico.');
});
$('#food-upload').addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { notify('Selecione um arquivo de imagem.'); return; }
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  $('#food-preview').src = previewUrl;
  notify('Foto carregada. Confira sua refeição.');
});
$('#confirm-food').addEventListener('click', () => {
  meals.push({name:'Refeição escaneada (estimativa)',time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),kcal:Number($('#scan-calories').textContent),icon:'▣'});
  writeStorage('tecfood-meals', meals);
  renderMeals(); goTo('diet'); notify('Estimativa adicionada à dieta.');
});
$('#add-water').addEventListener('click', () => {
  waterMl = Math.min(waterScaleMax, waterMl + 250);
  writeStorage('tecfood-water', {date:todayKey,ml:waterMl});
  renderWater();
  notify(waterMl === waterScaleMax ? 'Meta máxima de 8000 ml alcançada.' : '250 ml adicionados ao total de hoje.');
});
$('#save-water').addEventListener('click', () => {
  const existingIndex = hydrationRecords.findIndex(record => record.date === todayKey);
  const nextRecords = [...hydrationRecords];
  if (existingIndex < 0) nextRecords.push({date:todayKey,ml:waterMl});
  else nextRecords[existingIndex] = {date:todayKey,ml:waterMl};
  if (!writeStorage('tecfood-hydration-history',nextRecords)) return;
  hydrationRecords = nextRecords;
  renderHydrationHistory();
  notify(`Hidratação de hoje salva: ${waterMl.toLocaleString('pt-BR')} ml.`);
});
$('#water-slider').addEventListener('input', event => {
  waterMl = Number(event.target.value);
  writeStorage('tecfood-water', {date:todayKey,ml:waterMl});
  renderWater();
});
$('#remove-water').addEventListener('click', () => {
  if (waterMl === 0) return;
  waterMl = Math.max(0, waterMl - 250);
  writeStorage('tecfood-water', {date:todayKey,ml:waterMl});
  renderWater();
  notify('Registro de água atualizado.');
});
$('#date-button').addEventListener('click', () => notify(`Data de hoje: ${new Date().toLocaleDateString('pt-BR')}`));
$('#history-button').addEventListener('click', () => {
  workoutTab='Histórico'; $$('[data-workout-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.workoutTab==='Histórico')); $('#workout-card-title').textContent='Histórico'; renderExercises();
});
renderMeals();
renderProfile();
renderWater();
renderHydrationHistory();
renderExercises();
startReminderSchedule(readStorage('tecfood-notifications',{}));
