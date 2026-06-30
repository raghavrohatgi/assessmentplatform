/* ══ MCQ LANGUAGES — registry + label helpers ══
   Per direction 2026-05-15, bilingual translation is a separate workflow (Translate
   screen, AI-drafted, human-reviewed) — NOT part of MCQ authoring. This file used to
   include pair-add/remove/sync logic in the MCQ author; that has moved to translate.js.
   What remains is just the language registry and the two label helpers, used by both
   the MCQ author (validation reason codes) and the Translate screen. */

const MCQ_LANGUAGES = [
  { code:'en-IN', label:'English (India)', native:'English'      },
  { code:'hi-IN', label:'Hindi',           native:'हिन्दी'        },
  { code:'mr-IN', label:'Marathi',         native:'मराठी'         },
  { code:'ta-IN', label:'Tamil',           native:'தமிழ்'          },
  { code:'te-IN', label:'Telugu',          native:'తెలుగు'         },
  { code:'kn-IN', label:'Kannada',         native:'ಕನ್ನಡ'          },
  { code:'ml-IN', label:'Malayalam',       native:'മലയാളം'        },
  { code:'bn-IN', label:'Bengali',         native:'বাংলা'          },
  { code:'gu-IN', label:'Gujarati',        native:'ગુજરાતી'        },
  { code:'pa-IN', label:'Punjabi',         native:'ਪੰਜਾਬੀ'         },
  { code:'ur-IN', label:'Urdu',            native:'اردو'           },
];

function mcqLanguageLabel(code) {
  const lang = MCQ_LANGUAGES.find(l => l.code === code);
  return lang ? `${lang.native} (${lang.label.replace(/ \(India\)$/, '')})` : code;
}
function mcqLanguageShort(code) {
  const lang = MCQ_LANGUAGES.find(l => l.code === code);
  return lang ? lang.label.replace(/ \(India\)$/, '') : code;
}
function mcqLanguageNative(code) {
  const lang = MCQ_LANGUAGES.find(l => l.code === code);
  return lang ? lang.native : code;
}
