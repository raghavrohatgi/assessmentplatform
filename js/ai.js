/* ══ AI MOCK & UI HELPERS ══
   Prototype-only — no real model calls. Simulates timing + canned content. */

const AI_LANGS = [
  {code:'hi', label:'Hindi (हिन्दी)'},
  {code:'mr', label:'Marathi (मराठी)'},
  {code:'ta', label:'Tamil (தமிழ்)'},
  {code:'bn', label:'Bengali (বাংলা)'},
  {code:'gu', label:'Gujarati (ગુજરાતી)'},
  {code:'kn', label:'Kannada (ಕನ್ನಡ)'},
  {code:'te', label:'Telugu (తెలుగు)'},
];

const AI_GRADES = [3,4,5,6,7,8];

/* Sample question library — keyed by topic substring */
const AI_QUESTIONS = {
  Fractions: [
    {type:'mcq-sc', stem:'Which fraction is greater: ⅔ or ¾?', options:['⅔','¾','They are equal','Cannot be compared'], correct:1, diff:'Easy', explanation:'Convert to a common denominator: ⅔ = 8/12 and ¾ = 9/12. Since 9/12 > 8/12, ¾ is greater.', topic:'Fractions'},
    {type:'mcq-sc', stem:'What is ½ + ¼?', options:['¼','¾','⅔','1'], correct:1, diff:'Easy', explanation:'Convert ½ to ²⁄₄, then ²⁄₄ + ¼ = ¾.', topic:'Fractions'},
    {type:'mcq-sc', stem:'Simplify the fraction 12/18 to its lowest terms.', options:['6/9','4/6','2/3','3/4'], correct:2, diff:'Medium', explanation:'GCD of 12 and 18 is 6. 12÷6 = 2, 18÷6 = 3. So 12/18 = 2/3.', topic:'Fractions'},
    {type:'mcq-mc', stem:'Which of the following are equivalent to ½? (Select all that apply)', options:['2/4','3/6','5/8','4/8'], correct:[0,1,3], diff:'Medium', explanation:'2/4, 3/6 and 4/8 all simplify to ½. 5/8 does not.', topic:'Fractions'},
    {type:'tf', stem:'The fraction ⅗ is greater than ½.', tfCorrect:'true', explanation:'½ = 0.50 and ⅗ = 0.60. Since 0.60 > 0.50, ⅗ is greater.', topic:'Fractions'},
    {type:'fib', stem:'½ written as a decimal is [blank].', blanks:[['0.5','.5','0.50']], explanation:'Divide 1 by 2: 1 ÷ 2 = 0.5.', topic:'Fractions'},
    {type:'short', stem:'Explain in one line why ⅖ and ⁴⁄₁₀ are equivalent.', shortAnswers:['Both equal 0.4','Multiply numerator and denominator by 2'], explanation:'Multiplying ⅖ by 2/2 gives ⁴⁄₁₀ — the value is unchanged.', topic:'Fractions'},
  ],
  Area: [
    {type:'mcq-sc', stem:'A rectangle has length 8 cm and width 5 cm. What is its area?', options:['13 cm²','26 cm²','40 cm²','45 cm²'], correct:2, diff:'Easy', explanation:'Area of rectangle = length × width = 8 × 5 = 40 cm².', topic:'Area'},
    {type:'mcq-sc', stem:'What is the area of a triangle with base 10 cm and height 6 cm?', options:['16 cm²','30 cm²','60 cm²','45 cm²'], correct:1, diff:'Easy', explanation:'Area of triangle = ½ × base × height = ½ × 10 × 6 = 30 cm².', topic:'Area'},
    {type:'mcq-sc', stem:'A square has side length 7 cm. What is its area?', options:['14 cm²','28 cm²','49 cm²','56 cm²'], correct:2, diff:'Easy', explanation:'Area of square = side × side = 7 × 7 = 49 cm².', topic:'Area'},
    {type:'tf', stem:'A square with side 4 cm has the same area as a rectangle with sides 8 cm and 2 cm.', tfCorrect:'true', explanation:'Square area = 4 × 4 = 16 cm². Rectangle area = 8 × 2 = 16 cm². Same area.', topic:'Area'},
    {type:'fib', stem:'The area of a rectangle of length 12 m and width 5 m is [blank] m².', blanks:[['60']], explanation:'12 × 5 = 60.', topic:'Area'},
  ],
  Perimeter: [
    {type:'mcq-sc', stem:'A square has side 6 cm. What is its perimeter?', options:['12 cm','18 cm','24 cm','36 cm'], correct:2, diff:'Easy', explanation:'Perimeter of square = 4 × side = 4 × 6 = 24 cm.', topic:'Perimeter'},
    {type:'mcq-sc', stem:'Find the perimeter of a rectangle with length 9 cm and width 4 cm.', options:['13 cm','22 cm','26 cm','36 cm'], correct:2, diff:'Easy', explanation:'P = 2(l + w) = 2(9 + 4) = 26 cm.', topic:'Perimeter'},
    {type:'tf', stem:'The perimeter of a triangle with sides 3 cm, 4 cm and 5 cm is 12 cm.', tfCorrect:'true', explanation:'3 + 4 + 5 = 12 cm.', topic:'Perimeter'},
  ],
  Numbers: [
    {type:'mcq-sc', stem:'What is the place value of the digit 7 in the number 4,782?', options:['7','70','700','7000'], correct:2, diff:'Easy', explanation:'In 4,782 the digit 7 is in the hundreds place, so its place value is 700.', topic:'Numbers'},
    {type:'mcq-sc', stem:'Which is the smallest 4-digit number?', options:['1000','9999','1111','0001'], correct:0, diff:'Easy', explanation:'1000 is the smallest 4-digit whole number.', topic:'Numbers'},
    {type:'fib', stem:'The HCF (greatest common factor) of 12 and 18 is [blank].', blanks:[['6']], explanation:'Common factors of 12 and 18 are 1, 2, 3, 6. Greatest is 6.', topic:'Numbers'},
  ],
  default: [
    {type:'mcq-sc', stem:'Sample question — which option is correct?', options:['Option A','Option B','Option C','Option D'], correct:1, diff:'Medium', explanation:'Sample explanation.', topic:'General'},
    {type:'tf', stem:'This is a sample True/False statement.', tfCorrect:'true', explanation:'Sample explanation.', topic:'General'},
    {type:'fib', stem:'A sample fill-in-the-blank: the answer is [blank].', blanks:[['answer']], explanation:'Sample explanation.', topic:'General'},
  ],
};

/* Distractor templates by misconception keyword */
const AI_DISTRACTORS = {
  order_of_operations:    'Computed left-to-right ignoring precedence (a tempting wrong number)',
  perimeter_for_area:     '26 cm — adds the sides instead of multiplying (perimeter, not area)',
  numerator_only:         'Compares numerators only, ignoring denominators',
  partial_simplification: '4/6 — stops simplifying at the first step instead of going to lowest terms',
  whole_drop:             '4 — adds the whole numbers correctly but drops the fractional remainder',
  default:                'A common student error that looks plausible at first glance',
};

