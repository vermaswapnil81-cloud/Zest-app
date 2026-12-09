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
