export const months = Array.from({length: 12}, (_, i) => new Intl.DateTimeFormat('en', {month:'long'}).format(new Date(2025,i,1)));
export const monthlyCategories = ['Health','Family','Career','Finance','Home'];
export const yearlyCategories = ['Self-care','Career','Financial','Creativity','Spiritual','Relationships'];
export const starterHabits = [
  ['plan','Plan my day','Routine','calendar'], ['exercise','Exercise','Wellness','activity'],
  ['pray','Pray','Faith','heart'],['bible','Read the Bible','Faith','book'],
  ['meditate','Meditate','Wellness','sun'],['supplements','Take supplements','Wellness','plus'],
  ['shower','Shower','Routine','drop'],['read','Read a book','Routine','book'],
  ['screen','1 hour screen-free','Routine','moon']
].map(([id,name,group,icon]) => ({id,name,group,icon}));
export const wellness = [
  ['sleep','Sleep hours',0,24,'0.25','h'], ['water','Water goal reached',0,100,'1','%'],
  ['bowel','Bowel movement type',1,7,'1',''], ['screenMinutes','Screen-free time',0,1440,'1','min'],
  ['sleepQuality','Sleep quality',1,10], ['energy','Energy',1,10], ['mood','Mood',1,10],
  ['focus','Focus',1,10], ['weather','Weather',1,10], ['productivity','Evening productivity',1,10],
  ['stress','Stress',1,10], ['daydreaming','Daydreaming / scrolling',1,10]
];
export const nutrition = [['breakfast','Breakfast'],['lunch','Lunch'],['dinner','Dinner'],['drinks','Drinks or snacks']];
export const journalFields = [
  ['morning','Morning','6:00 AM – noon'],['afternoon','Afternoon','Noon – 4:00 PM'],
  ['evening','Evening','4:00 PM – 10:00 PM'],['thoughts','Notes, thoughts & journal'],
  ['encouragement','Encouragement'],['reflection','Ongoing notes']
];
export const today = () => {
  const date = new Intl.DateTimeFormat('en', {timeZone:'America/Toronto', year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts();
  const pieces = Object.fromEntries(date.map(({type,value}) => [type,value]));
  return `${pieces.year}-${pieces.month}-${pieces.day}`;
};
const pad = number => String(number).padStart(2,'0');
export const key = date => `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
export const dateAt = value => new Date(...value.split('-').map((part,index) => Number(part) - (index === 1 ? 1 : 0)), 12);
export const shift = (value,amount) => {
  const date = dateAt(value);
  date.setDate(date.getDate()+amount);
  return key(date);
};
export const monthKey = value => value.slice(0,7);
export const yearKey = value => value.slice(0,4);
export const pretty = (value,options) => dateAt(value).toLocaleDateString('en-CA',options);
export const daysOfMonth = period => {
  const start = dateAt(period+'-01');
  const count = new Date(start.getFullYear(),start.getMonth()+1,0).getDate();
  return Array.from({length:count},(_,i) => period+'-'+pad(i+1));
};
export const weekOf = value => {
  const start = shift(value,-((dateAt(value).getDay()+6)%7));
  return Array.from({length:7},(_,i) => shift(start,i));
};
export const newState = () => ({version:1,habits:starterHabits.map(habit => ({...habit})),days:{},tasks:{},goals:[],intentions:{},cycleSettings:{}});
export const entry = (data,value) => data.days[value] ?? {};
export function activeHabits(data,value) {
  return data.habits.filter(habit => (!habit.from || value >= habit.from) && (!habit.until || value < habit.until));
}
export function dailyProgress(data,value) {
  const habits = activeHabits(data,value);
  const log = entry(data,value);
  const done = habits.filter(habit => log.habits?.[habit.id] === true).length;
  const logged = Boolean(log.checkedIn || done);
  return {done, total:habits.length, logged, percent:habits.length ? Math.round(done/habits.length*100) : 0};
}
export function periodProgress(data,dates) {
  const rows = dates.map(date => dailyProgress(data,date)).filter(row => row.logged);
  const {done,total} = rows.reduce((counts,row) => ({done:counts.done+row.done,total:counts.total+row.total}),{done:0,total:0});
  return {done,total,days:rows.length,percent:total ? Math.round(done/total*100) : 0};
}
export function average(data,dates,field) {
  const values = dates.map(value => entry(data,value).wellness?.[field]).filter(value => typeof value === 'number');
  return values.length ? Math.round(values.reduce((sum,value) => sum+value,0)/values.length*10)/10 : null;
}
export function streak(data,value) {
  let count = 0;
  while (dailyProgress(data,value).done > 0) {
    count++;
    value = shift(value,-1);
  }
  return count;
}
export function hasJournal(day) {
  return Boolean(Object.values(day.journal ?? {}).some(Boolean));
}
const customId = value => typeof value === 'string' && /^custom-[a-f0-9-]{36}$/.test(value);
function validLayout(layout,record) {
  const titled = item => record(item) && customId(item.id) && typeof item.name === 'string' && item.name.length <= 80;
  const list = value => Array.isArray(value) && value.every(item => typeof item === 'string');
  return record(layout) && list(layout.hiddenSections) && list(layout.hiddenFields)
    && Array.isArray(layout.sections) && layout.sections.every(titled)
    && Array.isArray(layout.fields) && layout.fields.every(item => titled(item)
      && typeof item.section === 'string' && (item.kind === 'write' || item.kind === 'scale5' || item.kind === 'scale10')
      && (item.habit === undefined || typeof item.habit === 'string'));
}
export function fitnessMealEntries(value) {
  if (!Array.isArray(value)) return null;
  return value.slice(0,250).flatMap(item => {
    if (typeof item?.name !== 'string' || !item.name.trim()) return [];
    return [{name:item.name.trim().slice(0,300),type:typeof item.type==='string'?item.type.slice(0,80):'Other',
      portion:typeof item.portion==='string'?item.portion.slice(0,160):''}];
  });
}
const validDateKey = value => typeof value === 'string' && /^20\d\d-\d\d-\d\d$/.test(value) && key(dateAt(value)) === value;
export function syncFitnessMeals(data, snapshot) {
  if (!Array.isArray(snapshot) || snapshot.some(item => !validDateKey(item?.date) || typeof item.name!=='string')) return null;
  const incoming=new Map();
  for (const item of snapshot) {
    const items = incoming.get(item.date) ?? [];
    if (items.length<250) items.push(item);
    incoming.set(item.date,items);
  }
  const imported=Object.keys(data.days).filter(date=>data.days[date].fitnessMeals !== undefined);
  let changed=false;
  for (const date of new Set([...imported,...incoming.keys()])) {
    const meals=fitnessMealEntries(incoming.get(date) ?? []);
    const day=data.days[date];
    if (JSON.stringify(meals) === JSON.stringify(day?.fitnessMeals ?? [])) continue;
    if (meals.length) (data.days[date] ??= {}).fitnessMeals=meals;
    else if (day) delete day.fitnessMeals;
    changed=true;
  }
  return changed;
}
export function mealText(day,id) {
  const values=day.nutrition ?? {};
  if (id !== 'drinks') return values[id];
  return [values.drinks,values.snacks].filter((value,index,list)=>typeof value==='string' && value.trim() && list.indexOf(value)===index).join(', ');
}
export function mealSlot(type) {
  const key=type.trim().toLowerCase();
  if (['breakfast','lunch','dinner'].includes(key)) return key;
  return /snack|drink|beverage/.test(key)?'drinks':'other';
}
export function validState(data) {
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const item = value => record(value) && typeof value.id === 'string' && typeof value.name === 'string';
  return record(data) && data.version === 1 && Array.isArray(data.habits) && data.habits.every(item)
    && record(data.days) && Object.entries(data.days).every(([value,log]) => validDateKey(value) && record(log)
      && ['habits','wellness','nutrition','journal','observations','cycle','custom'].every(field => log[field] === undefined || record(log[field]))
      && (log.fitnessMeals === undefined || fitnessMealEntries(log.fitnessMeals) !== null))
    && record(data.tasks) && Object.values(data.tasks).every(list => Array.isArray(list) && list.every(item))
    && Array.isArray(data.goals) && data.goals.every(goal => item(goal) && Array.isArray(goal.steps) && goal.steps.every(item))
    && record(data.intentions) && Object.values(data.intentions).every(value => typeof value === 'string')
    && (data.ongoingNotes === undefined || typeof data.ongoingNotes === 'string')
    && (data.logLayout === undefined || validLayout(data.logLayout,record))
    && (data.cycleSettings === undefined || (record(data.cycleSettings)
      && (data.cycleSettings.typicalLength === undefined || validCycleLength(data.cycleSettings.typicalLength))));
}

export const cycleFlows = {
  bleeding:'Period (flow unspecified)', light:'Light', medium:'Medium', heavy:'Heavy',
  spotting:'Spotting', none:'No bleeding'
};
export const validCycleLength = value => Number.isInteger(value) && value >= 15 && value <= 120;
const daysApart = (first, last) => Math.round((dateAt(last) - dateAt(first))/86_400_000);
export function cycleLog(data, date) {
  const log = entry(data,date);
  const cycle = log.cycle ?? {};
  const flow = cycle.flow ?? (log.observations?.period ? 'bleeding' : '');
  return {...cycle, flow, period: ['bleeding','light','medium','heavy'].includes(flow)};
}
export function cycleHistory(data, through) {
  const starts = [];
  let lastBleeding;
  for (const date of Object.keys(data.days).sort()) {
    if (date > through) break;
    const record = cycleLog(data,date);
    if (!record.period) continue;
    if (record.start === true || (record.start !== false && (!lastBleeding || daysApart(lastBleeding,date) > 7))) starts.push(date);
    lastBleeding = date;
  }
  return starts;
}
export function cycleEstimate(data, date) {
  const starts = cycleHistory(data,date);
  const lastStart = starts.at(-1);
  const recorded = cycleLog(data,date);
  const day = lastStart ? daysApart(lastStart,date)+1 : null;
  const recentStarts = starts.slice(-7);
  const intervals = recentStarts.slice(1).map((start,index) => daysApart(recentStarts[index],start))
    .filter(validCycleLength).sort((a,b) => a-b);
  const middle = Math.floor(intervals.length/2);
  const trackedLength = intervals.length % 2 ? intervals[middle] : Math.round((intervals[middle-1]+intervals[middle])/2);
  const typicalLength = data.cycleSettings?.typicalLength;
  const length = intervals.length ? trackedLength : validCycleLength(typicalLength) ? typicalLength : null;
  const next = lastStart && length ? shift(lastStart,length) : null;
  const ovulation = next ? shift(next,-14) : null;
  const elapsed = next ? daysApart(next,date) : null;
  let phase = recorded.period ? 'Period' : '';
  if (!phase && ovulation && elapsed < 0) {
    const offset = daysApart(ovulation,date);
    phase = Math.abs(offset) <= 1 ? 'Ovulation' : offset < 0 ? 'Follicular' : 'Luteal';
  }
  return {phase, phaseLogged:recorded.period, day, lastStart, next, ovulation, elapsed, length, starts, intervalCount:intervals.length};
}

export const mainMealSlots=['breakfast','lunch','dinner'];
export function hasLoggedMeal(day,id){
  return Boolean(String(mealText(day,id)??'').trim()||fitnessMealEntries(day.fitnessMeals)?.some(x=>mealSlot(x.type)===id));
}
export function mealStatus(day,id,date,through=today()){
  if(hasLoggedMeal(day,id))return 'eaten';
  if(date>through)return 'unknown';
  const obs=day.observations??{},explicit=obs[id+'SkipOverride'];
  if(typeof explicit==='boolean')return explicit?'skipped':'unknown';
  if(obs[id+'Skipped']===true)return 'skipped';
  const synced=day.mealSyncChecked===true||Array.isArray(day.fitnessMeals);
  if(obs[id+'Skipped']===false&&!synced)return 'unknown';
  const tracked=Object.entries(day).some(([group,value])=>group==='observations'?Object.entries(value??{}).some(([name,flag])=>!/(Skipped|SkipOverride)$/.test(name)&&Boolean(flag)):value&&(typeof value==='object'?Object.keys(value).length>0:true));
  return date===through||tracked||synced?'skipped':'unknown';
}
export function markMealSync(data,through=today()){
  let changed=false;
  for(const date of new Set([through,...Object.keys(data.days).filter(d=>Array.isArray(data.days[d].fitnessMeals))])){
    if(date>through)continue;
    const day=data.days[date]??={};
    if(day.mealSyncChecked!==true){day.mealSyncChecked=true;changed=true;}
  }
  return changed;
}
export function mealReview(data,dates,through=today()){
  const slots=Object.fromEntries(mainMealSlots.map(id=>[id,{eaten:0,skipped:0,unknown:0}]));
  let snacks=0,daysWithFood=0,fullDays=0,syncedItems=0,manualSlots=0;
  const frequency=new Map(),history=[];
  for(const date of dates){
    if(date>through)continue;
    const day=entry(data,date),imported=fitnessMealEntries(day.fitnessMeals)??[];
    const row={date,slots:{},foods:[]};
    for(const id of mainMealSlots){const status=mealStatus(day,id,date,through);slots[id][status]++;row.slots[id]=status;}
    if(hasLoggedMeal(day,'drinks'))snacks++;
    if(Object.values(row.slots).every(x=>x==='eaten'))fullDays++;
    const seen=new Set();
    for(const id of [...mainMealSlots,'drinks','other']){
      const manual=id==='other'?'':String(mealText(day,id)??'').trim(),food=imported.filter(x=>mealSlot(x.type)===id);
      if(manual)manualSlots++;
      if(manual||food.length)row.foods.push({id,manual,food});
      for(const f of food){const k=f.name.trim().toLowerCase().replace(/\s+/g,' ');if(seen.has(k))continue;seen.add(k);const old=frequency.get(k)??{name:f.name,days:0};old.days++;frequency.set(k,old);}
    }
    syncedItems+=imported.length;
    if(row.foods.length){daysWithFood++;history.push(row);}
  }
  const sum=type=>mainMealSlots.reduce((n,id)=>n+slots[id][type],0);
  return {slots,eaten:sum('eaten'),skipped:sum('skipped'),unknown:sum('unknown'),snacks,daysWithFood,fullDays,syncedItems,manualSlots,history:history.reverse(),topFoods:[...frequency.values()].sort((a,b)=>b.days-a.days||a.name.localeCompare(b.name))};
}