/* Lookup table: English source text → real translations by language code.
   Covers the AI sample library + common option phrases + explanations.
   Unknown text falls back to the English original (silent — no prefix marker). */
const AI_TRANSLATION_MAP = {
  // ── Fractions stems ──
  'Which fraction is greater: ⅔ or ¾?': {
    hi:'कौन सी भिन्न बड़ी है: ⅔ या ¾?',
    mr:'कोणता अपूर्णांक मोठा आहे: ⅔ की ¾?',
  },
  'What is ½ + ¼?': {
    hi:'½ + ¼ कितना होता है?',
    mr:'½ + ¼ किती होतो?',
  },
  'Simplify the fraction 12/18 to its lowest terms.': {
    hi:'भिन्न 12/18 को सरलतम रूप में लिखें।',
    mr:'12/18 हा अपूर्णांक न्यूनतम स्वरूपात लिहा.',
  },
  'Which of the following are equivalent to ½? (Select all that apply)': {
    hi:'निम्नलिखित में से कौन से ½ के समतुल्य हैं? (सभी सही उत्तर चुनें)',
    mr:'खालीलपैकी कोणते ½ च्या समतुल्य आहेत? (सर्व लागू निवडा)',
  },
  'The fraction ⅗ is greater than ½.': {
    hi:'⅗ भिन्न ½ से बड़ी है।',
    mr:'⅗ हा अपूर्णांक ½ पेक्षा मोठा आहे.',
  },
  '½ written as a decimal is [blank].': {
    hi:'½ को दशमलव में लिखने पर [blank] होगा।',
    mr:'½ चे दशांश रूप [blank] आहे.',
  },
  'Explain in one line why ⅖ and ⁴⁄₁₀ are equivalent.': {
    hi:'एक पंक्ति में बताएं कि ⅖ और ⁴⁄₁₀ समतुल्य क्यों हैं।',
    mr:'एका ओळीत स्पष्ट करा की ⅖ आणि ⁴⁄₁₀ समतुल्य का आहेत.',
  },

  // ── Area stems ──
  'A rectangle has length 8 cm and width 5 cm. What is its area?': {
    hi:'एक आयत की लंबाई 8 सेमी और चौड़ाई 5 सेमी है। इसका क्षेत्रफल क्या है?',
    mr:'एका आयताची लांबी 8 सेमी आणि रुंदी 5 सेमी आहे. त्याचे क्षेत्रफळ किती?',
  },
  'What is the area of a triangle with base 10 cm and height 6 cm?': {
    hi:'10 सेमी आधार और 6 सेमी ऊँचाई वाले त्रिभुज का क्षेत्रफल क्या है?',
    mr:'10 सेमी पाया आणि 6 सेमी उंची असलेल्या त्रिकोणाचे क्षेत्रफळ किती?',
  },
  'A square has side length 7 cm. What is its area?': {
    hi:'एक वर्ग की भुजा 7 सेमी है। इसका क्षेत्रफल क्या है?',
    mr:'एका चौरसाची बाजू 7 सेमी आहे. त्याचे क्षेत्रफळ किती?',
  },
  'A square with side 4 cm has the same area as a rectangle with sides 8 cm and 2 cm.': {
    hi:'4 सेमी भुजा वाले वर्ग का क्षेत्रफल 8 सेमी और 2 सेमी भुजाओं वाले आयत के बराबर है।',
    mr:'4 सेमी बाजू असलेल्या चौरसाचे क्षेत्रफळ 8 सेमी आणि 2 सेमी बाजू असलेल्या आयताइतकेच आहे.',
  },
  'The area of a rectangle of length 12 m and width 5 m is [blank] m².': {
    hi:'12 मीटर लंबाई और 5 मीटर चौड़ाई वाले आयत का क्षेत्रफल [blank] m² है।',
  },

  // ── Perimeter stems ──
  'A square has side 6 cm. What is its perimeter?': {
    hi:'एक वर्ग की भुजा 6 सेमी है। इसकी परिमिति क्या है?',
    mr:'एका चौरसाची बाजू 6 सेमी आहे. त्याची परिमिती किती?',
  },
  'Find the perimeter of a rectangle with length 9 cm and width 4 cm.': {
    hi:'9 सेमी लंबाई और 4 सेमी चौड़ाई वाले आयत की परिमिति निकालें।',
    mr:'9 सेमी लांबी आणि 4 सेमी रुंदी असलेल्या आयताची परिमिती शोधा.',
  },
  'The perimeter of a triangle with sides 3 cm, 4 cm and 5 cm is 12 cm.': {
    hi:'3 सेमी, 4 सेमी और 5 सेमी भुजाओं वाले त्रिभुज की परिमिति 12 सेमी है।',
  },

  // ── Numbers stems ──
  'What is the place value of the digit 7 in the number 4,782?': {
    hi:'संख्या 4,782 में अंक 7 का स्थानीय मान क्या है?',
    mr:'4,782 या संख्येतील 7 या अंकाचे स्थान-मूल्य किती?',
  },
  'Which is the smallest 4-digit number?': {
    hi:'सबसे छोटी 4-अंकीय संख्या कौन सी है?',
    mr:'सर्वात लहान 4-अंकी संख्या कोणती?',
  },
  'The HCF (greatest common factor) of 12 and 18 is [blank].': {
    hi:'12 और 18 का म.स.प. (महत्तम समापवर्तक) [blank] है।',
  },

  // ── Common option phrases ──
  'They are equal': { hi:'वे बराबर हैं', mr:'ते समान आहेत' },
  'Cannot be compared': { hi:'तुलना नहीं की जा सकती', mr:'तुलना करता येत नाही' },
  'Sample question — which option is correct?': { hi:'नमूना प्रश्न — कौन सा विकल्प सही है?' },
  'Option A': { hi:'विकल्प अ' }, 'Option B': { hi:'विकल्प ब' }, 'Option C': { hi:'विकल्प स' }, 'Option D': { hi:'विकल्प द' },
  'This is a sample True/False statement.': { hi:'यह एक नमूना सत्य/असत्य कथन है।' },
  'A sample fill-in-the-blank: the answer is [blank].': { hi:'एक नमूना रिक्त-स्थान: उत्तर है [blank]।' },

  // ── Common explanations ──
  'Convert to a common denominator: ⅔ = 8/12 and ¾ = 9/12. Since 9/12 > 8/12, ¾ is greater.': {
    hi:'समान हर में बदलें: ⅔ = 8/12 और ¾ = 9/12। चूँकि 9/12 > 8/12, इसलिए ¾ बड़ी है।',
  },
  'Convert ½ to ²⁄₄, then ²⁄₄ + ¼ = ¾.': {
    hi:'½ को ²⁄₄ में बदलें, फिर ²⁄₄ + ¼ = ¾।',
  },
  'GCD of 12 and 18 is 6. 12÷6 = 2, 18÷6 = 3. So 12/18 = 2/3.': {
    hi:'12 और 18 का म.स.प. 6 है। 12÷6 = 2, 18÷6 = 3। तो 12/18 = 2/3।',
  },
  '2/4, 3/6 and 4/8 all simplify to ½. 5/8 does not.': {
    hi:'2/4, 3/6 और 4/8 सभी ½ के बराबर हैं। 5/8 नहीं है।',
  },
  '½ = 0.50 and ⅗ = 0.60. Since 0.60 > 0.50, ⅗ is greater.': {
    hi:'½ = 0.50 और ⅗ = 0.60। चूँकि 0.60 > 0.50, ⅗ बड़ी है।',
  },
  'Divide 1 by 2: 1 ÷ 2 = 0.5.': { hi:'1 को 2 से भाग दें: 1 ÷ 2 = 0.5।' },
  'Area of rectangle = length × width = 8 × 5 = 40 cm².': {
    hi:'आयत का क्षेत्रफल = लंबाई × चौड़ाई = 8 × 5 = 40 cm²।',
  },
  'Area of triangle = ½ × base × height = ½ × 10 × 6 = 30 cm².': {
    hi:'त्रिभुज का क्षेत्रफल = ½ × आधार × ऊँचाई = ½ × 10 × 6 = 30 cm²।',
  },
  'Area of square = side × side = 7 × 7 = 49 cm².': {
    hi:'वर्ग का क्षेत्रफल = भुजा × भुजा = 7 × 7 = 49 cm²।',
  },
  'Square area = 4 × 4 = 16 cm². Rectangle area = 8 × 2 = 16 cm². Same area.': {
    hi:'वर्ग का क्षेत्रफल = 4 × 4 = 16 cm²। आयत का क्षेत्रफल = 8 × 2 = 16 cm²। बराबर हैं।',
  },
  '12 × 5 = 60.': { hi:'12 × 5 = 60।' },
  'Perimeter of square = 4 × side = 4 × 6 = 24 cm.': {
    hi:'वर्ग की परिमिति = 4 × भुजा = 4 × 6 = 24 सेमी।',
  },
  'P = 2(l + w) = 2(9 + 4) = 26 cm.': { hi:'P = 2(l + w) = 2(9 + 4) = 26 सेमी।' },
  '3 + 4 + 5 = 12 cm.': { hi:'3 + 4 + 5 = 12 सेमी।' },
  'In 4,782 the digit 7 is in the hundreds place, so its place value is 700.': {
    hi:'4,782 में अंक 7 सैकड़ों के स्थान पर है, इसलिए उसका स्थानीय मान 700 है।',
  },
  '1000 is the smallest 4-digit whole number.': {
    hi:'1000 सबसे छोटी 4-अंकीय पूर्ण संख्या है।',
  },
  'Common factors of 12 and 18 are 1, 2, 3, 6. Greatest is 6.': {
    hi:'12 और 18 के सामान्य गुणनखंड 1, 2, 3, 6 हैं। सबसे बड़ा 6 है।',
  },
  'Multiplying ⅖ by 2/2 gives ⁴⁄₁₀ — the value is unchanged.': {
    hi:'⅖ को 2/2 से गुणा करने पर ⁴⁄₁₀ मिलता है — मान अपरिवर्तित रहता है।',
  },
  'Sample explanation.': { hi:'नमूना व्याख्या।' },
};

