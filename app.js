import { supabase } from './supabase.js';

const elements = {
  subscriptionTable: document.getElementById('subscriptionTable'),
  activeCount: document.getElementById('activeCount'),
  expiredCount: document.getElementById('expiredCount'),
  totalCount: document.getElementById('totalCount'),
  typeSummary: document.getElementById('typeSummary'),
  statusFilter: document.getElementById('statusFilter'),
  typeFilter: document.getElementById('typeFilter'),
  invalidMessage: document.getElementById('invalidMessage'),
  validPanel: document.getElementById('validPanel'),
  resultPanel: document.getElementById('resultPanel'),
  statusText: document.getElementById('statusText'),
  subscriptionType: document.getElementById('subscriptionType'),
  expiresAt: document.getElementById('expiresAt'),
  daysLeft: document.getElementById('daysLeft'),
  progressBlock: document.getElementById('progressBlock'),
  progressBar: document.getElementById('progressBar'),
  progressPercent: document.getElementById('progressPercent'),
  foodResults: document.getElementById('foodResults'),
  compareList: document.getElementById('compareList'),
  compareTableBody: document.getElementById('compareTableBody'),
  mealSummary: document.getElementById('mealSummary'),
  mealCalories: document.getElementById('mealCalories'),
  mealProtein: document.getElementById('mealProtein'),
  mealFat: document.getElementById('mealFat'),
  mealCarbs: document.getElementById('mealCarbs'),
  mealFiber: document.getElementById('mealFiber'),
  mealIron: document.getElementById('mealIron'),
  symptomsResult: document.getElementById('symptomsResult'),
  rdaResult: document.getElementById('rdaResult'),
  dvResult: document.getElementById('dvResult'),
  dietPlanOutput: document.getElementById('dietPlanOutput'),
};

const pageExists = (id) => document.getElementById(id) !== null;

function formatDate(value) {
  if (!value) return '-';
  const dt = new Date(value);
  return dt.toLocaleDateString('ar-EG');
}

function calculateDaysBetween(from, to) {
  const diff = new Date(to).getTime() - new Date(from).getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function createSubscriptionCode() {
  const digits = Math.floor(10000 + Math.random() * 90000);
  return `MED-${digits}`;
}

async function loadSubscriptions() {
  const status = elements.statusFilter?.value || 'all';
  const type = elements.typeFilter?.value || 'all';

  let query = supabase.from('subscriptions').select('*').order('created_at', { ascending: false });
  if (status !== 'all') query = query.eq('status', status);
  if (type !== 'all') query = query.eq('subscription_type', type);

  const { data, error } = await query;
  if (error) {
    console.error('خطأ في تحميل الاشتراكات', error);
    return [];
  }

  const rows = data || [];
  if (elements.subscriptionTable) {
    elements.subscriptionTable.innerHTML = rows.map((row) => {
      const created = formatDate(row.created_at);
      const expires = formatDate(row.expires_at);
      const isActive = row.status === 'active';
      return `
        <tr>
          <td>${row.code}</td>
          <td>${row.customer_name || 'غير محدد'}</td>
          <td>${row.subscription_type}</td>
          <td>${row.duration_days}</td>
          <td>${isActive ? 'نشط' : 'منتهي'}</td>
          <td>${created}</td>
          <td>${expires}</td>
          <td class="action-row">
            <button class="button small secondary" data-action="copy" data-code="${row.code}">نسخ</button>
            <button class="button small secondary" data-action="toggle" data-code="${row.code}">${isActive ? 'تعطيل' : 'تنشيط'}</button>
            <button class="button small danger" data-action="delete" data-code="${row.code}">حذف</button>
          </td>
        </tr>`;
    }).join('');
  }

  updateDashboard(rows);
  return rows;
}

function updateDashboard(rows) {
  const active = rows.filter((item) => item.status === 'active').length;
  const expired = rows.filter((item) => item.status === 'expired').length;
  const total = rows.length;
  elements.activeCount && (elements.activeCount.textContent = active);
  elements.expiredCount && (elements.expiredCount.textContent = expired);
  elements.totalCount && (elements.totalCount.textContent = total);

  const summary = rows.reduce((acc, item) => {
    acc[item.subscription_type] = (acc[item.subscription_type] || 0) + 1;
    return acc;
  }, {});
  if (elements.typeSummary) {
    elements.typeSummary.innerHTML = Object.entries(summary).map(([type, count]) => `<div>${type}: ${count}</div>`).join('');
  }
}

async function changeSubscriptionStatus(code, expired) {
  await supabase.from('subscriptions').update({ status: expired ? 'expired' : 'active' }).eq('code', code);
  await loadSubscriptions();
}

async function deleteSubscription(code) {
  await supabase.from('subscriptions').delete().eq('code', code);
  await loadSubscriptions();
}

export async function initAdminPanel() {
  if (!pageExists('subscriptionForm')) return;

  const form = document.getElementById('subscriptionForm');
  const customerName = document.getElementById('customerName');
  const subscriptionType = document.getElementById('subscriptionType');
  const subscriptionDuration = document.getElementById('subscriptionDuration');
  const subscriptionStatus = document.getElementById('subscriptionStatus');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = createSubscriptionCode();
    const duration = Number(subscriptionDuration.value) || 30;
    const now = new Date();
    const expires = new Date(now.getTime() + duration * 24 * 60 * 60 * 1000);
    const record = {
      code,
      customer_name: customerName.value.trim() || 'عميل جديد',
      subscription_type: subscriptionType.value,
      duration_days: duration,
      created_at: now.toISOString(),
      expires_at: expires.toISOString(),
      status: subscriptionStatus.value,
    };

    const { error } = await supabase.from('subscriptions').insert([record]);
    if (error) {
      alert('حدث خطأ أثناء إنشاء الاشتراك');
      return;
    }
    alert(`تم إنشاء الكود ${code}`);
    form.reset();
    subscriptionDuration.value = '30';
    await loadSubscriptions();
  });

  document.getElementById('statusFilter').addEventListener('change', loadSubscriptions);
  document.getElementById('typeFilter').addEventListener('change', loadSubscriptions);

  document.getElementById('tablePanel').addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const action = button.dataset.action;
    const code = button.dataset.code;
    if (action === 'copy') navigator.clipboard.writeText(code);
    if (action === 'toggle') await changeSubscriptionStatus(code, button.textContent.includes('تعطيل'));
    if (action === 'delete') {
      if (confirm('هل تريد حذف هذا الاشتراك؟')) await deleteSubscription(code);
    }
  });

  await loadSubscriptions();
}

