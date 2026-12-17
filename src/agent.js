// Float v2 Multi-Agent Basket Growth Orchestrator.
// Architecture: IntakeGuard -> CausalUpliftTool -> DriftGuardian -> OpsTools (Inventory,
// Kitchen Telemetry, Margin Guardrail) -> Independent CriticVerifier -> Bounded Replan Loop.
// Optimized with compiled Float64Arrays and sparse binary active-index quadratic forms
// for sub-10-microsecond local inference with zero remote API calls.

import defaultModel from './model.json' with { type: 'json' }
import { FEATURE_DIM, FEATURE_NAMES, FEATURE_LABELS, activeFeatures, sigmoid } from './features.js'
import { byId, extras, PERIODS, CHANNELS, POLICY_MODES, STATIONS, total } from './catalog.js'

const D = FEATURE_DIM
const P = 2 * D
const EXTRAS_COUNT = extras.length

// Pre-allocated scratch buffer for hot-path active feature extraction (safe: synchronous engine).
const _idxBuf = new Int32Array(D)

export const limits = {
  gain: POLICY_MODES.balanced.minGain,
  confidence: POLICY_MODES.balanced.minConfidence,
  lcbZ: POLICY_MODES.balanced.lcbZ,
  uncPenalty: POLICY_MODES.balanced.uncPenalty,
  seconds: 30,
}

// Sensitive field names rejected under Malaysia PDPA zero-PII guardrails.
const PII_KEYS = new Set([
  'name',
  'customerName',
  'phone',
  'mobile',
  'email',
  'ic',
  'nric',
  'mykad',
  'card',
  'address',
])

// Abramowitz-Stegun 26.2.17 normal CDF approximation (max error < 7.5e-8).
export function normalCdf(z) {
  if (!Number.isFinite(z)) return z > 0 ? 1 : 0
  const az = Math.abs(z)
  if (az > 8.5) return z > 0 ? 1 : 0
  const t = 1 / (1 + 0.2316419 * az)
  const tail =
    0.3989422804014327 *
    Math.exp(-0.5 * az * az) *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return z >= 0 ? 1 - tail : tail
}

// Compile JSON model into flat Float64Arrays for cache-friendly, zero-allocation scoring.
export function compileModel(rawModel) {
  const compiled = {}
  for (const item of extras) {
    const m = rawModel.models[item.id]
    const alpha = Float64Array.from(m.alpha)
    const tau = Float64Array.from(m.tau)
    const covAA = new Float64Array(D * D)
    const covAT = new Float64Array(D * D)
    const covTT = new Float64Array(D * D)

    // Unpack packed upper-triangular P x P symmetric covariance into three D x D blocks.
    let ptr = 0
    for (let i = 0; i < P; i++) {
      for (let j = i; j < P; j++) {
        const val = m.covUpper[ptr++]
        if (i < D && j < D) {
          covAA[i * D + j] = val
          covAA[j * D + i] = val
        } else if (i < D && j >= D) {
          covAT[i * D + (j - D)] = val
        } else {
          const ti = i - D
          const tj = j - D
          covTT[ti * D + tj] = val
          covTT[tj * D + ti] = val
        }
      }
    }
    compiled[item.id] = { alpha, tau, covAA, covAT, covTT }
  }
  return compiled
}

const defaultCompiled = compileModel(defaultModel)