function _aiLookupTranslation(text, langCode){
  if (!text) return '';
  const trimmed = text.trim();
  const entry = AI_TRANSLATION_MAP[trimmed];
  if (entry && entry[langCode]) return entry[langCode];
  return text; // silent fallback — show the English original (no prefix)
}

/* ── Topic resolver ── */
function _aiResolveTopic(input){
  const txt = (input||'').toLowerCase();
  if (txt.includes('fraction')) return 'Fractions';
  if (txt.includes('area'))     return 'Area';
  if (txt.includes('perim'))    return 'Perimeter';
  if (txt.includes('number')||txt.includes('place value')||txt.includes('hcf')||txt.includes('lcm')) return 'Numbers';
  return 'default';
}

/* ── Simulated delay ── */
function aiSimulate(ms, cb){ setTimeout(cb, ms||1100); }

/* ══ GENERATION CORE ══ */
function aiGenerateQuestions(opts, cb){
  const count = Math.max(1, Math.min(opts.count||5, 12));
  const topicKey = _aiResolveTopic(opts.topic || opts.passage || opts.fileName || opts.youtubeUrl);
  const pool = AI_QUESTIONS[topicKey];
  let filtered = pool;
  if (opts.types && opts.types.length) filtered = pool.filter(q => opts.types.includes(q.type));
  if (!filtered.length) filtered = pool;
  let diffOrder = opts.difficulty==='easy'?['Easy']:opts.difficulty==='medium'?['Medium']:opts.difficulty==='hard'?['Hard']:['Easy','Medium','Hard'];

  // Apply teacher feedback to mock output
  const fb = (opts.feedback||'').toLowerCase().trim();
  const wantsHarder = /harder|tough|challeng|advanc|stretch/.test(fb);
  const wantsEasier = /easier|simpler|basic|gentl/.test(fb);
  const wantsWordProblems = /word\s*problem|story|real[\s-]*life|context/.test(fb);
  const wantsShorter = /short|brief|concise/.test(fb);
  const wantsLonger = /detail|longer|elabor/.test(fb);
  const wantsVariety = /vari|different|mix|diverse|less\s+repetit|fewer.*about/.test(fb);
  if (wantsHarder) diffOrder = ['Hard','Hard','Medium'];
  if (wantsEasier) diffOrder = ['Easy','Easy','Medium'];

  const out = [];
  for (let i=0; i<count; i++){
    let base = filtered[i % filtered.length];
    if (wantsVariety) base = filtered[(i*3) % filtered.length]; // pick a different stride for variety
    const diff = diffOrder[i % diffOrder.length];
    let stem = base.stem;
    let explanation = base.explanation;
    if (wantsWordProblems && base.type!=='passage') {
      stem = 'Riya is helping her teacher with a maths exercise. ' + stem + ' Show your reasoning.';
    }
    if (wantsLonger && explanation) explanation = explanation + ' Step-by-step: identify the operation, apply the rule carefully, then double-check the result.';
    if (wantsShorter && explanation) explanation = explanation.split('.')[0] + '.';
    out.push({
      ...base, stem, explanation, diff,
      _aiId:'ai-'+Date.now()+'-'+i,
      _confidence: 0.78 + Math.random()*0.20,
      _refined: !!fb,
    });
  }
  aiSimulate(900 + Math.random()*900, () => cb(out));
}

