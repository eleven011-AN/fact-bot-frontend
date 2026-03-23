import re
import json
import requests
from concurrent.futures import ThreadPoolExecutor

def free_translate(text, target_lang):
    if target_lang == 'en': return text
    try:
        url = 'https://translate.googleapis.com/translate_a/single'
        res = requests.get(url, params={'client':'gtx','sl':'en','tl':target_lang,'dt':'t','q':text}, timeout=10)
        data = res.json()
        if data and data[0]:
            return "".join([x[0] for x in data[0]])
    except Exception as e:
        print(f"Error for {target_lang}: {e}")
    return text

file_path = r'C:\Users\Akash B R\Desktop\Fact-checking app\frontend\src\i18n\translations.js'

with open(file_path, 'r', encoding='utf-8') as f:
    js_content = f.read()

# Extract 'en' block mapping
en_match = re.search(r'en:\s*\{([^}]*)\}', js_content)
if not en_match:
    print("No en block found")
    exit(1)

en_block = en_match.group(1)
base_map = {}
for line in en_block.split(','):
    line = line.strip()
    if ':' in line:
        k, v = line.split(':', 1)
        k = k.strip().strip('"').strip("'")
        v = v.strip().strip('"').strip("'")
        if k and v:
            base_map[k] = v

LANG_CODES = ['af', 'sq', 'ar', 'bn', 'bg', 'ca', 'zh', 'hr', 'cs', 'da', 
              'nl', 'et', 'fi', 'fr', 'de', 'el', 'gu', 'he', 'hi', 'hu', 
              'id', 'it', 'ja', 'kn', 'ko', 'lv', 'lt', 'ms', 'ml', 'mr', 
              'ne', 'no', 'or', 'fa', 'pl', 'pt', 'pa', 'ro', 'ru', 'sr', 
              'sk', 'sl', 'es', 'sw', 'sv', 'ta', 'te', 'th', 'tr', 'uk', 
              'ur', 'vi', 'cy']

# The keys we want to translate (based on our translations.js structure)
TRANSLATIONS = {
    "verifyBtn": "Verify Claim",
    "newVerify": "Verify New Claim",
    "verify": "Verify",
    "history": "History",
    "back": "Back",
    "rawText": "Raw Text",
    "urlTab": "URL",
    "readAll": "Read All",
    "stopReading": "Stop Reading",
    "readBtn": "Read",
    "ttsOn": "TTS On",
    "ttsOff": "TTS Off",
    "diagnosticReport": "Diagnostic Report",
    "processing": "Processing",
    "extractClaims": "Extract Claims",
    "searchEvidence": "Search Evidence",
    "verifyTruth": "Verify Truth",
    "noHistory": "No history yet. Run a verification to see it here.",
    "verificationHistory": "Verification History",
    "clearAll": "Clear All",
    "tryExamples": "Try these examples",
    "searchLang": "Search language…",
    "heroTitle": "What's actually true?",
    "heroLive": "Live Intelligence Engine",
    "heroPara": "Our autonomous AI agents search the live web to retrieve verified evidence.",
    "analysingClaim": "Analysing your claim…",
    "agentsWorking": "Agents are working in real time",
    "verificationFailed": "Verification Failed",
    "claimsProcessed": "claims processed",
    "pipelineCompleted": "Pipeline Completed",
    "aiReasoning": "AI Reasoning",
    "liveWebEvidence": "Live Web Evidence",
    "noSources": "No sources retrieved for this claim.",
    "claim": "Claim",
    "confidence": "Confidence",
    "claims": "Claims",
    "verifiedTrue": "Verified True",
    "debunked": "Debunked",
    "avgConfidence": "Avg. Confidence",
    "inputPlaceholderText": "Paste article text or type a claim to verify...",
    "inputPlaceholderUrl": "https://news-article-url.com",
    "intelligenceSweep": "Intelligence Sweep in Progress",
    "noEvidence": "No Evidence Found",
    "quotaExceeded": "API Quota Exceeded. You have reached Gemini's free tier limit. Please try again in a minute.",
    # New keys for Profile Drawer and Layouts
    "appLayout": "App Layout",
    "personalization": "Personalization",
    "apps": "Apps",
    "account": "Account",
    "workspace": "Workspace",
    "upgradePlus": "Upgrade to Plus",
    "parentalControls": "Parental Controls",
    "email": "Email",
    "phoneNumber": "Phone Number",
    "appearance": "Appearance",
    "accentColor": "Accent Color",
    "generalLanguage": "General (Language)",
    "voice": "Voice",
    "dataControls": "Data Controls",
    "security": "Security",
    "reportBug": "Report Bug",
    "about": "About",
    "logout": "Log Out",
    "aiDetector": "AI Content Detector",
    "aiDetectorDesc": "Paste text below to analyze whether it was written by an AI or a human.",
    "analyzeText": "Analyze Text",
    "analyzing": "Analyzing…",
    "likelyAi": "Likely AI-Generated",
    "possiblyAi": "Possibly AI-Assisted",
    "likelyHuman": "Likely Human-Written",
    "disclaimer": "This is an indicative analysis. For critical decisions, use dedicated AI detection tools."
}

def process_lang(lang):
    if f'{lang}: {{' in js_content:
        return lang, None # Already translated
    
    print(f"Translating for {lang}...")
    lang_map = {}
    for k, v in base_map.items():
        lang_map[k] = free_translate(v, lang).replace('"', '\\"')
    
    kv_pairs = []
    for k, v in lang_map.items():
        kv_pairs.append(f'{k}: "{v}"')
        
    res = f"  {lang}: {{\n    " + ",\n    ".join(kv_pairs) + "\n  },\n"
    return lang, res

new_blocks = {}
with ThreadPoolExecutor(max_workers=10) as executor:
    results = executor.map(process_lang, LANG_CODES)
    for lang, block in results:
        if block:
            new_blocks[lang] = block

if new_blocks:
    # Insert new blocks right before the fallback comment
    insertion_point = js_content.find('// For unlisted language codes')
    if insertion_point != -1:
        insert_text = "\n".join(new_blocks.values())
        js_content = js_content[:insertion_point] + insert_text + js_content[insertion_point:]
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(js_content)
        print("Updated translations.js successfully!")
    else:
        print("Could not find insertion point.")
else:
    print("All languages already translated or no blocks generated.")