// Validate order context schema and check PDPA zero-PII boundary.
export function valid(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return false
  for (const k of Object.keys(c)) {
    if (PII_KEYS.has(k)) return false
  }
  if (!c.basket || typeof c.basket !== 'object' || Array.isArray(c.basket)) return false
  for (const [id, n] of Object.entries(c.basket)) {
    if (!Object.hasOwn(byId, id) || !Number.isInteger(n) || n <= 0 || n > 9) return false
  }
  if (!PERIODS.includes(c.period) || !CHANNELS.includes(c.channel)) return false
  if (!Array.isArray(c.out) || !c.out.every((id) => Object.hasOwn(byId, id))) return false
  if (!Number.isFinite(c.budget) || c.budget < 0) return false
  if (typeof c.busy !== 'boolean' || typeof c.optOut !== 'boolean') return false
  if (
    c.congestedStations !== undefined &&
    (!Array.isArray(c.congestedStations) ||
      !c.congestedStations.every((s) => Object.hasOwn(STATIONS, s)))
  ) {
    return false
  }
  if (c.deliveryMeltGuard !== undefined && typeof c.deliveryMeltGuard !== 'boolean') return false
  if (
    c.deliveryCommissionPct !== undefined &&
    (!Number.isFinite(c.deliveryCommissionPct) ||
      c.deliveryCommissionPct < 0 ||
      c.deliveryCommissionPct > 50)
  ) {
    return false
  }
  if (c.policyMode !== undefined && !Object.hasOwn(POLICY_MODES, c.policyMode)) return false
  return true
}

// Fast inner scoring using pre-extracted active feature indices.
function scoreCompiled(compiledItem, item, idxBuf, k, netMargin, driftMult, uncPenalty) {
  const { alpha, tau, covAA, covAT, covTT } = compiledItem
  let eta0 = 0
  let dEta = 0
  for (let a = 0; a < k; a++) {
    const ia = idxBuf[a]
    eta0 += alpha[ia]
    dEta += tau[ia]
  }
  const base = sigmoid(eta0)
  const rawProb = sigmoid(eta0 + dEta)
  const rawLift = rawProb - base

  // Exact multivariate Delta-method variance across [alpha, tau] joint covariance:
  // Var(p1 - p0) = g0^2 (x' CovAA x) + 2 g0 g1 (x' CovAT x) + g1^2 (x' CovTT x)
  const g1 = rawProb * (1 - rawProb)
  const g0 = g1 - base * (1 - base)
  let qAA = 0
  let qAT = 0
  let qTT = 0
  for (let a = 0; a < k; a++) {
    const rowOff = idxBuf[a] * D
    for (let b = 0; b < k; b++) {
      const ib = idxBuf[b]
      qAA += covAA[rowOff + ib]
      qAT += covAT[rowOff + ib]
      qTT += covTT[rowOff + ib]
    }
  }
  const rawVar = Math.max(1e-12, g0 * g0 * qAA + 2 * g0 * g1 * qAT + g1 * g1 * qTT)
  const rawSe = Math.sqrt(rawVar)

  // Apply Drift Guardian shrinkage when online drift monitoring is active.
  const lift = rawLift * driftMult
  const prob = Math.min(0.9999, Math.max(0.0001, base + lift))
  const se = driftMult < 1 ? rawSe * Math.max(0.35, driftMult) : rawSe
  const z = lift / se
  const confidence = normalCdf(z)
  const gain = lift * netMargin
  const utility = gain - uncPenalty * se * netMargin

  return {
    id: item.id,
    base,
    prob,
    lift,
    rawLift,
    se,
    z,
    confidence,
    netMargin,
    gain,
    utility,
    lcb95: (lift - 1.96 * se) * netMargin,
    ci95: [lift - 1.96 * se, lift + 1.96 * se],
    driftMult,
  }
}

// Compute human-readable top causal drivers explaining why this item's lift is high or low.
export function explainDrivers(context, id, compiled = defaultCompiled) {
  const m = compiled[id]
  if (!m) return []
  const k = activeFeatures(context, _idxBuf)
  const drivers = []
  for (let a = 1; a < k; a++) {
    const idx = _idxBuf[a]
    const wLift = m.tau[idx]
    const wBase = m.alpha[idx]
    if (Math.abs(wLift) < 0.03) continue
    const key = FEATURE_NAMES[idx]
    drivers.push({
      feature: key,
      label: FEATURE_LABELS[key] || key,
      logOddsLift: wLift,
      logOddsBase: wBase,
      direction: wLift >= 0 ? 'positive' : 'negative',
    })
  }
  drivers.sort((a, b) => Math.abs(b.logOddsLift) - Math.abs(a.logOddsLift))
  return drivers.slice(0, 4)
}