function aiRewriteAtLevel(text, gradeLevel, cb){
  const easier = gradeLevel <= 4;
  let out = text;
  if (easier) out = out
    .replace(/equivalent/gi,'equal')
    .replace(/simplify/gi,'make smaller')
    .replace(/calculate/gi,'work out')
    .replace(/perimeter/gi,'distance around')
    .replace(/expression/gi,'sum')
    .replace(/determine/gi,'find');
  out = '[Grade '+gradeLevel+'] ' + out;
  aiSimulate(800, () => cb(out));
}

function aiTranslate(text, langCode, cb){
  aiSimulate(900, () => cb(_aiLookupTranslation(text, langCode)));
}

/* Translate a whole question payload in one round-trip — stem + options + explanation. */
function aiTranslateAll(parts, langCode, cb){
  aiSimulate(900 + Math.random()*400, () => {
    cb({
      stem: _aiLookupTranslation(parts.stem || '', langCode),
      options: (parts.options || []).map(o => o ? _aiLookupTranslation(o, langCode) : ''),
      explanation: parts.explanation ? _aiLookupTranslation(parts.explanation, langCode) : '',
    });
  });
}

function aiSuggestDistractor(stem, misconception, cb){
  const m = (misconception||'').toLowerCase();
  const key = m.includes('order') ? 'order_of_operations'
    : m.includes('perimeter') ? 'perimeter_for_area'
    : m.includes('numerator') ? 'numerator_only'
    : m.includes('simplif')   ? 'partial_simplification'
    : m.includes('whole')||m.includes('drop') ? 'whole_drop'
    : 'default';
  aiSimulate(700, () => cb(AI_DISTRACTORS[key]));
}

/* ══ GENERATE MODAL — used by Create Question + Create Test ══ */
let _aiGenState = {};

function aiOpenGenerateModal(opts){
  // opts: {context:'question'|'test', topic?, types?, count?, onAccept(qs)}
  _aiGenState = {
    context: opts.context,
    source: 'topic',
    topic: opts.topic || (opts.context==='test' ? '' : 'Fractions'),
    passage: '', fileName: '', youtubeUrl: '',
    count: opts.count || (opts.context==='test' ? 5 : 1),
    difficulty: 'mixed',
    types: opts.types || ['mcq-sc'],
    generated: null, loading: false,
    selected: new Set(),
    onAccept: opts.onAccept,
  };
  let m = document.getElementById('ai-gen-modal');
  if (m) m.remove();
  m = document.createElement('div');
  m.className = 'modal-overlay'; m.id = 'ai-gen-modal';
  document.body.appendChild(m);
  m.addEventListener('click', e => { if (e.target===m) aiCloseGenerateModal(); });
  aiRenderGenerateModal();
  m.classList.add('open');
}

function aiCloseGenerateModal(){ document.getElementById('ai-gen-modal')?.remove(); }

function aiRenderGenerateModal(){
  const m = document.getElementById('ai-gen-modal');
  if (!m) return;
  const s = _aiGenState;
  const isTest = s.context === 'test';

  const sourceTabs = [
    {id:'topic',  ic:'🏷️', lbl:'Topic'},
    {id:'passage',ic:'📋', lbl:'Paste passage'},
    {id:'file',   ic:'📄', lbl:'PDF / Image'},
    {id:'youtube',ic:'🎥', lbl:'YouTube link'},
  ];

  const typeChips = QW_TYPES.filter(t=>t.id!=='passage' && !t.hidden).map(t=>{
    const sel = s.types.includes(t.id);
    return `<span onclick="aiToggleType('${t.id}')" style="display:inline-flex;align-items:center;gap:5px;padding:5px 12px;font-size:12px;font-weight:700;border-radius:var(--r-pill);cursor:pointer;border:1.5px solid ${sel?'var(--coral)':'var(--border)'};background:${sel?'var(--coral-l)':'var(--surface)'};color:${sel?'var(--coral-d)':'var(--text-2)'};transition:all .12s">${t.icon} ${t.name.split(' — ')[0]}</span>`;
  }).join('');

  let sourceBody = '';
  if (s.source==='topic') sourceBody = `
    <input class="form-input" placeholder="e.g. Fractions, Area, Perimeter, Numbers…" value="${s.topic.replace(/"/g,'&quot;')}" oninput="_aiGenState.topic=this.value">
    <div style="font-size:11px;color:var(--muted);margin-top:6px">AI drafts at the difficulty mix you choose below. Try: Fractions, Area, Perimeter, Numbers.</div>`;
  else if (s.source==='passage') sourceBody = `
    <textarea class="form-input" rows="6" placeholder="Paste a passage, paragraph or chapter excerpt…" oninput="_aiGenState.passage=this.value">${s.passage}</textarea>
    <div style="font-size:11px;color:var(--muted);margin-top:6px">AI reads the passage and generates comprehension-style questions from its content.</div>`;
  else if (s.source==='file') sourceBody = `
    <div onclick="aiMockFileUpload()" style="border:2px dashed var(--border);border-radius:var(--r-lg);padding:24px;text-align:center;cursor:pointer;transition:all .12s;background:var(--bg)" onmouseover="this.style.borderColor='var(--coral)';this.style.background='var(--coral-s)'" onmouseout="this.style.borderColor='var(--border)';this.style.background='var(--bg)'">
      <div style="font-size:30px;margin-bottom:6px">📄</div>
      <div style="font-size:13px;font-weight:700;color:var(--text)">${s.fileName || 'Click to upload PDF or image'}</div>
      <div style="font-size:11px;color:var(--muted);margin-top:4px">${s.fileName ? 'File ready — click Generate below' : 'PDF, JPG or PNG up to 10 MB'}</div>
    </div>
    <div style="font-size:11px;color:var(--muted);margin-top:6px">AI will OCR & analyse the file, then draft questions from its content.</div>`;
  else sourceBody = `
    <input class="form-input" placeholder="https://www.youtube.com/watch?v=…" value="${s.youtubeUrl.replace(/"/g,'&quot;')}" oninput="_aiGenState.youtubeUrl=this.value">
    <div style="font-size:11px;color:var(--muted);margin-top:6px">AI transcribes the video and drafts comprehension questions.</div>`;

  let body = '';
  if (s.loading) body = aiLoadingHTML(s.loadingRefine);
  else if (s.generated) body = aiPreviewHTML();
  else body = `
    <div style="display:flex;gap:6px;border-bottom:2px solid var(--border);margin-bottom:14px;flex-wrap:wrap">
      ${sourceTabs.map(t=>`<div onclick="aiSetSource('${t.id}')" style="padding:8px 14px;font-size:12px;font-weight:700;cursor:pointer;border-bottom:2.5px solid ${s.source===t.id?'var(--coral)':'transparent'};color:${s.source===t.id?'var(--coral)':'var(--text-2)'};margin-bottom:-2px">${t.ic} ${t.lbl}</div>`).join('')}
    </div>
    <div class="form-group">
      <label class="form-label">${sourceTabs.find(t=>t.id===s.source).lbl}</label>
      ${sourceBody}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
      <div class="form-group">
        <label class="form-label">How many questions?</label>
        <input class="form-input" type="number" min="1" max="12" value="${s.count}" oninput="_aiGenState.count=parseInt(this.value)||1">
        <div style="font-size:11px;color:var(--muted);margin-top:4px">${isTest?'1–12 questions added to this test':'Generated as a draft you can edit'}</div>
      </div>
      <div class="form-group">
        <label class="form-label">Difficulty mix</label>
        <select class="form-input" onchange="_aiGenState.difficulty=this.value">
          <option value="easy"   ${s.difficulty==='easy'?'selected':''}>Easy only</option>
          <option value="medium" ${s.difficulty==='medium'?'selected':''}>Medium only</option>
          <option value="hard"   ${s.difficulty==='hard'?'selected':''}>Hard only</option>
          <option value="mixed"  ${s.difficulty==='mixed'?'selected':''}>Mixed (Easy / Medium / Hard)</option>
        </select>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Question types ${isTest?'(any combination)':'(pick one)'}</label>
      <div style="display:flex;flex-wrap:wrap;gap:6px">${typeChips}</div>
    </div>`;

  const isReady = !s.loading && !s.generated;
  const canGenerate = isReady && s.types.length > 0 && (
    (s.source==='topic'   && s.topic.trim().length>0) ||
    (s.source==='passage' && s.passage.trim().length>20) ||
    (s.source==='file'    && s.fileName) ||
    (s.source==='youtube' && s.youtubeUrl.trim().length>0)
  );

  m.innerHTML = `<div class="modal" style="width:640px;max-width:96vw;max-height:90vh">
    <div class="modal-hdr" style="background:linear-gradient(135deg,var(--coral-l),#FFF8F5);border-bottom:1.5px solid var(--coral)">
      <div>
        <div class="modal-title" style="display:flex;align-items:center;gap:8px"><span style="background:linear-gradient(135deg,var(--coral),var(--amber));color:#fff;padding:3px 10px;border-radius:var(--r-pill);font-size:11px;font-weight:800">✨ AI</span> ${isTest?'Generate Questions for This Test':'Generate a Question with AI'}</div>
        <div style="font-size:12px;color:var(--text-2);margin-top:3px">${s.generated?'Review the drafts below — keep what you like':'AI drafts; you review and approve every question'}</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="aiCloseGenerateModal()">✕ Close</button>
    </div>
    <div class="modal-body" style="max-height:70vh">${body}</div>
    <div class="modal-footer">
      ${s.generated ? `
        <button class="btn btn-ghost btn-sm" onclick="aiRegenerate()" title="${(s.feedback||'').trim()?'Apply your feedback and regenerate':'Generate a fresh draft'}">↻ ${(s.feedback||'').trim()?'Regenerate with feedback':'Regenerate'}</button>
        <button class="btn btn-coral" onclick="aiAcceptGenerated()">✓ ${isTest?`Add ${s.selected.size||s.generated.length} to Test`:'Use This Question'}</button>
      ` : `
        <button class="btn btn-ghost btn-sm" onclick="aiCloseGenerateModal()">Cancel</button>
        <button class="btn btn-coral" onclick="aiRunGenerate()" ${canGenerate?'':'disabled style="opacity:.5;cursor:not-allowed"'}>✨ Generate</button>
      `}
    </div>
  </div>`;
}