export async function initSubscriptionCheck() {
  if (!pageExists('verifyForm')) return;
  const form = document.getElementById('verifyForm');
  const codeInput = document.getElementById('codeInput');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = codeInput.value.trim().toUpperCase();
    if (!code) return;

    const { data, error } = await supabase.from('subscriptions').select('*').eq('code', code).single();
    if (error || !data) {
      elements.invalidMessage.textContent = 'الكود غير صالح أو غير موجود.';
      elements.invalidMessage.classList.remove('hidden');
      elements.validPanel.classList.add('hidden');
      elements.progressBlock.classList.add('hidden');
      elements.resultPanel.classList.remove('hidden');
      return;
    }

    const now = new Date();
    const expires = new Date(data.expires_at);
    const remainingDays = calculateDaysBetween(now, expires);
    const totalDays = Number(data.duration_days) || 1;
    const progress = Math.min(100, Math.round(((totalDays - remainingDays) / totalDays) * 100));
    const status = data.status === 'active' && now <= expires ? 'Active' : 'Expired';

    elements.invalidMessage.classList.add('hidden');
    elements.validPanel.classList.remove('hidden');
    elements.resultPanel.classList.remove('hidden');
    elements.statusText.textContent = status;
    elements.subscriptionType.textContent = data.subscription_type;
    elements.expiresAt.textContent = formatDate(data.expires_at);
    elements.daysLeft.textContent = `${remainingDays} يوم`;
    elements.progressBlock.classList.remove('hidden');
    elements.progressBar.style.width = `${progress}%`;
    elements.progressPercent.textContent = `${progress}%`; 
  });
}

async function queryFoods(filter) {
  const { data, error } = await supabase.from('foods').select('*').limit(100).order('food_name', { ascending: true }).ilike('food_name', `%${filter}%`);
  if (error) {
    console.error('خطأ في البحث الغذائي', error);
    return [];
  }
  return data || [];
}

function renderFoodCards(foods) {
  if (!elements.foodResults) return;
  if (!foods.length) {
    elements.foodResults.innerHTML = `<div class="food-card"><p>لم يتم العثور على نتائج.</p></div>`;
    return;
  }
  elements.foodResults.innerHTML = foods.map((food) => {
    return `
      <div class="food-card">
        <h3>${food.food_name}</h3>
        <dl>
          <dt>Calories</dt><dd>${food.calories || 0}</dd>
          <dt>Protein</dt><dd>${food.protein || 0} g</dd>
          <dt>Fat</dt><dd>${food.fat || 0} g</dd>
          <dt>Carbohydrates</dt><dd>${food.carbohydrates || 0} g</dd>
          <dt>Fiber</dt><dd>${food.fiber || 0} g</dd>
          <dt>Iron</dt><dd>${food.iron || 0} mg</dd>
          <dt>Calcium</dt><dd>${food.calcium || 0} mg</dd>
          <dt>Vitamin C</dt><dd>${food.vitamin_c || 0} mg</dd>
        </dl>
      </div>`;
  }).join('');
}

