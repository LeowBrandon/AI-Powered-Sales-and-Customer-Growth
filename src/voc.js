// Opportunity 3: Bilingual EN/BM/Manglish Voice-of-Customer & Retention Triage Agent.
// Classifies anonymized English, Bahasa Melayu, and Malaysian code-switched reviews
// using a local Multinomial Naive Bayes classifier + negation-aware bigram extractor
// + deterministic zero-miss Food Safety P0 escalation guardrail.
// Estimates 30-day repeat-visit revenue at risk and generates bilingual ops playbooks.

import { rng } from './sim.js'

export const VOC_CATEGORIES = [
  'Food Safety & Hygiene',
  'Wait Time & App Pickup',
  'Food Quality & Temp',
  'Delivery Packaging',
  'Menu & Value Insight',
  'Service & Brand Love',
]

// Deterministic zero-miss safety triggers (EN + BM) audited independently of ML classifier.
const SAFETY_PATTERNS = [
  /\b(raw|undercooked|mentah|darah|bloody)\b/i,
  /\b(hair|rambut|insect|lipas|cockroach|lalat|fly|plastic|plastik|glass|kaca|foreign object)\b/i,
  /\b(food poisoning|keracunan|sakit perut|diarrhea|cirit|vomit|muntah|spoiled|basi|expired|busuk|mold|berkulat)\b/i,
  /\b(allergy|allergic|alergi|cross.?contamination)\b/i,
]

const BM_MARKERS = new Set([
  'tapi', 'sangat', 'sedap', 'lambat', 'tunggu', 'sejuk', 'panas', 'lembik', 'tumpah',
  'bocor', 'pekerja', 'staf', 'mesra', 'mahal', 'murah', 'berbaloi', 'tak', 'tidak',
  'kurang', 'masa', 'minit', 'jam', 'kedai', 'cawangan', 'ayam', 'daging', 'aiskrim',
  'cair', 'mentah', 'basi', 'busuk', 'rambut', 'lipas', 'muntah', 'sakit', 'perut',
  'terbaik', 'padu', 'mantap', 'cepat', 'pantas', 'order', 'cakap', 'tunjuk', 'lambat',
  'gila', 'je', 'lah', 'ni', 'tu', 'buat', 'bagi', 'sampai', 'hilang', 'lupa', 'terima',
  'kasih', 'suka', 'rindu', 'tambah', 'pilihan', 'kombo', 'harga', 'pedas', 'rangup',
])

const EN_MARKERS = new Set([
  'wait', 'waited', 'minutes', 'app', 'pickup', 'collection', 'slow', 'queue', 'line',
  'cold', 'soggy', 'melted', 'warm', 'crispy', 'fresh', 'delicious', 'amazing', 'great',
  'friendly', 'staff', 'clean', 'fast', 'delivery', 'rider', 'spilled', 'leaked',
  'missing', 'packaging', 'bag', 'expensive', 'price', 'bundle', 'menu', 'spicy', 'add',
  'wish', 'raw', 'hair', 'poisoning', 'spoiled', 'stomach', 'burger', 'fries', 'waffle',
  'float', 'chicken', 'coney', 'mug', 'service', 'order', 'outlet', 'drive', 'thru',
])

const NEGATORS = new Set(['not', 'no', 'never', 'hardly', 'barely', 'tak', 'tidak', 'tiada', 'bukan', 'kurang'])

const POSITIVE_CUES = new Set([
  'great', 'amazing', 'delicious', 'crispy', 'fresh', 'frosty', 'friendly', 'fast', 'quick',
  'clean', 'love', 'loved', 'best', 'perfect', 'classic', 'nostalgic', 'sedap', 'terbaik',
  'padu', 'mantap', 'mesra', 'cepat', 'pantas', 'rangup', 'sejuk', 'bersih', 'suka',
])

const NEGATIVE_CUES = new Set([
  'slow', 'waited', 'long', 'delay', 'confusing', 'wrong', 'cold', 'soggy', 'melted', 'flat',
  'dry', 'stale', 'spilled', 'leaked', 'missing', 'crushed', 'rude', 'dirty', 'raw', 'spoiled',
  'hair', 'cockroach', 'poisoning', 'expensive', 'lambat', 'tunggu', 'lembik', 'cair', 'tumpah',
  'bocor', 'hilang', 'mentah', 'basi', 'busuk', 'mahal', 'kotor', 'kecewa', 'teruk', 'gila',
])