function aiSetSource(id){ _aiGenState.source = id; aiRenderGenerateModal(); }
function aiToggleType(id){
  const t = _aiGenState.types;
  if (_aiGenState.context==='question') _aiGenState.types = [id];
  else { if (t.includes(id)) _aiGenState.types = t.filter(x=>x!==id); else t.push(id); }
  aiRenderGenerateModal();
}
function aiMockFileUpload(){
  const fakes = ['Chapter-3-Fractions-Worksheet.pdf','Geometry-Quiz-2024.png','NCERT-Maths-Page-47.jpg','Last-Year-Paper.pdf'];
  _aiGenState.fileName = fakes[Math.floor(Math.random()*fakes.length)];
  aiRenderGenerateModal();
  toast('📄 File attached — click Generate to draft questions','info');
}

function aiLoadingHTML(refine){
  const headline = refine ? 'AI is refining your questions' : 'AI is drafting your questions';
  const firstStage = refine ? '📝 Reading your feedback…' : '🔍 Reading your input…';
  return `<div style="text-align:center;padding:40px 20px">
    <div style="display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,var(--coral-l),var(--amber-l));margin-bottom:14px;animation:ai-pulse 1.4s ease-in-out infinite">
      <span style="font-size:32px">✨</span>
    </div>
    <div style="font-family:var(--head);font-size:15px;font-weight:700;margin-bottom:6px">${headline}</div>
    <div id="ai-stage" style="font-size:12px;color:var(--text-2);margin-bottom:18px">${firstStage}</div>
    <div style="display:flex;flex-direction:column;gap:8px;max-width:400px;margin:0 auto">
      ${[1,2,3].map(()=>`<div class="ai-shimmer" style="height:48px;border-radius:var(--r-md)"></div>`).join('')}
    </div>
  </div>`;
}

function aiRunGenerate(){
  const s = _aiGenState;
  const refine = !!(s.lastFeedback && s.lastFeedback.trim());
  s.loading = true;
  s.loadingRefine = refine;
  aiRenderGenerateModal();
  const stages = refine
    ? ['📝 Reading your feedback…','🔧 Refining drafts…','✏️ Updating options & explanations…','✅ Almost ready…']
    : ['🔍 Reading your input…','🧠 Drafting questions…','✏️ Writing options & explanations…','✅ Almost ready…'];
  let si = 0;
  const stageT = setInterval(()=>{
    si++;
    const el = document.getElementById('ai-stage');
    if (el && stages[si]) el.textContent = stages[si];
    if (si >= stages.length-1) clearInterval(stageT);
  }, 600);

  aiGenerateQuestions({
    source:s.source, topic:s.topic, passage:s.passage, fileName:s.fileName, youtubeUrl:s.youtubeUrl,
    count:s.count, difficulty:s.difficulty, types:s.types,
    feedback: s.lastFeedback || ''
  }, (qs)=>{
    clearInterval(stageT);
    s.loading = false;
    s.generated = qs;
    s.selected = new Set(qs.map((_,i)=>i));
    s.feedback = ''; // clear input — banner shows lastFeedback
    aiRenderGenerateModal();
  });
}

function aiRegenerate(){
  // Capture the current feedback as the "applied" one before regenerating
  const fb = (document.getElementById('ai-feedback')?.value || _aiGenState.feedback || '').trim();
  _aiGenState.lastFeedback = fb;
  _aiGenState.feedback = fb; // keep in case we re-render before run
  _aiGenState.generated = null;
  _aiGenState.selected = new Set();
  aiRunGenerate();
}

