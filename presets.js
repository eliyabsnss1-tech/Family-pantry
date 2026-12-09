// Categories and the "common ingredients" you can add with one tap.
export const CATEGORIES = [
  { id: 'dairy', name: 'Dairy & Eggs', emoji: '🥛' },
  { id: 'baking', name: 'Dry', emoji: '🌾' },
  { id: 'produce', name: 'Fruit & Veg', emoji: '🥕' },
  { id: 'pantry', name: 'Pantry', emoji: '🥫' },
  { id: 'grains', name: 'Bread & Grains', emoji: '🍞' },
  { id: 'meat', name: 'Meat & Fish', emoji: '🍗' },
  { id: 'spices', name: 'Spices & Sauces', emoji: '🧂' },
  { id: 'drinks', name: 'Drinks', emoji: '🧃' },
  { id: 'frozen', name: 'Frozen', emoji: '🧊' },
  { id: 'snacks', name: 'Snacks', emoji: '🍪' },
  { id: 'household', name: 'Household', emoji: '🧻' },
  { id: 'other', name: 'Other', emoji: '📦' },
];

export const UNITS = ['pcs', 'kg', 'g', 'L', 'ml', 'pack', 'can', 'bottle', 'jar', 'box', 'bag', 'loaf', 'roll', 'tub', 'bar', 'dozen', 'cup'];

