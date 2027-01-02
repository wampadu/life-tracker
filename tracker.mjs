import {sameValue,mergeTrackerStates} from './tracker-sync.mjs?v=1';
import {
  months, yearlyCategories, wellness, nutrition, journalFields,
  today, dateAt, key, shift, monthKey, yearKey, pretty, daysOfMonth, weekOf, newState,
  entry, activeHabits, dailyProgress, periodProgress, average, hasJournal, validState, cycleFlows, cycleLog, cycleEstimate, fitnessMealEntries, syncFitnessMeals, mealText, mealSlot, hasLoggedMeal, mealStatus, markMealSync, mealReview
} from './tracker-model.mjs?v=ongoing-notes-1';

const icons = {
  home:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  circle:'<circle cx="12" cy="12" r="8"/><path d="m8.5 12 2.4 2.4 4.6-4.6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  book:'<path d="M12 21c-3-2-6-2.6-9-2V4c3-.6 6 0 9 2 3-2 6-2.6 9-2v15c-3-.6-6 0-9 2Zm0 0V6"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  chart:'<path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/>',
  activity:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 1 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>',
  moon:'<path d="M20.9 13.3A9 9 0 1 1 10.7 3.1a7 7 0 0 0 10.2 10.2Z"/>',
  drop:'<path d="M12 3c3.5 4.7 6 8 6 11a6 6 0 1 1-12 0c0-3 2.5-6.3 6-11Z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  edit:'<path d="m15 5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/>',
  left:'<path d="m14 6-6 6 6 6"/>', right:'<path d="m10 6 6 6-6 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  settings:'<path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  spark:'<path d="M12 2 14.6 9.4 22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z"/>',
  journal:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4m-4 5h4m-4 5h4m4-9h5m-5 4h5"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8a2.5 2.5 0 1 1 2-4c1 1 2 4 2 4Zm0 0h4a2.5 2.5 0 1 0-2-4c-1 1-2 4-2 4Z"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M5 17v4h14v-4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'
};
const icon = (name, size=20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[name] ?? icons.circle}</svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const content = document.querySelector('#content');
const header = document.querySelector('#header');
const navigation = document.querySelector('#bottom-nav');
const dialog = document.querySelector('#dialog');
const storageKey = 'life-tracker-data-v1';
let data = newState();
let storageError = false;
try {
  const stored = localStorage.getItem(storageKey);
  if (stored) {
    const parsed = JSON.parse(stored);
    if (validState(parsed)) data = parsed;
    else storageError = true;
  }
} catch { storageError = true; }
const themePaletteKeys=["192820","586963","f3f6f2","e1e8e0","235a44","bde4a6","e9f3e4","20352806","387151","fbfcfb","40554a","316b50","153d30","204f3d","f4fbf3","e0f0d8","d5f5c43d","e3ffd114","d9e9de","b4e3a37a","c7e5b6","c7e5b625","d8f0c9","3d5147","286448","647568","50635a","e8ece7","e4eae3","47916d","a4c8ae","225e45","e9f3e488","27563e","dce5da","b6d4bd","eaf0e9","48936d","edf0ec","f0f4ef","436757","b9c9bc","315645","eef4ec","245b43","194b36","eaf2e8","e7eee6","4a6054","245d45","17291d17","344d40","d4dfd5","fcfdfb","486557","415749","f6f8f5","e8eee6","26543e","e2f0dd","a7c6a1","2d684d","edf3eb","365946","f1f7ee","f0f5ee","3a5748","edf1ec","152c2145","132a2070","39624d","1b4935","253f3010","486356","f1f6ee","194b35","e7f1e3","a6c4a7","3d7857","d6e2d8","fdfefd","e5f0e2","f8faf7","e4ebe2","e9f1e6","365749","abc6ad","e0efdc","fcfdfc","2e6446","abd0aa","f4fbf5","c5dfc881","254d3ee6","34634e","2a5541","edf4eb","40634e","102c22c7","102c2270","344a3e","438e6c","459775"];
const legacyThemeColors={forest:'#235a44',lavender:'#61438a',rose:'#88405c',ocean:'#315d84',sand:'#866339',slate:'#485469'};
function normalizeThemeHex(value){
  const v=String(value??'').trim().replace(/^#/,'');
  if(/^[0-9a-f]{6}$/i.test(v))return '#'+v.toLowerCase();
  if(/^[0-9a-f]{3}$/i.test(v))return '#'+v.toLowerCase().split('').map(x=>x+x).join('');
  return null;
}
const embedThemePrefKey='life-tracker-workspace-match-cloud-color-v1';
// Match the previous muted purple appearance, independently of the shared tracker state.
const workspaceDefaultColor='#3f4170';
let embedThemeMemory=false;
function cloudColorTheme(){return normalizeThemeHex(data.colorTheme)||legacyThemeColors[data.colorTheme]||'#235a44';}
function embedMatchesCloud(){try{return localStorage.getItem(embedThemePrefKey)==='true'||(localStorage.getItem(embedThemePrefKey)===null&&embedThemeMemory);}catch{return embedThemeMemory;}}
function activeColorTheme(){return workspaceEmbed&&!embedMatchesCloud()?workspaceDefaultColor:cloudColorTheme();}
function updateEmbedThemeControls(){
  if(!workspaceEmbed)return;
  const toggle=dialog.querySelector('#workspace-match-cloud-color'),note=dialog.querySelector('#workspace-theme-note'),swatch=dialog.querySelector('[data-workspace-theme-swatch]');
  if(toggle)toggle.checked=embedMatchesCloud();
  if(note)note.textContent=embedMatchesCloud()?'Following the cloud app color ('+cloudColorTheme().toUpperCase()+').':'Using the original purple locally. Your cloud app color is unchanged.';
  if(swatch)swatch.style.backgroundColor=activeColorTheme();
}
function setEmbedThemeMatch(value){
  if(!workspaceEmbed)return;
  embedThemeMemory=!!value;
  let persisted=true;
  try{localStorage.setItem(embedThemePrefKey,String(!!value));}catch{persisted=false;}
  applyColorTheme();updateEmbedThemeControls();
  if(!persisted){const note=dialog.querySelector('#workspace-theme-note');if(note)note.textContent+=' Browser storage is unavailable; this choice may reset on reload.';}
}
function themeHsl(hex){
  const [r,g,b]=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
  let h=0;if(d){h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;h*=60;}
  return [h,d?d/(1-Math.abs(2*l-1)):0,l];
}
function applyColorTheme(preview){
  const hex=normalizeThemeHex(preview)||activeColorTheme(),root=document.documentElement;
  root.removeAttribute('data-color-theme');
  const [h,s,l]=themeHsl(hex.slice(1)),[baseH,baseS,baseL]=themeHsl('235a44');
  // Recolor only the on-screen journey artwork. Installed icons and favicons remain original.
  root.style.setProperty('--brand-hue-shift',(h-270).toFixed(1)+'deg');
  root.style.setProperty('--brand-saturation',s===0?'0':'1');
  for(const key of themePaletteKeys){
    const prop='--palette-'+key;
    if(hex==='#235a44'){root.style.removeProperty(prop);continue;}
    const [,os,ol]=themeHsl(key),hue=h;
    const sat=s===0?0:Math.min(.88,os*s/baseS);
    const light=Math.max(.06,Math.min(.995,ol+(l-baseL)*.16*Math.sin(Math.PI*ol)));
    const alpha=key.length===8?' / '+(parseInt(key.slice(6),16)/255).toFixed(3):'';
    root.style.setProperty(prop,'hsl('+hue.toFixed(1)+' '+(sat*100).toFixed(1)+'% '+(light*100).toFixed(1)+'%'+alpha+')');
  }
  const accentLight=Math.min(34,Math.max(19,l*100)),accentSat=Math.min(82,s*100);
  root.style.setProperty('--theme-accent','hsl('+h.toFixed(1)+' '+accentSat.toFixed(1)+'% '+accentLight.toFixed(1)+'%)');
  root.style.setProperty('--theme-scroll-thumb','hsl('+h.toFixed(1)+' '+Math.min(48,s*65).toFixed(1)+'% 57%)');
  root.style.setProperty('--theme-scroll-track','hsl('+h.toFixed(1)+' '+Math.min(24,s*40).toFixed(1)+'% 94%)');
  root.style.setProperty('--chosen-color',hex);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',getComputedStyle(document.body).backgroundColor);
}
function themePicker(){
  if(workspaceEmbed){
    const match=embedMatchesCloud(),hex=activeColorTheme();
    return `<h3 class="section-divider">Workspace Tracker color</h3><p class="theme-caption">This setting only changes the embedded Tracker, not your standalone app or cloud data.</p><label class="workspace-theme-toggle"><span class="workspace-theme-swatch" data-workspace-theme-swatch style="background-color:${hex}" aria-hidden="true"></span><span class="workspace-theme-label">Match cloud app color</span><input type="checkbox" role="switch" id="workspace-match-cloud-color" ${match?'checked':''} aria-describedby="workspace-theme-note"><span class="workspace-theme-switch" aria-hidden="true"></span></label><p id="workspace-theme-note" class="theme-caption" role="status">${match?'Following the cloud app color ('+cloudColorTheme().toUpperCase()+').':'Using the original purple locally. Your cloud app color is unchanged.'}</p>`;
  }
  const hex=activeColorTheme();
  return `<h3 class="section-divider">App color</h3><p class="theme-caption">Choose any color or enter a hex code. The app creates a matching, readable palette.</p><div class="custom-color-picker"><label class="field"><span>Choose color</span><input type="color" id="theme-color-picker" value="${hex}" aria-label="Choose app color"></label><label class="field"><span>Hex code</span><input type="text" id="theme-hex-code" value="${hex}" placeholder="#235A44" maxlength="7" spellcheck="false" autocomplete="off" autocapitalize="off" enterkeyhint="done" aria-describedby="theme-color-note"></label></div><div class="theme-color-actions"><small id="theme-color-note" class="theme-caption" role="status">Saved automatically.</small>${button('Apply','apply-theme','','button secondary')}</div>`;
}
function commitThemeColor(value){
  if(workspaceEmbed)return false;
  const hex=normalizeThemeHex(value),field=dialog.querySelector('#theme-hex-code'),picker=dialog.querySelector('#theme-color-picker'),note=dialog.querySelector('#theme-color-note');
  if(!hex){field?.setAttribute('aria-invalid','true');if(note)note.textContent='Enter a valid 3- or 6-digit hex code.';applyColorTheme();return false;}
  const prior=data.colorTheme;data.colorTheme=hex;
  if(!save()){data.colorTheme=prior;applyColorTheme();if(note)note.textContent='Color could not be saved.';return false;}
  applyColorTheme();if(field){field.value=hex;field.removeAttribute('aria-invalid');}if(picker)picker.value=hex;if(note)note.textContent='Color saved.';return true;
}
const views = [
  ['checkin','Daily log','journal'],['goals','Goals','target'],['insights','Insights','chart']
];
const oldRoutes = {overview:'checkin',journal:'goals',month:'insights',year:'insights'};
const oldInsightTabs = {'#month':'Monthly','#year':'Yearly'};
const currentRoute = () => {
  const hash = location.hash.slice(1);
  return oldRoutes[hash] ?? (views.some(([id]) => id === hash) ? hash : 'checkin');
};
let page = currentRoute();
let selected = today();
let insightsTab = oldInsightTabs[location.hash] ?? 'Weekly';
let goalTab = 'Daily';
let toastTimer;

const shortDate = value => pretty(value,{month:'short',day:'numeric'});
const longDate = value => pretty(value,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
const fullMonth = () => pretty(selected,{month:'long',year:'numeric'});
const uid = () => crypto.randomUUID();
const button = (label, action, glyph='', css='button secondary', extra='') => `<button type="button" class="${css}" data-action="${action}" ${extra}>${glyph ? icon(glyph,17):''}<span>${esc(label)}</span></button>`;
const round = (label,action,glyph,extra='') => `<button type="button" class="icon-button" data-action="${action}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${icon(glyph,18)}</button>`;
const iconBox = (glyph,tone='green') => `<span class="icon-box ${tone}">${icon(glyph,20)}</span>`;
const progress = percent => `<div class="progress-track" role="progressbar" aria-label="Completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>`;
const tabstrip = (items,current,action,label) => `<div class="tabstrip" aria-label="${label}" role="group">${items.map(name => `<button type="button" data-action="${action}" data-value="${name}" aria-pressed="${name===current}" class="${name===current?'selected':''}">${name}</button>`).join('')}</div>`;
function toast(message) {
  const text = document.querySelector('#toast');
  text.textContent = message;
  text.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => text.classList.remove('visible'),2700);
}
function save({quiet=false}={}) {
  try {localStorage.setItem(storageKey,JSON.stringify(data));}
  catch {
    storageError=true;
    if(!quiet)toast('This browser could not save your changes. Export a backup to keep them.');
    return false;
  }
  storageError=false;
  // UI or sync scheduling errors must not invalidate a successful storage write.
  try{scheduleTrackerSync();}catch(error){console.warn('Tracker sync scheduling failed',error);}
  try{refreshDateDots();}catch(error){console.warn('Tracker date refresh failed',error);}
  return true;
}
function ensureDay() {
  return data.days[selected] ??= {};
}
function go(view, date, sectionId) {
  if (date) selected = date;
  if (page !== view) {
    page = view;
    history.pushState(null,'','#'+view);
  }
  render();
  if (sectionId) jumpTo(sectionId);
  else window.scrollTo(0,0);
}
function jumpTo(sectionId) {
  if(sectionId==='log-monthly')alignHabitHistory();
  const target = document.getElementById(sectionId);
  target?.focus({preventScroll:true});
  target?.scrollIntoView({block:'start'});
}
window.addEventListener('popstate', () => {
  insightsTab = oldInsightTabs[location.hash] ?? insightsTab;
  page = currentRoute();
  if(location.hash==='#journal')goalTab='Daily';
  render();
  if (location.hash==='#journal') jumpTo('log-journal');
});
function renderShell() {
  navigation.innerHTML = `<div class="nav-inner">${views.map(([id,label,glyph]) => `<a class="nav-link ${page===id?'active':''}" href="#${id}" data-action="go" data-value="${id}" ${page===id?'aria-current="page"':''}>${icon(glyph,20)}<span>${label}</span></a>`).join('')}</div>`;
  header.innerHTML = `<div class="top-inner">
    <a class="brand" href="#checkin" data-action="go" data-value="checkin" aria-label="Life Tracker home" title="Life Tracker"><img class="brand-icon" src="icons/journey-64.png" width="35" height="35" alt="" style="border-radius:9px">${workspaceEmbed?'':'<strong>Life Tracker</strong>'}</a>
    <div class="top-tools">${selected===today()?'':button('Today','today','','button text-button')}<label class="top-date">${icon('calendar',17)}<span>${pretty(selected,{month:'short',day:'numeric',year:'numeric'})}</span><input type="date" id="selected-date" min="2000-01-01" max="2099-12-31" aria-label="Selected date" value="${selected}"></label>
    ${round('Settings & backup','settings','settings')}</div></div>`;
}

function pageIntro(title,description,actions='') {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${actions}</div>`;
}
function section(title,description,action='') {
  return `<div class="section-heading"><div><h2>${title}</h2>${description?`<p>${description}</p>`:''}</div>${action}</div>`;
}
function stat(label,value,note,glyph,tone) {
  return `<article class="stat card"><div class="stat-head">${iconBox(glyph,tone)}<span>${label}</span></div><strong>${value}</strong><small>${note}</small></article>`;
}
function chart(dates) {
  return `<div class="chart ${dates.length>7?'wide-chart':''}"><div class="chart-axis"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
  <div class="chart-body"><div class="chart-grid"></div><div class="chart-cols" style="--columns:${dates.length}">
  ${dates.map(date => {
    const row = dailyProgress(data,date);
    const name = dates.length>7?String(Number(date.slice(-2))):pretty(date,{weekday:'short'});
    const label = row.logged ? row.percent+'% complete' : 'No check-in';
    return `<button class="chart-day ${selected===date?'current':''}" data-action="open-day" data-value="${date}" aria-label="${esc(shortDate(date)+', '+label)}" title="${esc(label)}"><span class="plot-slot"><span class="bar ${row.logged?'logged':''}" style="--value:${row.percent}%"></span></span><span class="chart-label">${name}</span></button>`;
  }).join('')}</div></div></div>`;
}
function habitRows(limit=Infinity) {
  const list = activeHabits(data,selected).slice(0,limit);
  const log = entry(data,selected);
  return list.length ? `<div class="habit-list">${list.map(habit => {
    const done = log.habits?.[habit.id] === true;
    return `<div class="habit-item"><label class="habit-row"><span class="habit-icon">${icon(habit.icon,18)}</span><span class="habit-name"><strong>${esc(habit.name)}</strong><small>${esc(habit.group || 'Personal')}</small></span><input class="checkbox" type="checkbox" data-habit="${esc(habit.id)}" ${done?'checked':''}></label>${customFields('habits',log,habit.id)}</div>`;
  }).join('')}</div>` : `<p class="empty">Add a habit to start tracking your routine.</p>`;
}

const field = (label,id,value,options={}) => {
  const hint = options.hint ? `<small>${esc(options.hint)}</small>` : '';
  const attrs = options.path ? `data-group="${options.path}" name="${id}" enterkeyhint="next"` : `name="${id}"`;
  const input = options.textarea ? `<textarea ${attrs} rows="${options.rows ?? 3}" maxlength="12000" placeholder="${esc(options.placeholder)}">${esc(value)}</textarea>`
    : `<input ${attrs} type="${options.type ?? 'text'}" ${options.type==='number' ? `min="${options.min}" max="${options.max}" step="${options.step ?? 1}"` : 'maxlength="300"'} placeholder="${esc(options.placeholder)}" value="${esc(value)}" ${options.required?'required':''}>`;
  return `<label class="field"><span>${esc(label)}</span>${hint}${input}</label>`;
};
const ratings = {
  sleepQuality:['😣','🙁','😐','🙂','😴','Very poor','Excellent'],
  energy:['🪫','🥱','😐','🙂','⚡','Depleted','Energized'],
  mood:['😞','🙁','😐','🙂','😄','Very low','Very good'],
  focus:['🌫️','😵‍💫','😐','🙂','🎯','Scattered','Focused'],
  weather:['🌧️','🌦️','⛅','🌤️','☀️','Gloomy','Bright'],
  productivity:['🫠','🙁','😐','🙂','✨','Very low','Very high'],
  stress:['😌','🙂','😐','😟','😣','Very low','Very high'],
  daydreaming:['🟢','🙂','😐','😵‍💫','📱','Very little','A lot'],
};
const ratingValues = [1,3,5,8,10];
// Native slider slots preserve all saved scores while placing the five emoji shortcuts at equal intervals.
const ratingSlots=scale=>scale===5?[0,6,12,18,24]:[0,3,6,9,12,14,16,18,21,24];
const ratingSlot=(score,scale)=>ratingSlots(scale)[score-1];
const ratingScore=(slot,scale)=>ratingSlots(scale).reduce((best,pos,i,slots)=>Math.abs(pos-slot)<Math.abs(slots[best-1]-slot)?i+1:best,1);
const ratingFill=(slot)=>{const f=slot/24,offset=8-16*f;return 'calc('+(f*100)+'% '+(offset<0?'-':'+')+' '+Math.abs(offset)+'px)';};
function ratingCard(id,label,value,scale=10,storage='wellness') {
  const rating = ratings[id] ?? ['😣','🙁','😐','🙂','😄','Low','High'];
  const scores=scale===5?[1,2,3,4,5]:ratingValues;
  return `<div class="rating-card" data-rating-card="${id}" data-storage="${storage}">
    <div class="rating-title"><label for="rating-${id}">${esc(label)}</label><output for="rating-${id}" data-rating-output>${value==null?'Unrated':value+' / '+scale}</output></div>
    <div class="rating-faces">${scores.map((score,index) => `<button type="button" data-action="emoji-rate" data-rating="${id}" data-value="${score}" aria-pressed="${value===score}" aria-label="${esc(label)}, ${score} out of ${scale}" title="${score} out of ${scale}">${rating[index]}</button>`).join('')}</div>
    <input id="rating-${id}" type="range" name="${id}" min="0" max="24" step="1" value="${ratingSlot(value??Math.floor((scale+1)/2),scale)}" data-scale="${scale}" data-rating="${id}" class="rating-range" style="--rating-fill:${ratingFill(ratingSlot(value??Math.floor((scale+1)/2),scale))}" aria-valuetext="${value==null?'Unrated':value+' out of '+scale}">
    <div class="rating-scale"><span>${rating[5]}</span><span>${rating[6]}</span></div>
    <button type="button" class="rating-clear" data-action="clear-rating" data-rating="${id}" ${value==null?'hidden':''}>Clear rating</button>
  </div>`;
}
function setRating(id,value) {
  const card = content.querySelector('[data-rating-card="'+CSS.escape(id)+'"]');
  if (!card) return;
  const range = card.querySelector('input');
  const scale = Number(range.dataset.scale);
  if (value!==null && (!Number.isInteger(value) || value<1 || value>scale)) return;
  const log = ensureDay();
  const values = log[card.dataset.storage] ??= {};
  const clear = card.querySelector('.rating-clear');
  if (value === null) {
    delete values[id];
    range.value=ratingSlot(Math.floor((scale+1)/2),scale);
    range.setAttribute('aria-valuetext','Unrated');
  } else {
    values[id]=value;
    range.value=ratingSlot(value,scale);
    range.setAttribute('aria-valuetext',value+' out of '+scale);
  }
  range.style.setProperty('--rating-fill',ratingFill(Number(range.value)));
  clear.hidden=value===null;
  card.querySelector('[data-rating-output]').textContent=value===null?'Unrated':value+' / '+scale;
  card.querySelectorAll('.rating-faces button').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.value)===value)));
  if (value===null) range.focus();
  save();
}

const defaultSections = [['habits','Habits'],['wellness','Wellness'],['journal','Journal'],['monthly','Monthly'],['meals','Meals'],['cycle','Cycle']];
const observationFields = [['anxious','Felt anxious'],['lowMood','Felt depressed']];
const defaultFields = {
  wellness: [...wellness.filter(([id])=>id!=='screenMinutes'),...observationFields],
  journal:journalFields,
  monthly:[],
  meals:nutrition,
};
const blankLayout = () => ({sections:[],fields:[],hiddenSections:[],hiddenFields:[]});
const getLayout = () => data.logLayout ?? blankLayout();
const writableLayout = () => data.logLayout ??= blankLayout();
const logSections = () => [...defaultSections.slice(0,-2),...getLayout().sections.map(({id,name})=>[id,name]),...defaultSections.slice(-2)];
const fieldVisible = id => !getLayout().hiddenFields.includes(id);
const sectionVisible = id => !getLayout().hiddenSections.includes(id);

function customFields(sectionId,day,habitId='') {
  const items=getLayout().fields.filter(item=>item.section===sectionId && (item.habit ?? '')===habitId && fieldVisible(item.id));
  if (!items.length) return '';
  return `<div class="fields custom-fields">${items.map(item=>item.kind==='write'
    ? field(item.name,item.id,day.custom?.[item.id],{path:'custom',textarea:true,rows:2})
    : ratingCard(item.id,item.name,day.custom?.[item.id],item.kind==='scale5'?5:10,'custom')).join('')}</div>`;
}
const bannerImage = value => typeof value==='string' && value.length<=800000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value) ? value : '';
// Compact workspace presentation does not change the saved standalone banner.
const workspaceEmbed=(()=>{try{return window.parent!==window && (new URLSearchParams(location.search).get('embed')==='workspace'||(window.parent.location.origin===location.origin&&window.parent.location.pathname.startsWith('/workspace')));}catch{return window.parent!==window&&new URLSearchParams(location.search).get('embed')==='workspace';}})();
function bannerTitle() {
  const fallback=workspaceEmbed?'Log':'Daily log';
  return typeof data.logBanner?.title==='string' ? data.logBanner.title.trim().slice(0,100) || fallback : fallback;
}
function bannerSettings(value={}) {
  const bound=(v,fallback,min,max)=>Number.isFinite(Number(v))&&v!==null&&v!==undefined?Math.max(min,Math.min(max,Number(v))):fallback;
  return {zoom:bound(value.zoom,100,25,300),x:bound(value.x,0,-100,100),y:bound(value.y,0,-100,100),transparency:bound(value.transparency,0,0,100)};
}
function attachBannerArtwork(element,source,initial) {
  if (!element || !source) return ()=>{};
  let settings=bannerSettings(initial);
  let disposed=false;
  const image=new Image();
  const paint=()=>{
    if(disposed||!element.isConnected||!image.naturalWidth)return;
    const w=element.clientWidth,h=element.clientHeight;
    if(!w||!h)return;
    const factor=Math.max(w/image.naturalWidth,h/image.naturalHeight)*settings.zoom/100;
    const iw=image.naturalWidth*factor,ih=image.naturalHeight*factor;
    element.style.backgroundImage='url("'+source+'")';
    element.style.backgroundSize=iw+'px '+ih+'px';
    element.style.backgroundPosition=((w-iw)/2+w*settings.x/100)+'px '+((h-ih)/2+h*settings.y/100)+'px';
  };
  const observer=new ResizeObserver(paint);
  observer.observe(element);
  image.onload=paint;image.src=source;
  const update=next=>{settings=bannerSettings(next);paint();};
  update.dispose=()=>{disposed=true;observer.disconnect();image.onload=null;};
  return update;
}
let bannerArtwork;
function initBannerArtwork(){
  bannerArtwork?.dispose?.();
  bannerArtwork=attachBannerArtwork(content.querySelector('.banner-picture'),bannerImage(data.logBanner?.image),data.logBanner);
}
function editBanner() {
  const image=bannerImage(data.logBanner?.image);
  openDialog('Customize banner',`<p class="modal-note">Change the Daily log title and background picture. These settings apply to all dates and are saved on this device.</p>
    ${field('Banner title','title',data.logBanner?.title,{placeholder:'Daily log'})}
    <label class="field"><span>Choose a picture</span><input type="file" name="bannerPicture" accept="image/*"><small>Your picture stays on this device and in your backups.</small></label>
    <div class="banner-editor" ${image?'':'hidden'}>
      <div class="banner-preview banner-drag-preview" role="img" aria-label="Live picture preview; drag to move the image"></div>
      <small>Drag the picture to move it. Smaller pictures repeat automatically.</small>
      ${[['zoom','Picture size',25,300,'%'],['x','Move horizontally',-100,100,'%'],['y','Move vertically',-100,100,'%'],['transparency','Overlay transparency',0,100,'%']].map(([id,label,min,max,unit])=>`<label class="banner-slider"><span>${label}<output data-banner-value="${id}">${bannerSettings(data.logBanner)[id]}${unit}</output></span><input type="range" name="${id}" min="${min}" max="${max}" step="1" value="${bannerSettings(data.logBanner)[id]}"></label>`).join('')}
      <small>0% keeps the original colored overlay; 100% shows the picture without any overlay.</small>
      <button class="button secondary" type="button" data-reset-picture>Reset size and position</button>
      ${image?`<label class="observation"><input class="checkbox" type="checkbox" name="removeImage"> Remove picture</label>`:''}
    </div>
    <p class="modal-note" data-banner-status role="status" aria-live="polite" hidden></p>
    ${modalActions()}`,'banner-form');
  const form=dialog.querySelector('#banner-form');
  form.addEventListener('submit',event=>{
    event.preventDefault();event.stopPropagation();
    void saveBanner(form,Object.fromEntries(new FormData(form)));
  });
  const editor=form.querySelector('.banner-editor'),preview=form.querySelector('.banner-preview');
  let source=image,objectUrl='',artwork,drag;
  const settings=()=>bannerSettings({zoom:form.elements.zoom.value,x:form.elements.x.value,y:form.elements.y.value,transparency:form.elements.transparency.value});
  const update=()=>{
    const values=settings();
    for(const id of ['zoom','x','y','transparency'])form.querySelector('[data-banner-value="'+id+'"]').textContent=values[id]+'%';
    preview.style.setProperty('--banner-overlay-opacity',String(1-values.transparency/100));
    artwork?.(values);
  };
  const previewSource=()=>{
    artwork?.dispose?.();
    editor.hidden=!source;
    preview.style.backgroundImage='';
    if(source)artwork=attachBannerArtwork(preview,source,settings());
    update();
  };
  const cleanup=()=>{artwork?.dispose?.();if(objectUrl)URL.revokeObjectURL(objectUrl);};
  dialog.addEventListener('close',cleanup,{once:true});
  form.elements.bannerPicture.addEventListener('change',()=>{
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    const file=form.elements.bannerPicture.files[0];
    objectUrl=file?URL.createObjectURL(file):'';
    source=objectUrl||image;
    if(form.elements.removeImage)form.elements.removeImage.checked=false;
    previewSource();
  });
  form.elements.removeImage?.addEventListener('change',()=>{preview.style.visibility=form.elements.removeImage.checked?'hidden':'visible';});
  for(const id of ['zoom','x','y','transparency'])form.elements[id].addEventListener('input',update);
  form.querySelector('[data-reset-picture]').addEventListener('click',()=>{
    form.elements.zoom.value=100;form.elements.x.value=0;form.elements.y.value=0;update();
  });
  preview.addEventListener('pointerdown',event=>{
    if(!source)return;
    const s=settings();drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:s.x,startY:s.y};
    preview.setPointerCapture(event.pointerId);
  });
  preview.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    form.elements.x.value=Math.round(drag.startX+(event.clientX-drag.x)*100/Math.max(1,preview.clientWidth));
    form.elements.y.value=Math.round(drag.startY+(event.clientY-drag.y)*100/Math.max(1,preview.clientHeight));
    update();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(type,()=>{drag=undefined;});
  previewSource();
}
async function compressBannerPicture(file,maxChars=180000) {
  if(typeof file!=='string'&&file.type&&!file.type.startsWith('image/'))throw new Error('Choose an image file.');
  const objectUrl=typeof file!=='string',url=objectUrl?URL.createObjectURL(file):file;
  try {
    const image=new Image();
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Picture took too long to load. Please try again.')),15000);
      image.onload=()=>{clearTimeout(timer);resolve();};
      image.onerror=()=>{clearTimeout(timer);reject(new Error('This picture could not be opened. Try a JPG or PNG.'));};
      image.src=url;
    });
    if(!image.naturalWidth||!image.naturalHeight)throw new Error('This picture has no readable dimensions.');
    const scale=Math.min(1,1400/image.naturalWidth,1000/image.naturalHeight);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('Your browser could not prepare the picture.');
    for(const shrink of [1,.8,.6,.45,.3,.2,.12]){
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale*shrink));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale*shrink));
      ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
      for(const quality of [.85,.72,.58,.42,.28]){
        const result=canvas.toDataURL('image/jpeg',quality);
        if(result.length<=maxChars&&bannerImage(result))return result;
      }
    }
    throw new Error('Picture is too large to save. Choose a smaller image.');
  } finally {if(objectUrl)URL.revokeObjectURL(url);}
}
function clearRegenerableAIReports(){
  // Only generated report caches, never logs, backups, sync baselines or credentials.
  for(let i=localStorage.length-1;i>=0;i--){
    const key=localStorage.key(i);
    if(/^life-tracker-ai-cache-v\d+$/.test(key??''))localStorage.removeItem(key);
  }
}
async function saveBanner(form,fields) {
  const submit=form.querySelector('[type="submit"]'),status=form.querySelector('[data-banner-status]');
  if(!submit||submit.disabled)return;
  const report=message=>{if(status){status.hidden=false;status.textContent=message;}};
  const current=()=>form.isConnected&&dialog.open;
  submit.disabled=true;submit.textContent='Saving…';report('Preparing your banner…');
  try {
    const remove=!!fields.removeImage,file=remove?null:fields.bannerPicture?.size?fields.bannerPicture:null;
    let image=remove?'':bannerImage(data.logBanner?.image);
    if(file)image=await compressBannerPicture(file);
    if(!current())return;
    const title=String(fields.title??'').trim().slice(0,100);
    const persist=()=>{
      const previous=data.logBanner;
      if(title||image)data.logBanner={title,image,...bannerSettings(fields)};
      else delete data.logBanner;
      if(save({quiet:true}))return true;
      if(previous===undefined)delete data.logBanner;else data.logBanner=previous;
      return false;
    };
    report('Saving your banner…');
    let saved=persist();
    if(!saved){try{clearRegenerableAIReports();}catch{}saved=persist();}
    if(!saved&&image){
      const original=file||image;
      for(const maxChars of [65000,25000]){
        report('Storage is tight. Optimizing your picture…');
        image=await compressBannerPicture(original,maxChars);
        if(!current())return;
        if(persist()){saved=true;break;}
      }
    }
    if(!saved){report('Your browser could not save the banner. Your existing data is unchanged. Export a backup or try a smaller picture.');return;}
    dialog.close();render();toast('Banner saved.');
  }catch(error){if(current())report(error.message||'Could not save this banner. Try another picture.');}
  finally{submit.disabled=false;submit.textContent='Save';}
}
function customizeLog() {
  const items=logSections();
  openDialog('Customize Daily log',`<div class="task-list"><div class="task-row"><div class="manage-name"><strong>Banner</strong><small>Title and background picture</small></div>${button('Edit banner','edit-banner','edit')}</div>${items.map(([id,name])=>`<div class="task-row"><div class="manage-name"><strong>${esc(name)}</strong>${id==='journal'?'<small>In Goals → Daily</small>':''}${sectionVisible(id)?'':'<small>Hidden</small>'}</div>${button('Edit '+name,'edit-log-section','','button secondary','data-value="'+esc(id)+'"')}</div>`).join('')}</div>
  <div class="modal-actions">${button('Add section','new-log-section','plus','button primary')}${button('Done','close-dialog')}</div>`);
}
function editLogSection(id) {
  const row=logSections().find(([key])=>key===id);
  if (!row) return customizeLog();
  const [,name]=row;
  const layout=getLayout();
  const added=layout.sections.some(item=>item.id===id);
  const fields=[
    ...(defaultFields[id] ?? []).map(([key,label])=>({id:key,name:label})),
    ...layout.fields.filter(item=>item.section===id),
  ];
  const attrs='data-value="'+esc(id)+'"';
  openDialog('Edit '+name,`<div class="setting-actions">
    ${button(sectionVisible(id)?'Hide section':'Show section','toggle-log-section','', 'button secondary',attrs)}
    ${added?button('Rename section','new-log-section','edit','button secondary',attrs):''}
    ${id==='habits'?button('Manage habits','manage-habits','settings'):''}</div>
    ${fields.length?`<div class="task-list">${fields.map(item=>`<div class="task-row"><div class="manage-name"><strong>${esc(item.name)}</strong>${fieldVisible(item.id)?'':'<small>Hidden</small>'}</div>
    <div class="edit-field-actions">${item.kind?round('Rename '+item.name,'edit-log-field','edit','data-value="'+item.id+'" data-section="'+esc(id)+'"'):''}
    ${button(fieldVisible(item.id)?'Hide':'Show','toggle-log-field','','button secondary','aria-label="'+(fieldVisible(item.id)?'Hide ':'Show ')+esc(item.name)+'" data-value="'+esc(item.id)+'" data-section="'+esc(id)+'"')}</div></div>`).join('')}</div>`:''}
    <div class="modal-actions">${button('Add field','edit-log-field','plus','button primary','data-section="'+esc(id)+'"')}${button('Back','customize-log')}</div>`);
}
function editSectionName(id) {
  const section=getLayout().sections.find(item=>item.id===id);
  openDialog(section?'Rename section':'Add a section',`<input type="hidden" name="id" value="${esc(id)}">
    ${field('Section name','name',section?.name,{required:true,placeholder:'e.g., Reading'})}${modalActions()}`,'log-section-form');
}
function editLogField(sectionId,id) {
  const item=getLayout().fields.find(item=>item.id===id);
  if (!logSections().some(([key])=>key===sectionId)) return;
  const choices=[['write','Written field'],['scale5','Emoji slider 1–5'],['scale10','Emoji slider 1–10']];
  const habitOptions=sectionId==='habits'
    ? `<label class="field"><span>Attach to a habit</span><select name="habit"><option value="">None</option>${data.habits.map(habit=>`<option value="${esc(habit.id)}" ${item?.habit===habit.id?'selected':''}>${esc(habit.name)}</option>`).join('')}</select></label>`:'';
  openDialog(item?'Edit field':'Add a field',`<input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="section" value="${esc(sectionId)}">
    ${field('Field name','name',item?.name,{required:true,placeholder:'e.g., What helped me focus?'})}
    ${item?'':`<label class="field"><span>Field type</span><select name="kind">${choices.map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}</select></label>`}
    ${habitOptions}${modalActions()}`,'log-field-form');
}
function toggleLayoutItem(key,id) {
  const list=writableLayout()[key];
  const index=list.indexOf(id);
  if (index<0) list.push(id);
  else list.splice(index,1);
  save();
  render();
}


// Calendar markers indicate recorded content, not background bookkeeping.
function hasDateEntry(log){
  const entered=value=>typeof value==='string'?Boolean(value.trim()):typeof value==='number'?Number.isFinite(value):value===true;
  const values=group=>Object.values(log[group]??{});
  if(log.checkedIn===true||values('habits').some(v=>v===true))return true;
  if(['wellness','journal'].some(group=>values(group).some(entered)))return true;
  const mealFields=new Set(getLayout().fields.filter(f=>f.section==='meals').map(f=>f.id));
  if(Object.entries(log.custom??{}).some(([id,v])=>!mealFields.has(id)&&entered(v)))return true;
  if(values('cycle').some(entered))return true;
  const obs=log.observations??{};
  return Object.entries(obs).some(([name,value])=>value===true&&!/(Skipped|SkipOverride)$/.test(name));
}
function refreshDateDots(){
  content.querySelectorAll('.date-option').forEach(button=>{
    const tracked=hasDateEntry(entry(data,button.dataset.value));
    if(!tracked)button.querySelector('i')?.remove();
    else if(!button.querySelector('i'))button.insertAdjacentHTML('beforeend','<i aria-label="Has an entry"></i>');
  });
}
function dayPicker() {
  return `<div class="log-date-strip">${dayControls()}<div class="day-options">${weekOf(selected).map(date=>{
    const log=entry(data,date);
    const tracked=hasDateEntry(log);
    return `<button type="button" class="date-option" data-action="log-date" data-value="${date}" aria-label="${esc(longDate(date))}" aria-pressed="${date===selected}"><span>${pretty(date,{weekday:'short'})}</span><strong>${Number(date.slice(-2))}</strong>${tracked?'<i aria-label="Has an entry"></i>':''}</button>`;
  }).join('')}</div></div>`;
}
function checkin() {
  const day=entry(data,selected);
  const status=dailyProgress(data,selected);
  const visibleSections=logSections().filter(([id])=>id!=='journal'&&sectionVisible(id));
  const sections=[...visibleSections.filter(([id])=>!['meals','monthly'].includes(id)),...visibleSections.filter(([id])=>id==='meals'),...visibleSections.filter(([id])=>id==='monthly')];
  const builtIn = {
    habits:()=>`<section class="card panel log-panel" id="log-habits" tabindex="-1">${section('Habits',status.done+' of '+status.total+' complete',button('Manage habits','manage-habits','settings'))}
      ${progress(status.percent)}${habitRows()}${customFields('habits',day)}
      <div class="check-in-footer">${button(day.checkedIn?'Check-in saved':'Save habit check-in','save-check-in','check',day.checkedIn?'button secondary':'button primary')}</div></section>`,
    wellness:()=>`<section class="card panel log-panel" id="log-wellness" tabindex="-1">${section('Wellness','Tap a face for a quick rating or slide to choose a number.')}
      <div class="fields rating-grid">${wellness.filter(([id])=>fieldVisible(id) && Object.hasOwn(ratings,id)).map(([id,label])=>ratingCard(id,label,day.wellness?.[id])).join('')}</div>
      <div class="fields wellness-numbers">${wellness.filter(([id])=>id!=='screenMinutes' && fieldVisible(id) && !Object.hasOwn(ratings,id)).map(([id,label,min,max,step])=>field(label,id,day.wellness?.[id],{path:'wellness',type:'number',min,max,step,hint:id==='water'?'Percent of your water goal':id==='bowel'?'Type 1–7':'Hours'})).join('')}</div>
      ${observationFields.some(([id])=>fieldVisible(id))?`<h3 class="section-divider">Daily observations</h3><div class="observations">${observationFields.filter(([id])=>fieldVisible(id)).map(([id,label])=>`<label class="observation"><input class="checkbox" type="checkbox" data-group="observations" name="${id}" ${day.observations?.[id]?'checked':''}><span>${label}</span></label>`).join('')}</div>`:''}
      ${customFields('wellness',day)}</section>`,
    monthly:monthlyLog,
    meals:()=>mealPanel(day),
    cycle:()=>`<section class="card panel log-panel cycle-panel" id="log-cycle" tabindex="-1"><div data-cycle-panel>${cyclePanel()}</div>${customFields('cycle',day)}</section>`,
  };
  const image=bannerImage(data.logBanner?.image);
  return `<section class="hero log-hero ${image?'has-banner-image':''}" aria-label="${esc(bannerTitle())}">
    ${image?`<div class="banner-picture" aria-hidden="true"></div><div class="banner-shade" style="--banner-overlay-opacity:${1-bannerSettings(data.logBanner).transparency/100}" aria-hidden="true"></div>`:'' }
    <div class="hero-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><span class="art-dot"></span><span class="art-spark">${icon('spark',31)}</span></div>
    <div class="hero-content"><span class="hero-date">${icon('sun',16)} ${esc(pretty(selected,{weekday:'long',month:'long',day:'numeric'}))}</span>
      <h1>${esc(bannerTitle())}</h1></div>
    </section>
    ${dayPicker()}
    <p class="entry-flow-hint">Enter or check off an item to move to the next field. Shift + Enter adds a new line.</p>
    <nav class="log-jump" aria-label="Daily log sections">${sections.map(([id,label])=>`<a href="#log-${id}" data-action="jump" data-value="log-${id}">${esc(label)}</a>`).join('')}</nav>
    <div class="log-stack">${sections.map(([id,label])=>Object.hasOwn(builtIn,id)?builtIn[id]():`<section class="card panel log-panel" id="log-${id}" tabindex="-1">${section(esc(label),'')}${customFields(id,day)||button('Add field','edit-log-field','plus','button secondary','data-section="'+id+'"')}</section>`).join('')}</div>`;
}


const fitnessOrigin = 'https://wendy-my-fitness-studio.wendyampadu.workers.dev';
const fitnessTokenKey='life-tracker-fitness-connection-v2';
const fitnessTokenPattern=/^\d+\.[a-f0-9-]{36}\.[a-f0-9]{64}$/;
let fitnessToken='';
try {
  const saved=localStorage.getItem(fitnessTokenKey) ?? '';
  if (fitnessTokenPattern.test(saved)) fitnessToken=saved;
} catch {}
let fitnessPairing;
let fitnessRequest;
let lastFitnessRequest=0;
let fitnessSyncMessage=fitnessToken?'Syncing with My Fitness Studio…':'Connect once in this browser to automatically sync your Fitness Studio meals.';
let fitnessPairTimer;

function updateFitnessSyncMessage(message) {
  fitnessSyncMessage=message;
  const status=content.querySelector('[data-fitness-sync-status]');
  if (status) status.textContent=message;
  const action=content.querySelector('[data-action="import-fitness-meals"] span');
  if (action) action.textContent=fitnessToken?'Sync meals':'Connect Fitness Studio';
}
function updateFitnessView() {
  if (page==='checkin') {
    const imported=fitnessMealEntries(entry(data,selected).fitnessMeals) ?? [];
    content.querySelectorAll('[data-fitness-meals]').forEach(container=>{
      container.innerHTML=importedMealList(imported,container.dataset.fitnessMeals);
    });
    updateMealSkipView();
    refreshDateDots();
  } else if (page==='insights') {
    const target=content.querySelector('[data-meal-review]');
    if(target){const open=[...target.querySelectorAll('details[open]')].map(x=>x.dataset.reviewKey);target.innerHTML=mealInsightsBody(insightDates(),insightsTab==='Yearly');target.querySelectorAll('details').forEach(x=>{if(open.includes(x.dataset.reviewKey))x.open=true;});}queueAI();
  }
}
function requestFitnessSync(force=false) {
  if (!fitnessToken || fitnessRequest || (!force && Date.now()-lastFitnessRequest<2000)) return;
  lastFitnessRequest=Date.now();
  updateFitnessSyncMessage('Syncing with My Fitness Studio…');
  fitnessRequest=fetch(fitnessOrigin+'/api/life-tracker-meals',{
    headers:{Authorization:'Bearer '+fitnessToken},cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)
  }).then(async response=>{
    if (response.status===401) {
      fitnessToken='';
      try { localStorage.removeItem(fitnessTokenKey); } catch {}
      updateFitnessSyncMessage('Reconnect My Fitness Studio to resume automatic sync.');
      return;
    }
    if (!response.ok) throw new Error('Meal sync failed');
    const result=await response.json();
    const changed=syncFitnessMeals(data,result.entries);
    if (changed===null) throw new Error('Invalid meal sync response');
    const syncMarked=markMealSync(data);
    const stored=(!changed&&!syncMarked) || save();
    updateFitnessSyncMessage(stored?'Synced with My Fitness Studio':'Could not save synced meals on this device.');
    updateFitnessView();
  }).catch(()=>updateFitnessSyncMessage('Fitness Studio sync is temporarily unavailable. Retrying automatically.'))
    .finally(()=>{fitnessRequest=undefined;});
}
function showPairingHelp() {
  openDialog('Connect Fitness Studio',`<p class="modal-note">The Fitness Studio page should display a Connect meal sync button. If it only says “Open this page from the Meals section”, the browser has disconnected the two tabs.</p>
    <p class="modal-note">Open Life Tracker directly in the regular Chrome browser (not inside another app), then tap Retry connection. Keep Life Tracker open while authorizing in the new tab. Your Fitness Studio access code stays on the Fitness Studio website.</p>
    <div class="modal-actions"><div class="modal-right">${button('Close','close-dialog')}${button('Retry connection','retry-fitness','','button primary')}</div></div>`);
}
function stopFitnessPairing(){
  clearInterval(fitnessPairTimer);
  fitnessPairing=undefined;
}
function importFitnessMeals(retry=false) {
  if (fitnessToken) {
    requestFitnessSync(true);
    return;
  }
  if (!retry && fitnessPairing && !fitnessPairing.popup.closed) {
    fitnessPairing.popup.focus();
    return;
  }
  if(fitnessPairing){try{fitnessPairing.popup.close();}catch{}stopFitnessPairing();}
  const nonce=uid();
  // Open a same-origin blank window first so mobile Chrome retains the opener.
  const popup=window.open('about:blank','lifeTrackerFitness_'+nonce,'opener,popup,width=480,height=540');
  if (!popup) {
    updateFitnessSyncMessage('Pop-up blocked. Open Life Tracker directly in Chrome and allow pop-ups.');
    showPairingHelp();
    return;
  }
  fitnessPairing={nonce,popup,started:Date.now(),confirmed:false};
  try {
    popup.opener=window;
    popup.document.title='Connecting Fitness Studio';
    popup.document.body.textContent='Opening Fitness Studio…';
    popup.location.replace(fitnessOrigin+'/connect-life-tracker.html#'+nonce);
  } catch {
    try{popup.close();}catch{}
    stopFitnessPairing();
    showPairingHelp();
    return;
  }
  updateFitnessSyncMessage('Complete the connection in the Fitness Studio tab.');
  clearInterval(fitnessPairTimer);
  fitnessPairTimer=setInterval(()=>{
    const pairing=fitnessPairing;
    if(!pairing){clearInterval(fitnessPairTimer);return;}
    if(pairing.popup.closed){
      stopFitnessPairing();
      updateFitnessSyncMessage('Connection not completed. Tap Connect Fitness Studio to retry.');
      return;
    }
    if(!pairing.confirmed){
      try{pairing.popup.postMessage({type:'life-tracker:confirm-connection',nonce:pairing.nonce},fitnessOrigin);}catch{}
      if(Date.now()-pairing.started>12000){
        updateFitnessSyncMessage('No connection response yet. If the new tab has no button, use Connection help and retry in Chrome.');
      }
    }
  },1000);
}
window.addEventListener('message',event=>{
  const message=event.data;
  const pairing=fitnessPairing;
  if (!pairing || event.origin!==fitnessOrigin || event.source!==pairing.popup || message?.nonce!==pairing.nonce) return;
  if (message.type==='fitness-studio:connection-open') {
    pairing.confirmed=true;
    pairing.popup.postMessage({type:'life-tracker:confirm-connection',nonce:pairing.nonce},fitnessOrigin);
    updateFitnessSyncMessage('Fitness Studio connection opened. Approve meal sync in the other tab.');
    return;
  }
  if (message.type!=='fitness-studio:connection-ready' || typeof message.token!=='string' || !fitnessTokenPattern.test(message.token)) return;
  stopFitnessPairing();
  fitnessToken=message.token;
  try { localStorage.setItem(fitnessTokenKey,fitnessToken); }
  catch { toast('This browser could not save the meal connection.'); }
  requestFitnessSync(true);
});
document.addEventListener('visibilitychange',()=>{if (!document.hidden) requestFitnessSync();});
window.addEventListener('pageshow',event=>{if (event.persisted) requestFitnessSync();});
window.addEventListener('online',()=>requestFitnessSync(true));
window.addEventListener('focus',()=>requestFitnessSync());
window.addEventListener('storage',event=>{
  if(event.key!==fitnessTokenKey)return;
  const token=event.newValue??'';
  fitnessToken=fitnessTokenPattern.test(token)?token:'';
  if(fitnessToken)requestFitnessSync(true);
  else updateFitnessSyncMessage('Connect Fitness Studio to resume automatic sync.');
});
setInterval(()=>{if(!document.hidden)requestFitnessSync();},300000);
function importedMealList(imported,id) {
  const items=imported.filter(meal=>mealSlot(meal.type)===id);
  return items.length?`<div class="imported-meals"><strong>My Fitness Studio</strong><ul>${items.map(({name,portion})=>`<li>${esc(name)}${portion?' · '+esc(portion):''}</li>`).join('')}</ul></div>`:'';
}
function drinksOrSnacksDays(dates) {
  return dates.filter(value=>{
    const log=entry(data,value);
    return Boolean(mealText(log,'drinks')?.trim() || fitnessMealEntries(log.fitnessMeals)?.some(item=>mealSlot(item.type)==='drinks'));
  }).length;
}
const mainMeals=['breakfast','lunch','dinner'];
function hasMeal(day,id){return hasLoggedMeal(day,id);}
function mealSkipped(day,id,date){return mealStatus(day,id,date)==='skipped';}
function updateMealSkipView() {
  const day=entry(data,selected);
  content.querySelectorAll('[data-meal-skip]').forEach(control=>{
    const id=control.dataset.mealSkip;
    control.checked=mealSkipped(day,id,selected);
    control.disabled=hasMeal(day,id);
  });
}
function mealPanel(day) {
  const imported=fitnessMealEntries(day.fitnessMeals) ?? [];
  const importedList=id=>`<div data-fitness-meals="${id}">${importedMealList(imported,id)}</div>`;
  return `<section class="card panel log-panel" id="log-meals" tabindex="-1">
    ${section('Meals and drinks','After sync, empty meals are automatically marked skipped. Add food or uncheck to override.',button(fitnessToken?'Sync meals':'Connect Fitness Studio','import-fitness-meals','download'))}
    <div class="fitness-status-row"><p class="fitness-sync-status" data-fitness-sync-status role="status">${fitnessSyncMessage}</p>${button('Connection help','fitness-help','','button text-button')}</div>
    <div class="fields">${nutrition.filter(([id])=>fieldVisible(id)).map(([id,label])=>`<div class="meal-field">
      ${field(label,id,mealText(day,id),{path:'nutrition',placeholder:'Add '+label.toLowerCase()})}
      ${mainMeals.includes(id)?`<label class="observation"><input class="checkbox" type="checkbox" data-group="observations" data-meal-skip="${id}" name="${id}Skipped" ${mealSkipped(day,id,selected)?'checked':''} ${hasMeal(day,id)?'disabled':''}> Mark as skipped</label>`:''}
      ${importedList(id)}</div>`).join('')}</div>
    ${importedList('other')}
    ${customFields('meals',day)}</section>`;
}

function cyclePanel() {
  const log=cycleLog(data,selected);
  const future=selected>today();
  const estimate=cycleEstimate(data,future?today():selected);
  const caption=estimate.phaseLogged?'Logged phase':'Estimated phase';
  const forecast=estimate.next?shortDate(estimate.next):'—';
  const phase=estimate.phase && !future?estimate.phase:'—';
  let method='Log two period starts, or log one start and enter your usual cycle length in Cycle settings.';
  if (estimate.next && estimate.elapsed>=0) method='Estimated date has passed. Record your next period start to update the forecast.';
  else if (estimate.next) method=estimate.intervalCount
    ? 'Estimated from '+estimate.intervalCount+' recorded cycle'+(estimate.intervalCount===1?'':'s')+'.'
    : 'Estimated using your usual '+estimate.length+'-day cycle.';
  return `${section('Cycle tracker','Log your period and see cycle phases and your next estimated start.',round('Cycle settings','cycle-settings','settings'))}
    <div class="cycle-summary">
      <div><span>Cycle day</span><strong>${future?'—':estimate.day??'—'}</strong></div>
      <div><span>${future?'Cycle phase':caption}</span><strong>${phase}</strong></div>
      <div><span>${estimate.elapsed>=0 && estimate.next?'Last estimate':'Next estimated period'}</span><strong>${forecast}</strong></div>
    </div>
    ${phase!=='—'?`<div class="cycle-phases" aria-label="Cycle phases">${['Period','Follicular','Ovulation','Luteal'].map(name=>`<span class="cycle-phase ${name.toLowerCase()} ${phase===name?'current':''}" ${phase===name?'aria-current="step"':''}>${name}</span>`).join('')}</div>`:''}
    <p class="cycle-method">${method}</p>
    ${future?'<p class="empty">Choose today or a past date to log bleeding.</p>':`<div class="cycle-controls">
      <label class="field"><span>Bleeding for this day</span><select name="flow" data-cycle-field><option value="">No entry</option>${Object.entries(cycleFlows).map(([id,label])=>`<option value="${id}" ${id===log.flow?'selected':''}>${label}</option>`).join('')}</select></label>
      <label class="observation cycle-start"><input class="checkbox" type="checkbox" name="cycle-start" data-cycle-field ${estimate.starts.includes(selected)?'checked':''}> Period started this day</label>
    </div>`}
    <div class="cycle-history"><div><h3>Recent period starts</h3><div class="entries">${estimate.starts.length?estimate.starts.slice(-4).reverse().map(date=>button(pretty(date,{month:'short',day:'numeric',year:'numeric'}),'cycle-date','calendar','button secondary','data-value="'+date+'"')).join(''):'<span class="empty">No period starts logged.</span>'}</div></div>
    ${button('Log a past start','past-cycle','plus')}</div>
    <p class="cycle-note">Dates and phases are estimates. Use this for tracking only, and use a separate method for contraception. <a href="https://www.asrm.org/practice-guidance/practice-committee-documents/optimizing-natural-fertility-a-committee-opinion-2021/" target="_blank" rel="noopener noreferrer">How estimates work</a></p>`;
}
function refreshCycle() {
  const panel=content.querySelector('[data-cycle-panel]');
  if (panel) panel.innerHTML=cyclePanel();
}
function updateCycleField(control) {
  const log=ensureDay();
  const cycle=log.cycle ??= {};
  const name=control.name;
  if (name==='flow') {
    if (log.observations) delete log.observations.period;
    if (control.value) cycle.flow=control.value;
    else delete cycle.flow;
    if (!cycleLog(data,selected).period) delete cycle.start;
  } else if (control.checked) {
    cycle.start=true;
    if (!cycleLog(data,selected).period) cycle.flow='bleeding';
  } else {
    cycle.start=false;
  }
  save();
  refreshCycle();
  content.querySelector('#log-cycle [name="'+name+'"]').focus({preventScroll:true});
}
function cycleSettings() {
  openDialog('Cycle settings',`<p class="modal-note">Use your usual cycle length until there are two recorded starts. After that, estimates use your recent recorded cycles.</p>
  ${field('Usual cycle length in days','length',data.cycleSettings?.typicalLength,{type:'number',min:15,max:120,placeholder:'Optional'})}${modalActions()}`,'cycle-form');
}
function pastCycle() {
  openDialog('Log a past period start',`<p class="modal-note">Choose the first day of bleeding. You can add flow details on that day’s log.</p>
  <label class="field"><span>Start date</span><input name="startDate" type="date" required min="2000-01-01" max="${today()}" value="${selected>today()?today():selected}"></label>${modalActions()}`,'past-cycle-form');
}

function dayControls() {
  return `<div class="pager">${round('Previous day','shift-day','left','data-value="-1"')}${round('Next day','shift-day','right','data-value="1"')}</div>`;
}
function changeMonthDate(amount) {
  const current = dateAt(selected);
  const next = new Date(current.getFullYear(),current.getMonth()+amount,1,12);
  const last = new Date(next.getFullYear(),next.getMonth()+1,0).getDate();
  next.setDate(Math.min(current.getDate(),last));
  return key(next);
}
function calendar() {
  const date = monthKey(selected);
  const dates = daysOfMonth(date);
  const offset = (dateAt(dates[0]).getDay()+6)%7;
  const prediction = cycleEstimate(data,today()).next;
  const hasCycle = dates.some(value=>cycleLog(data,value).period || (value===prediction && value>=today()));
  return `<div class="month-calendar">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(name=>`<span class="week-letter">${name}</span>`).join('')}${Array.from({length:offset},()=>'<span class="calendar-blank"></span>').join('')}
  ${dates.map(value=>{
    const p=dailyProgress(data,value);
    const actual=cycleLog(data,value).period;
    const expected=!actual && value===prediction && value>=today();
    const label=[shortDate(value),p.logged?'check-in logged':'no check-in', actual?'period logged':expected?'estimated period start':''].filter(Boolean).join(', ');
    return `<button type="button" class="calendar-cell ${value===selected?'chosen':''}" data-action="open-day" data-value="${value}" aria-label="${esc(label)}"><strong>${Number(value.slice(-2))}</strong>
      <span class="calendar-marks">${p.logged?icon('check',13):hasJournal(entry(data,value))?icon('journal',13):''}${actual||expected?`<i class="cycle-marker ${expected?'expected':''}" aria-hidden="true"></i>`:''}</span></button>`;
  }).join('')}</div>
  ${hasCycle?`<div class="annual-legend calendar-legend"><span><i class="cycle-marker"></i> Logged period</span><span><i class="cycle-marker expected"></i> Estimated start</span></div>`:''}`;
}

function monthControls() {
  return `<div class="pager">${round('Previous month','shift-month','left','data-value="-1"')}${round('Next month','shift-month','right','data-value="1"')}</div>`;
}
function monthlyLog() {
  const dates = daysOfMonth(monthKey(selected)).map(date => ({
    date,
    active: activeHabits(data,date),
    progress: dailyProgress(data,date),
    checks: entry(data,date).habits ?? {}
  }));
  const trackedHabits = data.habits.filter(habit => dates.some(day => day.active.includes(habit)));
  const logged = dates.filter(day => day.progress.logged);
  return `<section class="card panel log-panel" id="log-monthly" tabindex="-1">${section('Habit history','Check off habits directly in the monthly grid.',button('Manage habits','manage-habits','settings'))}
    ${customFields('monthly',entry(data,selected))}
    ${trackedHabits.length?`<div class="table-scroll habit-history" tabindex="0" aria-label="Scrollable monthly habit history">
      <table><thead><tr><th scope="col">Day</th>${trackedHabits.map(habit=>`<th scope="col">${esc(habit.name)}</th>`).join('')}</tr></thead>
      <tbody>${dates.map(({date,active,checks})=>`<tr class="${date===selected?'selected-day':''}"><th scope="row" aria-label="${esc(shortDate(date))}">${Number(date.slice(-2))}</th>
        ${trackedHabits.map(habit=>`<td>${active.includes(habit)?`<input class="checkbox" aria-label="${esc(habit.name+' on '+shortDate(date))}" type="checkbox" data-habit="${esc(habit.id)}" data-date="${date}" ${checks[habit.id]?'checked':''}>`:'<span aria-label="Inactive">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Rate</th>${trackedHabits.map(habit=>{
        const eligible=logged.filter(day=>day.active.includes(habit));
        const count=eligible.filter(day=>day.checks[habit.id]).length;
        return `<td>${eligible.length?Math.round(count/eligible.length*100)+'%':'—'}</td>`;
      }).join('')}</tr></tfoot></table></div>`:'<p class="empty">No habits were active this month.</p>'}</section>`;
}
function ongoingNotesValue(){
  if(typeof data.ongoingNotes==='string')return data.ongoingNotes;
  for(const date of Object.keys(data.days).sort().reverse()){
    const value=data.days[date].journal?.reflection;
    if(typeof value==='string'&&value.trim())return value;
  }
  return '';
}
function journal() {
  const log = entry(data,selected).journal ?? {};
  const entries = Object.keys(data.days).filter(value=>monthKey(value)===monthKey(selected)&&(hasJournal(data.days[value]) || getLayout().fields.some(item=>item.section==='journal' && data.days[value].custom?.[item.id]))).sort().reverse();
  return `<section class="card panel log-panel" id="log-journal" tabindex="-1">${section('Time tracker and journal','Record how you spent the day and reflect on it.')}
    <div class="fields journal-fields"><div class="field-stack">${journalFields.slice(0,3).filter(([id])=>fieldVisible(id)).map(([id,label,hint])=>field(label,id,log[id],{path:'journal',textarea:true,hint,placeholder:'What did you do?'})).join('')}</div>
    <div class="field-stack">${journalFields.slice(3).filter(([id])=>id!=='reflection'&&fieldVisible(id)).map(([id,label])=>field(label,id,log[id],{path:'journal',textarea:true,rows:id==='thoughts'?5:3,placeholder:'Write here…'})).join('')}${typeof log.reflection==='string'&&log.reflection.trim()?`<details><summary>Previous journal entry for this date</summary><p class="goal-description">${esc(log.reflection)}</p></details>`:''}${fieldVisible('reflection')?field('Ongoing notes','ongoingNotes',ongoingNotesValue(),{path:'ongoing-notes',textarea:true,rows:6,hint:'Shared across all dates. Changes save automatically.',placeholder:'Keep notes you want to carry forward…'}):''}</div></div>
    ${customFields('journal',entry(data,selected))}
    ${entries.length?`<h3 class="section-divider">Recent journal entries</h3><div class="entries">${entries.map(value=>button(shortDate(value),'open-journal','journal','button secondary','data-value="'+value+'"')).join('')}</div>`:''}</section>`;
}

const goalNameKey=name=>String(name??'').trim().toLowerCase().replace(/\s+/g,' ');
const goalParentKinds={day:'week',week:'month',month:'quarter',quarter:'year'};
const goalParentLabels={day:'weekly',week:'monthly',month:'quarterly',quarter:'yearly'};
// Resolve only explicit parent links, never infer completion from similar names.
function goalParent(item,key){
  if(!item?.parentId)return null;
  const kind=goalParentKinds[key.split(':')[0]];
  if(kind==='year'){
    const parent=data.goals.find(g=>g.id===item.parentId);
    return parent?{item:parent,key:'year:'+parent.year}:null;
  }
  if(kind)for(const [parentKey,items] of Object.entries(data.tasks)){
    if(!parentKey.startsWith(kind+':'))continue;
    const parent=items.find(g=>g.id===item.parentId);
    if(parent)return {item:parent,key:parentKey};
  }
  return null;
}
function goalChain(item,key){
  const chain=[{item,key}];
  let parent=goalParent(item,key);
  while(parent&&chain.length<5){chain.push(parent);parent=goalParent(parent.item,parent.key);}
  return chain;
}
function linkedWork(item,key){return !!goalParent(item,key);}
function workedOn(item,date){return item.workDays?.[date]===true;}
function workDayCount(item){return Object.values(item.workDays??{}).filter(v=>v===true).length;}
function goalRowChecked(item,key,date=selected){return linkedWork(item,key)?Boolean(item.done||workedOn(item,date)):Boolean(item.done);}
function finishGoalChain(item,key){
  for(const node of goalChain(item,key)){
    if(!node.item.done){
      node.item.done=true;
      node.item.completedOn=selected;
    }
  }
}
function goalWorkLabel(item,key){
  if(!linkedWork(item,key))return '';
  const count=workDayCount(item);
  return '<small>'+ (item.done?'Overall step completed':(workedOn(item,selected)?'Worked on '+esc(shortDate(selected))+' · ':'')+(count?'Worked on '+count+' day'+(count===1?'':'s')+' · ':'')+'In progress')+'</small>';
}
function linkedGoalName(item,key){
  if(!item?.parentId)return '';
  if(key.startsWith('quarter:'))return data.goals.find(g=>g.id===item.parentId)?.name??'';
  const parentKind=goalParentKinds[key.split(':')[0]];
  if(parentKind&&parentKind!=='year'){
    for(const [parentKey,items] of Object.entries(data.tasks)){
      if(!parentKey.startsWith(parentKind+':'))continue;
      const parent=items.find(g=>g.id===item.parentId);
      if(parent)return taskDisplayName(parent,parentKey);
    }
  }
  return '';
}
function taskDisplayName(item,key){
  return item.useParentName!==false?(linkedGoalName(item,key)||item.name):item.name;
}
// Keep one task record across periods; only unfinished explicitly linked goals carry over.
function goalPeriod(key){
  const [kind,period,q]=key.split(':');
  if(kind==='week')return {start:period,end:shift(period,6)};
  if(kind==='month'){const dates=daysOfMonth(period);return {start:dates[0],end:dates.at(-1)};}
  if(kind==='quarter'){const index=Number(q);const first=period+'-'+String(index*3+1).padStart(2,'0'),last=period+'-'+String(index*3+3).padStart(2,'0');return {start:first+'-01',end:daysOfMonth(last).at(-1)};}
  return {start:period,end:period};
}
function periodGoalRows(listKey){
  const kind=listKey.split(':')[0],target=goalPeriod(listKey);
  return Object.keys(data.tasks).filter(key=>key.startsWith(kind+':')).sort().flatMap(key=>{
    const origin=goalPeriod(key);
    if(origin.start>target.start)return [];
    return (data.tasks[key]??[]).flatMap(item=>{
      const original=origin.start===target.start;
      if(!original&&!linkedWork(item,key))return [];
      const completed=item.done?(item.completedOn||origin.end):'';
      if(!original&&completed&&completed<target.start)return [];
      const visibleDone=Boolean(item.done&&(!completed||completed<=target.end));
      return [{key,item:{...item,done:visibleDone,finalized:!!item.done},carried:!original}];
    });
  });
}
function taskParentOptions(list,item){
  let parents=[];
  const [kind,period,q]=list.split(':');
  if(kind==='quarter') parents=data.goals.filter(g=>g.year===period).map(g=>({id:g.id,name:g.name}));
  if(kind==='month'){
    const quarter='quarter:'+period.slice(0,4)+':'+Math.floor((Number(period.slice(5,7))-1)/3);
    parents=periodGoalRows(quarter).map(({key,item:g})=>({id:g.id,name:taskDisplayName(g,key)}));
  }
  if(kind==='week'){
    const periods=new Set(weekOf(period).map(monthKey));
    parents=[...periods].flatMap(period=>periodGoalRows('month:'+period).map(({key,item:g})=>({id:g.id,name:taskDisplayName(g,key)})));
  }
  if(kind==='day'){
    const current=selected>=period?selected:period;
    const weeks=new Set([weekOf(period)[0],weekOf(current)[0]]);
    parents=[...weeks].flatMap(period=>periodGoalRows('week:'+period).map(({key,item:g})=>({id:g.id,name:taskDisplayName(g,key)})));
  }
  if(!goalParentKinds[kind])return '';
  parents=parents.filter((p,index,all)=>all.findIndex(x=>x.id===p.id)===index);
  if(item?.parentId&&!parents.some(p=>p.id===item.parentId)){
    const existing=linkedGoalName(item,list);
    if(existing)parents.push({id:item.parentId,name:existing});
  }
  const linked=parents.some(p=>p.id===item?.parentId);
  return `<label class="field"><span>Linked ${goalParentLabels[kind]} goal</span><select name="parentId"><option value="">No linked goal</option>${parents.map(p=>`<option value="${esc(p.id)}" ${item?.parentId===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
  <label class="observation" data-parent-name-setting ${linked?'':'hidden'}><input class="checkbox" type="checkbox" name="useParentName" ${linked&&item?.useParentName!==false?'checked':''}> Use linked goal’s name</label>`;
}
function parentName(item,key){
  if(key.startsWith('quarter:'))return data.goals.find(g=>g.id===item.parentId)?.name??data.goals.find(g=>g.year===key.split(':')[1]&&goalNameKey(g.name)===goalNameKey(item.name))?.name;
  return linkedGoalName(item,key);
}
function quarterlyChildren(goal){
  return Object.entries(data.tasks).filter(([k])=>k.startsWith('quarter:'+goal.year+':')).flatMap(([key,items])=>items.filter(t=>t.parentId===goal.id||(!t.parentId&&goalNameKey(t.name)===goalNameKey(goal.name))).map(item=>({key,item})));
}
function monthlyChildren(item){
  return Object.entries(data.tasks).filter(([k])=>k.startsWith('month:')).flatMap(([key,items])=>items.filter(t=>t.parentId===item.id).map(t=>({key,item:t})));
}
// Keep a single original task record; unfinished daily tasks carry forward automatically.
function dailyGoalRows(date){
  return Object.keys(data.tasks).filter(key=>/^day:\d{4}-\d{2}-\d{2}$/.test(key)&&key.slice(4)<=date).sort().flatMap(key=>{
    const origin=key.slice(4);
    return (data.tasks[key]??[]).flatMap(item=>{
      const completed=item.done?(item.completedOn||origin):'';
      if(completed&&completed<date)return [];
      return [{key,item:{...item,done:!!completed&&completed===date}}];
    });
  });
}
// Manual order lives on the original goal records, including goals carried from earlier periods.
const goalRank=item=>Number.isFinite(item.goalOrder)?item.goalOrder:Number.MAX_SAFE_INTEGER;
function orderGoalRows(rows){return [...rows].sort((a,b)=>Number(linkedWork(a.item,a.key))-Number(linkedWork(b.item,b.key))||goalRank(a.item)-goalRank(b.item));}
function goalDragHandle(name){return `<button type="button" class="goal-drag-handle" aria-label="Reorder ${esc(name)}" title="Drag to reorder; arrow keys also work" data-goal-drag><svg width="18" height="20" viewBox="0 0 18 20" fill="currentColor" aria-hidden="true"><circle cx="6" cy="4" r="1.5"/><circle cx="12" cy="4" r="1.5"/><circle cx="6" cy="10" r="1.5"/><circle cx="12" cy="10" r="1.5"/><circle cx="6" cy="16" r="1.5"/><circle cx="12" cy="16" r="1.5"/></svg></button>`;}
function goalDragAttrs(item,key){return `data-reorder-id="${esc(item.id)}" data-reorder-key="${esc(key)}" data-reorder-group="${linkedWork(item,key)?'linked':'independent'}"`;}
function dragGoalRows(row){return [...row.parentElement.children].filter(el=>el.hasAttribute('data-reorder-id')&&el.dataset.reorderGroup===row.dataset.reorderGroup);}
function commitGoalOrder(row,target,after){
  if(!row.isConnected||!target.isConnected||row===target||row.parentElement!==target.parentElement||row.dataset.reorderGroup!==target.dataset.reorderGroup)return;
  const old=dragGoalRows(row),next=old.filter(el=>el!==row);
  const at=next.indexOf(target);if(at<0)return;
  next.splice(at+(after?1:0),0,row);
  if(next.every((el,i)=>el===old[i]))return;
  const ref={...row.dataset};
  const records=next.map(el=>{const {reorderId:id,reorderKey:key}=el.dataset;return key.startsWith('year:')?data.goals.find(g=>g.id===id):data.tasks[key]?.find(g=>g.id===id);});
  if(records.some(item=>!item))return;
  records.forEach((item,i)=>item.goalOrder=i);
  save();render();
  const handle=[...content.querySelectorAll('[data-reorder-id]')].find(el=>el.dataset.reorderId===ref.reorderId&&el.dataset.reorderKey===ref.reorderKey)?.querySelector('[data-goal-drag]');
  handle?.focus({preventScroll:true});
}
let goalDrag=null;
function clearGoalDrop(drag){drag.target?.classList.remove('goal-drop-before','goal-drop-after');drag.target=null;}
function updateGoalDrop(drag){
  clearGoalDrop(drag);
  if(!drag.row.isConnected)return;
  const rows=dragGoalRows(drag.row).filter(el=>el!==drag.row);
  let best=null,distance=Infinity;
  for(const el of rows){
    const box=el.getBoundingClientRect();
    const dx=Math.max(box.left-drag.x,0,drag.x-box.right),dy=Math.max(box.top-drag.y,0,drag.y-box.bottom);
    const d=dx*dx+dy*dy;
    if(d<distance){best={el,box};distance=d;}
  }
  if(!best)return;
  drag.target=best.el;
  const box=best.box,grid=drag.row.parentElement.classList.contains('yearly-goal-grid')&&getComputedStyle(drag.row.parentElement).gridTemplateColumns.split(' ').length>1;
  drag.after=grid&&drag.y>=box.top&&drag.y<=box.bottom?drag.x>box.left+box.width/2:drag.y>box.top+box.height/2;
  best.el.classList.add(drag.after?'goal-drop-after':'goal-drop-before');
}
function goalDragFrame(){
  const drag=goalDrag;if(!drag||!drag.active)return;
  if(!drag.row.isConnected){endGoalDrag(false);return;}
  const top=Math.max(0,header.getBoundingClientRect().bottom),bottom=Math.min(innerHeight,navigation.getBoundingClientRect().top);
  const amount=drag.y<top+45?-Math.min(18,(top+45-drag.y)/3):drag.y>bottom-45?Math.min(18,(drag.y-bottom+45)/3):0;
  if(amount){window.scrollBy(0,amount);updateGoalDrop(drag);}
  drag.frame=requestAnimationFrame(goalDragFrame);
}
function endGoalDrag(commit){
  const drag=goalDrag;if(!drag)return;goalDrag=null;cancelAnimationFrame(drag.frame);
  const target=drag.target,after=drag.after;
  clearGoalDrop(drag);drag.row.classList.remove('goal-dragging');document.body.classList.remove('goal-reordering');
  if(drag.handle.hasPointerCapture(drag.pointer))drag.handle.releasePointerCapture(drag.pointer);
  if(commit&&drag.active&&target)commitGoalOrder(drag.row,target,after);
}
content.addEventListener('pointerdown',event=>{
  const handle=event.target.closest('[data-goal-drag]');if(!handle||!event.isPrimary||event.button!==0||goalDrag)return;
  const row=handle.closest('[data-reorder-id]');if(!row||dragGoalRows(row).length<2)return;
  event.preventDefault();handle.setPointerCapture(event.pointerId);
  goalDrag={row,handle,pointer:event.pointerId,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,active:false,target:null,frame:0};
});
content.addEventListener('pointermove',event=>{
  const drag=goalDrag;if(!drag||event.pointerId!==drag.pointer)return;
  drag.x=event.clientX;drag.y=event.clientY;
  if(!drag.active&&Math.hypot(drag.x-drag.startX,drag.y-drag.startY)>5){drag.active=true;drag.row.classList.add('goal-dragging');document.body.classList.add('goal-reordering');drag.frame=requestAnimationFrame(goalDragFrame);}
  if(drag.active){event.preventDefault();updateGoalDrop(drag);}
});
content.addEventListener('pointerup',event=>{if(goalDrag?.pointer===event.pointerId)endGoalDrag(true);});
content.addEventListener('pointercancel',event=>{if(goalDrag?.pointer===event.pointerId)endGoalDrag(false);});
content.addEventListener('lostpointercapture',event=>{if(goalDrag?.pointer===event.pointerId)endGoalDrag(false);});
content.addEventListener('keydown',event=>{
  const handle=event.target.closest('[data-goal-drag]');if(!handle||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();const row=handle.closest('[data-reorder-id]'),rows=dragGoalRows(row),index=rows.indexOf(row),direction=['ArrowUp','ArrowLeft'].includes(event.key)?-1:1;
  if(rows[index+direction])commitGoalOrder(row,rows[index+direction],direction>0);
});
function taskCard(listKey,title,glyph,tone,otherLists=[]) {
  const keys=[...otherLists,listKey];
  const list=orderGoalRows(listKey.startsWith('day:')?dailyGoalRows(listKey.slice(4)):periodGoalRows(listKey));
  const count=list.filter(({item})=>item.done).length;
  const hasLinked=list.some(({item,key})=>linkedWork(item,key));
  const worked=list.filter(({item,key})=>linkedWork(item,key)&&workedOn(item,selected)).length;
  return `<article class="card panel goal-card"><div class="goal-card-top">${iconBox(glyph,tone)}<div><h2>${title}</h2><p>${hasLinked?worked+' worked on '+esc(shortDate(selected))+' · ':''}${count} of ${list.length} complete</p></div></div>
  ${progress(list.length?Math.round(count/list.length*100):0)}
  ${list.length?`<div class="task-list">${list.map(({item,key,carried})=>`<div class="task-row" ${goalDragAttrs(item,key)}>${goalDragHandle(taskDisplayName(item,key))}<label><input type="checkbox" class="checkbox" data-task="${esc(item.id)}" data-list="${esc(key)}" ${goalRowChecked(item,key)?'checked':''} ${linkedWork(item,key)&&(item.done||item.finalized)?'disabled':''} aria-label="${esc((linkedWork(item,key)?'Worked on '+shortDate(selected)+': ':'Complete ')+taskDisplayName(item,key))}"><span>${esc(taskDisplayName(item,key))}${goalWorkLabel(item,key)}${carried?'<small>Carried forward</small>':''}${parentName(item,key)?`<small>${parentName(item,key)===taskDisplayName(item,key)?'Linked to '+(goalParentLabels[key.split(':')[0]]+' goal'):'↳ '+esc(parentName(item,key))}</small>`:''}${key.startsWith('quarter:')&&monthlyChildren(item).length?`<small>${monthlyChildren(item).filter(x=>x.item.done).length}/${monthlyChildren(item).length} monthly goals complete</small>`:''}</span></label>${round('Edit '+taskDisplayName(item,key),'edit-task','edit','data-list="'+esc(key)+'" data-value="'+esc(item.id)+'"')}</div>`).join('')}</div>`:'<p class="empty">No goals added yet.</p>'}
  ${button('Add goal','add-task','plus','button secondary','data-list="'+esc(listKey)+'"')}</article>`;
}
function annualGoalCard(goal,index) {
  const done=goal.steps.filter(item=>item.done).length;
  const children=orderGoalRows(quarterlyChildren(goal));
  const rewardStatus=goal.steps.length>0 && done===goal.steps.length;
  return `<article class="card panel goal-card" ${goalDragAttrs(goal,'year:'+goal.year)}>
  <div class="goal-card-top">${goalDragHandle(goal.name)}${iconBox('target', ['green','peach','lavender','blue'][index%4])}<div><h2>${esc(goal.name)}</h2><p>${esc(goal.category)} · ${esc(goal.type)}</p></div>${round('Edit '+goal.name,'edit-goal','edit','data-value="'+esc(goal.id)+'"')}</div>
  ${goal.description?`<p class="goal-description">${esc(goal.description)}</p>`:''}<label class="observation"><input type="checkbox" class="checkbox" data-annual-done="${esc(goal.id)}" ${goal.done?'checked':''}> Yearly goal completed</label>${progress(goal.done?100:children.length?Math.round(children.filter(x=>x.item.done).length/children.length*100):goal.steps.length?Math.round(done/goal.steps.length*100):0)}${children.length?`<div class="task-list"><p class="goal-meta">Quarterly goals · ${children.filter(x=>x.item.done).length} of ${children.length} complete</p>${children.map(({key,item})=>`<div class="task-row"><label><input type="checkbox" class="checkbox" data-task="${esc(item.id)}" data-list="${esc(key)}" ${goalRowChecked(item,key)?'checked':''} ${linkedWork(item,key)&&item.done?'disabled':''}><span>${esc(taskDisplayName(item,key))}${goalWorkLabel(item,key)}<small>Q${Number(key.split(':')[2])+1}</small></span></label></div>`).join('')}</div>`:''}
  <p class="goal-meta">${done} of ${goal.steps.length} steps complete</p>
  ${goal.steps.length?`<div class="task-list">${goal.steps.map(step=>`<div class="task-row"><label><input class="checkbox" type="checkbox" data-step="${esc(step.id)}" data-goal="${esc(goal.id)}" ${step.done?'checked':''}><span>${esc(step.name)}${step.due?`<small>${esc(shortDate(step.due))}</small>`:''}</span></label>${round('Edit '+step.name,'edit-step','edit','data-goal="'+esc(goal.id)+'" data-value="'+esc(step.id)+'"')}</div>`).join('')}</div>`:'<p class="empty">Add the steps you’ll take toward this goal.</p>'}
  ${goal.reward?`<div class="reward-note">${icon('gift',18)}<div><strong>${rewardStatus?'Reward earned':'Planned reward'}</strong><p>${esc(goal.reward)}</p></div></div>`:''}
  ${button('Add step','add-step','plus','button secondary','data-goal="'+esc(goal.id)+'"')}</article>`;
}
function goals() {
  const year=yearKey(selected);
  const days=weekOf(selected);
  const annualGoals=data.goals.filter(goal=>goal.year===year).sort((a,b)=>goalRank(a)-goalRank(b));
  let period=shortDate(days[0])+' – '+shortDate(days[6]);
  let cards=taskCard('week:'+days[0],'This week','calendar','green');
  let actions=`<div class="pager">${round('Previous week','shift-week','left','data-value="-7"')}${round('Next week','shift-week','right','data-value="7"')}</div>`;
  if (goalTab==='Daily') {
    period=longDate(selected);
    cards=taskCard('day:'+selected,selected===today()?'Today’s goals':'Daily goals','calendar','green');
    actions=dayControls();
  }
  if (goalTab==='Monthly') {
    period=fullMonth();
    const listKey='month:'+monthKey(selected);
    const previousLists=Object.keys(data.tasks).filter(key=>key.startsWith(listKey+':'));
    cards=taskCard(listKey,'Monthly goals','target','green',previousLists);
    actions=monthControls();
  }
  if (goalTab==='Quarterly') {
    period=year;
    cards=['Jan – Mar','Apr – Jun','Jul – Sep','Oct – Dec'].map((range,index)=>taskCard('quarter:'+year+':'+index,'Q'+(index+1)+' · '+range,'target',['green','peach','lavender','blue'][index])).join('');
    actions=yearControls();
  }
  if (goalTab==='Yearly') {
    period=year;
    cards=annualGoals.map(annualGoalCard).join('') || `<section class="card panel goal-empty">${iconBox('target','green')}<h2>${'Set a goal for '+year}</h2><p>Add a goal, break it into dated steps, and decide how you’ll celebrate it.</p>${button('New yearly goal','add-goal','plus','button primary')}</section>`;
    actions=`<div class="intro-actions">${yearControls()}${annualGoals.length?button('New yearly goal','add-goal','plus','button primary'):''}</div>`;
  }
  const quarterCount=new Set([0,1,2,3].flatMap(i=>periodGoalRows('quarter:'+year+':'+i).map(({item})=>item.id))).size;
  const summary=quarterCount||annualGoals.length?`<div class="goal-overview" aria-label="Saved goals for ${year}">${quarterCount?button(quarterCount+' quarterly goals','goal-tab','target','button secondary','data-value="Quarterly"'):''}${annualGoals.length?button(annualGoals.length+' yearly goals','goal-tab','calendar','button secondary','data-value="Yearly"'):''}</div>`:'';
  return `${pageIntro('Goals',period,actions)}${tabstrip(['Daily','Weekly','Monthly','Quarterly','Yearly'],goalTab,'goal-tab','Goal periods')}${summary}<div class="goal-grid ${goalTab==='Monthly'?'monthly-goals':goalTab==='Daily'?'daily-goals':goalTab==='Yearly'?'yearly-goal-grid':''}">${cards}${goalTab==='Daily'&&sectionVisible('journal')?journal():''}</div>`;
}
function yearControls() {
  return `<div class="pager">${round('Previous year','shift-year','left','data-value="-1"')}${round('Next year','shift-year','right','data-value="1"')}</div>`;
}
function insightDates(){return insightsTab==='Yearly'?months.flatMap((_,i)=>daysOfMonth(yearKey(selected)+'-'+String(i+1).padStart(2,'0'))):insightsTab==='Monthly'?daysOfMonth(monthKey(selected)):weekOf(selected);}
const mealLabels={breakfast:'Breakfast',lunch:'Lunch',dinner:'Dinner',drinks:'Drinks or snacks',other:'Other'};
function mealHistoryRow(row){return `<div class="meal-review-day"><button type="button" class="button text-button" data-action="open-day" data-value="${row.date}">${esc(pretty(row.date,{weekday:'short',month:'short',day:'numeric'}))}</button><div>${row.foods.map(({id,manual,food})=>`<div class="meal-review-slot"><strong>${mealLabels[id]}</strong>${manual?`<p>${esc(manual)}</p>`:''}${food.length?`<ul>${food.map(x=>`<li>${esc(x.name)}${x.portion?' · '+esc(x.portion):''}</li>`).join('')}</ul>`:''}</div>`).join('')}<small class="meal-review-note">${mainMeals.filter(id=>row.slots[id]==='skipped').map(id=>mealLabels[id]).join(', ')}${mainMeals.some(id=>row.slots[id]==='skipped')?' skipped':''}</small></div></div>`;}
let mealHistoryMonth='',mealHistoryWeek=0;
function mealHistoryWeeks(dates){
  const weeks=[];
  for(const date of dates){
    const start=weekOf(date)[0];
    if(!weeks.length||weeks[weeks.length-1].start!==start)weeks.push({start,dates:[]});
    weeks[weeks.length-1].dates.push(date);
  }
  return weeks;
}
function monthlyMealHistory(dates,history){
  const period=monthKey(dates[0]),weeks=mealHistoryWeeks(dates);
  if(mealHistoryMonth!==period){
    mealHistoryMonth=period;
    const initial=history[0]?.date??selected;
    mealHistoryWeek=Math.max(0,weeks.findIndex(w=>w.dates.includes(initial)));
  }
  mealHistoryWeek=Math.max(0,Math.min(weeks.length-1,mealHistoryWeek));
  const week=weeks[mealHistoryWeek].dates,rows=history.filter(row=>week.includes(row.date));
  return `<div class="meal-week-nav"><button class="icon-button" type="button" data-action="meal-history-week" data-value="-1" aria-label="Previous food history week" ${mealHistoryWeek===0?'disabled':''}>${icon('left',18)}</button><div><strong>${shortDate(week[0])} – ${shortDate(week[week.length-1])}</strong><small>Week ${mealHistoryWeek+1} of ${weeks.length}</small></div><button class="icon-button" type="button" data-action="meal-history-week" data-value="1" aria-label="Next food history week" ${mealHistoryWeek===weeks.length-1?'disabled':''}>${icon('right',18)}</button></div>${rows.length?`<div class="meal-history">${rows.map(mealHistoryRow).join('')}</div>`:'<p class="empty">No food entries for this week.</p>'}`;
}
function habitInsights(dates){
  const days=dates.filter(date=>date<=today()).map(date=>({date,active:activeHabits(data,date),logged:dailyProgress(data,date).logged,checks:entry(data,date).habits??{}}));
  // Exclude unlogged days from completion rates, as in the monthly habit history grid.
  const rows=data.habits.filter(habit=>days.some(day=>day.active.includes(habit))).map(habit=>{
    const eligible=days.filter(day=>day.logged&&day.active.includes(habit));
    const completed=eligible.filter(day=>day.checks[habit.id]===true).length;
    return {habit,completed,logged:eligible.length,percent:eligible.length?Math.round(completed/eligible.length*100):null};
  }).sort((a,b)=>(b.logged?b.completed/b.logged:-1)-(a.logged?a.completed/a.logged:-1)||b.completed-a.completed);
  return `<section class="card panel habit-insights">${section('Individual habit insights','Completion rates use logged habit days only. Future, unlogged and inactive days are excluded.')}${rows.length?`<div class="habit-insight-list">${rows.map(({habit,completed,logged,percent})=>`<div class="habit-insight-row" data-habit-insight="${esc(habit.id)}"><span class="habit-icon">${icon(habit.icon,18)}</span><div class="habit-insight-main"><strong>${esc(habit.name)}</strong><small>${logged?completed+' of '+logged+' logged days':'No check-ins yet'}</small><div class="progress-track" role="progressbar" aria-label="${esc(habit.name+' completion')}" ${percent===null?'':'aria-valuenow="'+percent+'"'}><span style="width:${percent??0}%"></span></div></div><strong class="habit-insight-rate">${percent===null?'—':percent+'%'}</strong></div>`).join('')}</div>`:'<p class="empty">No habits active during this period.</p>'}</section>`;
}
function mealInsightsBody(dates,yearly=false){
const v=mealReview(data,dates),total=v.eaten+v.skipped,pct=total?Math.round(v.eaten/total*100):0;
return `<div class="meal-kpis">${[['Meals eaten',v.eaten],['Meals skipped',v.skipped],['Days with food logged',v.daysWithFood],['All 3 meals eaten',v.fullDays]].map(([label,n])=>`<div><span>${label}</span><strong>${n}</strong></div>`).join('')}</div>
<div class="meal-ratio"><div><span>Meal completion</span><strong>${total?pct+'%':'—'}</strong></div><div class="meal-ratio-track"><i style="width:${pct}%"></i></div><small>${v.eaten} eaten · ${v.skipped} skipped · ${v.unknown} unknown meal slots</small></div>
<div class="table-scroll meal-stat-table" tabindex="0"><table><thead><tr><th>Meal</th><th>Eaten</th><th>Skipped</th><th>Unknown</th></tr></thead><tbody>${mainMeals.map(id=>`<tr><th scope="row">${mealLabels[id]}</th><td>${v.slots[id].eaten}</td><td>${v.slots[id].skipped}</td><td>${v.slots[id].unknown}</td></tr>`).join('')}<tr><th>Total</th><td><strong>${v.eaten}</strong></td><td><strong>${v.skipped}</strong></td><td>${v.unknown}</td></tr></tbody></table></div>
<dl class="metric-pairs meal-extra"><div><dt>Days with drinks or snacks</dt><dd>${v.snacks}</dd></div><div><dt>Fitness Studio food entries</dt><dd>${v.syncedItems}</dd></div><div><dt>Manually logged meal slots</dt><dd>${v.manualSlots}</dd></div></dl>
<p class="meal-review-note">Counts are meal slots, not food items. Empty meals on tracked dates are inferred as skipped unless overridden. Untracked and future dates are not counted as skipped.</p>

<h3 class="section-divider">Most frequently logged foods</h3>${v.topFoods.length?`<div class="food-frequency">${v.topFoods.slice(0,10).map(x=>`<div><span>${esc(x.name)}</span><strong>${x.days}d</strong><div class="food-frequency-bar"><i style="width:${Math.round(x.days/v.topFoods[0].days*100)}%"></i></div></div>`).join('')}</div><p class="meal-review-note">Based on distinct days in Fitness Studio.${yearly?'':' Manual entries are shown below.'}</p>`:'<p class="empty">No synced foods for this period.</p>'}
${yearly?'':`<h3 class="section-divider">What you ate</h3><div data-food-history>${insightsTab==='Monthly'?monthlyMealHistory(dates,v.history):v.history.length?`<div class="meal-history">${v.history.map(mealHistoryRow).join('')}</div>`:'<p class="empty">No food entries for this period yet.</p>'}</div>`}`;
}
function mealInsights(dates,yearly=false){return `<section class="card panel meal-review">${section('Meals & nutrition review','Review meal consistency, skipped meals and the foods you logged.')}<div data-meal-review>${mealInsightsBody(dates,yearly)}</div></section>`;}
function annual() {
  const year=yearKey(selected);
  const dateGroups=months.map((_,index)=>daysOfMonth(year+'-'+String(index+1).padStart(2,'0')));
  const totals=periodProgress(data,dateGroups.flat());
  const metrics=wellness;
  const yearDates=dateGroups.flat();
  return `<div class="stat-grid yearly-stats">${stat('Habit completion',totals.percent+'%','Across days with a habit check-in','target','green')}
    ${stat('Logged days',totals.days,'Across all months','calendar','peach')}
    ${stat('Habits completed',totals.done,'Total checkmarks this year','circle','lavender')}</div>
    <section class="card panel annual-card">${section('Habit completion by month','Choose a month to see its tracker.')}
    <div class="annual-bars">${dateGroups.map((dates,index)=>{
      const p=periodProgress(data,dates);
      return `<button type="button" class="year-bar" data-action="open-month" data-value="${dates[0]}" aria-label="${months[index]}, ${p.days?p.percent+'% complete':'no check-ins'}"><strong>${p.days?p.percent+'%':'—'}</strong><span class="year-stack ${p.days?'logged':''}" style="--value:${p.percent}%;"><i></i></span><span>${months[index].slice(0,3)}</span></button>`;
    }).join('')}</div><div class="annual-legend"><span><i class="legend logged"></i> Completed</span><span><i class="legend partial"></i> Incomplete</span><span><i class="legend"></i> No check-ins</span></div></section>
    ${habitInsights(yearDates)}
    <section class="card panel tracker-panel">${section('Average wellness metrics','Year averages use all recorded daily values for each metric; missing days are excluded.')}
    <div class="table-scroll" tabindex="0" aria-label="Scrollable annual wellness metrics"><table><thead><tr><th scope="col">Metric</th><th scope="col" class="year-average">Year average</th>${months.map(month=>`<th scope="col">${month.slice(0,3)}</th>`).join('')}</tr></thead><tbody>${metrics.map(([id,label,,,,unit])=>{const yearly=average(data,yearDates,id);return `<tr><th scope="row">${label}</th><td class="year-average">${yearly===null?'—':yearly+(unit?' '+unit:'')}</td>${dateGroups.map(dates=>{const value=average(data,dates,id); return `<td>${value===null?'—':value+(unit?' '+unit:'')}</td>`;}).join('')}</tr>`;}).join('')}</tbody></table></div></section>${mealInsights(yearDates,true)}`;
}

const aiEndpoint='https://life-tracker-insights.wendyampadu.workers.dev/insights';
const aiCacheKey='life-tracker-ai-cache-v7',aiPrefsKey='life-tracker-ai-prefs-v1';
const aiSections=[['achievements','Achievements','gift'],['time','Time utilization','calendar'],['journal','Journal reflections','book'],['habits','Habits and wellness trends','activity'],['goals','Goal progress','target'],['progress','Areas where you improved','activity'],['improvement','Areas needing improvement','spark'],['recommendations','Recommendations','check']];
let aiTimer=0,aiRequest=null,aiViewKey='',aiOpen=new Set(),aiFailures=new Map();
const aiRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}};
function aiPrefs(){const p=aiRead(aiPrefsKey,{});return {enabled:p.enabled!==false,notes:p.notes!==false};}
function aiSettings(){
 const p=aiPrefs();
 return `<h3 class="section-divider">AI insights</h3><p class="modal-note">Weekly, monthly and yearly reports use Gemini. When enabled, relevant logs are sent to Google when you open AI Insights. Google's API data terms apply. The API key stays on the private server.</p><label class="observation"><input type="checkbox" class="checkbox" data-ai-pref="enabled" ${p.enabled?'checked':''}> Enable AI insights</label><label class="observation"><input type="checkbox" class="checkbox" data-ai-pref="notes" ${p.notes?'checked':''}> Include time tracker and journal text</label>`;
}
dialog.addEventListener('change',event=>{
 const field=event.target.closest('[data-ai-pref]');if(!field)return;
 const p=aiPrefs();p[field.dataset.aiPref]=field.checked;
 try{localStorage.setItem(aiPrefsKey,JSON.stringify(p));localStorage.removeItem(aiCacheKey);}catch{}
 aiRequest?.controller.abort();aiRequest=null;aiFailures.clear();aiViewKey='';queueAI();
});
function aiPeriod(){
 if(page!=='insights'||!['Weekly','Monthly','Yearly'].includes(insightsTab))return null;
 const yearly=insightsTab==='Yearly',weekly=insightsTab==='Weekly';
 const dates=insightDates(),through=dates.filter(d=>d<=today());
 const period=yearly?yearKey(selected):weekly?dates[0]:monthKey(selected);
 return {yearly,weekly,period,start:dates[0],end:through.at(-1)??'',dates:through,label:yearly?period:weekly?shortDate(dates[0])+' – '+shortDate(dates.at(-1)):fullMonth()};
}
function aiCard(){
 const p=aiPeriod();if(!p)return '';
 return `<div class="ai-launch">${button('AI Insights','open-ai-insights','spark','button secondary','aria-haspopup="dialog"')}</div>`;
}
function aiDialogActive(){return dialog.open&&!!dialog.querySelector('[data-ai-report]');}
function openAIInsights(){
 const p=aiPeriod();if(!p)return;
 aiOpen.clear();aiViewKey='';
 openDialog('AI '+insightsTab+' Insights',`<div class="ai-modal"><p class="ai-modal-meta">Powered by Gemini · ${esc(p.label)}</p><div data-ai-report role="status" aria-live="polite"><p class="empty">Checking for your summary…</p></div></div>`);
 dialog.classList.add('ai-dialog');
 dialog.scrollTop=0;
 queueAI(0);
}
dialog.addEventListener('close',()=>{
 if(dialog.open||!dialog.classList.contains('ai-dialog'))return;
 dialog.classList.remove('ai-dialog');clearTimeout(aiTimer);
 aiRequest?.controller.abort();aiRequest=null;aiViewKey='';aiOpen.clear();
});
function aiPayload(p,prefs){
 // Keep full text; oversized reports are analyzed in batches.
 const text=v=>v;
 const fields=obj=>Object.fromEntries(Object.entries(obj??{}).filter(([,v])=>typeof v==='string'&&v.trim()||typeof v==='number'||typeof v==='boolean').map(([k,v])=>[k,text(v)]));
 const dates=p.dates,byDay=[];
 for(const date of dates){
  const log=data.days[date];if(!log)continue;
  const d={date};
  const progress=dailyProgress(data,date);if(progress.logged)d.habits=Object.fromEntries(activeHabits(data,date).map(h=>[h.name,log.habits?.[h.id]===true]));
  for(const k of ['wellness','nutrition','observations','cycle','custom']){const source=fields(log[k]);if(k==='custom'){for(const id of Object.keys(source)){const field=getLayout().fields.find(f=>f.id===id);if(field?.section==='journal'&&!prefs.notes)delete source[id];else if(field){source[field.name]=source[id];if(field.name!==id)delete source[id];}}}if(Object.keys(source).length)d[k]=source;}
  if(prefs.notes){const notes=fields(log.journal);if(Object.keys(notes).length)d.journal=notes;}
  const meals=fitnessMealEntries(log.fitnessMeals)??[];if(meals.length)d.fitnessMeals=meals.map(x=>({name:text(x.name,180),slot:x.slot,portion:text(x.portion,100),calories:x.calories,protein:x.protein,carbs:x.carbs,fat:x.fat}));
  if(Object.keys(d).length>1)byDay.push(d);
 }
 const groups=[...new Set(dates.map(monthKey))].map(month=>{const ds=dates.filter(d=>monthKey(d)===month),h=periodProgress(data,ds);return {month,habitProgress:h,habits:data.habits.map(habit=>{const eligible=ds.filter(d=>dailyProgress(data,d).logged&&activeHabits(data,d).includes(habit));return {name:habit.name,completed:eligible.filter(d=>entry(data,d).habits?.[habit.id]===true).length,logged:eligible.length};}).filter(h=>h.logged),wellness:Object.fromEntries(wellness.map(([id,label])=>[label,average(data,ds,id)]).filter(([,v])=>v!==null)),meals:(()=>{const m=mealReview(data,ds);return {eaten:m.eaten,skipped:m.skipped,unknown:m.unknown,daysWithFood:m.daysWithFood};})()};});
 const goals=[];
 for(const [key,items] of Object.entries(data.tasks)){
  if(!/^(day|week|month|quarter):/.test(key))continue;
  const origin=goalPeriod(key);if(!origin.start||origin.start>p.end)continue;
  for(const item of items){
   const linked=linkedWork(item,key),completed=item.done?item.completedOn||null:null;
   const worked=Object.keys(item.workDays??{}).filter(d=>item.workDays[d]===true&&d>=p.start&&d<=p.end);
   const overlap=origin.end>=p.start||((linked||key.startsWith('day:'))&&(!completed||completed>=p.start));
   if(!overlap&&!worked.length&&!(completed&&completed>=p.start&&completed<=p.end))continue;
   goals.push({period:key,name:text(taskDisplayName(item,key),300),parent:linked?text(linkedGoalName(item,key),300):undefined,completedOn:completed,completedByEnd:!!completed&&completed<=p.end,currentDone:!!item.done,workedOn:worked});
  }
 }
 const annualGoals=data.goals.filter(g=>g.year===p.period.slice(0,4)).map(g=>({name:text(g.name,300),description:text(g.description,500),currentDone:!!g.done,completedOn:g.completedOn??null,steps:g.steps.map(step=>({name:text(step.name,300),due:step.due,currentDone:!!step.done}))}));
 const current=p.period===(p.yearly?yearKey(today()):p.weekly?weekOf(today())[0]:monthKey(today()));
 const ongoing=prefs.notes&&current?text(ongoingNotesValue(),4000):'';
 return {period:p.period,through:p.end,coverage:{daysWithRecords:byDay.length,elapsedDays:dates.length,journalIncluded:prefs.notes,ongoingNotesAreUndated:true,truncatedFields:0},monthlyMetrics:groups,days:byDay,goals,annualGoals,...(ongoing?{currentOngoingNotes:ongoing}:{})};
}
const aiDigest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('');
// Render only a small, escaped text-formatting subset. Model output is never trusted HTML.
function aiInline(value){
 return String(value).split(/(\*\*[^*\n]+\*\*)/g).map(part=>part.startsWith('**')&&part.endsWith('**')?'<strong>'+esc(part.slice(2,-2))+'</strong>':esc(part)).join('');
}
function aiTextLine(value){
 const line=value.trim();
 const labeled=line.match(/^\*\*([^*\n]{1,100}):\*\*\s*(.*)$/)||line.match(/^\*\*([^*\n]{1,100})\*\*\s*:\s*(.*)$/);
 if(labeled)return '<strong>'+esc(labeled[1].replace(/:$/,''))+':</strong>'+(labeled[2]?' '+aiInline(labeled[2]):'');
 const plain=line.match(/^([^:\n]{1,65}):(?:\s+|$)(.*)$/);
 if(plain&&!/[.!?]/.test(plain[1])&&plain[1].split(/\s+/).length<=9)return '<strong>'+esc(plain[1])+':</strong>'+(plain[2]?' '+aiInline(plain[2]):'');
 return aiInline(line);
}
function aiFormat(value){
 const blocks=[];let items=[],paragraph=[];
 const flushList=()=>{if(items.length){blocks.push('<ul class="ai-bullets">'+items.map(x=>'<li>'+aiTextLine(x)+'</li>').join('')+'</ul>');items=[];}};
 const flushParagraph=()=>{if(paragraph.length){blocks.push('<p>'+paragraph.map(aiTextLine).join(' ')+'</p>');paragraph=[];}};
 for(const raw of String(value??'').split(/\r?\n/)){
  const line=raw.trim();
  if(!line){flushList();flushParagraph();continue;}
  const bullet=line.match(/^(?:[-*•]\s+|\d+[.)]\s+)(.+)$/);
  if(bullet){flushParagraph();items.push(bullet[1]);continue;}
  const heading=line.match(/^(?:#{1,6}\s+(.+)|\*\*([^*]+)\*\*\s*:?)$/);
  if(heading){flushList();flushParagraph();const title=(heading[1]||heading[2]).replace(/:$/,'');blocks.push('<p class="ai-subheading"><strong>'+esc(title)+':</strong></p>');continue;}
  flushList();
  if(/^(?:\*\*[^*]+(?::\*\*|\*\*:)|[^:\n]{1,65}:\s)/.test(line)){flushParagraph();blocks.push('<p>'+aiTextLine(line)+'</p>');}
  else paragraph.push(line);
 }
 flushList();flushParagraph();return blocks.join('');
}

function aiOverview(value){
 // The overview remains prose, even if an older or nonconforming response uses list markers.
 return String(value??'').split(/\r?\n\s*\r?\n/).map(block=>block.split(/\r?\n/).map(line=>line.trim().replace(/^(?:[-*•]\s+|\d+[.)]\s+|#{1,6}\s+)/,'').replace(/\*\*([^*\n]+)\*\*/g,'$1')).filter(Boolean).join(' ')).filter(Boolean).map(p=>'<p>'+esc(p)+'</p>').join('');
}
function aiPaint(report,message){
 const target=aiDialogActive()?dialog.querySelector('[data-ai-report]'):null;if(!target)return;
 if(!report){target.innerHTML=`<p class="empty">${esc(message)}</p>`;return;}
 target.innerHTML=`<h3 class="ai-summary-heading">Your ${insightsTab==='Yearly'?'year':insightsTab==='Weekly'?'week':'month'} in review</h3><div class="ai-prose">${aiOverview(report.summary)}</div><div class="ai-details">${aiSections.map(([id,label,glyph])=>`<details data-ai-section="${id}" ${aiOpen.has(id)?'open':''}><summary>${icon(glyph,17)}<span>${label==='Recommendations'?'Recommendations for next '+(insightsTab==='Yearly'?'year':insightsTab==='Weekly'?'week':'month'):label}</span>${icon('down',16)}</summary><div class="ai-prose">${aiFormat(report[id])}</div></details>`).join('')}</div><p class="ai-status">${esc(message)}</p>`;
}
dialog.addEventListener('toggle',event=>{const id=event.target.dataset?.aiSection;if(id){if(event.target.open)aiOpen.add(id);else aiOpen.delete(id);}},true);
function queueAI(delay=250){clearTimeout(aiTimer);if(!aiPeriod()||!aiDialogActive()){aiRequest?.controller.abort();aiRequest=null;return;}aiTimer=setTimeout(()=>void refreshAI(),delay);}
const aiByteLength=value=>new TextEncoder().encode(JSON.stringify(value)).length;
const aiBatchLimit=850000;
function aiEvidenceBatches(payload){
  const empty=()=>({period:payload.period,through:payload.through,mode:'evidence',coverage:{...payload.coverage,daysWithRecords:0},monthlyMetrics:[],days:[],goals:[],annualGoals:[]});
  const parts=[];let part=empty();
  const push=()=>{
    if(!part.days.length&&!part.goals.length&&!part.annualGoals.length&&!part.currentOngoingNotes)return;
    part.coverage.daysWithRecords=part.days.length;parts.push(part);part=empty();
  };
  for(const key of ['days','goals','annualGoals']){
    for(const item of payload[key]){
      part[key].push(item);
      if(aiByteLength(part)>aiBatchLimit){
        part[key].pop();push();part[key].push(item);
        if(aiByteLength(part)>aiBatchLimit)throw Error('One record is too large for the AI service. Please split that entry into shorter notes.');
      }
    }
  }
  if(payload.currentOngoingNotes){
    part.currentOngoingNotes=payload.currentOngoingNotes;
    if(aiByteLength(part)>aiBatchLimit){delete part.currentOngoingNotes;push();part.currentOngoingNotes=payload.currentOngoingNotes;}
    if(aiByteLength(part)>aiBatchLimit)throw Error('The ongoing notes are too large for one AI request. Please split that entry.');
  }
  push();return parts;
}
async function aiFetchReport(payload,token,request){
  const response=await fetch(aiEndpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',cache:'no-store',signal:AbortSignal.any([request.controller.signal,AbortSignal.timeout(90000)])});
  if(!response.ok){const result=await response.json().catch(()=>({}));const err=Error(typeof result.error==='string'?result.error:'AI service unavailable');err.aiStatus=response.status;throw err;}
  const result=await response.json(),report=result.report;
  if(!report||!['summary',...aiSections.map(x=>x[0])].every(k=>typeof report[k]==='string'&&report[k].length>0&&report[k].length<=18000)){
    const err=Error('The updated AI report format is not available yet. Reopen Insights after the service updates.');err.aiStatus=502;throw err;
  }
  return report;
}
async function aiAnalyze(payload,token,request,saved){
  if(aiByteLength(payload)<=aiBatchLimit)return aiFetchReport(payload,token,request);
  const batches=aiEvidenceBatches(payload),evidence=[];
  for(let i=0;i<batches.length;i++){
    if(request.controller.signal.aborted)throw Error('Report cancelled.');
    aiPaint(saved?.report,'Analyzing records in full · batch '+(i+1)+' of '+batches.length+'…');
    const batch=batches[i];batch.batch={number:i+1,total:batches.length};
    if(i&&i%6===0)await new Promise((resolve,reject)=>{
      const signal=request.controller.signal;
      const abort=()=>{clearTimeout(timer);reject(Error('Report cancelled.'));};
      const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},61000);
      signal.addEventListener('abort',abort,{once:true});
    });
    evidence.push({batch:batch.batch,report:await aiFetchReport(batch,token,request)});
  }
  aiPaint(saved?.report,'Combining evidence and comparing trends…');
  const synthesis={period:payload.period,through:payload.through,mode:'synthesis',coverage:payload.coverage,monthlyMetrics:payload.monthlyMetrics,days:[],goals:[],annualGoals:[],evidence};
  if(aiByteLength(synthesis)>aiBatchLimit)throw Error('The evidence summary is too large to combine in one report.');
  return aiFetchReport(synthesis,token,request);
}
async function refreshAI(){
 const p=aiPeriod(),target=aiDialogActive()?dialog.querySelector('[data-ai-report]'):null;if(!p||!target)return;
 const prefs=aiPrefs(),token=trackerSession();
 if(!prefs.enabled){aiPaint(null,'AI insights are off in Settings.');return;}
 if(!token){aiPaint(null,'Sign in to Life Tracker to enable private AI insights.');return;}
 if(!p.end){aiPaint(null,'This period has not started yet.');return;}
 const payload=aiPayload(p,prefs);
 if(!payload.days.length&&!payload.goals.length&&!payload.annualGoals.length&&!payload.currentOngoingNotes){aiPaint(null,'No records yet for this period. Your summary will appear automatically after you log activity.');return;}
 let digest,owner;const raw=JSON.stringify(payload);
 try{[digest,owner]=await Promise.all([aiDigest(raw),aiDigest(token)]);}catch{aiPaint(null,'AI insights require a secure browser connection.');return;}
 if(!aiDialogActive()||aiPeriod()?.period!==p.period||trackerSession()!==token||JSON.stringify(aiPrefs())!==JSON.stringify(prefs))return;
 const key=owner+':'+p.period;
 if(aiViewKey!==key){aiViewKey=key;aiOpen.clear();}
 const cache=aiRead(aiCacheKey,{}),saved=cache[key],now=Date.now();
 const coverage=payload.coverage.daysWithRecords+' of '+payload.coverage.elapsedDays+' elapsed days with included records · '+p.start+' to '+p.end;
 const message=saved?'Updated '+new Date(saved.at).toLocaleString('en-CA')+' · '+coverage:coverage;
 if(saved?.digest===digest){aiPaint(saved.report,message);return;}
 if(saved&&now-saved.at<900000){aiPaint(saved.report,message+' · New records will be included in the next automatic update.');queueAI(900000-(now-saved.at)+1000);return;}
 if(aiRequest?.key===key&&aiRequest.digest===digest){if(saved)aiPaint(saved.report,message+' · Updating…');else aiPaint(null,'Gemini is preparing your summary…');return;}
 if((aiFailures.get(key)||0)>now){aiPaint(saved?.report,saved?message+' · Update temporarily unavailable.':'AI insights are not available yet. Check the private Gemini connection.');return;}
 aiRequest?.controller.abort();const request={key,digest,controller:new AbortController()};aiRequest=request;
 aiPaint(saved?.report,saved?message+' · Updating…':'Gemini is preparing your summary… · '+coverage);
 try{
  const report=await aiAnalyze(payload,token,request,saved);
  if(aiRequest!==request||trackerSession()!==token||JSON.stringify(aiPrefs())!==JSON.stringify(prefs))return;
  const next=aiRead(aiCacheKey,{});next[key]={digest,report,at:Date.now()};
  const entries=Object.entries(next).sort((a,b)=>b[1].at-a[1].at).slice(0,24);try{localStorage.setItem(aiCacheKey,JSON.stringify(Object.fromEntries(entries)));}catch{}
  if(aiPeriod()?.period===p.period)aiPaint(report,'Updated '+new Date().toLocaleString('en-CA')+' · '+coverage+(aiByteLength(payload)>aiBatchLimit?' · Full records analyzed in batches.':''));
 }catch(error){
  if(aiRequest!==request)return;
  aiFailures.set(key,Date.now()+300000);
  const reason=error.aiStatus===401?'Workspace session expired. Reconnect in Settings.':error.aiStatus?error.message:error.message||'AI connection unavailable. Retrying automatically.';
  if(aiPeriod()?.period===p.period){aiPaint(saved?.report,saved?message+' · '+reason:reason);queueAI(300000);}
 }finally{if(aiRequest===request)aiRequest=null;}
}

function insights() {
  let dates=weekOf(selected);
  let period=shortDate(dates[0])+' – '+shortDate(dates[6]);
  let actions=`<div class="pager">${round('Previous week','shift-week','left','data-value="-7"')}${round('Next week','shift-week','right','data-value="7"')}</div>`;
  if (insightsTab==='Monthly') {
    dates=daysOfMonth(monthKey(selected));
    period=fullMonth();
    actions=monthControls();
  }
  if (insightsTab==='Yearly') {
    period=yearKey(selected);
    actions=yearControls();
  }
  const progress=periodProgress(data,dates);
  const sleep=average(data,dates,'sleep');
  const water=average(data,dates,'water');
  const metrics=wellness.filter(([id])=>average(data,dates,id)!==null);
  return `${pageIntro('Insights',period,actions)}<div class="insight-tab-row">${tabstrip(['Weekly','Monthly','Yearly'],insightsTab,'insights-tab','Insight periods')}${aiCard()}</div>
    ${insightsTab==='Monthly'?`<section class="card panel">${section('Calendar','Choose a date to open its daily log.')}${calendar()}</section>`:''}
    ${insightsTab==='Yearly'?annual():`
      <div class="stat-grid">
        ${stat('Habit completion',progress.percent+'%',progress.done+' habits completed','target','green')}
        ${stat('Check-ins',progress.days,'Days with a habit check-in','calendar','peach')}
        ${stat('Average sleep',sleep===null?'—':sleep+' h','From logged days','moon','lavender')}
        ${stat('Water goal',water===null?'—':water+'%','Average reached','drop','blue')}
      </div>
      <section class="card panel chart-card">${section('Habit progress','Completion by day. Tap a bar to open that log.')}${chart(dates)}
      <div class="chart-footer"><span><i class="legend logged"></i> Completion</span><span><i class="legend"></i> No check-in</span></div></section>
      ${habitInsights(dates)}
      <div class="dashboard-grid insights-detail">
        <section class="card panel">${section('Wellness averages','Averages use days with a value.')}
        ${metrics.length?`<dl class="metric-pairs">${metrics.map(([id,label,,,,unit])=>`<div><dt>${label}</dt><dd>${average(data,dates,id)}${unit?' '+unit:''}</dd></div>`).join('')}</dl>`:'<p class="empty">Log wellness entries to see your averages.</p>'}</section>
      </div>${mealInsights(dates)}`}`;
}

let renderedGridDate='';
function alignHabitHistory(){
  const grid=content.querySelector('.habit-history'),row=grid?.querySelector('.selected-day');
  if(!grid||!row)return;
  const header=grid.querySelector('thead')?.getBoundingClientRect().height??0;
  grid.scrollTop=Math.max(0,grid.scrollTop+row.getBoundingClientRect().top-grid.getBoundingClientRect().top-header-4);
}
function updateStickyOffsets(){
  const root=document.documentElement;
  const head=header.getBoundingClientRect().height;
  const jump=content.querySelector('.log-jump');
  root.style.setProperty('--tracker-header-height',head+'px');
  root.style.setProperty('--tracker-jump-height',(jump?.getBoundingClientRect().height??0)+'px');
}
const stickyObserver=new ResizeObserver(updateStickyOffsets);
stickyObserver.observe(header);
window.addEventListener('resize',updateStickyOffsets);
function render(){
  trackerRefreshPending=false;
  if(goalDrag)endGoalDrag(false);
  const oldJump=content.querySelector('.log-jump');if(oldJump)stickyObserver.unobserve(oldJump);
  applyColorTheme();
  renderShell();
  const old=content.querySelector('.habit-history'),left=old?.scrollLeft??0,top=old?.scrollTop??0;
  const same=!!old&&renderedGridDate===selected&&page==='checkin';
  content.innerHTML=({checkin,goals,insights})[page]();
  initBannerArtwork();queueAI();
  const jump=content.querySelector('.log-jump');if(jump)stickyObserver.observe(jump);
  updateStickyOffsets();
  const grid=content.querySelector('.habit-history');
  if(grid){grid.scrollLeft=left;if(same)grid.scrollTop=top;else alignHabitHistory();renderedGridDate=selected;}else renderedGridDate='';
}
const entrySelector='input[data-habit],input[data-group],textarea[data-group],input[data-rating],input[data-cycle-field],select[data-cycle-field],input[data-task],input[data-step],input[data-annual-done]';
const goalForms=new Set(['task-form','goal-form','step-form']);
function usableEntry(el){return !el.disabled&&!el.hidden&&el.type!=='hidden'&&el.getClientRects().length>0;}
function entryControls(control){
  if(!control)return [];
  const form=control.closest('form');
  if(form&&goalForms.has(form.id))return [...form.querySelectorAll('input,textarea,select,button[type=submit]')].filter(usableEntry);
  if(!content.contains(control)||!['checkin','goals'].includes(page))return [];
  const grid=control.closest('.habit-history');
  if(grid)return [...grid.querySelectorAll(entrySelector)].filter(usableEntry);
  return [...content.querySelectorAll(entrySelector+',button[data-action="save-check-in"],button[data-action="add-task"],button[data-action="add-step"],button[data-action="add-goal"]')].filter(el=>!el.closest('.habit-history')&&usableEntry(el));
}
function focusEntry(el){if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});}}
function advanceEntry(control){const list=entryControls(control),i=list.indexOf(control);if(i>=0&&i+1<list.length)focusEntry(list[i+1]);}
function markEntryTarget(control){const list=entryControls(control),i=list.indexOf(control);return i<0?null:{index:i+1,grid:!!control.closest('.habit-history')};}
function restoreNextEntry(target,control){
  if(!target)return;
  const root=target.grid?content.querySelector('.habit-history')?.querySelector(entrySelector):content.querySelector(entrySelector)||content.querySelector('[data-action="add-task"]');
  focusEntry(entryControls(root)[target.index]??control);
}
document.addEventListener('keydown',event=>{
  const slider=event.target;
  if(slider.type==='range'&&slider.dataset.rating&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key)){
    event.preventDefault();
    const scale=Number(slider.dataset.scale),score=ratingScore(slider.valueAsNumber,scale);
    const next=event.key==='Home'?1:event.key==='End'?scale:score+(['ArrowRight','ArrowUp','PageUp'].includes(event.key)?1:-1);
    setRating(slider.dataset.rating,Math.max(1,Math.min(scale,next)));return;
  }
  if(event.key!=='Enter'||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.repeat)return;
  const control=event.target;
  if(control.id==='theme-hex-code'){event.preventDefault();commitThemeColor(control.value);return;}
  if(!(control instanceof HTMLElement)||control.tagName==='BUTTON'||control.tagName==='SELECT'||(control.tagName==='TEXTAREA'&&event.shiftKey))return;
  const list=entryControls(control),i=list.indexOf(control);
  if(i<0)return;
  if(control.type==='checkbox'){event.preventDefault();control.click();return;}
  if(control.validity&&!control.validity.valid){event.preventDefault();control.reportValidity();return;}
  event.preventDefault();
  const next=list[i+1],form=control.closest('form');
  if(form&&goalForms.has(form.id)&&(!next||next.type==='submit')){form.requestSubmit();return;}
  if(next)focusEntry(next);
});


function openDialog(title,body,formId) {
  dialog.innerHTML = `<div class="dialog-title"><h2>${esc(title)}</h2>${round('Close','close-dialog','close')}</div>${formId?`<form class="modal-form" id="${formId}">${body}</form>`:body}`;
  if (!dialog.open) dialog.showModal();
  if(goalForms.has(formId))dialog.querySelector('input[name="name"]')?.focus({preventScroll:true});
}
function modalActions(extra='') {
  return `<div class="modal-actions">${extra}<div class="modal-right">${button('Cancel','close-dialog')}<button class="button primary" type="submit">Save</button></div></div>`;
}
function selectField(label,name,options,value) {
  return `<label class="field"><span>${label}</span><select name="${name}">${options.map(option=>`<option ${value===option?'selected':''}>${esc(option)}</option>`).join('')}</select></label>`;
}
function manageHabits() {
  openDialog('Manage habits',`<p class="modal-note">Rename your habits or archive them from ${esc(shortDate(selected))} onward.</p>
    <div class="task-list manage-list">${data.habits.map(habit=>`<div class="task-row"><div class="manage-name"><strong>${esc(habit.name)}</strong><small>${esc(habit.group || 'Personal')}${habit.until?' · Archived':''}</small></div>${round('Edit '+habit.name,'edit-habit','edit','data-value="'+esc(habit.id)+'"')}</div>`).join('')}</div>
    <div class="modal-actions">${button('Add habit','add-habit','plus','button primary')}</div>`);
}
function editHabit(id) {
  const habit=data.habits.find(item=>item.id===id);
  const change = habit ? button(habit.until?'Restore habit':'Archive habit','archive-habit','','button text-button','data-value="'+esc(id)+'"') : '';
  openDialog(habit?'Edit habit':'Add a habit',`<input type="hidden" name="id" value="${esc(id)}">${field('Habit name','name',habit?.name,{required:true,placeholder:'e.g., Take an evening walk'})}
    ${field('Category','group',habit?.group,{placeholder:'e.g., Wellness'})}${modalActions(change)}`,'habit-form');
}
function editTask(listKey,id) {
  const item=data.tasks[listKey]?.find(task=>task.id===id);
  openDialog(item?'Edit goal':'Add a goal',`<input type="hidden" name="list" value="${esc(listKey)}"><input type="hidden" name="id" value="${esc(id)}">${field('Goal','name',item?taskDisplayName(item,listKey):'',{required:true,placeholder:'Write a goal you can check off.'})}
    ${taskParentOptions(listKey,item)}
    <div data-overall-setting hidden style="display:none"><hr class="section-divider"><label class="observation"><input class="checkbox" type="checkbox" name="completeOverall"> <strong>Complete overall goal</strong></label><p class="modal-note" data-overall-hint>Only use this when the goal is actually achieved.</p></div>
    ${item?.done&&linkedWork(item,listKey)?'<label class="observation"><input class="checkbox" type="checkbox" name="reopenGoal"> Reopen this goal only</label>':''}
    ${modalActions(item?button('Delete','delete-task','','button danger text-button','data-list="'+esc(listKey)+'" data-value="'+esc(id)+'"'):'')}`,'task-form');
  const form=dialog.querySelector('#task-form');
  const select=form.querySelector('select[name="parentId"]'),toggle=form.querySelector('input[name="useParentName"]');
  if(select&&toggle){
    select.addEventListener('change',()=>{toggle.checked=Boolean(select.value);const finish=form.querySelector('[name="completeOverall"]');if(finish)finish.checked=false;updateTaskNameMode(form);});
    toggle.addEventListener('change',()=>updateTaskNameMode(form));
    updateTaskNameMode(form);
  }
}
function updateTaskNameMode(form){
  const select=form.querySelector('select[name="parentId"]'),toggle=form.querySelector('input[name="useParentName"]'),name=form.querySelector('input[name="name"]');
  if(!select||!toggle||!name)return;
  const linked=Boolean(select.value);
  const setting=form.querySelector('[data-parent-name-setting]');
  setting.hidden=!linked;setting.style.display=linked?'':'none';
  if(!linked)toggle.checked=false;
  name.readOnly=linked&&toggle.checked;
  if(name.readOnly)name.value=select.options[select.selectedIndex].textContent;
  const overall=form.querySelector('[data-overall-setting]');
  if(overall){
    const key=form.querySelector('[name="list"]').value;
    const chain=goalChain({parentId:select.value},key);
    const valid=linked&&chain.length>1;
    overall.hidden=!valid;overall.style.display=valid?'':'none';
    const finish=overall.querySelector('[name="completeOverall"]');finish.disabled=!valid;if(!valid)finish.checked=false;
    const top=chain[chain.length-1];
    const label=top.key.startsWith('year:')?'yearly':({day:'daily',week:'weekly',month:'monthly',quarter:'quarterly'})[top.key.split(':')[0]];
    overall.querySelector('[data-overall-hint]').textContent=valid?'Marks this goal and its linked goals up to the '+label+' goal as complete. Regular checkmarks only record work.':'';
  }
}
function editAnnualGoal(id) {
  const goal=data.goals.find(item=>item.id===id);
  openDialog(goal?'Edit yearly goal':'New yearly goal',`<input type="hidden" name="id" value="${esc(id)}">
    ${field('Goal name','name',goal?.name,{required:true,placeholder:'What do you want to accomplish?'})}
    <div class="fields">${selectField('Category','category',yearlyCategories,goal?.category)}${selectField('Goal type','type',['Short-term goal','Long-term goal'],goal?.type)}</div>
    ${field('Goal details','description',goal?.description,{textarea:true,placeholder:'Why does it matter?'})}
    ${field('Reward','reward',goal?.reward,{placeholder:'How will you celebrate?'})}
    ${modalActions(goal?button('Delete','delete-goal','','button danger text-button','data-value="'+esc(id)+'"'):'')}`,'goal-form');
}
function editStep(goalId,id) {
  const goal=data.goals.find(item=>item.id===goalId);
  const step=goal?.steps.find(item=>item.id===id);
  if (!goal) return;
  openDialog(step?'Edit step':'Add a step',`<input type="hidden" name="goal" value="${esc(goalId)}"><input type="hidden" name="id" value="${esc(id)}">
    ${field('Step','name',step?.name,{required:true,placeholder:'What’s the next action?'})}${field('Due date','due',step?.due,{type:'date'})}
    ${modalActions(step?button('Delete','delete-step','','button danger text-button','data-goal="'+esc(goalId)+'" data-value="'+esc(id)+'"'):'')}`,'step-form');
}
function settings() {
  openDialog('Settings & backup',`<p class="modal-note">${storageError?'Storage needs attention. Export a backup to keep this session’s entries.':'Your entries are stored in this browser. Use a backup to copy them to another device or restore them later.'}</p>
    ${trackerSyncControls()}${aiSettings()}${themePicker()}<div class="setting-actions">${button('Customize Daily log','customize-log','settings')}${button('Export backup','backup','download')}${button('Import historical data','import-history','download')}<label class="button secondary upload-button">${icon('plus',17)}<span>Restore backup</span><input id="restore-file" type="file" accept=".json,application/json"></label></div>`);
}
function historicalImport() {
  openDialog('Import historical data',`<p class="modal-note">Import a Life Tracker history JSON file or paste history JSON. Existing entries, banner, goals and meal connections are preserved. Only missing fields are filled.</p>
    <label class="field"><span>History JSON</span><textarea id="history-json" rows="4" placeholder="Paste history JSON here"></textarea></label>
    <div class="setting-actions">${button('Paste from clipboard','paste-history','download')}<label class="button secondary upload-button">Choose JSON file<input id="history-file" type="file" accept=".json,application/json"></label></div>
    <div class="modal-actions"><div class="modal-right">${button('Cancel','close-dialog')}${button('Import and merge','merge-history','','button primary')}</div></div>`);
}
function mergeHistory(raw) {
  try {
    const incoming=JSON.parse(raw);
    if(!validState(incoming))throw Error('Invalid Life Tracker history.');
    const next=structuredClone(data);
    const own=(o,k)=>Object.hasOwn(o,k);
    const stats={days:0,fields:0,goals:0,tasks:0};
    if(typeof incoming.ongoingNotes==='string'&&typeof next.ongoingNotes!=='string'){next.ongoingNotes=incoming.ongoingNotes;stats.fields++;}
    for(const habit of incoming.habits)if(!next.habits.some(h=>h.id===habit.id))next.habits.push(habit);
    for(const [date,source] of Object.entries(incoming.days)){
      const target=next.days[date]??={};
      let changed=false;
      for(const group of ['habits','wellness','nutrition','journal','observations','cycle','custom']){
        if(!source[group])continue;
        const dest=target[group]??={};
        for(const [k,v] of Object.entries(source[group])){
          if(!own(dest,k)&&!['__proto__','constructor','prototype'].includes(k)){
            dest[k]=v;changed=true;stats.fields++;
          }
        }
      }
      if(source.checkedIn&&!own(target,'checkedIn')){target.checkedIn=true;changed=true;}
      if(changed)stats.days++;
    }
    for(const [month,value] of Object.entries(incoming.intentions))if(!own(next.intentions,month))next.intentions[month]=value;
    const goalIds=new Map();
    for(const goal of incoming.goals){const existing=next.goals.find(x=>x.id===goal.id||(x.year===goal.year&&goalNameKey(x.name)===goalNameKey(goal.name)));if(existing){goalIds.set(goal.id,existing.id);if(typeof goal.done==='boolean'&&typeof existing.done!=='boolean')existing.done=goal.done;}else{next.goals.push(goal);goalIds.set(goal.id,goal.id);stats.goals++;}}
    const taskIds=new Map();
    for(const [list,items] of Object.entries(incoming.tasks).sort(([a],[b])=>Number(!a.startsWith('quarter:'))-Number(!b.startsWith('quarter:')))){
      const existing=next.tasks[list]??=[];
      for(const item of items){const match=existing.find(x=>x.id===item.id||goalNameKey(x.name)===goalNameKey(item.name));const parentId=goalIds.get(item.parentId)??taskIds.get(item.parentId)??item.parentId;if(match){taskIds.set(item.id,match.id);if(parentId&&!match.parentId)match.parentId=parentId;}else{existing.push({...item,...(parentId?{parentId}:{})});taskIds.set(item.id,item.id);stats.tasks++;}}
    }

    if(!validState(next))throw Error('Could not validate merged history.');
    const previous=data;data=next;
    if(!save()){data=previous;return;}
    render();
    openDialog('History imported',`<p class="modal-note">${stats.days} dates updated · ${stats.fields} fields added · ${stats.tasks} tasks and ${stats.goals} yearly goals added. Existing entries were preserved.</p><div class="modal-actions">${button('Done','close-dialog','','button primary')}</div>`);
  } catch(e){toast(e.message||'Could not import history.');}
}
function downloadBackup() {
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='life-tracker-backup-'+today()+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  toast('Backup exported.');
}
let pendingRestore;
async function prepareRestore(file) {
  if (!file) return;
  try {
    if (file.size>30_000_000) throw new Error('File is too large.');
    const parsed=JSON.parse(await file.text());
    if (!validState(parsed)) throw new Error('Unrecognized backup.');
    pendingRestore=parsed;
    openDialog('Restore backup',`<p class="modal-note">Replace the tracker entries and goals in this browser with the contents of this backup?</p><div class="modal-actions"><div class="modal-right">${button('Cancel','settings')}${button('Replace local data','confirm-restore','','button primary')}</div></div>`);
  } catch {toast('Choose a valid Life Tracker backup file.');}
}
let pendingDelete;
function confirmDelete(action,element) {
  pendingDelete=[action, {...element.dataset}];
  openDialog('Delete this item?',`<p class="modal-note">This item and any steps it contains will be removed from the tracker.</p><div class="modal-actions"><div class="modal-right">${button('Cancel','close-dialog')}${button('Delete','confirm-delete','','button primary danger-fill')}</div></div>`);
}
document.addEventListener('click', event=>{
  const element=event.target.closest('[data-action]');
  if (!element) return;
  if (element.tagName==='A') {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
  }
  const {action,value,list,goal,rating}=element.dataset;
  switch(action) {
    case 'go': go(value); break;
    case 'open-day': go('checkin',value); break;
    case 'open-journal': goalTab='Daily'; go('goals',value,'log-journal'); break;
    case 'cycle-date': go('checkin',value,'log-cycle'); break;
    case 'log-date': selected=value; render(); requestFitnessSync(); break;
    case 'jump': jumpTo(value); break;
    case 'cycle-settings': cycleSettings(); break;
    case 'past-cycle': pastCycle(); break;
    case 'emoji-rate': setRating(rating,Number(value)); advanceEntry(content.querySelector('#rating-'+CSS.escape(rating))); break;
    case 'clear-rating': setRating(rating,null); break;
    case 'open-month': insightsTab='Monthly'; go('insights',value); break;
    case 'today': selected=today(); render(); break;
    case 'shift-day': case 'shift-week': selected=shift(selected,Number(value)); render(); break;
    case 'shift-month': selected=changeMonthDate(Number(value)); render(); break;
    case 'shift-year': selected=changeMonthDate(Number(value)*12); render(); break;
    case 'insights-tab': insightsTab=value; render(); break;
    case 'meal-history-week': {
      if(page!=='insights'||insightsTab!=='Monthly')break;
      const direction=Number(value);if(![-1,1].includes(direction))break;
      mealHistoryWeek+=direction;
      const dates=insightDates(),target=content.querySelector('[data-food-history]');
      if(target){target.innerHTML=monthlyMealHistory(dates,mealReview(data,dates).history);const next=target.querySelector('[data-value="'+direction+'"]');if(next&&!next.disabled)next.focus({preventScroll:true});}
      break;
    }
    case 'goal-tab': if(['Daily','Weekly','Monthly','Quarterly','Yearly'].includes(value)){goalTab=value; render(); window.scrollTo(0,0);} break;
    case 'save-check-in':
      ensureDay().checkedIn=true;
      if (save()) toast('Check-in saved.');
      render(); break;
    case 'settings': settings(); break;
    case 'tracker-cloud-login': void trackerLogin(); break;
    case 'tracker-pair-widget': void trackerPairWidget(); break;
    case 'tracker-link-code': {const panel=dialog.querySelector('[data-tracker-link]');if(panel){panel.hidden=false;panel.querySelector('input')?.focus();}break;}
    case 'tracker-redeem-code': void trackerRedeem(); break;
    case 'tracker-copy-pair': {const input=dialog.querySelector('#tracker-widget-code'),status=dialog.querySelector('[data-pairing-status]');if(input?.value){input.select();const copied=()=>{if(status)status.textContent='Copied! Paste into the other Life Tracker device or Widget Bridge.';toast('Code copied.');};if(navigator.clipboard?.writeText)navigator.clipboard.writeText(input.value).then(copied).catch(()=>{if(status)status.textContent='Select and copy the code manually.';});else if(document.execCommand('copy'))copied();else if(status)status.textContent='Select and copy the code manually.';}break;}
    case 'tracker-cloud-logout': void trackerLogout(); break;
    case 'tracker-cloud-sync': void syncTrackerCloud(); break;
    case 'tracker-cloud-local': void syncTrackerCloud('local'); break;
    case 'tracker-cloud-remote': void syncTrackerCloud('remote'); break;
    case 'apply-theme': commitThemeColor(dialog.querySelector('#theme-hex-code')?.value); break;
    case 'customize-log': customizeLog(); break;
    case 'edit-banner': editBanner(); break;
    case 'edit-log-section': editLogSection(value); break;
    case 'new-log-section': editSectionName(value); break;
    case 'edit-log-field': editLogField(element.dataset.section,value); break;
    case 'toggle-log-section': toggleLayoutItem('hiddenSections',value); editLogSection(value); break;
    case 'toggle-log-field': toggleLayoutItem('hiddenFields',value); editLogSection(element.dataset.section); break;
    case 'import-fitness-meals': importFitnessMeals(); break;
    case 'fitness-help': showPairingHelp(); break;
    case 'retry-fitness': dialog.close(); importFitnessMeals(true); break;
    case 'backup': downloadBackup(); break;
    case 'import-history': historicalImport(); break;
    case 'paste-history': navigator.clipboard.readText().then(value=>{const box=dialog.querySelector('#history-json');if(box)box.value=value;}).catch(()=>toast('Long-press the text box and choose Paste.')); break;
    case 'merge-history': mergeHistory(dialog.querySelector('#history-json')?.value??''); break;
    case 'open-ai-insights': openAIInsights(); break;
    case 'close-dialog': dialog.close(); break;
    case 'manage-habits': manageHabits(); break;
    case 'add-habit': case 'edit-habit': editHabit(value); break;
    case 'archive-habit': {
      const habit=data.habits.find(item=>item.id===value);
      if (!habit) break;
      if (habit.until) delete habit.until;
      else habit.until=selected;
      save(); render(); manageHabits(); break;
    }
    case 'add-task': case 'edit-task': editTask(list,value); break;
    case 'add-goal': case 'edit-goal': editAnnualGoal(value); break;
    case 'add-step': case 'edit-step': editStep(goal,value); break;
    case 'delete-task': case 'delete-goal': case 'delete-step': confirmDelete(action,element); break;
    case 'confirm-delete': {
      const [kind, item]=pendingDelete;
      if (kind==='delete-task') data.tasks[item.list]=data.tasks[item.list].filter(task=>task.id!==item.value);
      if (kind==='delete-goal') data.goals=data.goals.filter(goal=>goal.id!==item.value);
      if (kind==='delete-step') {
        const parent=data.goals.find(goal=>goal.id===item.goal);
        if (parent) parent.steps=parent.steps.filter(step=>step.id!==item.value);
      }
      if (save()) toast('Deleted.');
      dialog.close(); render(); break;
    }
    case 'confirm-restore': {
      if (!pendingRestore) break;
      data=pendingRestore;
      pendingRestore=null;
      if (save()) toast('Backup restored.');
      dialog.close(); render(); break;
    }
  }
});
document.addEventListener('input', event=>{
  const control=event.target;
  if(control.id==='theme-color-picker'){const field=dialog.querySelector('#theme-hex-code');if(field){field.value=control.value;field.removeAttribute('aria-invalid');}applyColorTheme(control.value);return;}
  if(control.id==='theme-hex-code'){control.removeAttribute('aria-invalid');const hex=normalizeThemeHex(control.value);if(hex&&control.value.trim().replace(/^#/,'').length===6){const picker=dialog.querySelector('#theme-color-picker');if(picker)picker.value=hex;applyColorTheme(hex);}return;}
  const group=control.dataset.group;
  if (control.type==='range' && control.dataset.rating) {
    setRating(control.dataset.rating,ratingScore(control.valueAsNumber,Number(control.dataset.scale)));
    return;
  }
  if (!group || control.type==='checkbox') return;
  if(group==='ongoing-notes'){
    data.ongoingNotes=control.value;
    save();return;
  }
  if (group==='intention') {
    if (control.value.trim()) data.intentions[monthKey(selected)]=control.value;
    else delete data.intentions[monthKey(selected)];

  } else {
    const log = ensureDay();
    const values=log[group] ??= {};
    if (group==='nutrition' && control.name==='drinks') delete values.snacks;
    if (!control.value.trim() && control.validity.valid) delete values[control.name];
    else if (control.checkValidity()) {
      values[control.name]=control.type==='number'?control.valueAsNumber:control.value;
      if (group==='nutrition' && mainMeals.includes(control.name) && log.observations) {
        delete log.observations[control.name+'Skipped'];
        delete log.observations[control.name+'SkipOverride'];
      }
    } else return;
  }
  save();
  if (group==='nutrition') updateMealSkipView();
});
document.addEventListener('change', event=>{
  const control=event.target;
  if(control.id==='workspace-match-cloud-color'){setEmbedThemeMatch(control.checked);return;}
  if(control.id==='theme-color-picker'||control.id==='theme-hex-code'){commitThemeColor(control.value);return;}
  if (control.id==='selected-date' && control.value && control.validity.valid) {
    selected=control.value; render(); return;
  }
  if (control.id==='history-file') { const file=control.files[0]; if(file)file.text().then(mergeHistory).catch(()=>toast('Could not read history file.')); return; }
  if (control.id==='restore-file') {
    prepareRestore(control.files[0]); return;
  }
  if (control.hasAttribute('data-cycle-field')) {
    const next=markEntryTarget(control);updateCycleField(control);restoreNextEntry(next);return;
  }
  if(control.type==='range'&&control.dataset.rating){if(document.activeElement===control)advanceEntry(control);return;}
  const nextEntry=markEntryTarget(control);
  const {habit,date,group,task,list,step,goal}=control.dataset;
  if (habit) {
    const targetDate=date||selected;
    const log=data.days[targetDate] ??= {};
    const checks=log.habits ??= {};
    if (control.checked) checks[habit]=true;
    else delete checks[habit];
  } else if (group==='observations') {
    const log=ensureDay();
    const observations=log.observations ??= {};
    if (control.dataset.mealSkip) {
      if (!hasMeal(log,control.dataset.mealSkip)){observations[control.name]=control.checked;observations[control.dataset.mealSkip+'SkipOverride']=control.checked;}
      save(); updateMealSkipView(); advanceEntry(control); return;
    }
    if (control.checked) observations[control.name]=true;
    else delete observations[control.name];
    if (control.checked && control.name.endsWith('Skipped')) {
      const meal=control.name.replace('Skipped','');
      if (log.nutrition) delete log.nutrition[meal];
      const mealControl=content.querySelector('[name="'+meal+'"]');
      if (mealControl) mealControl.value='';
    }
    save(); if(control.type==='checkbox')advanceEntry(control); return;
  } else if (control.dataset.annualDone) {
    const item=data.goals.find(g=>g.id===control.dataset.annualDone);
    if(item)item.done=control.checked;
    save();render();restoreNextEntry(nextEntry);return;
  } else if (task) {
    const item=data.tasks[list]?.find(item=>item.id===task);
    if (item) {
      if(linkedWork(item,list)){
        if(!item.done){const work=item.workDays??={};if(control.checked)work[selected]=true;else delete work[selected];}
      }else{
      item.done=control.checked;
      if(list.startsWith('day:')){
        if(control.checked)item.completedOn=selected;
        else delete item.completedOn;
      }
      }
    }
  } else if (step) {
    const item=data.goals.find(item=>item.id===goal)?.steps.find(item=>item.id===step);
    if (item) item.done=control.checked;
  } else return;
  save();
  const locator=habit
    ? '[data-habit="'+CSS.escape(habit)+'"]'+(date?'[data-date="'+date+'"]':'')
    : task?'[data-task="'+CSS.escape(task)+'"]':'[data-step="'+CSS.escape(step)+'"]';
  render();
  restoreNextEntry(nextEntry,content.querySelector(locator));
});
document.addEventListener('submit', event=>{
  if (!dialog.contains(event.target)) return;
  event.preventDefault();
  const form=event.target;
  const fields=Object.fromEntries(new FormData(form));
  const {id,list,goal}=fields;
  const formId=form.getAttribute('id');
  if (formId==='banner-form') { void saveBanner(form,fields); return; }
  if (formId==='cycle-form') {
    const settings=data.cycleSettings ??= {};
    if (fields.length) settings.typicalLength=Number(fields.length);
    else delete settings.typicalLength;
    if (save()) toast('Cycle settings saved.');
    dialog.close();
    refreshCycle();
    return;
  }
  if (formId==='past-cycle-form') {
    const date=fields.startDate;
    if (!date || date>today()) return;
    const day=data.days[date] ??= {};
    const cycle=day.cycle ??= {};
    if (!cycleLog(data,date).period) cycle.flow='bleeding';
    cycle.start=true;
    if (save()) toast('Period start logged.');
    dialog.close();
    go('checkin',date,'log-cycle');
    return;
  }
  const name=(fields.name ?? '').trim();
  if (!name) {
    toast('Enter a name before saving.');
    return;
  }
  switch(formId) {
    case 'log-section-form': {
      const layout=writableLayout();
      const section=layout.sections.find(item=>item.id===id);
      const sectionId=section?.id ?? 'custom-'+uid();
      if (section) section.name=name.slice(0,80);
      else layout.sections.push({id:sectionId,name:name.slice(0,80)});
      save(); render(); editLogSection(sectionId); return;
    }
    case 'log-field-form': {
      const items=writableLayout().fields;
      const item=items.find(field=>field.id===id);
      const kind=['write','scale5','scale10'].includes(fields.kind)?fields.kind:'write';
      const values={name:name.slice(0,80),habit:fields.habit || ''};
      if (item) Object.assign(item,values);
      else items.push({id:'custom-'+uid(),section:fields.section,kind,...values});
      save(); render(); editLogSection(fields.section); return;
    }
    case 'habit-form': {
      const habit=data.habits.find(item=>item.id===id);
      const group=fields.group.trim();
      if (habit) Object.assign(habit,{name,group});
      else data.habits.push({id:uid(),name,group,icon:'circle',from:selected});
      save(); render(); manageHabits(); return;
    }
    case 'task-form': {
      const items=data.tasks[list] ??= [];
      const item=items.find(item=>item.id===id);
      const values={name};
      if(fields.parentId!==undefined){values.parentId=fields.parentId;values.useParentName=Boolean(fields.parentId&&fields.useParentName);}
      const target=item??{id:uid(),done:false};Object.assign(target,values);if(!item)items.push(target);
      if(fields.completeOverall&&goalParent(target,list))finishGoalChain(target,list);
      else if(fields.reopenGoal){target.done=false;delete target.completedOn;}
      break;
    }
    case 'goal-form': {
      const values={name,category:fields.category,type:fields.type,description:fields.description.trim(),reward:fields.reward.trim()};
      const item=data.goals.find(item=>item.id===id);
      if (item) Object.assign(item,values);
      else data.goals.push({id:uid(),year:yearKey(selected),steps:[],...values});
      break;
    }
    case 'step-form': {
      const parent=data.goals.find(item=>item.id===goal);
      if (!parent) return;
      const due=fields.due;
      const item=parent.steps.find(item=>item.id===id);
      if (item) Object.assign(item,{name,due});
      else parent.steps.push({id:uid(),name,due,done:false});
      break;
    }
    default: return;
  }
  if (save()) toast('Saved.');
  dialog.close();
  render();
  if(goalForms.has(formId)){const action=formId==='task-form'?'add-task':formId==='step-form'?'add-step':'add-goal';const selector='[data-action="'+action+'"]'+(formId==='task-form'?'[data-list="'+CSS.escape(list)+'"]':formId==='step-form'?'[data-goal="'+CSS.escape(goal)+'"]':'');focusEntry(content.querySelector(selector));}
});
let trackerRefreshPending=false;
function refreshTrackerFromSync(){
 const active=document.activeElement;
 if(dialog.open||(content.contains(active)&&active.matches('input:not([type="checkbox"]),textarea,select'))){
  trackerRefreshPending=true;
  if(page==='checkin')updateFitnessView();
  return;
 }
 render();
}
function flushTrackerRefresh(){if(trackerRefreshPending)refreshTrackerFromSync();}
document.addEventListener('focusout',()=>setTimeout(flushTrackerRefresh,0));
dialog.addEventListener('close',()=>setTimeout(flushTrackerRefresh,0));
window.addEventListener('storage', event=>{
  if (event.key!==storageKey || !event.newValue) return;
  try {
    const parsed=JSON.parse(event.newValue);
    if (validState(parsed)) {
      data=parsed;
      applyColorTheme();
      refreshTrackerFromSync();
    }
  } catch { storageError=true; }
});

const trackerApi='https://wendy-life-tracker-api.wendyampadu.workers.dev';
const cloudApi=trackerApi+'/life-tracker';
const trackerSessionKey='life-tracker:session-v1';
const trackerRoleKey='life-tracker:session-role-v1';
function trackerSessionRole(){try{return localStorage.getItem(trackerRoleKey)||'';}catch{return '';}}
const cloudBaselineKey='life-tracker-cloud-baseline-v1';
const independentBaselineKey='life-tracker-independent-baseline-v1';
function activeBaselineKey(){return trackerSession()?independentBaselineKey:cloudBaselineKey;}
let cloudTimer,cloudBusy=false,cloudConflict=null,cloudStatus='',cloudConnected=false,cloudQueued=false,cloudQueuedChoice='',cloudRetryDelay=2000;
function lastCloudSync(){const stamp=cloudBaseline()?.syncedAt;return Number.isFinite(stamp)?' · Last synced '+new Date(stamp).toLocaleString('en-CA',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';}
function trackerSession(){
  try{const value=JSON.parse(localStorage.getItem(trackerSessionKey)||'null');return typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value)?value:'';}catch{return '';}
}
function localTrackerSnapshot(){try{const x=JSON.parse(localStorage.getItem(storageKey)||'null');if(validState(x))return x;}catch{}return structuredClone(data);}
function cloudBaseline(key=activeBaselineKey()){try{const x=JSON.parse(localStorage.getItem(key)||'null');if(x&&Number.isInteger(x.revision)&&validState(x.state))return x;}catch{}return null;}
function setCloudStatus(message){cloudStatus=message;const el=dialog.querySelector('[data-cloud-status]');if(el)el.textContent=message+(cloudConnected?'':lastCloudSync());const actions=dialog.querySelector('[data-cloud-conflict]');if(actions)actions.hidden=!cloudConflict;}
function workspaceSession(){
 try{const value=JSON.parse(localStorage.getItem('workspace:session')||'null');return typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value)?value:'';}catch{return '';}
}
// One private tracker backend for PWA and Workspace; legacy session is only used for initial migration.
function syncSession(){return trackerSession();}
function trackerSyncControls(){
 const linked=Boolean(syncSession());
 const status=cloudStatus||(linked?'Private Life Tracker connection available.':'Not linked to Life Tracker yet. Your local entries are safe.');
 return '<h3 class="section-divider">Cross-device sync</h3><p class="modal-note" data-cloud-status role="status">'+esc(status+(linked&&!cloudConnected?lastCloudSync():''))+'</p><p class="modal-note">The app, Workspace Tracker and Android widget use the same private Life Tracker cloud as the source of truth. New non-conflicting edits sync automatically; if the same field was changed in two places, the cloud version wins. Generate a single-use code on your connected owner device, then link your other device once.</p><div class="setting-actions">'+button('Sync now','tracker-cloud-sync','','button secondary')+button('Generate Pairing code','tracker-pair-widget','','button secondary')+button('Link with pairing code','tracker-link-code','','button secondary')+'</div><div class="widget-pairing-panel" data-widget-pairing hidden><label for="tracker-widget-code">Life Tracker pairing code</label><div class="widget-pairing-row"><input id="tracker-widget-code" readonly aria-label="Life Tracker pairing code" autocomplete="off" spellcheck="false">'+button('Copy code','tracker-copy-pair','','button secondary')+'</div><small data-pairing-status role="status">Single-use code · expires in five minutes.</small></div><div class="widget-pairing-panel" data-tracker-link hidden><label for="tracker-link-code">Paste a code from your other Life Tracker device</label><div class="widget-pairing-row"><input id="tracker-link-code" type="password" autocomplete="off" spellcheck="false" maxlength="128" placeholder="Pairing code">'+button('Link device','tracker-redeem-code','','button primary')+'</div><small data-link-status role="status">New non-conflicting local logs will be merged; overlapping changes use the cloud version.</small></div>';
}
async function trackerAuth(path,payload,token=''){
 const response=await fetch(trackerApi+path,{method:'POST',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(40000)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok){const error=Error(result.error||'Life Tracker connection unavailable.');error.status=response.status;throw error;}return result;
}
let trackerAuthBusy=false;
function showTrackerSignIn(){
 openDialog('Connect Life Tracker','<p class="modal-note">Authorize this browser once with your private Life Tracker access code. This is not the single-use pairing code. To link another device, return to Settings and choose Link with pairing code. Your existing logs stay unchanged.</p><label for="tracker-access">Life Tracker access code</label><input id="tracker-access" type="password" maxlength="1024" autocomplete="current-password"><div class="setting-actions">'+button('Connect and generate pairing code','tracker-cloud-login','','button primary')+button('Back to settings','settings','','button secondary')+'</div>');
}
async function trackerLogin(){
 if(trackerAuthBusy)return;const input=dialog.querySelector('#tracker-access'),code=input?.value||'';if(!code)return toast('Enter your private Life Tracker access code.');
 trackerAuthBusy=true;input.value='';
 try{
  const result=await trackerAuth('/login',{code});
  if(typeof result.session!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(result.session))throw Error('Invalid session response.');
  localStorage.setItem(trackerRoleKey,'owner');
  localStorage.setItem(trackerSessionKey,JSON.stringify(result.session));
  cloudConnected=false;cloudConflict=null;cloudStatus='Connected to Life Tracker. Syncing your logs…';trackerAuthBusy=false;
  settings();await syncTrackerCloud();
  if(cloudConnected&&dialog.open)await trackerPairWidget();
 }catch(e){toast(e.message||'Sign-in failed. Existing entries are safe.');}finally{trackerAuthBusy=false;}
}
async function trackerRedeem(){
 if(trackerAuthBusy)return;
 const input=dialog.querySelector('#tracker-link-code'),status=dialog.querySelector('[data-link-status]');
 const code=input?.value.trim()||'';
 if(!/^[A-Za-z0-9_-]{43}$/.test(code)){if(status)status.textContent='Paste the complete pairing code.';return;}
 trackerAuthBusy=true;if(status)status.textContent='Linking securely…';
 try{
  const result=await trackerAuth('/devices/redeem',{code});
  if(typeof result.session!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(result.session))throw Error('Invalid session response.');
  localStorage.setItem(trackerRoleKey,'device');
  localStorage.setItem(trackerSessionKey,JSON.stringify(result.session));
  if(input)input.value='';
  cloudConflict=null;cloudConnected=false;cloudStatus='Device linked. Syncing your logs…';
  trackerAuthBusy=false;settings();await syncTrackerCloud();
 }catch(e){if(status)status.textContent=e.message||'Could not link this device.';else toast('Could not link this device.');}
 finally{trackerAuthBusy=false;}
}
async function trackerPairWidget(){
 if(trackerAuthBusy)return;
 const token=trackerSession();if(!token||trackerSessionRole()==='device'){showTrackerSignIn();return;}
 trackerAuthBusy=true;
 try{
  if(!cloudConnected){await syncTrackerCloud();if(!cloudConnected){if(cloudStatus.includes('session expired'))showTrackerSignIn();else toast('Sync your Life Tracker before generating a code.');return;}}
  const {code}=await trackerAuth('/devices/code',null,token);if(!/^[A-Za-z0-9_-]{43}$/.test(code))throw Error('Invalid pairing response.');
  if(!dialog.open)return;
  const panel=dialog.querySelector('[data-widget-pairing]');
  if(!panel)return;
  const input=panel.querySelector('#tracker-widget-code'),status=panel.querySelector('[data-pairing-status]');
  input.value=code;panel.hidden=false;status.textContent='Single-use code · expires in five minutes.';
  panel.querySelector('[data-action="tracker-copy-pair"]').disabled=false;
  setTimeout(()=>{if(!panel.isConnected||input.value!==code)return;input.value='';status.textContent='Code expired. Generate a new pairing code.';panel.querySelector('[data-action="tracker-copy-pair"]').disabled=true;},300000);
 }catch(e){if(e.status===401||e.status===403||e.status===404){if(e.status===401){localStorage.removeItem(trackerSessionKey);localStorage.removeItem(trackerRoleKey);}showTrackerSignIn();}else toast(e.message||'Could not generate pairing code.');}finally{trackerAuthBusy=false;}
}
async function trackerLogout(){
 const token=trackerSession();try{if(token)await trackerAuth('/logout',null,token);}catch{toast('Server sign-out failed; try again.');return;}
 localStorage.removeItem(trackerSessionKey);localStorage.removeItem(trackerRoleKey);cloudConnected=false;cloudConflict=null;cloudStatus='Signed out. Local data remains on this device.';clearTimeout(cloudTimer);aiRequest?.controller.abort();aiRequest=null;settings();
}

function scheduleTrackerSync(delay=350){
 if(!syncSession())return;
 clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>void syncTrackerCloud(),delay);
}
function retryTrackerSync(){
 scheduleTrackerSync(cloudRetryDelay);
 cloudRetryDelay=Math.min(cloudRetryDelay*2,60000);
}
async function cloudRequest(token,method,payload){
 const response=await fetch(token===trackerSession()?cloudApi:'https://wendy-workspace-api.wendyampadu.workers.dev/life-tracker',{method,headers:{Authorization:'Bearer '+token,...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});
 if(!response.ok){const err=Error('Cloud sync failed');err.status=response.status;throw err;}
 return response.json();
}
function saveCloudResult(merged,revision,localBefore){
 // Edits made during an in-flight request are kept and uploaded on the next run.
 const latest=localTrackerSnapshot(),next=mergeTrackerStates(localBefore,latest,merged,'local').state;
 const changed=!sameValue(latest,next),displayChanged=!sameValue(data,next);
 if(!validState(next))throw Error('Invalid merged state');
 if(changed||!localStorage.getItem(storageKey))localStorage.setItem(storageKey,JSON.stringify(next));
 localStorage.setItem(activeBaselineKey(),JSON.stringify({revision,state:merged,syncedAt:Date.now()}));
 data=next;
 if(workspaceEmbed)updateEmbedThemeControls();
 if(changed||displayChanged){
   applyColorTheme();
   refreshTrackerFromSync();
 }
 return !sameValue(next,merged);
}
async function syncTrackerCloud(choice=''){
 if(cloudBusy){cloudQueued=true;if(choice)cloudQueuedChoice=choice;return;}
 const token=syncSession();if(!token){setCloudStatus('Not connected. In Settings, choose Link with pairing code. Your local entries are safe.');return;}
 clearTimeout(cloudTimer);cloudBusy=true;
 try{
   const work=async()=>{
    setCloudStatus('Syncing securely with Life Tracker…');
    for(let attempt=0;attempt<3;attempt++){
     const remote=await cloudRequest(token,'GET');
     if(syncSession()!==token)return;
     if(!Number.isInteger(remote.revision)||remote.revision<0||(remote.state!==null&&!validState(remote.state)))throw Error('Invalid cloud response');
     const local=localTrackerSnapshot(),base=cloudBaseline();
     let merged=local,source=remote;
     // A new independent database can be initialized by the authenticated owner.
     // Preserve original snapshots before merging; the old service is never written here.
     if(token===trackerSession()&&remote.state===null){
        if(trackerSessionRole()==='device'){cloudConnected=false;setCloudStatus('Life Tracker has not synced its data yet. Sync the owner device first. Local entries are safe.');return;}
       let previous=null,conflicts=0,legacyUnavailable=false;
       if(workspaceSession()){
         try{
           const candidate=await cloudRequest(workspaceSession(),'GET');
           if(!Number.isInteger(candidate.revision)||candidate.revision<0||(candidate.state!==null&&!validState(candidate.state)))throw Error('Invalid previous cloud snapshot');
           if(candidate.state)previous=candidate;
         }catch{legacyUnavailable=true;}
       }
       if(previous){
         const legacyBase=cloudBaseline('life-tracker-cloud-baseline-v1');
         const result=mergeTrackerStates(legacyBase&&legacyBase.revision<=previous.revision?legacyBase.state:newState(),local,previous.state,'remote');
         merged=result.state;conflicts=result.conflicts.length;
       }
       if(!validState(merged)||syncSession()!==token)return;
       let initialized;
       try{initialized=await trackerAuth('/bootstrap',{state:merged,local,previous},token);}catch(e){if(e.status===409)continue;throw e;}
       if(syncSession()!==token)return;
       if(!Number.isInteger(initialized.revision)||initialized.revision<1)throw Error('Invalid initial revision');
       const pending=saveCloudResult(merged,initialized.revision,local);
       cloudConflict=null;cloudConnected=true;cloudRetryDelay=2000;
       setCloudStatus('Synced with Life Tracker · '+(conflicts?conflicts+' overlapping changes resolved using the previous cloud; both originals backed up. ':legacyUnavailable?'Previous cloud history remains in its original service. ':'')+new Date().toLocaleString('en-CA',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}));
       if(pending)scheduleTrackerSync();
       return;
     }
     if(source.state){
       const result=mergeTrackerStates(base&&base.revision<=source.revision?base.state:newState(),local,source.state,'remote');
       // The shared cloud is authoritative for overlapping changes; offline edits to other fields are retained.
       if(result.conflicts.length){try{localStorage.setItem('life-tracker-cloud-conflict-backup-v1',JSON.stringify({savedAt:Date.now(),state:local,conflicts:result.conflicts}));}catch{}}
       merged=result.state;
     }
     if(!validState(merged))throw Error('Invalid combined tracker');
     let revision=remote.revision;
     if(!remote.state||!sameValue(merged,remote.state)){
       try{const result=await cloudRequest(token,'PUT',{state:merged,revision});revision=result.revision;}
       catch(e){if(e.status===409)continue;throw e;}
     }
     if(syncSession()!==token)return;
     if(!Number.isInteger(revision)||revision<0)throw Error('Invalid cloud revision');
     const pending=saveCloudResult(merged,revision,local);
     cloudConflict=null;cloudConnected=true;cloudRetryDelay=2000;
     setCloudStatus('Synced with Life Tracker · '+new Date().toLocaleString('en-CA',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}));
     if(pending)scheduleTrackerSync();
     return;
    }
    cloudConnected=false;setCloudStatus('Another device is updating the tracker. Your local entries are safe; sync will retry.');retryTrackerSync();
   };
   if(navigator.locks?.request)await navigator.locks.request('life-tracker-cloud-sync-v1',{ifAvailable:true},lock=>{if(lock)return work();if(choice){cloudQueuedChoice=choice;cloudQueued=true;}scheduleTrackerSync(1000);});
   else await work();
 }catch(e){
    cloudConnected=false;
    const message=e.status===401?'Cloud session expired. Generate a fresh pairing code on your owner device and link again.':e.status===404?'Cloud sync service is not available yet.':e.status===413?'Cloud storage limit reached. Export a backup; no local data was deleted.':'Cloud sync temporarily unavailable. Local entries are saved.';
    setCloudStatus(message);
    if(![401,403,404,413].includes(e.status))retryTrackerSync();
 }finally{
   cloudBusy=false;
   if(cloudQueued){const queuedChoice=cloudQueuedChoice;cloudQueued=false;cloudQueuedChoice='';if(queuedChoice&&syncSession()===token){clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>void syncTrackerCloud(queuedChoice),1000);}else scheduleTrackerSync(1000);}
 }
}
window.addEventListener('storage',event=>{
 if(workspaceEmbed&&event.key===embedThemePrefKey){embedThemeMemory=event.newValue==='true';applyColorTheme();updateEmbedThemeControls();}
 if(workspaceEmbed&&event.key===storageKey&&event.newValue){
   try{
     const latest=JSON.parse(event.newValue);
     if(validState(latest)){
       // Follow only the shared color here; the regular cloud merge handles other fields.
       if(latest.colorTheme===undefined)delete data.colorTheme;else data.colorTheme=latest.colorTheme;
       applyColorTheme();updateEmbedThemeControls();
     }
   }catch{}
 }
 if(event.key===trackerSessionKey||event.key==='workspace:session'){cloudConflict=null;cloudConnected=false;cloudQueuedChoice='';aiRequest?.controller.abort();aiRequest=null;queueAI();void syncTrackerCloud();}
 if(event.key===aiPrefsKey||event.key===aiCacheKey)queueAI();
 if(event.key===activeBaselineKey()&&!cloudBusy&&event.newValue){const baseline=cloudBaseline();if(baseline?.syncedAt&&sameValue(localTrackerSnapshot(),baseline.state)){cloudConflict=null;cloudConnected=true;setCloudStatus('Synced with Life Tracker · '+new Date(baseline.syncedAt).toLocaleString('en-CA',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}));}}
});
window.addEventListener('focus',()=>{if(syncSession())scheduleTrackerSync(0);});
window.addEventListener('online',()=>{cloudRetryDelay=2000;scheduleTrackerSync(0);});
window.addEventListener('pageshow',()=>scheduleTrackerSync(0));
window.addEventListener('message',event=>{if(window.parent!==window&&event.source===window.parent&&event.origin===location.origin&&event.data?.type==='workspace:tracker-refresh'){scheduleTrackerSync(0);requestFitnessSync();}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&syncSession())scheduleTrackerSync(0);});
setInterval(()=>{if(!document.hidden&&syncSession()&&!cloudBusy&&!cloudConflict)void syncTrackerCloud();},15000);

render();
requestFitnessSync();
if(syncSession())void syncTrackerCloud();


if (location.hash==='#journal') requestAnimationFrame(()=>jumpTo('log-journal'));