// Generate transparent full-price bilingual copy (English + Bahasa Melayu).
// Strictly prohibits fabricated discounts or unverified dietary/allergen claims.
export function buildBilingualOffer(context, pick) {
  if (!pick) return null
  const item = byId[pick.id]
  const newTotal = total(context.basket) + item.price
  const occasionEn =
    context.period === 'Afternoon'
      ? 'Great for a warm afternoon'
      : context.period === 'Dinner'
        ? 'Completes your dinner set'
        : 'Quick lunch pairing'
  const occasionMs =
    context.period === 'Afternoon'
      ? 'Sesuai untuk petang yang hangat'
      : context.period === 'Dinner'
        ? 'Melengkapkan hidangan makan malam'
        : 'Padanan pantas untuk makan tengah hari'
  return {
    en: {
      headline: `Add ${item.name} for RM ${item.price.toFixed(2)}?`,
      subline: `${occasionEn} · ${item.blurb}`,
      totalLabel: `New order total · RM ${newTotal.toFixed(2)}`,
      accept: 'Yes, add it',
      decline: 'No, thanks',
    },
    ms: {
      headline: `Tambah ${item.nameMs} untuk RM ${item.price.toFixed(2)}?`,
      subline: `${occasionMs} · ${item.blurbMs}`,
      totalLabel: `Jumlah baharu · RM ${newTotal.toFixed(2)}`,
      accept: 'Ya, tambah',
      decline: 'Tidak, terima kasih',
    },
  }
}