// [name, emoji, category, unit, step]
const RAW = [
  ['Milk', '🥛', 'dairy', 'L', 1], ['Eggs', '🥚', 'dairy', 'pcs', 1], ['Butter', '🧈', 'dairy', 'pack', 1],
  ['Cheese', '🧀', 'dairy', 'pack', 1], ['Yogurt', '🥣', 'dairy', 'pcs', 1], ['Cream', '🥛', 'dairy', 'bottle', 1],
  ['Cottage cheese', '🧀', 'dairy', 'tub', 1], ['Sour cream', '🥣', 'dairy', 'tub', 1],

  ['Flour', '🌾', 'baking', 'kg', 1], ['Sugar', '🍬', 'baking', 'kg', 1], ['Brown sugar', '🍬', 'baking', 'kg', 1],
  ['Baking powder', '🧁', 'baking', 'pack', 1], ['Baking soda', '🧪', 'baking', 'pack', 1], ['Yeast', '🍞', 'baking', 'pack', 1],
  ['Vanilla extract', '🌼', 'baking', 'bottle', 1], ['Cocoa powder', '🍫', 'baking', 'pack', 1], ['Chocolate chips', '🍫', 'baking', 'bag', 1],
  ['Powdered sugar', '🍥', 'baking', 'pack', 1], ['Cornstarch', '🌽', 'baking', 'pack', 1], ['Honey', '🍯', 'baking', 'jar', 1],

  ['Apples', '🍎', 'produce', 'pcs', 1], ['Bananas', '🍌', 'produce', 'pcs', 1], ['Oranges', '🍊', 'produce', 'pcs', 1],
  ['Lemons', '🍋', 'produce', 'pcs', 1], ['Tomatoes', '🍅', 'produce', 'pcs', 1], ['Cucumbers', '🥒', 'produce', 'pcs', 1],
  ['Potatoes', '🥔', 'produce', 'kg', 1], ['Onions', '🧅', 'produce', 'pcs', 1], ['Garlic', '🧄', 'produce', 'pcs', 1],
  ['Carrots', '🥕', 'produce', 'pcs', 1], ['Peppers', '🫑', 'produce', 'pcs', 1], ['Lettuce', '🥬', 'produce', 'pcs', 1],
  ['Avocados', '🥑', 'produce', 'pcs', 1], ['Strawberries', '🍓', 'produce', 'box', 1], ['Grapes', '🍇', 'produce', 'kg', 0.5],
  ['Broccoli', '🥦', 'produce', 'pcs', 1], ['Mushrooms', '🍄', 'produce', 'box', 1],

  ['Rice', '🍚', 'pantry', 'kg', 1], ['Pasta', '🍝', 'pantry', 'pack', 1], ['Olive oil', '🫒', 'pantry', 'bottle', 1],
  ['Vegetable oil', '🫗', 'pantry', 'bottle', 1], ['Canned tomatoes', '🥫', 'pantry', 'can', 1], ['Tuna', '🐟', 'pantry', 'can', 1],
  ['Chickpeas', '🫘', 'pantry', 'can', 1], ['Beans', '🫘', 'pantry', 'can', 1], ['Lentils', '🫘', 'pantry', 'kg', 1],
  ['Peanut butter', '🥜', 'pantry', 'jar', 1], ['Jam', '🍓', 'pantry', 'jar', 1], ['Oats', '🥣', 'pantry', 'pack', 1],
  ['Cereal', '🥣', 'pantry', 'box', 1], ['Coffee', '☕', 'pantry', 'pack', 1], ['Tea', '🍵', 'pantry', 'box', 1],
  ['Tahini', '🥙', 'pantry', 'jar', 1],

  ['Bread', '🍞', 'grains', 'loaf', 1], ['Pita', '🫓', 'grains', 'pack', 1], ['Tortillas', '🌮', 'grains', 'pack', 1],
  ['Breadcrumbs', '🍞', 'grains', 'pack', 1], ['Couscous', '🍚', 'grains', 'pack', 1],

  ['Chicken', '🍗', 'meat', 'kg', 0.5], ['Ground beef', '🥩', 'meat', 'kg', 0.5], ['Steak', '🥩', 'meat', 'pcs', 1],
  ['Fish', '🐟', 'meat', 'kg', 0.5], ['Salmon', '🍣', 'meat', 'pcs', 1], ['Sausages', '🌭', 'meat', 'pack', 1],
  ['Deli meat', '🥪', 'meat', 'pack', 1],

  ['Salt', '🧂', 'spices', 'pack', 1], ['Black pepper', '🧂', 'spices', 'jar', 1], ['Paprika', '🌶️', 'spices', 'jar', 1],
  ['Cinnamon', '🪵', 'spices', 'jar', 1], ['Cumin', '🌿', 'spices', 'jar', 1], ['Ketchup', '🍅', 'spices', 'bottle', 1],
  ['Mayonnaise', '🥚', 'spices', 'jar', 1], ['Mustard', '🌭', 'spices', 'bottle', 1], ['Soy sauce', '🥢', 'spices', 'bottle', 1],
  ['Vinegar', '🍶', 'spices', 'bottle', 1],

  ['Water', '💧', 'drinks', 'bottle', 1], ['Juice', '🧃', 'drinks', 'bottle', 1], ['Soda', '🥤', 'drinks', 'bottle', 1],
  ['Wine', '🍷', 'drinks', 'bottle', 1], ['Beer', '🍺', 'drinks', 'can', 1],

  ['Frozen peas', '🫛', 'frozen', 'bag', 1], ['Ice cream', '🍨', 'frozen', 'tub', 1], ['Frozen pizza', '🍕', 'frozen', 'box', 1],
  ['Frozen veggies', '🥦', 'frozen', 'bag', 1], ['Schnitzel', '🍗', 'frozen', 'pack', 1],

  ['Cookies', '🍪', 'snacks', 'pack', 1], ['Chips', '🍟', 'snacks', 'bag', 1], ['Chocolate', '🍫', 'snacks', 'bar', 1],
  ['Crackers', '🍘', 'snacks', 'pack', 1], ['Nuts', '🥜', 'snacks', 'bag', 1], ['Popcorn', '🍿', 'snacks', 'bag', 1],

  ['Toilet paper', '🧻', 'household', 'roll', 1], ['Paper towels', '🧻', 'household', 'roll', 1], ['Dish soap', '🧽', 'household', 'bottle', 1],
  ['Laundry detergent', '🧺', 'household', 'bottle', 1], ['Trash bags', '🗑️', 'household', 'box', 1], ['Sponges', '🧽', 'household', 'pack', 1],
];

export const PRESETS = RAW.map(([name, emoji, category, unit, step]) => ({ name, emoji, category, unit, step }));