function aiPreviewHTML(){
  const s = _aiGenState;
  const lastFb = s.lastFeedback || '';
  return `<div style="display:flex;flex-direction:column;gap:10px">
    ${lastFb ? `<div style="display:flex;align-items:center;gap:8px;padding:9px 12px;border:1.5px solid #6EE7B7;background:var(--green-l);border-radius:var(--r-md);font-size:12px;color:#065F46">
      <span style="font-size:14px">✨</span>
      <span><strong>Refined with your feedback:</strong> "${lastFb.replace(/"/g,'&quot;')}"</span>
    </div>` : ''}
    ${s.generated.map((q,i)=>{
      const sel = s.selected.has(i);
      const typeName = QW_TYPES.find(t=>t.id===q.type)?.name || q.type;
      const conf = Math.round(q._confidence*100);
      return `<div style="border:1.5px solid ${sel?'var(--coral)':'var(--border)'};background:${sel?'var(--coral-s)':'var(--surface)'};border-radius:var(--r-lg);padding:12px 14px;transition:all .12s">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;flex-wrap:wrap">
          ${s.context==='test' ? `<input type="checkbox" ${sel?'checked':''} onchange="aiToggleSelected(${i})" style="width:18px;height:18px;accent-color:var(--coral);cursor:pointer">` : ''}
          <span style="font-size:11px;font-weight:700;padding:2px 9px;border-radius:var(--r-pill);background:var(--coral-l);color:var(--coral-d)">${typeName}</span>
          <span style="font-size:11px;font-weight:700;padding:2px 9px;border-radius:var(--r-pill);background:var(--bg);color:var(--text-2)">${q.diff||'Medium'}</span>
          ${q._refined ? `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:#FEF3C7;color:#92400E;border:1px solid #FCD34D">✨ Refined</span>`:''}
          <span style="margin-left:auto;font-size:11px;color:var(--muted);display:flex;align-items:center;gap:4px"><span style="width:6px;height:6px;border-radius:50%;background:${conf>=85?'var(--green)':conf>=70?'var(--amber)':'var(--red)'}"></span>${conf}% confidence</span>
        </div>
        <div style="font-size:13.5px;font-weight:600;color:var(--text);line-height:1.5;margin-bottom:6px">${q.stem}</div>
        ${q.options ? `<div style="display:flex;flex-direction:column;gap:3px;margin-bottom:6px">
          ${q.options.map((o,oi)=>{
            const isC = Array.isArray(q.correct) ? q.correct.includes(oi) : q.correct===oi;
            return `<div style="font-size:12.5px;color:${isC?'#065F46':'var(--text-2)'};font-weight:${isC?'700':'500'};display:flex;align-items:center;gap:6px"><span style="font-family:var(--mono)">${String.fromCharCode(65+oi)}.</span> ${o} ${isC?'<span style="color:var(--green);margin-left:auto;font-weight:800">✓</span>':''}</div>`;
          }).join('')}
        </div>`:''}
        ${q.tfCorrect ? `<div style="font-size:12px;color:var(--text-2);margin-bottom:6px">Correct answer: <strong style="color:#065F46">${q.tfCorrect.toUpperCase()}</strong></div>`:''}
        ${q.blanks ? `<div style="font-size:12px;color:var(--text-2);margin-bottom:6px">Accepted: ${q.blanks.flat().join(', ')}</div>`:''}
        ${q.shortAnswers ? `<div style="font-size:12px;color:var(--text-2);margin-bottom:6px">Sample accepted answers: ${q.shortAnswers.join(' · ')}</div>`:''}
        <div style="font-size:11px;color:var(--muted);font-style:italic;border-top:1px dashed var(--border);padding-top:6px;margin-top:6px">💡 ${q.explanation}</div>
      </div>`;
    }).join('')}
    ${s.context==='test' ? `<div style="font-size:12px;color:var(--text-2);text-align:center;padding:8px">${s.selected.size} of ${s.generated.length} selected · uncheck to skip</div>`:''}
    ${aiFeedbackPanelHTML()}
  </div>`;
}

const AI_QUICK_FB = ['Make harder','Make easier','Add word problems','More variety','Shorter wording','Detailed explanations'];

