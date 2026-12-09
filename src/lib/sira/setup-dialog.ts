import type { Preferences } from '@/lib/onboarding';
export type Step='language'|'experience'|'diet'|'allergy'|'allergy_details'|'exclusions'|'review';
export type Dialog={step:Step;preferences:Preferences};
export type Turn={dialog:Dialog;reply?:string;save?:true};
export const initialDialog=():Dialog=>({step:'language',preferences:{experience:'',diet:'',exclusions:'',allergyStatus:'',allergies:'',language:'en-IN'}});
type Locale='en-IN'|'hi-IN'|'hinglish';
const questions:Record<Locale,Record<Step,string>>={
 'en-IN':{language:'Hi! I’m Sira, your cooking companion. Would you prefer English, Hindi, or Hinglish?',experience:'How comfortable are you with cooking? Are you just starting, do you cook sometimes, or are you experienced?',diet:'What kind of food do you usually eat? For example, vegetarian, vegan, eggetarian, non-vegetarian, or no preference.',allergy:'Do you have any food allergies? You can say no known allergies, I have allergies, or I’m not sure.',allergy_details:'Please tell me the foods you are allergic to.',exclusions:'Are there any other ingredients you avoid? Tell me their names, or say none.',review:'Is that correct? Say yes to confirm, or tell me what to change.'},
 'hi-IN':{language:'आप अंग्रेज़ी, हिंदी या हिंग्लिश में बात करना चाहेंगे?',experience:'आप खाना बनाने में कितने सहज हैं? आप नए हैं, कभी-कभी खाना बनाते हैं, या अनुभवी हैं?',diet:'आप किस तरह का खाना खाते हैं? शाकाहारी, वीगन, अंडे खाते हैं, मांसाहारी, या कोई विशेष पसंद नहीं?',allergy:'क्या आपको खाने से कोई एलर्जी है? आप कह सकते हैं कोई ज्ञात एलर्जी नहीं, एलर्जी है, या पता नहीं।',allergy_details:'कृपया उन खाद्य पदार्थों के नाम बताइए जिनसे आपको एलर्जी है।',exclusions:'क्या आप किसी और सामग्री से बचते हैं? नाम बताइए, या कहिए कोई नहीं।',review:'क्या यह सही है? पुष्टि करने के लिए हाँ कहें, या बताएं क्या बदलना है।'},
 hinglish:{language:'English, Hindi ya Hinglish mein baat karein?',experience:'Cooking mein aap beginner hain, kabhi kabhi cook karte hain, ya experienced hain?',diet:'Aap vegetarian, vegan, eggetarian, non-vegetarian hain, ya koi preference nahi?',allergy:'Koi food allergy hai? Boliye no known allergies, allergy hai, ya pata nahi.',allergy_details:'Jin foods se allergy hai, unke naam bataiye.',exclusions:'Koi aur ingredient avoid karte hain? Naam bataiye, ya none boliye.',review:'Kya sab sahi hai? Confirm karne ke liye haan boliye, ya bataiye kya change karna hai.'}
};
const names:Record<string,string>={beginner:'beginner',occasional:'occasional cook',experienced:'experienced cook',unknown:'not sure',vegetarian:'vegetarian',vegan:'vegan',eggetarian:'eggetarian',non_vegetarian:'non-vegetarian',no_preference:'no dietary preference'};
const localizedNames:Record<string,string>={beginner:'शुरुआती',occasional:'कभी-कभी खाना बनाते हैं',experienced:'अनुभवी',unknown:'पता नहीं',vegetarian:'शाकाहारी',vegan:'वीगन',eggetarian:'अंडे खाते हैं',non_vegetarian:'मांसाहारी',no_preference:'कोई विशेष पसंद नहीं'};
export function prompt(d:Dialog):string{
 const p=d.preferences,l=p.language as Locale,q=questions[l]??questions['en-IN'];
 if(d.step!=='review')return q[d.step];
 const allergy=p.allergyStatus==='specified'?p.allergies:p.allergyStatus==='none'?'no known allergies':'allergy status unknown';
 if(l==='hi-IN')return 'मैंने यह समझा: '+(localizedNames[p.experience]??p.experience)+'। खाना: '+(localizedNames[p.diet]??p.diet)+'। एलर्जी: '+(p.allergyStatus==='specified'?p.allergies:p.allergyStatus==='none'?'कोई ज्ञात एलर्जी नहीं':'पता नहीं')+'। बचने वाली सामग्री: '+(p.exclusions||'कोई नहीं बताई')+'। '+q.review;
 if(l==='hinglish')return 'Maine note kiya: '+names[p.experience]+', '+names[p.diet]+'. Allergies: '+allergy+'. Ingredients to avoid: '+(p.exclusions||'none specified')+'. '+q.review;
 return 'Here’s what I heard. You are a '+names[p.experience]+'. Diet: '+names[p.diet]+'. Allergies: '+allergy+'. Ingredients to avoid: '+(p.exclusions||'none specified')+'. '+q.review;
}
const normalize=(s:string)=>s.toLowerCase().normalize('NFKC').replace(/[.,!?;:।]/g,' ').replace(/\s+/g,' ').trim();
const uncertain=(s:string)=>/not sure|don.t know|unsure|unknown|पता नहीं|नहीं पता|pata nahi|maloom nahi/.test(s);
const exactYes=(s:string)=>/^(yes( please| that.s correct| that.s right| correct| confirm)?|that.s correct|correct|confirm|haan|han|ha|हाँ|हां|जी हाँ|sahi hai|yes save|save my preferences)$/.test(s);
const exactNone=(s:string)=>/^(no|none|nothing|nope|no (known |food )?allergies|i (have no|don.t have (any )?) allergies|no allergies that i know of|नहीं|कोई नहीं|कोई एलर्जी नहीं|मुझे कोई एलर्जी नहीं है|koi nahi|koi allergy nahi|nahi|none at all|i eat everything|no ingredients)$/.test(s);
export function advance(d:Dialog,raw:string):Turn{
 const input=raw.trim().slice(0,300),s=normalize(input),p=d.preferences;
 const stay=(reply:string):Turn=>({dialog:d,reply});
 const lang=p.language as Locale;
 const clarify=lang==='hi-IN'?'माफ़ कीजिए, मैं समझ नहीं पाई। कृपया फिर से बताइए।':lang==='hinglish'?'Sorry, samajh nahi aaya. Ek baar phir boliye.':'I didn’t quite catch that. Could you say it another way?';
 if(!s)return stay(clarify);
 if(/^(repeat|repeat that|say it again|दोहराओ|फिर से बोलो|phir se bolo)$/.test(s))return {dialog:d};
 if(/^(start over|start again|restart setup|फिर से शुरू करो|dobara shuru karo)$/.test(s))return {dialog:initialDialog()};
 const next=(step:Step,patch:Partial<Preferences>={}):Turn=>({dialog:{step,preferences:{...p,...patch}}});
 if(d.step==='review'){
  if(exactYes(s))return {dialog:d,save:true};
  if(/allerg|एलर्जी/.test(s))return next('allergy',{allergyStatus:'',allergies:''});
  if(/diet|vegetarian|vegan|खाना|शाकाहारी/.test(s))return next('diet',{diet:''});
  if(/avoid|exclusion|ingredient|सामग्री/.test(s))return next('exclusions');
  if(/experience|beginner|cooking|अनुभव/.test(s))return next('experience',{experience:''});
  if(/language|भाषा/.test(s))return next('language');
  if(/^(no|wrong|change|नहीं|nahi)$/.test(s))return stay(lang==='hi-IN'?'क्या बदलना है: अनुभव, खाना, एलर्जी, या सामग्री?': 'What should I change: experience, diet, allergies, or ingredients to avoid?');
  return stay(clarify);
 }
 switch(d.step){
 case 'language':{
  const l=/hinglish|हिंग्लिश/.test(s)?'hinglish':/hindi|हिंदी|हिन्दी/.test(s)?'hi-IN':/english|अंग्रेज/.test(s)?'en-IN':null;
  return l?next('experience',{language:l}):stay(clarify);
 }
 case 'experience':{
  const matches=[uncertain(s)?'unknown':null,/\bbeginner\b|just start|new to cook|never cook|don.t know how to cook|शुरुआत|नया|नयी|naya/.test(s)?'beginner':null,/\bsometimes\b|occasionally|once in a while|few times|कभी कभी|कभी-कभी|kabhi kabhi/.test(s)?'occasional':null,/\bexperienced\b|\bconfident\b|cook every day|cook daily|cook a lot|अनुभवी|रोज़|रोज/.test(s)?'experienced':null].filter(Boolean);
  return matches.length===1?next('diet',{experience:matches[0]!}):stay(clarify);
 }
 case 'diet':{
  let diet:string|null=null;
  if(uncertain(s))diet='unknown';
  else if(/no preference|anything|everything|कोई विशेष पसंद नहीं|koi preference nahi/.test(s))diet='no_preference';
  else if(/non[\s-]?veg|nonvegetarian|मांसाहारी|chicken|meat|मांस/.test(s)&&!/don.t|not eat|avoid|नहीं/.test(s))diet='non_vegetarian';
  else if(/eggetarian|eggitarian|eat eggs|अंडे खाते|anda/.test(s)&&!/don.t|not eat|avoid|नहीं/.test(s))diet='eggetarian';
  else if(/\bvegan\b|वीगन/.test(s))diet='vegan';
  else if(/\bvegetarian\b|\bveg\b|शाकाहारी/.test(s)&&!/non[\s-]?veg|not|नहीं/.test(s))diet='vegetarian';
  return diet?next('allergy',{diet}):stay(clarify);
 }
 case 'allergy':{
  if(uncertain(s))return next('exclusions',{allergyStatus:'unknown',allergies:''});
  if(exactNone(s))return next('exclusions',{allergyStatus:'none',allergies:''});
  if(exactYes(s)||/^(i have (food )?allergies|allergy hai|एलर्जी है|मुझे एलर्जी है)$/.test(s))return next('allergy_details',{allergyStatus:'specified',allergies:''});
  const m=input.match(/(?:allergic to|allergy to|allergies to|allergic against)\s+(.+)/i);
  if(m&&!/not allergic|no allergy|don.t have|not sure/i.test(input))return next('exclusions',{allergyStatus:'specified',allergies:m[1].trim()});
  return stay(lang==='hi-IN'?'क्या आपको किसी खाने से एलर्जी है? हाँ, नहीं, या पता नहीं कहें।':'To make sure I understand, do you have a known food allergy? Say yes, no known allergies, or not sure.');
 }
 case 'allergy_details':{
  if(uncertain(s))return next('exclusions',{allergyStatus:'unknown',allergies:''});
  if(exactNone(s)||exactYes(s))return stay(clarify);
  return next('exclusions',{allergyStatus:'specified',allergies:input});
 }
 case 'exclusions':{
  if(uncertain(s))return next('review',{exclusions:'Not sure'});
  return next('review',{exclusions:exactNone(s)?'':input});
 }
 }
}
export const stepProgress:Record<Step,number>={language:1,experience:2,diet:3,allergy:4,allergy_details:4,exclusions:5,review:6};