const PLAYBOOKS = {
  'Food Safety & Hygiene': {
    severity: 'P0 Safety',
    repeatRiskRm: 120,
    owner: 'QA Lead & Area Manager (Immediate Escalation)',
    actionEn: 'Quarantine batch immediately, run 2-hour outlet hygiene & core-temp audit, log QA incident.',
    actionMs: 'Kuarantin kumpulan produk segera, lakukan audit kebersihan & suhu teras dalam 2 jam.',
    growthTag: 'Compliance & Brand Trust Protection',
  },
  'Wait Time & App Pickup': {
    severity: 'P1 High',
    repeatRiskRm: 48,
    owner: 'Store Operations & Digital App Team',
    actionEn: 'Sync app pickup ETA with live kitchen station load; throttle slow items (>30s) during lunch peak.',
    actionMs: 'Selaraskan ETA aplikasi dengan beban dapur masa nyata; hadkan item lambat waktu puncak.',
    growthTag: 'Throughput & Conversion Recovery',
  },
  'Food Quality & Temp': {
    severity: 'P1 High',
    repeatRiskRm: 42,
    owner: 'Kitchen Lead & Equipment Maintenance',
    actionEn: 'Audit fryer oil hold timers, mug chiller temp (-4°C target), and waffle batch freshness.',
    actionMs: 'Semak pemasa penggoreng, suhu penyejuk mug (-4°C) dan kesegaran adunan wafel.',
    growthTag: 'Signature Product Consistency',
  },
  'Delivery Packaging': {
    severity: 'P1 High',
    repeatRiskRm: 45,
    owner: 'Delivery Ops & Packaging Lead',
    actionEn: 'Enable Float v2 Delivery Melt Guard for soft-serve; enforce cup-seal double-lid checklist.',
    actionMs: 'Aktifkan Perlindungan Cair Penghantaran Float v2; kuatkuasa senarai semak penutup cawan.',
    growthTag: 'Aggregator Margin & Rating Protection',
  },
  'Menu & Value Insight': {
    severity: 'P2 Insight',
    repeatRiskRm: 18,
    owner: 'Menu Innovation & Growth Team',
    actionEn: 'Log recurring menu request (spicy/local flavour or sharing bundle) for next LTO test.',
    actionMs: 'Rekod permintaan menu berulang (perisa pedas/tempatan atau set kongsi) untuk ujian LTO.',
    growthTag: 'New Product & Bundle Opportunity',
  },
  'Service & Brand Love': {
    severity: 'P3 Positive',
    repeatRiskRm: 0,
    owner: 'Outlet Manager & Recognition Program',
    actionEn: 'Share praise with outlet crew; spotlight highlighted signature pairing in hero slot tests.',
    actionMs: 'Kongsi pujian bersama kru cawangan; tonjolkan padanan kegemaran dalam slot utama.',
    growthTag: 'Advocacy & Organic Retention',
  },
}

export function tokenize(text) {
  const clean = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!clean) return []
  const words = clean.split(' ')
  const tokens = []
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    tokens.push(w)
    if (i > 0 && NEGATORS.has(words[i - 1])) {
      tokens.push('NOT_' + w)
    }
    if (i + 1 < words.length) {
      tokens.push(w + '_' + words[i + 1])
    }
  }
  return tokens
}