function aiFeedbackPanelHTML(){
  const s = _aiGenState;
  const fb = s.feedback || '';
  return `<div style="border:1.5px dashed var(--coral);background:var(--coral-s);border-radius:var(--r-lg);padding:12px 14px;margin-top:6px">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
      <span style="font-size:13px;font-weight:700;color:var(--text);display:inline-flex;align-items:center;gap:6px">💬 Want to improve these?</span>
      <span style="font-size:11px;color:var(--muted)">Tell AI what to change, then click Regenerate</span>
    </div>
    <textarea id="ai-feedback" class="form-input" rows="2" style="resize:vertical;font-size:13px" placeholder="e.g. Make them harder · include 2 word problems · fewer about equivalent fractions · use only whole numbers…" oninput="_aiGenState.feedback=this.value">${fb.replace(/</g,'&lt;')}</textarea>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
      ${AI_QUICK_FB.map(q=>`<span onclick="aiAddQuickFeedback('${q.replace(/'/g,"\\'")}')" style="display:inline-flex;align-items:center;padding:4px 10px;font-size:11px;font-weight:700;border-radius:var(--r-pill);cursor:pointer;border:1.5px solid var(--border);background:var(--surface);color:var(--text-2);transition:all .12s" onmouseover="this.style.borderColor='var(--coral)';this.style.color='var(--coral-d)'" onmouseout="this.style.borderColor='var(--border)';this.style.color='var(--text-2)'">+ ${q}</span>`).join('')}
    </div>
  </div>`;
}

function aiAddQuickFeedback(phrase){
  const cur = (_aiGenState.feedback||'').trim();
  _aiGenState.feedback = cur ? (cur.replace(/[.;,]\s*$/,'') + '; ' + phrase) : phrase;
  const el = document.getElementById('ai-feedback');
  if (el) { el.value = _aiGenState.feedback; el.focus(); }
}

function aiToggleSelected(i){
  if (_aiGenState.selected.has(i)) _aiGenState.selected.delete(i);
  else _aiGenState.selected.add(i);
  aiRenderGenerateModal();
}

function aiAcceptGenerated(){
  const s = _aiGenState;
  if (!s.generated || !s.onAccept) { aiCloseGenerateModal(); return; }
  if (s.context==='test') {
    const picked = s.generated.filter((_,i)=>s.selected.has(i));
    s.onAccept(picked);
  } else {
    s.onAccept(s.generated[0]);
  }
  aiCloseGenerateModal();
}

/* ══ INLINE ASSIST TOOLBAR ══ */
function aiAssistToolbarHTML(){
  const showDistractor = (typeof QW !== 'undefined') && (QW.type==='mcq-sc' || QW.type==='mcq-mc');
  return `<div style="display:flex;align-items:center;gap:8px;padding:8px 12px;border:1.5px solid #FCD34D;background:linear-gradient(135deg,#FFFBEB,#FEF3C7);border-radius:var(--r-lg);margin-bottom:10px;flex-wrap:wrap">
    <span style="font-size:10px;font-weight:800;color:#92400E;text-transform:uppercase;letter-spacing:.08em;display:inline-flex;align-items:center;gap:5px"><span style="background:linear-gradient(135deg,var(--coral),var(--amber));color:#fff;width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px">✨</span> AI Assist</span>
    <button type="button" onclick="aiOpenRewriteMenu()" class="ai-pill">📚 Rewrite at grade level</button>
    <button type="button" onclick="aiOpenTranslateMenu()" class="ai-pill">🌐 Translate</button>
    ${showDistractor ? `<button type="button" onclick="aiOpenDistractorMenu()" class="ai-pill">🎯 Suggest a distractor</button>`:''}
    <button type="button" onclick="aiSuggestLOsForQuestion()" class="ai-pill">🎯 Suggest LOs</button>
    <span style="margin-left:auto;font-size:10px;color:#92400E;opacity:.8">New version saved — original kept</span>
  </div>`;
}

function _aiGetStemEl(){
  return document.getElementById('q-stem-input') || document.getElementById('q-fib-stem') || document.getElementById('q-mtf-context');
}
function _aiSetStem(text){
  if (typeof QW !== 'undefined') QW.stem = text;
  const el = _aiGetStemEl();
  if (el) { el.value = text; el.dispatchEvent(new Event('input',{bubbles:true})); }
}

function aiOpenRewriteMenu(){
  const stem = (_aiGetStemEl()?.value || (typeof QW!=='undefined'?QW.stem:'') || '').trim();
  if (!stem) { toast('Type the question first, then ask AI to rewrite it','info'); return; }
  aiOpenChoiceModal({
    title:'Rewrite at grade level', icon:'📚',
    sub:'AI rewrites the question in age-appropriate language. The original is preserved as v1.',
    choices: AI_GRADES.map(g => ({val:String(g), label:'Grade '+g, sub: g<=4?'Simpler vocabulary, shorter sentences':g>=7?'More technical phrasing':'Standard reading level'})),
    onPick: (g) => {
      aiToastBusy('Rewriting at Grade '+g+'…');
      aiRewriteAtLevel(stem, parseInt(g), (out) => {
        _aiSetStem(out);
        if (typeof renderQWizard==='function') renderQWizard();
        toast('✓ Rewritten at Grade '+g+' — saved as a new version','success');
      });
    }
  });
}

function aiOpenTranslateMenu(){
  const stem = (_aiGetStemEl()?.value || (typeof QW!=='undefined'?QW.stem:'') || '').trim();
  if (!stem) { toast('Type the question first, then ask AI to translate it','info'); return; }
  const isMCQ = (typeof QW !== 'undefined') && (QW.type==='mcq-sc' || QW.type==='mcq-mc');
  const subText = isMCQ
    ? 'AI translates the stem, every answer option, and the explanation to your chosen Indian language. The English original stays editable above; the translation appears side-by-side below.'
    : 'AI translates the stem and the explanation to your chosen Indian language. The English original stays editable above; the translation appears side-by-side below.';
  aiOpenChoiceModal({
    title:'Translate question', icon:'🌐',
    sub: subText,
    choices: AI_LANGS.map(l => ({val:l.code, label:l.label, sub:''})),
    onPick: (code) => {
      const langName = AI_LANGS.find(l=>l.code===code).label;
      aiToastBusy('Translating to '+langName+'…');
      // Persist current form values so we capture the latest content before translating
      if (typeof qPersistAll === 'function') qPersistAll();
      const liveStem = (_aiGetStemEl()?.value || QW.stem || '').trim();
      const liveOptions = isMCQ ? (QW.options||[]).slice() : [];
      const liveExplanation = (document.getElementById('q-explanation-input')?.value || QW.explanation || '').trim();
      aiTranslateAll({stem: liveStem, options: liveOptions, explanation: liveExplanation}, code, (parts) => {
        if (typeof QW !== 'undefined') {
          if (!QW.translations) QW.translations = {};
          QW.translations[code] = parts; // {stem, options, explanation}
        }
        if (typeof renderQWizard==='function') renderQWizard();
        const optCount = (parts.options||[]).filter(o=>o).length;
        const bits = ['stem'];
        if (optCount) bits.push(optCount + ' option' + (optCount>1?'s':''));
        if (parts.explanation) bits.push('explanation');
        toast('✓ '+langName+' added ('+bits.join(' + ')+') — shown side-by-side','success');
      });
    }
  });
}

function aiOpenDistractorMenu(){
  if (typeof QW==='undefined' || (QW.type!=='mcq-sc' && QW.type!=='mcq-mc')) return;
  const stem = (_aiGetStemEl()?.value || QW.stem || '').trim();
  if (!stem) { toast('Type the question stem first','info'); return; }
  if (QW.options.length >= 6 && QW.options.every(o=>o && o.trim())) { toast('Already at the 6-option max — remove one first','info'); return; }
  let m = document.getElementById('ai-choice-modal');
  if (m) m.remove();
  m = document.createElement('div');
  m.className = 'modal-overlay'; m.id = 'ai-choice-modal';
  document.body.appendChild(m);
  m.addEventListener('click', e=>{ if(e.target===m) m.remove(); });
  m.innerHTML = `<div class="modal" style="width:480px">
    <div class="modal-hdr">
      <div class="modal-title">🎯 Suggest a distractor</div>
      <button class="btn btn-ghost btn-sm" onclick="document.getElementById('ai-choice-modal').remove()">✕</button>
    </div>
    <div class="modal-body">
      <div style="font-size:13px;color:var(--text-2);margin-bottom:14px">Tell AI which student misconception to target. AI writes a wrong-answer option that captures that mistake — useful for catching students reasoning incorrectly in a specific way.</div>
      <div class="form-group">
        <label class="form-label">Misconception to target</label>
        <input class="form-input" id="ai-misc-input" placeholder="e.g. confuses perimeter with area, only compares numerators…" autofocus>
        <div style="font-size:11px;color:var(--muted);margin-top:6px">Try keywords: "order of operations", "perimeter for area", "numerator only", "partial simplification", "drops fractional part"</div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost btn-sm" onclick="document.getElementById('ai-choice-modal').remove()">Cancel</button>
      <button class="btn btn-coral" onclick="aiRunDistractor()">✨ Generate Distractor</button>
    </div>
  </div>`;
  m.classList.add('open');
}

function aiRunDistractor(){
  const m = document.getElementById('ai-choice-modal'); if (!m) return;
  const misc = (document.getElementById('ai-misc-input')?.value || '').trim();
  if (!misc) { toast('Describe the misconception first','info'); return; }
  m.querySelector('.modal-body').innerHTML = aiLoadingHTML();
  aiSuggestDistractor(QW.stem, misc, (text) => {
    if (typeof qPersistAll === 'function') qPersistAll();
    let idx = QW.options.findIndex(o => !o || !o.trim());
    if (idx === -1 && QW.options.length < 6) {
      QW.options.push('');
      QW.optionImages = QW.optionImages || [];
      QW.optionImages.push(null);
      idx = QW.options.length - 1;
    }
    if (idx === -1) { toast('No empty option slots — remove one first','info'); m.remove(); return; }
    QW.options[idx] = text;
    if (typeof renderQWizard==='function') renderQWizard();
    m.remove();
    toast('✓ Distractor added as Option '+String.fromCharCode(65+idx)+' — review & edit as needed','success');
  });
}

function aiOpenChoiceModal(opts){
  let m = document.getElementById('ai-choice-modal');
  if (m) m.remove();
  m = document.createElement('div');
  m.className = 'modal-overlay'; m.id = 'ai-choice-modal';
  document.body.appendChild(m);
  m.addEventListener('click', e=>{ if(e.target===m) m.remove(); });
  m.innerHTML = `<div class="modal" style="width:440px;max-height:90vh">
    <div class="modal-hdr">
      <div class="modal-title">${opts.icon} ${opts.title}</div>
      <button class="btn btn-ghost btn-sm" onclick="document.getElementById('ai-choice-modal').remove()">✕</button>
    </div>
    <div class="modal-body">
      <div style="font-size:13px;color:var(--text-2);margin-bottom:14px">${opts.sub}</div>
      <div style="display:flex;flex-direction:column;gap:6px">
        ${opts.choices.map(c=>`<div onclick="aiPickChoice('${c.val}')" style="padding:11px 14px;border:1.5px solid var(--border);border-radius:var(--r-md);cursor:pointer;display:flex;align-items:center;gap:10px;transition:all .12s" onmouseover="this.style.borderColor='var(--coral)';this.style.background='var(--coral-s)'" onmouseout="this.style.borderColor='var(--border)';this.style.background=''">
          <div style="flex:1"><div style="font-size:13px;font-weight:700">${c.label}</div>${c.sub?`<div style="font-size:11px;color:var(--muted);margin-top:1px">${c.sub}</div>`:''}</div>
          <span style="color:var(--coral);font-size:14px">→</span>
        </div>`).join('')}
      </div>
    </div>
  </div>`;
  m.classList.add('open');
  _aiChoiceCb = opts.onPick;
}

let _aiChoiceCb = null;
function aiPickChoice(val){
  const cb = _aiChoiceCb;
  document.getElementById('ai-choice-modal')?.remove();
  if (cb) cb(val);
}

function aiToastBusy(msg){ toast('✨ '+msg, 'info'); }

/* ══ AI HERO PANEL — used at top of Create Question step 1 ══ */
function aiCreateQuestionHeroHTML(){
  return `<div style="background:linear-gradient(135deg,#FFF8F5,#FFFBEB);border:1.5px solid var(--coral);border-radius:var(--r-xl);padding:18px;margin-bottom:18px">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
      <span style="background:linear-gradient(135deg,var(--coral),var(--amber));color:#fff;padding:4px 12px;border-radius:var(--r-pill);font-size:11px;font-weight:800">✨ AI</span>
      <div>
        <div style="font-family:var(--head);font-size:14px;font-weight:700">Start with AI — let AI draft a question for you</div>
        <div style="font-size:12px;color:var(--text-2);margin-top:2px">You always review before saving. Original drafts are kept.</div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
      <div onclick="aiHeroOpen('topic')" class="ai-hero-card">
        <div style="font-size:22px;margin-bottom:4px">🏷️</div>
        <div style="font-size:13px;font-weight:700">From a topic</div>
        <div style="font-size:11px;color:var(--text-2);margin-top:2px">Fractions, Area, Perimeter…</div>
      </div>
      <div onclick="aiHeroOpen('file')" class="ai-hero-card">
        <div style="font-size:22px;margin-bottom:4px">📄</div>
        <div style="font-size:13px;font-weight:700">From a PDF or image</div>
        <div style="font-size:11px;color:var(--text-2);margin-top:2px">Worksheet, textbook page</div>
      </div>
      <div onclick="aiHeroOpen('youtube')" class="ai-hero-card">
        <div style="font-size:22px;margin-bottom:4px">🎥</div>
        <div style="font-size:13px;font-weight:700">From YouTube</div>
        <div style="font-size:11px;color:var(--text-2);margin-top:2px">Paste a video link</div>
      </div>
    </div>
    <div style="text-align:center;font-size:11px;color:var(--muted);margin-top:10px">— or build a question manually below —</div>
  </div>`;
}

function aiHeroOpen(source){
  aiOpenGenerateModal({
    context:'question',
    onAccept: (q) => aiApplyToQuestionWizard(q),
  });
  // pre-set source after open
  setTimeout(()=>{ _aiGenState.source = source; aiRenderGenerateModal(); }, 0);
}

/* Apply a generated question into the QW wizard state and jump to Step 2 */
/* AI-suggest LOs (delegates to the curriculum module's picker) */
function aiSuggestLOsForQuestion(){
  const stem = (_aiGetStemEl()?.value || (typeof QW!=='undefined'?QW.stem:'') || '').trim();
  if (!stem) { toast('Type the question stem first, then ask AI to suggest LOs','info'); return; }
  if (typeof curriOpenAISuggest !== 'function') { toast('Curriculum module not loaded','error'); return; }
  curriOpenAISuggest({
    stem,
    currentTags: (typeof QW !== 'undefined') ? (QW.tags || []) : [],
    onAdd: (picked) => {
      if (typeof QW === 'undefined') return;
      QW.tags = QW.tags || [];
      picked.forEach(p => {
        if (!QW.tags.find(t => t.framework === p.framework && t.code === p.code)) QW.tags.push(p);
      });
      if (typeof renderQWizard === 'function') renderQWizard();
      toast('✓ '+picked.length+' Learning Outcome'+(picked.length===1?'':'s')+' applied','success');
    },
  });
}

function aiApplyToQuestionWizard(q){
  if (typeof QW === 'undefined' || !q) return;
  QW.type = q.type;
  QW.stem = q.stem || '';
  QW.translations = {}; // fresh draft starts with no translations
  QW.explanation = q.explanation || '';
  QW.topic = q.topic || QW.topic;
  QW.difficulty = q.diff || QW.difficulty;
  if (q.options) {
    QW.options = q.options.slice();
    QW.optionImages = q.options.map(()=>null);
    if (Array.isArray(q.correct)) QW.correct = new Set(q.correct);
    else QW.correct = new Set([q.correct]);
  }
  if (q.tfCorrect) QW.tfCorrect = q.tfCorrect;
  if (q.blanks) QW.blanks = q.blanks.map(arr => ({accepted:arr.slice(), newVal:''}));
  if (q.shortAnswers) QW.shortAnswers = q.shortAnswers.slice();
  QW.step = 2; // jump to authoring with prefilled content
  if (typeof renderQWizard === 'function') renderQWizard();
  toast('✨ AI drafted your question — review and tweak as needed','success');
}