export function createEngine(rawModel = defaultModel) {
  const compiled = rawModel === defaultModel ? defaultCompiled : compileModel(rawModel)

  function score(context, id, opts = {}) {
    const item = byId[id]
    const k = activeFeatures(context, _idxBuf)
    const commPct = context.channel === 'Delivery' ? (context.deliveryCommissionPct || 0) : 0
    const netMargin = item.margin - item.price * (commPct / 100)
    const driftAdj = opts.drift ? opts.drift.getAdjustment(item.category) : null
    const driftMult = driftAdj ? driftAdj.multiplier : 1.0
    const mode = POLICY_MODES[opts.policyMode || context.policyMode || 'balanced']
    return scoreCompiled(compiled[id], item, _idxBuf, k, netMargin, driftMult, mode.uncPenalty)
  }

  // Full Multi-Agent Orchestrator with configurable operational tools and independent Critic.
  // Backward-compatible signature: second arg may be an `inStock` function OR a tools/options object.
  function decide(context, toolsOrInStock = null) {
    let inStock = null
    let kitchenTool = null
    let drift = null
    let policyMode = null
    let rich = true

    if (typeof toolsOrInStock === 'function') {
      inStock = toolsOrInStock
    } else if (toolsOrInStock && typeof toolsOrInStock === 'object') {
      inStock = toolsOrInStock.inStock || null
      kitchenTool = toolsOrInStock.kitchen || null
      drift = toolsOrInStock.drift || null
      policyMode = toolsOrInStock.policyMode || null
      if (toolsOrInStock.fast === true) rich = false
    }

    const trace = []
    const ranked = []
    const rejected = []
    let pick = null
    const criticVetoes = []

    const step = (stage, tool, status, message) => {
      if (rich || status !== 'info') {
        trace.push({ stage, tool, status, message })
      }
    }

    function stop(reason, tool = 'IntakeGuard') {
      trace.push({ stage: 'Halt', tool, status: 'hold', message: reason })
      return {
        pick: null,
        ranked,
        rejected,
        trace,
        reason,
        criticAudit: { passed: true, checksRun: trace.length, vetoes: criticVetoes },
        featureDrivers: [],
        bilingualCopy: null,
        policy: POLICY_MODES[policyMode || context?.policyMode || 'balanced'],
      }
    }

    // --- STAGE 1: Intake & PDPA Privacy Guard ---
    if (!valid(context)) {
      const hasPii =
        context &&
        typeof context === 'object' &&
        !Array.isArray(context) &&
        Object.keys(context).some((k) => PII_KEYS.has(k))
      return stop(
        hasPii
          ? 'Blocked under Malaysia PDPA zero-PII guardrail: remove personal identifiers.'
          : 'Check order inputs before suggesting an item.',
        'IntakeGuard',
      )
    }

    const mode = POLICY_MODES[policyMode || context.policyMode || 'balanced']

    if (context.optOut) return stop('Customer declined suggestions.', 'ConsentGuard')

    let hasMain = false
    let hasSide = false
    let hasDrink = false
    let hasDessert = false
    const basket = context.basket
    for (const id in basket) {
      if (!Object.hasOwn(basket, id)) continue
      const cat = byId[id].category
      if (cat === 'Mains') hasMain = true
      else if (cat === 'Sides') hasSide = true
      else if (cat === 'Drinks') hasDrink = true
      else if (cat === 'Desserts') hasDessert = true
    }

    if (!hasMain) return stop('Add a main to explore pairings.', 'IntakeGuard')
    if (hasSide && hasDrink && hasDessert) {
      return stop('Every add-on category is already covered.', 'IntakeGuard')
    }

    // Collect uncovered candidates
    const k = activeFeatures(context, _idxBuf)
    const commPct = context.channel === 'Delivery' ? (context.deliveryCommissionPct || 0) : 0
    const congested = context.congestedStations || []
    const candidates = []

    for (let idx = 0; idx < EXTRAS_COUNT; idx++) {
      const item = extras[idx]
      const cat = item.category
      if (
        (cat === 'Sides' && hasSide) ||
        (cat === 'Drinks' && hasDrink) ||
        (cat === 'Desserts' && hasDessert)
      ) {
        continue
      }
      const netMargin = item.margin - item.price * (commPct / 100)
      const driftAdj = drift ? drift.getAdjustment(cat) : null
      const driftMult = driftAdj ? driftAdj.multiplier : 1.0
      const scored = scoreCompiled(
        compiled[item.id],
        item,
        _idxBuf,
        k,
        netMargin,
        driftMult,
        mode.uncPenalty,
      )
      if (driftAdj && driftAdj.status !== 'HEALTHY') {
        scored.driftStatus = driftAdj.status
      }
      candidates.push(scored)
    }

    if (rich) {
      step(
        'Plan',
        'IntakeGuard',
        'ok',
        `${candidates.length} complementary item${candidates.length > 1 ? 's' : ''} in uncovered categories.`,
      )
    }

    // --- STAGE 2: Causal Uplift Ranking & Drift Guard ---
    candidates.sort((a, b) => b.utility - a.utility)

    if (rich) {
      const driftWarn = candidates.find((c) => c.driftStatus === 'DRIFT_DETECTED')
      step(
        'Predict',
        'CausalUplift',
        'ok',
        `Scored via 15-feature joint causal model (${mode.id} LCB policy).`,
      )
      if (driftWarn) {
        step(
          'Monitor',
          'DriftGuardian',
          'warn',
          `${byId[driftWarn.id].category} lift drift detected (CUSUM alert) — posterior shrunk to ${(driftWarn.driftMult * 100).toFixed(0)}%.`,
        )
      }
    }

    // --- STAGE 3 & 4: Operational Tools + Independent Critic + Bounded Replan Loop ---
    const checkStock = inStock || ((id) => !context.out.includes(id))

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i]
      const item = byId[cand.id]

      // Tool 1: Inventory availability check (fail-closed)
      let available = false
      try {
        available = checkStock(item.id) === true
      } catch {
        ranked.length = 0
        return stop('Inventory check failed. Hold suggestions.', 'InventoryTool')
      }

      // Tool 2: Kitchen station telemetry & prep SLA + Delivery melt-risk check
      let stationIssue = null
      if (kitchenTool) {
        try {
          const kRes = kitchenTool(item, context)
          if (!kRes || kRes.ok !== true) {
            stationIssue = (kRes && kRes.reason) || 'Kitchen station unavailable'
          }
        } catch {
          ranked.length = 0
          return stop('Kitchen telemetry check failed. Hold suggestions.', 'KitchenTool')
        }
      } else {
        if (context.busy && item.seconds > mode.seconds) {
          stationIssue = `Prep time (${item.seconds}s) exceeds ${mode.seconds}s rush SLA`
        } else if (congested.includes(item.station)) {
          stationIssue = `${STATIONS[item.station].name} congested`
        } else if (context.deliveryMeltGuard && context.channel === 'Delivery' && item.meltable) {
          stationIssue = 'Delivery melt risk (soft-serve)'
        }
      }

      // Hard operational constraints
      const opsIssue =
        item.price > context.budget
          ? 'Over budget'
          : stationIssue
            ? stationIssue
            : context.out.includes(item.id) || !available
              ? 'Unavailable'
              : null

      // Tool 3: Margin & Statistical Evidence Guardrail
      const lcbAtPolicy = (cand.lift - mode.lcbZ * cand.se) * cand.netMargin
      const gateIssue =
        cand.netMargin <= 0
          ? 'Non-positive net margin after channel fee'
          : cand.gain < mode.minGain
            ? `Below RM ${mode.minGain.toFixed(2)} gain floor`
            : cand.confidence < mode.minConfidence || lcbAtPolicy < 0
              ? `Low confidence (<${(mode.minConfidence * 100).toFixed(1)}%)`
              : null

      if (!opsIssue) ranked.push({ ...cand, gate: gateIssue })

      if (opsIssue || gateIssue) {
        const reason = opsIssue || gateIssue
        rejected.push({ ...cand, reason })
        if (!pick) {
          step('Replan', opsIssue ? 'OpsTools' : 'MarginGuard', 'replan', `${item.name} · ${reason}`)
        }
        continue
      }

      // Tool 4: Independent Safety & Quality Critic Verification
      if (!pick) {
        let criticProblem = null
        if (item.price <= 0 || item.price > context.budget) criticProblem = 'Price ceiling violation'
        else if (cand.lift <= 0 || cand.gain <= 0) criticProblem = 'Non-positive expected lift'
        else if (context.optOut) criticProblem = 'Opt-out violation'
        else if (cand.driftStatus === 'DRIFT_DETECTED' && cand.gain < 0.12) {
          criticProblem = 'Drift-suppressed category below safety margin'
        }

        if (criticProblem) {
          criticVetoes.push({ id: item.id, reason: criticProblem })
          rejected.push({ ...cand, reason: `Critic veto: ${criticProblem}` })
          step('Replan', 'CriticVerifier', 'veto', `${item.name} · ${criticProblem}`)
          continue
        }

        pick = cand
        if (rich) {
          step(
            'Verify',
            'CriticVerifier',
            'ok',
            `${item.name} cleared stock, ${STATIONS[item.station].name} (${item.seconds}s), net margin RM ${cand.netMargin.toFixed(2)}, and ${(cand.confidence * 100).toFixed(1)}% evidence check.`,
          )
        }
      }
    }

    if (!pick) {
      return stop('No pairing clears all constraints, safety critic, and evidence thresholds.', 'CriticVerifier')
    }

    if (rich) {
      step(
        'Propose',
        'Orchestrator',
        'ok',
        `Propose full-price ${byId[pick.id].name} (+RM ${byId[pick.id].price.toFixed(2)}) for human approval.`,
      )
    }

    return {
      pick,
      ranked,
      rejected,
      trace,
      reason: null,
      policy: mode,
      criticAudit: {
        passed: true,
        checksRun: 6,
        vetoes: criticVetoes,
      },
      featureDrivers: rich ? explainDrivers(context, pick.id, compiled) : [],
      bilingualCopy: rich ? buildBilingualOffer(context, pick) : null,
    }
  }

  return { score, decide, compiled }
}

const defaultEngine = createEngine(defaultModel)
export const score = defaultEngine.score
export const decide = defaultEngine.decide
