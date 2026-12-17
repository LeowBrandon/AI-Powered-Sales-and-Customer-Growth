// Local Tool-Orchestrating Growth Copilot Modal View.

import { COPILOT_PRESETS } from '../copilot.js'
import { icon } from '../icons.js'
import { esc } from '../ui.js'

export function renderCopilotModal(state) {
  const { copilotQuery, copilotResult } = state
  return `
    <p>Ask Float v2's local tool-calling Growth Copilot across Order Lab, Acquisition Bandit, Bilingual VoC Triage, Commercial Impact, or Benchmarks. Zero external API calls.</p>

    <div class="chipRow">
      ${COPILOT_PRESETS.map(
        (preset, idx) =>
          `<button type="button" class="chipBtn" data-act="copilot-preset" data-idx="${idx}">${esc(preset)}</button>`,
      ).join('')}
    </div>

    <form class="copilotForm row" data-act="copilot-submit">
      <label class="visuallyHidden" for="copilotInput">Ask Float v2 Growth Copilot</label>
      <input
        id="copilotInput"
        type="text"
        class="copilotInput"
        value="${esc(copilotQuery)}"
        placeholder="e.g., Suggest pairing for 2 chickens at afternoon dine-in if waffle is sold out..."
      />
      <button type="submit" class="cta">${icon('send', 16)}Run</button>
    </form>

    ${
      copilotResult
        ? `<div class="copilotAnswer">
            <div class="row between" style="flex-wrap:wrap;gap:6px">
              <h3>${esc(copilotResult.title)}</h3>
              <span class="live"><i></i>Local tool call</span>
            </div>
            <p class="copilotSummary">${esc(copilotResult.summary)}</p>
            ${
              copilotResult.toolsCalled.length
                ? `<div class="toolTags row">
                    ${copilotResult.toolsCalled
                      .map((t) => `<span class="traceBadge">${esc(t.tool)}</span>`)
                      .join('')}
                  </div>`
                : ''
            }
            ${
              copilotResult.details.length
                ? `<ul class="copilotList">${copilotResult.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>`
                : ''
            }
            ${
              copilotResult.action
                ? `<button type="button" class="outline" style="margin-top:12px" data-act="copilot-apply">
                    ${esc(copilotResult.action.label)} ${icon('arrowRight', 15)}
                  </button>`
                : ''
            }
          </div>`
        : ''
    }`
}
