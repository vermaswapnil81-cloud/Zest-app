export type Dish = {
  id: string;
  title: string;
  minutes: number;
  meal: 'Breakfast' | 'Lunch' | 'Dinner';
  diet: 'Vegan' | 'Vegetarian' | 'Egg';
  allergens: string;
  summary: string;
  ingredients: string[];
  steps: string[];
  tip: string;
};
function recipe(
  id: string,
  title: string,
  minutes: number,
  meal: Dish['meal'],
  diet: Dish['diet'],
  allergens: string,
  summary: string,
  ingredients: string,
  steps: string[],
  tip: string,
): Dish {
  return {
    id,
    title,
    minutes,
    meal,
    diet,
    allergens,
    summary,
    ingredients: ingredients.split('|'),
    steps,
    tip,
  };
}
// Base quantities serve two. Keep the first number of each ingredient scalable.
export const dishes = [
  recipe(
    'bowl',
    'Crispy Chickpea Bowl',
    25,
    'Dinner',
    'Vegan',
    'Sesame',
    'Golden spiced chickpeas, crisp greens and a lemony tahini dressing.',
    '240 g cooked chickpeas|250 g cooked brown rice|1 cucumber|150 g cherry tomatoes|80 g mixed greens|1 tbsp olive oil|1 tsp smoked paprika|0.5 tsp ground cumin|2 tbsp tahini|1 lemon|Salt to taste',
    [
      'Drain and rinse the chickpeas. Pat them completely dry. Wash the vegetables, slice the cucumber and halve the tomatoes.',
      'Warm the oil in a wide skillet over medium heat. Fry the chickpeas in a single layer for 8 minutes, shaking the pan occasionally, until golden.',
      'Reduce the heat. Toss in the cumin, paprika and a pinch of salt for 1 minute until fragrant.',
      'Whisk the tahini with fresh lemon juice. Add cold water a spoonful at a time until the dressing pours easily.',
      'Heat the cooked rice until steaming hot throughout. Divide among bowls, add greens, cucumber and tomatoes, then top with chickpeas and dressing.',
    ],
    'Dry the chickpeas well and avoid crowding the pan. Add spices near the end so they don’t scorch.',
  ),
  recipe(
    'noodles',
    'Peanut Sesame Noodles',
    15,
    'Dinner',
    'Vegan',
    'Wheat, soy, peanuts, sesame',
    'Silky noodles tossed in a gingery peanut sauce with plenty of crunch.',
    '180 g wheat noodles|2 tbsp peanut butter|1 tbsp soy sauce|1 tbsp sesame oil|1 lime|1 tsp grated ginger|2 spring onions|2 tbsp roasted peanuts',
    [
      'Bring a pot of water to a boil. Rinse and slice the spring onions and roughly chop the peanuts.',
      'Cook the noodles according to the packet until just tender. Reserve a mug of hot cooking water and drain.',
      'Whisk peanut butter, soy sauce, ginger, lime juice and sesame oil. Beat in hot noodle water a spoonful at a time to loosen.',
      'Toss warm noodles through the sauce off the heat. Finish with peanuts and sliced spring onions.',
    ],
    'If the sauce tightens, toss in a splash of warm noodle water just before serving.',
  ),
  recipe(
    'toast',
    'Tomato Basil Toast',
    10,
    'Breakfast',
    'Vegetarian',
    'Wheat, milk',
    'Crunchy sourdough with whipped ricotta, sweet tomatoes and fresh basil.',
    '4 slices sourdough|120 g ricotta|180 g cherry tomatoes|1 garlic clove|1 tbsp olive oil|8 basil leaves|Black pepper and salt',
    [
      'Rinse and quarter the tomatoes. Toss with torn basil, half the oil, salt and pepper.',
      'Toast the bread until golden and crisp on both sides. Rub the surface lightly with cut garlic.',
      'Whip ricotta with the remaining oil until smooth. Spread on toast and spoon over the drained tomatoes.',
    ],
    'Season tomatoes before toasting and leave the excess juices behind so the bread stays crisp.',
  ),
  recipe(
    'tomato',
    'Roasted Tomato Soup',
    40,
    'Lunch',
    'Vegan',
    'Wheat',
    'Sweet roasted tomatoes blended with garlic and topped with crunchy croutons.',
    '600 g ripe tomatoes|1 onion|3 garlic cloves|2 tbsp olive oil|300 ml vegetable stock|2 slices bread|6 basil leaves|Salt and pepper',
    [
      'Heat the oven to 220°C. Wash and quarter tomatoes, peel and wedge the onion and peel the garlic.',
      'Toss the vegetables with half the olive oil, salt and pepper. Roast on a tray for 25 minutes until the edges caramelize.',
      'Cube the bread, toss with the remaining oil and bake on a separate tray for 6 minutes until golden.',
      'Transfer vegetables and juices to a pot with stock. Simmer for 5 minutes. Remove from heat, add basil and carefully purée with an immersion blender. Serve with croutons.',
    ],
    'If the tomatoes taste sharp, roast a little longer to deepen the sweetness. Use less stock at first for a thicker soup.',
  ),
  recipe(
    'pasta',
    'Creamy Zucchini Pasta',
    20,
    'Dinner',
    'Vegetarian',
    'Wheat, milk',
    'Tender ribbons of pasta with garlic, zucchini and lemon.',
    '180 g egg-free tagliatelle|1 zucchini|2 garlic cloves|1 tbsp olive oil|80 ml cream|0.5 lemon|Salt and pepper',
    [
      'Bring salted water to a boil. Wash the zucchini, grate it coarsely and mince the garlic.',
      'Boil pasta according to the packet until al dente. Save a cup of pasta water, then drain.',
      'Meanwhile, sauté zucchini in olive oil over medium-high heat for 5 minutes. Add garlic and stir until fragrant.',
      'Lower the heat, stir in cream and add the pasta. Loosen with pasta water. Finish off the heat with lemon zest, salt and pepper.',
    ],
    'Cook off excess zucchini moisture before adding the cream. Starchy pasta water helps the sauce cling.',
  ),
  recipe(
    'curry',
    'Chana Masala & Rice',
    30,
    'Dinner',
    'Vegan',
    '',
    'A warming chickpea curry with ginger, tomato and fluffy basmati.',
    '240 g cooked chickpeas|250 g cooked basmati rice|1 onion|250 g crushed tomatoes|1 tbsp grated ginger|2 garlic cloves|1 tsp cumin seeds|1 tsp garam masala|0.5 tsp turmeric|1 tbsp oil|150 ml water|Salt to taste',
    [
      'Drain and rinse the chickpeas. Peel and finely dice the onion. Mince the garlic.',
      'Heat oil over medium heat. Toast cumin until it sizzles, then add the onion. Stir for 7 minutes until golden.',
      'Add garlic, ginger and turmeric. Stir for 30 seconds. Add tomatoes and salt and cook for 6 minutes until thick.',
      'Add chickpeas and water. Simmer uncovered for 10 minutes. Mash a few chickpeas into the sauce and stir in garam masala.',
      'Heat the rice until steaming hot throughout. Taste the curry, adjust the salt and serve over rice.',
    ],
    'Mash a spoonful of chickpeas against the side of the pan to thicken the gravy without cream.',
  ),
  recipe(
    'oats',
    'Kiwi Berry Oats',
    10,
    'Breakfast',
    'Vegan',
    'Oats',
    'Warm oats with fresh kiwi, dark berries and a touch of maple.',
    '100 g rolled oats|400 ml oat milk|2 kiwis|100 g fresh blackberries|2 tsp maple syrup|1 tsp cinnamon',
    [
      'Combine oats, oat milk and cinnamon in a saucepan. Bring to a gentle simmer.',
      'Cook over low heat for 5 minutes, stirring frequently until creamy. Meanwhile rinse the fruit and peel and dice the kiwi.',
      'Divide the oatmeal between bowls, top with kiwi and berries, and drizzle with maple syrup.',
    ],
    'Use rolled oats for a creamy texture. Thin with a little extra oat milk after resting.',
  ),
  recipe(
    'salad',
    'Lemon Feta Salad',
    15,
    'Lunch',
    'Vegetarian',
    'Milk',
    'Cucumber, tomatoes, crisp lettuce and crumbled feta in a bright dressing.',
    '1 cucumber|2 tomatoes|0.5 red onion|150 g lettuce|100 g vegetarian feta|2 tbsp olive oil|1 lemon|1 tsp dried oregano|Black pepper',
    [
      'Wash and dry the vegetables. Tear the lettuce, chop cucumber and tomatoes, and thinly slice the onion.',
      'Whisk lemon juice, oil, oregano and pepper until combined.',
      'Toss the vegetables with dressing just before serving. Crumble the feta over the top.',
    ],
    'Soak sharp onion slices in cold water for 5 minutes and drain well before tossing.',
  ),
  recipe(
    'ramen',
    'Miso Egg Ramen',
    25,
    'Dinner',
    'Egg',
    'Egg, soy, wheat, sesame',
    'Noodles in a savoury miso broth with mushrooms and boiled eggs.',
    '2 eggs|180 g ramen noodles|700 ml vegetable stock|120 g mushrooms|2 tbsp white miso|2 spring onions|1 tsp sesame oil|1 tsp grated ginger',
    [
      'Lower eggs carefully into boiling water and cook for 11 minutes until both whites and yolks are firm. Cool in cold water, peel and halve.',
      'Meanwhile wash and slice the mushrooms and spring onions. Fry the mushrooms and ginger in sesame oil for 4 minutes.',
      'Pour in the stock and bring to a boil. Add noodles and cook according to the packet.',
      'Take off the heat. Dissolve miso in a ladle of broth and stir back into the pot. Serve with eggs and spring onions.',
    ],
    'Stir in miso off the heat for a more delicate aroma. Taste before adding any extra salt.',
  ),
  recipe(
    'zucchini',
    'Zucchini Basil Soup',
    30,
    'Lunch',
    'Vegan',
    'Wheat',
    'A silky green soup finished with herby toasted bread cubes.',
    '2 zucchini|1 potato|1 onion|500 ml vegetable stock|10 basil leaves|2 slices bread|2 tbsp olive oil|Salt and pepper',
    [
      'Wash the produce. Peel the potato and onion. Cut the potato into small cubes, chop the onion and slice the zucchini.',
      'Soften onion in half the oil for 4 minutes. Add the potato, zucchini and stock and simmer for 15 minutes until tender.',
      'Meanwhile dice the bread and toast in a skillet with the rest of the oil until golden.',
      'Remove the pot from heat, add basil and blend carefully with an immersion blender. Season and top with croutons.',
    ],
    'Cut the potato smaller than the zucchini so they soften together. Blend just until smooth.',
  ),
  recipe(
    'eggs',
    'Avocado Breakfast Plate',
    15,
    'Breakfast',
    'Egg',
    'Egg, wheat',
    'Sunny eggs with creamy avocado, sprouts and tangy toast.',
    '2 eggs|1 avocado|2 slices sourdough|1 tbsp olive oil|0.5 lemon|40 g sprouts|Salt and pepper',
    [
      'Wash the avocado before cutting. Scoop out the flesh and mash it with lemon juice, salt and pepper. Toast the bread.',
      'Wash and thoroughly cook the sprouts in half the oil until steaming hot. Transfer to plates.',
      'Heat remaining oil over medium-low heat. Crack in eggs and cover for 5 minutes or until whites and yolks are firm. Serve with avocado toast and sprouts.',
    ],
    'A lid traps steam and helps set the yolks without burning the edges.',
  ),
  recipe(
    'tofu',
    'Sticky Ginger Tofu',
    25,
    'Dinner',
    'Vegan',
    'Soy, wheat, sesame',
    'Crisp tofu glazed with ginger, soy and maple, served over rice.',
    '280 g firm tofu|250 g cooked rice|1 tbsp cornstarch|1 tbsp oil|2 tbsp soy sauce|1 tbsp maple syrup|1 tbsp grated ginger|1 tsp sesame seeds|2 spring onions',
    [
      'Drain the tofu and pat dry. Cut into cubes and coat lightly with cornstarch. Wash and slice the spring onions.',
      'Heat oil in a nonstick pan over medium-high heat. Fry tofu for 10 minutes, turning to brown each side.',
      'Mix soy sauce, ginger and maple syrup with a splash of water. Turn the heat down and toss tofu in the glaze for 2 minutes.',
      'Reheat rice until steaming hot throughout. Top with tofu, sliced onions and sesame seeds.',
    ],
    'Leave tofu undisturbed until a crisp crust forms and the cubes release easily. Add glaze only at the end.',
  ),
];
export function scaled(d: Dish, servings: number) {
  return d.ingredients.map((line) =>
    line.replace(/^\d+(?:\.\d+)?/, (n) => String((Number(n) * servings) / 2)),
  );
}
export const photo = (dish: Dish) => '/assets/recipes/' + dish.id + '.webp';
