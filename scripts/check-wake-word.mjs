import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/lib/sira/wake-word.ts',import.meta.url),'utf8');
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {isWakeWord}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
for(const phrase of ['Hey Sira','hey seera!','हे सीरा','Okay Sira'])assert.ok(isWakeWord(phrase),phrase);
for(const phrase of ['Sira','I said hey Sira','hey Sira open recipe','no','hey there',''])assert.equal(isWakeWord(phrase),false,phrase);
console.log('PASS: wake phrase matching (not a microphone integration test)');
