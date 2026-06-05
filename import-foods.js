const SUPABASE_URL = process.env.SUPABASE_URL || 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'YOUR_SERVICE_ROLE_KEY';
const USDA_API_KEY = process.env.USDA_API_KEY || 'YOUR_USDA_API_KEY';

if (!USDA_API_KEY || USDA_API_KEY === 'YOUR_USDA_API_KEY') {
  console.error('يجب تعيين متغير البيئة USDA_API_KEY');
  process.exit(1);
}

const SEARCH_TERMS = [
  'apple', 'banana', 'spinach', 'chicken breast', 'salmon', 'almond', 'oatmeal', 'lentil', 'broccoli', 'yogurt', 'egg', 'avocado'
];

const nutrientMap = {
  'Energy': 'calories',
  'Protein': 'protein',
  'Total lipid (fat)': 'fat',
  'Carbohydrate, by difference': 'carbohydrates',
  'Fiber, total dietary': 'fiber',
  'Sugars, total including NLEA': 'sugar',
  'Iron, Fe': 'iron',
  'Calcium, Ca': 'calcium',
  'Magnesium, Mg': 'magnesium',
  'Potassium, K': 'potassium',
  'Sodium, Na': 'sodium',
  'Zinc, Zn': 'zinc',
  'Phosphorus, P': 'phosphorus',
  'Copper, Cu': 'copper',
  'Selenium, Se': 'selenium',
  'Manganese, Mn': 'manganese',
  'Vitamin A, RAE': 'vitamin_a',
  'Vitamin C, total ascorbic acid': 'vitamin_c',
  'Vitamin D (D2 + D3), International Units': 'vitamin_d',
  'Vitamin E (alpha-tocopherol)': 'vitamin_e',
  'Vitamin K (phylloquinone)': 'vitamin_k',
  'Thiamin': 'vitamin_b1',
  'Riboflavin': 'vitamin_b2',
  'Niacin': 'vitamin_b3',
  'Pantothenic acid': 'vitamin_b5',
  'Vitamin B-6': 'vitamin_b6',
  'Folate, total': 'vitamin_b9',
  'Vitamin B-12': 'vitamin_b12',
};

function mapNutrients(nutrients) {
  const result = {
    calories: 0, protein: 0, fat: 0, carbohydrates: 0, fiber: 0, sugar: 0,
    iron: 0, calcium: 0, magnesium: 0, potassium: 0, sodium: 0, zinc: 0,
    phosphorus: 0, copper: 0, selenium: 0, manganese: 0,
    vitamin_a: 0, vitamin_c: 0, vitamin_d: 0, vitamin_e: 0, vitamin_k: 0,
    vitamin_b1: 0, vitamin_b2: 0, vitamin_b3: 0, vitamin_b5: 0, vitamin_b6: 0,
    vitamin_b7: 0, vitamin_b9: 0, vitamin_b12: 0,
  };
  for (const nut of nutrients) {
    const key = nutrientMap[nut.nutrientName];
    if (key) {
      result[key] = Number((nut.value || 0).toFixed(2));
    }
  }
  return result;
}

async function searchFood(term) {
  const response = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${USDA_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: term, pageSize: 5 }),
  });
  return response.json();
}

async function importFoodItem(item) {
  const nutrients = mapNutrients(item.foodNutrients || []);
  const record = {
    id: item.fdcId,
    food_name: item.description,
    ...nutrients,
  };
  const response = await fetch(`${SUPABASE_URL}/rest/v1/foods`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify(record),
  });
  const result = await response.json();
  if (!response.ok) {
    console.error('فشل الاستيراد', result);
  }
  return result;
}

async function runImport() {
  const imported = [];
  for (const term of SEARCH_TERMS) {
    console.log(`جلب بيانات لـ ${term} ...`);
    const data = await searchFood(term);
    const foods = data.foods || [];
    for (const food of foods) {
      const item = await importFoodItem(food);
      imported.push(item);
      console.log(`تم استيراد: ${food.description}`);
    }
  }
  console.log(`انتهى الاستيراد. تم إدخال ${imported.length} عنصر غذائي.`);
}

runImport().catch((error) => {
  console.error('حدث خطأ عند استيراد البيانات:', error);
});
