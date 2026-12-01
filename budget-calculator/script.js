/* ============================================================
   Budget Calculator (50/30/20 vs. your actual spending)
   Tynkr Tools & Co — vanilla JS, self-contained.
   Theme handled globally by ../kinetic.js
   ============================================================ */

var TYNKR_REGISTRY = {
  hub: "../money/",
  "freelance-rate-calculator": "../freelance-rate-calculator/",
  "debt-payoff-calculator": "../debt-payoff-calculator/",
  "budget-calculator": "../budget-calculator/"
};
function getToolUrl(toolId, params) {
  var base = TYNKR_REGISTRY[toolId] || "../index.html";
  if (!params) return base;
  var qs = new URLSearchParams(params).toString();
  return qs ? base + "?" + qs : base;
}

document.addEventListener("DOMContentLoaded", function () {
  var incomeInput  = document.getElementById("income");
  var tNeeds = document.getElementById("t-needs");
  var tWants = document.getElementById("t-wants");
  var tSavings = document.getElementById("t-savings");
  var tSumNote = document.getElementById("target-sum-note");

  var aNeeds = document.getElementById("a-needs");
  var aWants = document.getElementById("a-wants");
  var aSavings = document.getElementById("a-savings");

  var verdictBig = document.getElementById("verdict-big");
  var verdictSub = document.getElementById("verdict-sub");
  var rowsWrap   = document.getElementById("bucket-rows");
  var unallocOut = document.getElementById("unalloc-output");
  var debtLink   = document.getElementById("debt-link");
  var targetSummary = document.getElementById("target-summary");
  var presetBtns = document.querySelectorAll(".preset-btn");
  var mvbText    = document.getElementById("mvb-text");
  var funnelEyebrow = document.getElementById("funnel-eyebrow");
  var exampleNote = document.getElementById("example-note");
  var clearExampleBtn = document.getElementById("clear-example");

  function money(n) { if (!isFinite(n)) n = 0; return "$" + Math.round(n).toLocaleString("en-US"); }
  function num(el, f) { var v = parseFloat(el && el.value); return isFinite(v) ? v : f; }
  function pct(n) { return (n >= 0 ? "" : "") + n.toFixed(0) + "%"; }

  var BUCKETS = [
    { key: "needs",   label: "Needs",          desc: "Rent, utilities, groceries, insurance, minimum debt payments" },
    { key: "wants",   label: "Wants",          desc: "Dining out, subscriptions, hobbies, travel" },
    { key: "savings", label: "Savings & debt", desc: "Emergency fund, retirement, extra debt payoff" }
  ];

  function calculate() {
    var income = Math.max(0, num(incomeInput, 0));

    // targets (adjustable), normalize display
    var targets = {
      needs: Math.max(0, num(tNeeds, 50)),
      wants: Math.max(0, num(tWants, 30)),
      savings: Math.max(0, num(tSavings, 20))
    };
    var tSum = targets.needs + targets.wants + targets.savings;
    if (tSumNote) {
      if (Math.abs(tSum - 100) > 0.5) {
        tSumNote.textContent = "Targets add up to " + tSum.toFixed(0) + "% — adjust so they total 100%.";
        tSumNote.style.color = "var(--warn)";
      } else {
        tSumNote.textContent = "Targets total 100%.";
        tSumNote.style.color = "var(--muted)";
      }
    }

    var actual = {
      needs: Math.max(0, num(aNeeds, 0)),
      wants: Math.max(0, num(aWants, 0)),
      savings: Math.max(0, num(aSavings, 0))
    };
    var totalActual = actual.needs + actual.wants + actual.savings;
    var unalloc = income - totalActual;

    // per-bucket rows: ideal $, actual $, actual %, gap pts
    rowsWrap.innerHTML = BUCKETS.map(function (b) {
      var idealD = income * (targets[b.key] / 100);
      var actD = actual[b.key];
      var actP = income > 0 ? (actD / income * 100) : 0;
      var gap = actP - targets[b.key]; // + = over target
      // For needs/wants, over = bad (neg cue). For savings, under = bad.
      var bad;
      if (b.key === "savings") bad = gap < -1;
      else bad = gap > 1;
      var good = Math.abs(gap) <= 1;
      var cue = good ? "is-pos" : (bad ? "is-neg" : "");
      // bar widths capped at 100% of a shared scale (relative to income)
      var idealW = income > 0 ? Math.min(100, idealD / income * 100) : 0;
      var actW = income > 0 ? Math.min(100, actP) : 0;
      var gapTxt = (gap > 0 ? "+" : "") + gap.toFixed(0) + " pts";
      return '' +
        '<div class="bucket ' + cue + '">' +
          '<div class="bucket-top">' +
            '<div class="bucket-name"><h2>' + b.label + '</h2><p>' + b.desc + '</p></div>' +
            '<div class="bucket-nums">' +
              '<code>' + money(actD) + '</code>' +
              '<span class="bucket-pct">' + actP.toFixed(0) + '% of income</span>' +
            '</div>' +
          '</div>' +
          '<div class="bars">' +
            '<div class="bar-track"><div class="bar bar-actual" style="width:' + actW.toFixed(1) + '%"></div></div>' +
            '<div class="bar-track"><div class="bar bar-ideal" style="width:' + idealW.toFixed(1) + '%"></div></div>' +
          '</div>' +
          '<div class="bucket-foot">' +
            '<span>Target ' + targets[b.key].toFixed(0) + '% &middot; ' + money(idealD) + '</span>' +
            '<span class="gap-tag">' + (good ? "On target" : gapTxt) + '</span>' +
          '</div>' +
        '</div>';
    }).join("");

    // unallocated
    if (unallocOut) {
      if (income <= 0) {
        unallocOut.textContent = "Enter your income and what you spend to see your gaps.";
      } else if (Math.abs(unalloc) < 1) {
        unallocOut.textContent = "Every dollar is assigned — nice.";
      } else if (unalloc > 0) {
        unallocOut.textContent = money(unalloc) + " of your income isn't assigned to any bucket yet. That's the easiest money to send to savings or debt.";
      } else {
        unallocOut.textContent = "You've assigned " + money(-unalloc) + " more than your take-home income — your spending exceeds what's coming in.";
      }
    }

    // verdict — biggest miss
    var gaps = {
      needs: (income > 0 ? actual.needs / income * 100 : 0) - targets.needs,
      wants: (income > 0 ? actual.wants / income * 100 : 0) - targets.wants,
      savings: (income > 0 ? actual.savings / income * 100 : 0) - targets.savings
    };
    var issues = [];
    if (gaps.savings < -1) {
      issues.push({
        key: "savings",
        shortLbl: "Savings " + gaps.savings.toFixed(0) + " pts",
        gapD: Math.round(Math.max(0, income * (targets.savings / 100) - actual.savings)),
        sev: -gaps.savings,
        msg: "You're saving " + Math.abs(gaps.savings).toFixed(0) + " points under your target. That's the gap to close first — it's what builds the cushion everything else depends on."
      });
    }
    if (gaps.needs > 1) {
      issues.push({
        key: "needs",
        shortLbl: "Needs +" + gaps.needs.toFixed(0) + " pts",
        gapD: Math.round(Math.max(0, actual.needs - income * (targets.needs / 100))),
        sev: gaps.needs,
        msg: "Your needs are " + gaps.needs.toFixed(0) + " points over target. If that's rent or fixed bills, the 50% guideline may just not fit your cost of living — consider a custom split like 60/30/10."
      });
    }
    if (gaps.wants > 1) {
      issues.push({
        key: "wants",
        shortLbl: "Wants +" + gaps.wants.toFixed(0) + " pts",
        gapD: Math.round(Math.max(0, actual.wants - income * (targets.wants / 100))),
        sev: gaps.wants,
        msg: "Your wants are " + gaps.wants.toFixed(0) + " points over target — usually the fastest place to free up money for savings or debt."
      });
    }
    issues.sort(function (a, b) { return b.sev - a.sev; });

    if (targetSummary) {
      targetSummary.textContent = "Customize target split (" + Math.round(targets.needs) + " / " + Math.round(targets.wants) + " / " + Math.round(targets.savings) + ")";
    }
    var splitKey = Math.round(targets.needs) + "," + Math.round(targets.wants) + "," + Math.round(targets.savings);
    presetBtns.forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-split") === splitKey ? "true" : "false");
    });

    if (income <= 0 || totalActual <= 0) {
      verdictBig.textContent = "—";
      verdictSub.textContent = "Add your income and spending to see where you stand against the targets.";
      if (mvbText) mvbText.textContent = "Enter income & spend to see gaps";
      if (funnelEyebrow) funnelEyebrow.textContent = "Close the gap";
    } else if (!issues.length) {
      verdictBig.textContent = "On track";
      verdictSub.textContent = "Your spending lines up with your targets across all three buckets. The job now is keeping it there month after month.";
      if (mvbText) {
        mvbText.textContent = Math.abs(unalloc) >= 1
          ? "On track · " + money(Math.abs(unalloc)) + (unalloc > 0 ? " unassigned" : " over")
          : "On track · Every dollar assigned";
      }
      if (funnelEyebrow) funnelEyebrow.textContent = "Close the gap";
    } else {
      verdictBig.textContent = "Biggest gap";
      verdictSub.textContent = issues[0].msg;
      if (mvbText) {
        var extra = Math.abs(unalloc) >= 1
          ? " · " + money(Math.abs(unalloc)) + (unalloc > 0 ? " unassigned" : " over")
          : "";
        mvbText.textContent = issues[0].shortLbl + extra;
      }
      if (funnelEyebrow) {
        var top = issues[0];
        if (top.key === "savings" && top.gapD > 0) funnelEyebrow.textContent = "Close your " + money(top.gapD) + "/mo savings gap";
        else if (top.key === "needs" && top.gapD > 0) funnelEyebrow.textContent = "Fix your " + money(top.gapD) + "/mo Needs gap";
        else if (top.key === "wants" && top.gapD > 0) funnelEyebrow.textContent = "Reclaim " + money(top.gapD) + "/mo from Wants";
        else funnelEyebrow.textContent = "Close the gap";
      }
    }

    if (exampleNote) {
      var isEx = ["income", "tneeds", "twants", "tsavings", "needs", "wants", "savings"].every(function (k) {
        return FIELDS[k].value === FIELDS[k].defaultValue;
      });
      exampleNote.style.display = isEx ? "flex" : "none";
    }

    // cross-link to debt tool when there's a savings/debt focus
    if (debtLink) {
      debtLink.href = getToolUrl("debt-payoff-calculator", actual.savings > 0 ? { extra: Math.round(actual.savings) } : null);
    }
  }

  // Saved inputs + share links share one field map and one sanitizer.
  // Each name is both the localStorage field and the URL param (?income= is the existing hand-off).
  var STORE_KEY = "tynkr-budget-calculator-v1";
  var FIELDS = { income: incomeInput, tneeds: tNeeds, twants: tWants, tsavings: tSavings, needs: aNeeds, wants: aWants, savings: aSavings };
  var NAMES = ["income", "tneeds", "twants", "tsavings", "needs", "wants", "savings"];

  // Re-parse and clamp to the input's own min/max (dollar fields have no max: cap at $1B).
  // Returns the value to put in the input, or null to ignore it.
  function clean(el, v) {
    if (typeof v !== "string" && typeof v !== "number") return null;
    v = String(v);
    if (v === "") return "";
    if (v.length > 32) return null;
    // Whole string must be a number the input itself would accept ("5,000", "12abc", "0x10" are ignored).
    if (!/^-?(\d+(\.\d+)?|\.\d+)(e[+-]?\d+)?$/i.test(v)) return null;
    var n = Number(v);
    if (!isFinite(n)) return null;
    var max = el.max !== "" ? parseFloat(el.max) : 1e9;
    return String(Math.min(max, Math.max(parseFloat(el.min) || 0, n)));
  }
  function applyValues(get) {
    NAMES.forEach(function (k) {
      var v = clean(FIELDS[k], get(k));
      if (v !== null) FIELDS[k].value = v;
    });
  }
  function save() {
    var s = {};
    NAMES.forEach(function (k) { s[k] = FIELDS[k].value; });
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) {}
  }

  function readSaved() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE_KEY));
      return s && typeof s === "object" ? s : null;
    } catch (e) { return null; }
  }

  // Load: saved inputs first, then link params on top (params are never saved until you change something).
  var saved = readSaved();
  if (saved) applyValues(function (k) { return saved[k]; });
  (function () {
    var p = new URLSearchParams(window.location.search);
    applyValues(function (k) { return p.has(k) ? p.get(k) : undefined; });
  })();

  NAMES.forEach(function (k) {
    var el = FIELDS[k];
    el.addEventListener("input", calculate); el.addEventListener("change", calculate);
    el.addEventListener("input", save); el.addEventListener("change", save);
  });

  presetBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var parts = (btn.getAttribute("data-split") || "").split(",");
      if (parts.length !== 3) return;
      tNeeds.value = parts[0];
      tWants.value = parts[1];
      tSavings.value = parts[2];
      save();
      calculate();
    });
  });

  if (clearExampleBtn) {
    clearExampleBtn.addEventListener("click", function () {
      var changed = NAMES.some(function (k) { return FIELDS[k].value !== FIELDS[k].defaultValue; });
      if (changed && !confirm("Clear your spending numbers?")) return;
      aNeeds.value = "";
      aWants.value = "";
      aSavings.value = "";
      save();
      calculate();
      incomeInput.focus();
    });
  }

  var resetBtn = document.getElementById("reset-inputs");
  resetBtn.addEventListener("click", function () {
    var changed = NAMES.some(function (k) { return FIELDS[k].value !== FIELDS[k].defaultValue; });
    // A link can show the example while your own saved numbers sit in storage: those would be lost too.
    var stored = readSaved();
    if (stored) changed = changed || NAMES.some(function (k) { var v = clean(FIELDS[k], stored[k]); return v !== null && v !== FIELDS[k].defaultValue; });
    if (changed && !confirm("Reset to the example numbers? This clears the numbers saved in this browser.")) return;
    NAMES.forEach(function (k) { FIELDS[k].value = FIELDS[k].defaultValue; });
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    calculate();
  });

  var copyResultsBtn = document.getElementById("copy-results");
  var copyBtn = document.getElementById("copy-link");
  var printBtn = document.getElementById("print-results");
  var copyStatus = document.getElementById("copy-status");
  var copyTimer = null;
  function showStatus(msg) {
    copyStatus.textContent = msg;
    clearTimeout(statusTimerSafe());
  }
  function statusTimerSafe() {
    if (copyTimer) clearTimeout(copyTimer);
    return null;
  }
  function flashStatus(msg) {
    copyStatus.textContent = msg;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () { copyStatus.textContent = ""; }, 3000);
  }
  function copyText(text, okMsg, errMsg, focusEl) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      if (focusEl) focusEl.focus();
      flashStatus(ok ? okMsg : errMsg);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flashStatus(okMsg); }, fallback);
    } else {
      fallback();
    }
  }
  if (copyResultsBtn) {
    copyResultsBtn.addEventListener("click", function () {
      var inc = Math.max(0, num(incomeInput, 0));
      var n = Math.max(0, num(aNeeds, 0)), w = Math.max(0, num(aWants, 0)), s = Math.max(0, num(aSavings, 0));
      var pN = inc > 0 ? Math.round(n / inc * 100) : 0;
      var pW = inc > 0 ? Math.round(w / inc * 100) : 0;
      var pS = inc > 0 ? Math.round(s / inc * 100) : 0;
      var lines = [
        "Budget Breakdown (" + money(inc) + "/mo income)",
        verdictBig.textContent + ": " + verdictSub.textContent,
        "Needs: " + money(n) + "/mo (" + pN + "% vs " + Math.round(num(tNeeds, 50)) + "% target)",
        "Wants: " + money(w) + "/mo (" + pW + "% vs " + Math.round(num(tWants, 30)) + "% target)",
        "Savings & debt: " + money(s) + "/mo (" + pS + "% vs " + Math.round(num(tSavings, 20)) + "% target)"
      ];
      if (unallocOut && unallocOut.textContent) lines.push(unallocOut.textContent);
      copyText(lines.join("\n"), "Results copied", "Couldn't copy results", copyResultsBtn);
    });
  }
  copyBtn.addEventListener("click", function () {
    var p = new URLSearchParams();
    NAMES.forEach(function (k) { p.set(k, FIELDS[k].value); });
    var url = location.origin + location.pathname + "?" + p.toString();
    copyText(url, "Link copied", "Couldn't copy the link", copyBtn);
  });
  if (printBtn) {
    printBtn.addEventListener("click", function () { window.print(); });
  }

  calculate();
});