export function detectLanguage(text) {
  const words = String(text || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
  let bm = 0
  let en = 0
  for (const w of words) {
    if (BM_MARKERS.has(w)) bm++
    if (EN_MARKERS.has(w)) en++
  }
  if (bm >= 2 && en >= 2) return 'Manglish (EN+BM)'
  if (bm > en && bm >= 1) return 'Bahasa Melayu'
  return 'English'
}

// Curated templates for deterministic synthetic bilingual train/test corpus generation.
// Strictly separate seeds generate training vs held-out evaluation splits.
const CORPUS_TEMPLATES = {
  'Food Safety & Hygiene': [
    ['Found {issue} in my {item} at {outlet}, totally unacceptable hygiene', { issue: ['raw chicken', 'a hair', 'piece of plastic', 'undercooked meat'], item: ['Golden Aroma Chicken', 'Mozza Burger', 'Beef Coney'], outlet: ['KL Mall', 'PJ Drive-Thru', 'Subang'] }],
    ['Ayam {item} masih {issue}, sakit perut lepas makan di {outlet}', { item: ['Golden Aroma', 'goreng'], issue: ['mentah dan berdarah', 'basi dan busuk', 'ada rambut'], outlet: ['cawangan KL', 'PJ', 'Penang'] }],
    ['Had stomach ache and food poisoning symptoms after {item}, smelled {issue}', { item: ['chicken set', 'coney', 'waffle'], issue: ['spoiled', 'sour and expired', 'stale and moldy'] }],
    ['Jumpa {issue} dalam {item} masa {period}, tolong audit kebersihan dapur segera', { issue: ['lipas kecil', 'plastik', 'rambut'], item: ['burger', 'kentang', 'cawan RB'], period: ['lunch', 'makan malam'] }],
  ],
  'Wait Time & App Pickup': [
    ['Ordered on A&W app for {period} pickup at {outlet} but waited {mins} minutes in queue', { period: ['lunch', 'dinner', 'afternoon'], outlet: ['KL Mall', 'Subang', 'PJ'], mins: ['25', '30', '35'] }],
    ['App showed {eta} mins collection time, ended up waiting {mins} mins — very confusing pickup status', { eta: ['8', '10'], mins: ['25', '40'] }],
    ['Waffle sedap tapi tunggu {mins} minit masa {period}, app cakap {eta} minit je', { mins: ['20', '25', '30'], period: ['lunch', 'peak hour', 'hujung minggu'], eta: ['5', '10'] }],
    ['Drive-thru queue moved super {speed} at {outlet}, waited {mins} mins just for {item}', { speed: ['slow', 'slowly'], outlet: ['PJ Drive-Thru', 'JB R&R'], mins: ['20', '28'], item: ['coney and RB', 'Mozza set'] }],
  ],
  'Food Quality & Temp': [
    ['{item} was {defect} at {outlet}, normally A&W serves it much better', { item: ['Curly Fries', 'Onion Rings', 'Mozza Burger', 'Golden Aroma Chicken'], defect: ['cold and soggy', 'lukewarm and dry', 'not crispy at all', 'stale'] , outlet: ['KL Mall', 'Penang', 'Subang'] }],
    ['RB mug was {defect} and {item} tasted flat today', { defect: ['not frosty', 'warm instead of ice cold', 'barely chilled'], item: ['RB Float', 'root beer'] }],
    ['{item} hari ni {defect}, kurang sedap banding biasa', { item: ['Kentang berlingkar', 'Wafel aiskrim', 'Ayam goreng', 'RB Float'], defect: ['sejuk dan lembik', 'tak rangup langsung', 'kurang sejuk dan cair', 'agak kering'] }],
    ['Ice cream waffle arrived {defect} even for dine-in, batter tasted overcooked', { defect: ['cold and rubbery', 'warm with melted scoop', 'not fresh'] }],
  ],
  'Delivery Packaging': [
    ['Ordered via {app} and my {item} arrived completely {defect} in the paper bag', { app: ['GrabFood', 'Foodpanda', 'delivery'], item: ['RB Float', 'Vanilla Cone', 'Ice Cream Waffle', 'A&W RB'], defect: ['melted', 'spilled everywhere', 'leaked through the lid', 'crushed'] }],
    ['{item} tumpah dan {defect} masa rider sampai, pembungkusan penghantaran perlu dibaiki', { item: ['RB Float', 'Air A&W RB', 'Wafel aiskrim'], defect: ['bocor dalam beg', 'cair habis', 'pecah penutup'] }],
    ['Delivery rider was fine but outlet forgot my {item} and fries were soggy in sealed plastic', { item: ['Curly Fries', 'Onion Rings', 'Vanilla Cone'] }],
    ['Order delivery {app} {defect}, hilang {item} dari bungkusan', { app: ['GrabFood', 'Foodpanda'], defect: ['air bocor habis', 'aiskrim cair total'], item: ['kentang', 'sos cili', 'gegelang bawang'] }],
  ],
  'Menu & Value Insight': [
    ['Would love a {idea} on the A&W Malaysia menu — would order it every {period}!', { idea: ['spicy sambal chicken coney', 'kopi float or teh tarik float', 'sharing family waffle bundle', 'salted egg curly fries'], period: ['lunch', 'afternoon', 'weekend'] }],
    ['Harap A&W tambah pilihan {idea} atau {combo} untuk {period}', { idea: ['ayam pedas tempatan', 'wafel pandan gula melaka', 'set kongsi dua orang'], combo: ['kombo petang berbaloi', 'menu nasi atau wrap'], period: ['makan tengah hari', 'minum petang'] }],
    ['Prices feel a bit high for solo {item}, wish there was a clearer {idea} pairing suggestion', { item: ['Mozza Burger', 'Chicken meal'], idea: ['value buddy meal', 'afternoon snack pairing', 'coney + float combo'] }],
    ['Suka RB Float tapi kalau ada {idea} dengan harga berbaloi mesti ramai repeat', { idea: ['pilihan kurang manis', 'set wafel dan kopi', 'kombo pelajar'] }],
  ],
  'Service & Brand Love': [
    ['Staff at {outlet} were super {adj}! {item} was {quality} and brought back childhood memories', { outlet: ['PJ Drive-Thru', 'KL Mall', 'Penang'], adj: ['friendly and attentive', 'fast and polite', 'welcoming'], item: ['RB Float in frosty mug', 'Mozza Burger and Curly Fries', 'Ice Cream Waffle'], quality: ['ice cold and delicious', 'piping hot and crispy', 'freshly made'] }],
    ['Staf di {outlet} sangat {adj}, servis {speed} dan {item} memang {quality}!', { outlet: ['PJ Drive-Thru', 'cawangan Subang', 'JB R&R'], adj: ['mesra dan membantu', 'sopan dan cekap'], speed: ['pantas', 'cepat gila'], item: ['RB Float', 'Coney Daging', 'Wafel Aiskrim'], quality: ['padu dan sedap', 'terbaik dan segar', 'mantap'] }],
    ['Clean outlet, quick counter service, {item} hit the spot on a hot Malaysian afternoon', { item: ['RB Float and Coney', 'Vanilla Cone and Curly Fries', 'Golden Aroma Chicken'] }],
    ['Terbaik A&W! {item} sentiasa {quality}, mesti datang lagi hujung minggu ni', { item: ['Mug RB sejuk', 'Burger Mozza dan kentang', 'Wafel panas'], quality: ['segar dan rangup', 'sedap macam dulu', 'berbaloi'] }],
  ],
}

// Real-world noise phrases appended randomly to evaluate robustness on mixed/code-switched prose.
const NOISE_SUFFIXES = [
  '',
  '',
  ' Overall okay lah.',
  ' Please look into this.',
  ' Tolong perbaiki ya.',
  ' Thanks team.',
  ' Visited with family.',
  ' Makan dengan kawan pejabat.',
]

export function generateVocCorpus(countPerClass, seed) {
  const r = rng(seed)
  const one = (xs) => xs[Math.floor(r() * xs.length)]
  const rows = []
  for (const cat of VOC_CATEGORIES) {
    const templates = CORPUS_TEMPLATES[cat]
    for (let i = 0; i < countPerClass; i++) {
      const [tpl, slots] = templates[i % templates.length]
      let text = tpl
      for (const [k, vals] of Object.entries(slots)) {
        text = text.replace('{' + k + '}', one(vals))
      }
      text += one(NOISE_SUFFIXES)
      const sentiment =
        cat === 'Service & Brand Love'
          ? 'Positive'
          : cat === 'Menu & Value Insight'
            ? (text.includes('high') || text.includes('mahal') ? 'Mixed' : 'Mixed')
            : text.includes('sedap tapi') || text.includes('fine but')
              ? 'Mixed'
              : 'Negative'
      rows.push({
        text,
        category: cat,
        sentiment,
        isSafety: cat === 'Food Safety & Hygiene',
      })
    }
  }
  return rows
}

// Multinomial Naive Bayes classifier trained deterministically on synthetic bilingual corpus.
class VocClassifier {
  constructor() {
    this.vocab = new Set()
    this.classCounts = {}
    this.tokenCounts = {}
    this.totalTokens = {}
    this.totalDocs = 0
  }

  fit(docs) {
    for (const cat of VOC_CATEGORIES) {
      this.classCounts[cat] = 0
      this.tokenCounts[cat] = new Map()
      this.totalTokens[cat] = 0
    }
    for (const doc of docs) {
      const cat = doc.category
      this.classCounts[cat]++
      this.totalDocs++
      for (const tok of tokenize(doc.text)) {
        this.vocab.add(tok)
        const m = this.tokenCounts[cat]
        m.set(tok, (m.get(tok) || 0) + 1)
        this.totalTokens[cat]++
      }
    }
    return this
  }

  predict(text) {
    const tokens = tokenize(text)
    const V = Math.max(1, this.vocab.size)
    const alpha = 0.6 // Lidstone smoothing
    const logProbs = {}
    let maxLog = -Infinity

    for (const cat of VOC_CATEGORIES) {
      let lp = Math.log((this.classCounts[cat] + 1) / (this.totalDocs + VOC_CATEGORIES.length))
      const denom = this.totalTokens[cat] + alpha * V
      const m = this.tokenCounts[cat]
      for (const tok of tokens) {
        if (!this.vocab.has(tok)) continue
        lp += Math.log(((m.get(tok) || 0) + alpha) / denom)
      }
      logProbs[cat] = lp
      if (lp > maxLog) maxLog = lp
    }

    let sumExp = 0
    const probs = {}
    for (const cat of VOC_CATEGORIES) {
      const e = Math.exp(logProbs[cat] - maxLog)
      probs[cat] = e
      sumExp += e
    }
    let bestCat = VOC_CATEGORIES[0]
    let bestProb = -1
    for (const cat of VOC_CATEGORIES) {
      probs[cat] /= sumExp
      if (probs[cat] > bestProb) {
        bestProb = probs[cat]
        bestCat = cat
      }
    }
    return { category: bestCat, confidence: bestProb, probs }
  }
}

// Train deterministically on seed 5101 (separate from held-out benchmark seed 9109!)
const trainedClassifier = new VocClassifier().fit(generateVocCorpus(80, 5101))

export function analyzeReview(text, outlet = 'Selected Outlet') {
  const t0 = performance.now()
  const raw = String(text || '').trim()
  const trace = []
  const lang = detectLanguage(raw)
  trace.push({ tool: 'LangDetect', message: `Detected ${lang} (${raw.length} chars, anonymized).` })

  // Step 1: Deterministic Zero-Miss Safety Guardrail
  const safetyHit = SAFETY_PATTERNS.some((re) => re.test(raw))
  // Step 2: Bilingual Naive Bayes Classification
  const ml = trainedClassifier.predict(raw)

  let category = ml.category
  let confidence = ml.confidence
  let safetyEscalated = false

  if (safetyHit) {
    category = 'Food Safety & Hygiene'
    confidence = Math.max(0.985, ml.probs['Food Safety & Hygiene'] || 0.985)
    safetyEscalated = true
    trace.push({
      tool: 'SafetyGuardrail',
      message: 'Triggered P0 Food Safety & Hygiene escalation rule (zero-miss protocol).',
    })
  } else {
    trace.push({
      tool: 'BilingualNB',
      message: `Classified as "${category}" (${(confidence * 100).toFixed(1)}% posterior).`,
    })
  }

  // Step 3: Sentiment & Negation Scoring
  const tokens = tokenize(raw)
  let pos = 0
  let neg = 0
  for (const tok of tokens) {
    if (tok.startsWith('NOT_')) {
      const base = tok.slice(4)
      if (POSITIVE_CUES.has(base)) neg += 1.4
      if (NEGATIVE_CUES.has(base)) pos += 0.8
    } else {
      if (POSITIVE_CUES.has(tok)) pos += 1
      if (NEGATIVE_CUES.has(tok)) neg += 1
    }
  }
  let sentiment = 'Mixed'
  if (safetyEscalated || category === 'Food Safety & Hygiene') sentiment = 'Negative'
  else if (category === 'Service & Brand Love' && neg === 0) sentiment = 'Positive'
  else if (pos > 0 && neg > 0) sentiment = 'Mixed'
  else if (neg > pos) sentiment = 'Negative'
  else if (pos > neg) sentiment = 'Positive'

  const playbook = PLAYBOOKS[category]
  trace.push({
    tool: 'TriagePlanner',
    message: `Assigned ${playbook.severity} · est. RM ${playbook.repeatRiskRm} 30-day repeat-visit risk · routed to ${playbook.owner}.`,
  })

  return {
    text: raw,
    outlet,
    language: lang,
    category,
    confidence,
    sentiment,
    severity: playbook.severity,
    safetyEscalated,
    repeatRiskRm: playbook.repeatRiskRm,
    owner: playbook.owner,
    actionEn: playbook.actionEn,
    actionMs: playbook.actionMs,
    growthTag: playbook.growthTag,
    probs: ml.probs,
    latencyMs: performance.now() - t0,
    trace,
  }
}

// Curated anonymized Malaysian multi-outlet review feed for interactive demo & batch triage.
export const SAMPLE_REVIEWS = [
  {
    id: 'rev-1',
    outlet: 'KL Mall',
    date: '2026-12-15',
    text: 'Waffle sedap tapi tunggu 25 minit masa lunch, app cakap 10 minit je.',
  },
  {
    id: 'rev-2',
    outlet: 'Subang Transit',
    date: '2026-12-15',
    text: 'Ordered via GrabFood and my RB Float arrived completely melted and leaked through the lid.',
  },
  {
    id: 'rev-3',
    outlet: 'PJ Drive-Thru',
    date: '2026-12-14',
    text: 'Staf di PJ Drive-Thru sangat mesra dan cekap, servis pantas dan RB Float memang padu!',
  },
  {
    id: 'rev-4',
    outlet: 'Penang Mall',
    date: '2026-12-14',
    text: 'Curly Fries were cold and soggy at Penang Mall, RB mug was not frosty today.',
  },
  {
    id: 'rev-5',
    outlet: 'JB Highway R&R',
    date: '2026-12-13',
    text: 'Harap A&W tambah pilihan wafel pandan gula melaka atau kombo petang berbaloi untuk minum petang.',
  },
  {
    id: 'rev-6',
    outlet: 'KL Mall',
    date: '2026-12-13',
    text: 'Found raw chicken inside my Golden Aroma Chicken set at KL Mall — unacceptable food hygiene.',
  },
  {
    id: 'rev-7',
    outlet: 'Subang Transit',
    date: '2026-12-12',
    text: 'App showed 8 mins collection time, ended up waiting 30 mins — very confusing pickup status.',
  },
  {
    id: 'rev-8',
    outlet: 'PJ Drive-Thru',
    date: '2026-12-12',
    text: 'Would love a spicy sambal chicken coney on the A&W Malaysia menu — would order it every lunch!',
  },
  {
    id: 'rev-9',
    outlet: 'Penang Mall',
    date: '2026-12-11',
    text: 'Order delivery Foodpanda air bocor habis, hilang kentang dari bungkusan.',
  },
  {
    id: 'rev-10',
    outlet: 'JB Highway R&R',
    date: '2026-12-11',
    text: 'Clean outlet, quick counter service, RB Float and Coney hit the spot on a hot Malaysian afternoon.',
  },
]

export function summarizeBatch(reviews = SAMPLE_REVIEWS) {
  const analyzed = reviews.map((r) => ({ ...r, analysis: analyzeReview(r.text, r.outlet) }))
  const byCategory = {}
  for (const cat of VOC_CATEGORIES) {
    byCategory[cat] = { category: cat, count: 0, riskRm: 0, severity: PLAYBOOKS[cat].severity }
  }
  let totalRiskRm = 0
  let safetyAlerts = 0
  for (const item of analyzed) {
    const a = item.analysis
    byCategory[a.category].count++
    byCategory[a.category].riskRm += a.repeatRiskRm
    totalRiskRm += a.repeatRiskRm
    if (a.safetyEscalated) safetyAlerts++
  }
  const pareto = Object.values(byCategory)
    .filter((c) => c.count > 0)
    .sort((a, b) => b.riskRm - a.riskRm || b.count - a.count)
  return { analyzed, pareto, totalRiskRm, safetyAlerts }
}

// Held-out 300-review bilingual benchmark (50 per class, independent seed 9109).
export function evaluateVocBenchmark(perClass = 50, seed = 9109) {
  const testDocs = generateVocCorpus(perClass, seed)
  const tp = Object.fromEntries(VOC_CATEGORIES.map((c) => [c, 0]))
  const fp = Object.fromEntries(VOC_CATEGORIES.map((c) => [c, 0]))
  const fn = Object.fromEntries(VOC_CATEGORIES.map((c) => [c, 0]))

  let correct = 0
  let safetyTotal = 0
  let safetyCaught = 0
  const t0 = performance.now()

  for (const doc of testDocs) {
    const pred = analyzeReview(doc.text)
    if (pred.category === doc.category) {
      correct++
      tp[doc.category]++
    } else {
      fp[pred.category]++
      fn[doc.category]++
    }
    if (doc.isSafety) {
      safetyTotal++
      if (pred.safetyEscalated) safetyCaught++
    }
  }
  const elapsedMs = performance.now() - t0
  const f1s = VOC_CATEGORIES.map((c) => {
    const p = tp[c] / Math.max(1, tp[c] + fp[c])
    const r = tp[c] / Math.max(1, tp[c] + fn[c])
    return p + r > 0 ? (2 * p * r) / (p + r) : 0
  })
  const macroF1 = f1s.reduce((s, v) => s + v, 0) / f1s.length

  return {
    cases: testDocs.length,
    accuracy: correct / testDocs.length,
    macroF1,
    safetyRecall: safetyCaught / Math.max(1, safetyTotal),
    latencyUsPerReview: (elapsedMs * 1000) / testDocs.length,
  }
}
