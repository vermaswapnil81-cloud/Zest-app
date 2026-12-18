import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
async function load(p){const src=readFileSync(new URL('../'+p,import.meta.url),'utf8');const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));}
const {homeIntent,greeting}=await load('src/lib/sira/home-intent.ts');
assert.deepEqual(homeIntent('Open my meal planner'),{kind:'navigate',tab:'meal-plan'});
assert.deepEqual(homeIntent('Something with paneer'),{kind:'recipe',query:'paneer'});
assert.deepEqual(homeIntent('Open Explore'),{kind:'navigate',tab:'explore'});
assert.equal(homeIntent('Mute').kind,'mute');
assert.equal(greeting(18),'Good Evening,');
const {eligibleRecipes}=await load('src/lib/recipes/starter.ts');
const p={diet:'vegan',allergyStatus:'none',allergies:'',exclusions:''};
assert.equal(eligibleRecipes(p).length,1);
assert.equal(eligibleRecipes({...p,allergyStatus:'unknown'}).length,0);
assert.equal(eligibleRecipes({...p,exclusions:'onion'}).length,0);
assert.equal(eligibleRecipes(null).length,0);
console.log('PASS: home command routing, greeting and conservative recipe filtering (unit tests only).');

const {filterRecipes}=await load('src/lib/recipes/preferences.ts');
const {dishes}=await load('src/lib/recipes/catalog.ts');
const pending={...p,diet:'unknown',allergyStatus:'unknown'};
assert.equal(filterRecipes(dishes,pending,false).catalog.length,dishes.length);
const filtered=filterRecipes(dishes,{...p,diet:'vegetarian',allergyStatus:'specified',
    allergies:'Milk and peanuts',exclusions:'I avoid mushrooms and onions'},false);
assert.ok(filtered.catalog.length>1 && filtered.check);
assert.deepEqual(filtered.unknown,[]);
for(const dish of filtered.catalog){
  assert.notEqual(dish.diet,'Egg');
  assert.doesNotMatch([dish.title,dish.allergens,...dish.ingredients].join(' '),/paneer|peanut|milk|onion|mushroom|yogurt|cheese/i);
}
assert.ok(filterRecipes(dishes,{...p,exclusions:'unknownfood'},false).unknown.includes('unknownfood'));
assert.ok(filterRecipes(dishes,pending,true).catalog.every(d=>d.diet==='Vegan'));
assert.equal(filterRecipes(dishes,{...pending,exclusions:'salt'},false).catalog.some(d=>d.ingredients.join(' ').includes('salt')),false);
console.log('PASS kitchen recommendations with unknown preferences, restricted ingredients and dietary choices');