export async function initNutritionTools() {
  if (!pageExists('foodSearchButton')) return;
  const foodSearchInput = document.getElementById('foodSearchInput');
  const nutrientSearchSelect = document.getElementById('nutrientSearchSelect');
  const compareInput = document.getElementById('compareInput');
  const compareItems = [];

  document.getElementById('foodSearchButton').addEventListener('click', async () => {
    const term = foodSearchInput.value.trim();
    const results = await queryFoods(term);
    renderFoodCards(results);
  });

  document.getElementById('nutrientSearchButton').addEventListener('click', async () => {
    const nutrient = nutrientSearchSelect.value;
    const { data, error } = await supabase.from('foods').select('*').order(nutrient, { ascending: false }).limit(100);
    if (error) return console.error(error);
    renderFoodCards(data || []);
  });

  document.querySelectorAll('[data-filter]').forEach((button) => {
    button.addEventListener('click', async () => {
      const filter = button.dataset.filter;
      const conditions = {
        highProtein: { column: 'protein', op: 'gte', value: 15 },
        highIron: { column: 'iron', op: 'gte', value: 3 },
        highCalcium: { column: 'calcium', op: 'gte', value: 150 },
        highPotassium: { column: 'potassium', op: 'gte', value: 300 },
        lowSodium: { column: 'sodium', op: 'lte', value: 100 },
        lowSugar: { column: 'sugar', op: 'lte', value: 5 },
        highFiber: { column: 'fiber', op: 'gte', value: 5 },
      }[filter];
      if (!conditions) return;
      const { data, error } = await supabase.from('foods').select('*').order(conditions.column, { ascending: filter.startsWith('low') }).limit(100)[conditions.op](conditions.column, conditions.value);
      if (error) return console.error(error);
      renderFoodCards(data || []);
    });
  });

  async function addCompareFood(name) {
    if (!name) return;
    const { data, error } = await supabase.from('foods').select('*').ilike('food_name', `%${name}%`).limit(1);
    if (error || !data || !data.length) return alert('لم يتم العثور على هذا الغذاء');
    const food = data[0];
    if (compareItems.find((item) => item.id === food.id)) return alert('العنصر مضاف بالفعل');
    if (compareItems.length >= 5) return alert('يمكن مقارنة حتى 5 أطعمة فقط.');
    compareItems.push(food);
    renderCompareTable();
  }

  function renderCompareTable() {
    if (!elements.compareList || !elements.compareTableBody) return;
    elements.compareList.innerHTML = compareItems.map((item) => `
      <div class="tag-pill">${item.food_name} <button data-remove="${item.id}">×</button></div>`).join('');

    elements.compareTableBody.innerHTML = compareItems.map((item) => `
      <tr>
        <td>${item.food_name}</td>
        <td>${item.calories || 0}</td>
        <td>${item.protein || 0}</td>
        <td>${item.fat || 0}</td>
        <td>${item.carbohydrates || 0}</td>
        <td>${item.fiber || 0}</td>
        <td>${item.iron || 0}</td>
        <td>${item.calcium || 0}</td>
        <td>${item.potassium || 0}</td>
      </tr>`).join('');
  }

  document.getElementById('addCompareButton').addEventListener('click', async () => {
    await addCompareFood(compareInput.value.trim());
    compareInput.value = '';
  });

  elements.compareList?.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const id = Number(button.dataset.remove);
    const index = compareItems.findIndex((item) => item.id === id);
    if (index !== -1) {
      compareItems.splice(index, 1);
      renderCompareTable();
    }
  });

  document.getElementById('analyzeMealButton').addEventListener('click', async () => {
    const mealInput = document.getElementById('mealInput').value;
    const names = mealInput.split(',').map((item) => item.trim()).filter(Boolean);
    if (!names.length) return;
    let totals = {
      calories: 0, protein: 0, fat: 0, carbohydrates: 0,
      fiber: 0, iron: 0,
    };
    for (const name of names) {
      const { data } = await supabase.from('foods').select('*').ilike('food_name', `%${name}%`).limit(1);
      if (!data || !data.length) continue;
      const item = data[0];
      totals.calories += Number(item.calories || 0);
      totals.protein += Number(item.protein || 0);
      totals.fat += Number(item.fat || 0);
      totals.carbohydrates += Number(item.carbohydrates || 0);
      totals.fiber += Number(item.fiber || 0);
      totals.iron += Number(item.iron || 0);
    }
    elements.mealSummary.classList.remove('hidden');
    elements.mealCalories.textContent = totals.calories.toFixed(1);
    elements.mealProtein.textContent = totals.protein.toFixed(1);
    elements.mealFat.textContent = totals.fat.toFixed(1);
    elements.mealCarbs.textContent = totals.carbohydrates.toFixed(1);
    elements.mealFiber.textContent = totals.fiber.toFixed(1);
    elements.mealIron.textContent = totals.iron.toFixed(1);
  });
}

