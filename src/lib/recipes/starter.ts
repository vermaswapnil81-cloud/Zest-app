// Original starter content, not nutrition analysis or popularity analytics.
export type Recipe={id:string;title:string;summary:string;minutes:number;servings:number;diet:'vegetarian'|'vegan';ingredients:string[];allergens:string[];steps:string[]};
export const starterRecipes:Recipe[]=[
 {id:'matar-paneer',title:'Matar Paneer',summary:'Paneer and green peas in a gently spiced tomato gravy.',minutes:30,servings:2,diet:'vegetarian',ingredients:['200 g paneer','100 g green peas','2 tomatoes','1 small onion','1 tsp grated ginger','1 tbsp oil','½ tsp cumin','½ tsp turmeric','½ tsp garam masala','Salt to taste','150 ml water'],allergens:['Milk'],steps:['Wash the vegetables and prepare the onion, tomatoes and ginger.','Warm the oil over medium heat. Add cumin, onion and ginger; cook until the onion softens.','Add chopped tomatoes, turmeric and a little salt. Cook until the tomatoes break down.','Add peas and water; simmer until the peas are tender.','Add paneer and garam masala. Simmer gently until heated throughout. Taste and serve.']},
 {id:'tomato-chickpea',title:'Tomato & Chickpea Skillet',summary:'A quick one-pan dinner using cooked chickpeas and tomatoes.',minutes:20,servings:2,diet:'vegan',ingredients:['240 g cooked chickpeas, drained','2 tomatoes','1 small onion','1 tbsp oil','½ tsp cumin','½ tsp paprika','Salt to taste','A splash of water'],allergens:[],steps:['Wash and chop tomatoes and onion. Drain cooked chickpeas.','Heat the oil over medium heat and soften the onion with cumin.','Stir in tomatoes and paprika, then simmer until soft.','Add chickpeas and a splash of water. Stir and cook until hot throughout.','Season to taste and serve.']}
];
export function eligibleRecipes(p:{diet:string;allergyStatus:string;allergies:string;exclusions:string}|null):Recipe[]{
 if(!p||p.allergyStatus!=='none'||p.exclusions.trim())return [];
 // Conservative first release: do not claim to screen arbitrary free text or allergy risks.
 if(!['vegetarian','vegan','eggetarian','non_vegetarian','no_preference'].includes(p.diet))return [];
 return starterRecipes.filter(r=>p.diet!=='vegan'||r.diet==='vegan');
}
