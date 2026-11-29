const $ = selector => document.querySelector(selector);
const page = document.querySelector('[data-page]')?.dataset.page;

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch (error) {
    console.error(`Não foi possível carregar "${key}" do armazenamento local.`, error);
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Não foi possível salvar "${key}" no armazenamento local.`, error);
    return false;
  }
}

function setStatus(message) {
  const output = $('.detail-status');
  if (output) output.textContent = message;
}

function notifyParent(type) {
  window.parent.postMessage({type}, '*');
}

document.documentElement.classList.toggle('reduce-motion',readStorage('tecfood-reduce-motion',false));
window.addEventListener('message', event => {
  if (event.source === window.parent && event.data?.type === 'motion-preference') {
    document.documentElement.classList.toggle('reduce-motion',Boolean(event.data.enabled));
  }
});

if (page === 'user-data') {
  const form = $('#user-data-form');
  const profile = readStorage('tecfood-profile', {
    name:'Daniel Bertoldin',handle:'danielbertoldin',email:'',height:'',weight:''
  });
  $('#user-name').value = profile.name || '';
  $('#user-handle').value = (profile.handle || '').replace(/^@/,'');
  $('#user-email').value = profile.email || '';
  $('#user-height').value = profile.height || '';
  $('#user-weight').value = profile.weight || '';
  form.addEventListener('submit', event => {
    event.preventDefault();
    const updatedProfile = {
      name:$('#user-name').value.trim(),
      handle:$('#user-handle').value.trim().replace(/^@/,''),
      email:$('#user-email').value.trim(),
      height:$('#user-height').value,
      weight:$('#user-weight').value
    };
    if (!updatedProfile.name || !updatedProfile.handle) {
      setStatus('Preencha seu nome e nome de usuário.');
      return;
    }
    if (!saveStorage('tecfood-profile', updatedProfile)) {
      setStatus('Não foi possível salvar seus dados neste navegador.');
      return;
    }
    setStatus('Dados do perfil atualizados.');
    notifyParent('profile-updated');
  });
}

if (page === 'language') {
  $('#app-language').value = readStorage('tecfood-language','pt-BR');
  $('#language-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!saveStorage('tecfood-language',$('#app-language').value)) {
      setStatus('Não foi possível salvar o idioma.');
      return;
    }
    setStatus('Idioma salvo.');
    notifyParent('language-updated');
  });
}

if (page === 'notifications') {
  const preferences = readStorage('tecfood-notifications',{water:false,meal:false,interval:60});
  $('#water-reminder').checked = Boolean(preferences.water);
  $('#meal-reminder').checked = Boolean(preferences.meal);
  $('#reminder-interval').value = String(preferences.interval || 60);
  $('#notifications-form').addEventListener('submit', async event => {
    event.preventDefault();
    const updatedPreferences = {
      water:$('#water-reminder').checked,
      meal:$('#meal-reminder').checked,
      interval:Number($('#reminder-interval').value)
    };
    if ((updatedPreferences.water || updatedPreferences.meal)
        && 'Notification' in window
        && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch (error) {
        console.error('Não foi possível solicitar permissão para notificações.', error);
      }
    }
    if (!saveStorage('tecfood-notifications',updatedPreferences)) {
      setStatus('Não foi possível salvar as preferências.');
      return;
    }
    setStatus(updatedPreferences.water || updatedPreferences.meal
      ? 'Lembretes salvos. Eles funcionarão enquanto o app estiver aberto.'
      : 'Lembretes desativados.');
    notifyParent('reminders-updated');
  });
}

if (page === 'privacy') {
  $('#export-data').addEventListener('click', () => {
    const data = {};
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith('tecfood-')) data[key] = readStorage(key,null);
    }
    const file = new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tecfood-meus-dados.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
    setStatus('Arquivo de dados exportado.');
  });
  $('#delete-data').addEventListener('click', () => {
    if (!window.confirm('Apagar todos os dados e preferências do TecFood salvos neste navegador?')) return;
    const keys = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith('tecfood-')) keys.push(key);
    }
    keys.forEach(key => localStorage.removeItem(key));
    notifyParent('profile-data-reset');
  });
}