export function initClinicalTools() {
  if (!pageExists('symptomsButton')) return;
  const symptomsButton = document.getElementById('symptomsButton');
  const rdaButton = document.getElementById('rdaButton');
  const dvButton = document.getElementById('dvButton');
  const dietPlanButton = document.getElementById('dietPlanButton');

  symptomsButton.addEventListener('click', () => {
    const symptoms = document.getElementById('symptomsInput').value.toLowerCase();
    const map = [
      { keys: ['تعب', 'ضعف', 'دوار'], value: 'قد يشير إلى نقص في الحديد أو فيتامين ب12 أو فيتامين د.' },
      { keys: ['تساقط', 'جفاف الشعر', 'تقصف الأظافر'], value: 'قد يشير إلى نقص في الحديد، الزنك، أو فيتامين د.' },
      { keys: ['تنميل', 'وخز', 'ضعف العضلات'], value: 'قد يشير إلى نقص في فيتامين ب12 أو المغنيسيوم.' },
      { keys: ['تورم', 'ارتفاع ضغط', 'احتباس السوائل'], value: 'قد يتطلب تقليل الصوديوم وزيادة البوتاسيوم.' },
    ];
    const suggestions = map.filter((item) => item.keys.some((key) => symptoms.includes(key))).map((item) => item.value);
    elements.symptomsResult.classList.remove('hidden');
    elements.symptomsResult.textContent = suggestions.length ? suggestions[0] : 'لا توجد توصية محددة، يرجى مراجعة أخصائي تغذية مع ذكر الأعراض بالكامل.';
  });

  rdaButton.addEventListener('click', () => {
    const age = Number(document.getElementById('ageInput').value);
    const gender = document.getElementById('genderSelect').value;
    const weight = Number(document.getElementById('weightInput').value);
    const activity = document.getElementById('activitySelect').value;
    const base = gender === 'male' ? 24 : 22;
    const activityFactor = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 }[activity] || 1.2;
    const calories = Math.round((base * weight) * activityFactor);
    const protein = Math.round(weight * 1.2);
    const fiber = age < 50 ? 25 : 22;
    elements.rdaResult.classList.remove('hidden');
    elements.rdaResult.textContent = `الاحتياج التقريبي: ${calories} سعرة حرارية، ${protein} غ بروتين، ${fiber} غ ألياف.`;
  });

  dvButton.addEventListener('click', () => {
    const nutrientName = document.getElementById('nutrientNameInput').value.trim().toLowerCase();
    const amount = Number(document.getElementById('nutrientAmountInput').value);
    const table = {
      calories: 2000,
      protein: 50,
      fat: 70,
      carbohydrates: 275,
      fiber: 28,
      iron: 18,
      calcium: 1300,
      potassium: 4700,
      sodium: 2300,
      vitamin_c: 90,
      vitamin_a: 900,
    };
    const standard = table[nutrientName] || table[nutrientName.replace(' ', '_')];
    if (!standard) {
      elements.dvResult.classList.remove('hidden');
      elements.dvResult.textContent = 'لا يوجد معيار قياسي لهذا العنصر. استخدم اسمًا من البروتين، iron، calcium، sodium، vitamin_c، vitamin_a.';
      return;
    }
    const percent = ((amount / standard) * 100).toFixed(1);
    elements.dvResult.classList.remove('hidden');
    elements.dvResult.textContent = `${percent}% من القيمة اليومية المقترحة لعنصر ${nutrientName}.`;
  });

  dietPlanButton.addEventListener('click', () => {
    const dietType = document.getElementById('dietTypeSelect').value;
    const plans = {
      lowCarb: 'تركيز على البروتين والخضراوات غير النشوية، تقليل النشويات والسكر، زيادة الدهون الصحية من السمك والمكسرات.',
      highProtein: 'زيادة مصادر البروتين مثل الدجاج، اللحم، البقول، والبيض، مع تقليل السكريات والوجبات السريعة.',
      renal: 'تقليل البروتين المتوسط، مراقبة الصوديوم، اختيار خضار منخفضة البوتاسيوم، والتركيز على سوائل متوازنة.',
      diabetic: 'اعتماد الكربوهيدرات المعقدة، وجبات منتظمة، تجنب السكريات المضافة، وزيادة الخضار والألياف.',
    };
    elements.dietPlanOutput.classList.remove('hidden');
    elements.dietPlanOutput.textContent = plans[dietType] || 'اختر نوعًا من الحمية للحصول على خطة.';
  });
}
