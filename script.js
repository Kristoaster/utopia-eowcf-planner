const MONTHS = ["January", "February", "March", "April", "May", "June", "July"];
const DAYS_PER_MONTH = 24;
const MONTHS_PER_YEAR = 7;
const TICKS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR;

const state = {
  rows: [],
  royalCommandsText: ""
};

const $ = (id) => document.getElementById(id);

function toNumber(id, fallback = 0) {
  const value = Number($(id).value);
  return Number.isFinite(value) ? value : fallback;
}

function intValue(id, fallback = 0) {
  return Math.trunc(toNumber(id, fallback));
}

function clampDay(day) {
  return Math.min(DAYS_PER_MONTH, Math.max(1, Math.trunc(day)));
}

function floorMod(value, modulus) {
  return ((value % modulus) + modulus) % modulus;
}

function utopiaDateToTick(year, monthIndex, day) {
  return (year * TICKS_PER_YEAR) + (monthIndex * DAYS_PER_MONTH) + (clampDay(day) - 1);
}

function tickToUtopiaDate(totalTicks) {
  const year = Math.floor(totalTicks / TICKS_PER_YEAR);
  const tickOfYear = floorMod(totalTicks, TICKS_PER_YEAR);
  const monthIndex = Math.floor(tickOfYear / DAYS_PER_MONTH);
  const day = (tickOfYear % DAYS_PER_MONTH) + 1;

  return {
    year,
    monthIndex,
    day
  };
}

function formatUtopiaDateFromTick(totalTicks) {
  const date = tickToUtopiaDate(totalTicks);
  return `${MONTHS[date.monthIndex]} ${date.day}, YR${date.year}`;
}

function formatTiming(ticksBeforeCf) {
  if (ticksBeforeCf === 0) return "CF";
  if (ticksBeforeCf > 0) return `${ticksBeforeCf} tick${ticksBeforeCf === 1 ? "" : "s"} before`;
  const after = Math.abs(ticksBeforeCf);
  return `${after} tick${after === 1 ? "" : "s"} after`;
}

function formatEta(etaTick, cfTick) {
  const diff = etaTick - cfTick;

  if (diff === 0) {
    return `ETA: ${formatUtopiaDateFromTick(etaTick)} (CF end).`;
  }

  if (diff > 0) {
    return `ETA: ${formatUtopiaDateFromTick(etaTick)} (${diff} tick${diff === 1 ? "" : "s"} after CF).`;
  }

  const before = Math.abs(diff);
  return `ETA: ${formatUtopiaDateFromTick(etaTick)} (${before} tick${before === 1 ? "" : "s"} before CF).`;
}

function currentCfTick() {
  const year = intValue("cfYear", 1);
  const monthIndex = intValue("cfMonth", 0);
  const day = clampDay(toNumber("cfDay", 1));

  $("cfDay").value = day;

  return utopiaDateToTick(year, monthIndex, day);
}

function addEvent(events, ticksBeforeCf, action, note = "", durationTicks = null, royalText = null) {
  events.push({
    ticksBeforeCf,
    action,
    note,
    durationTicks,
    royalText
  });
}

function addCompletionEvent(events, startTicksBeforeCf, durationTicks, action, note = "", royalText = null) {
  const completeTicksBeforeCf = startTicksBeforeCf - durationTicks;
  addEvent(events, completeTicksBeforeCf, action, note, null, royalText);
}

function buildEvents() {
  const timelineType = $("timelineType").value;
  const trainingTicks = intValue("trainingTicks", 14);
  const buildTicks = intValue("buildTicks", 9);
  const draftDurationTicks = intValue("draftDurationTicks", 13);
  const draftTargetTicksBeforeCf = trainingTicks;
  const draftStartTicksBeforeCf = trainingTicks + draftDurationTicks;
  const defaultStablesStartTicks = intValue("defaultStablesStartTicks", 38);
  const hasteOnlyStartTicks = intValue("hasteOnlyStartTicks", 38);
  const armouriesStartTicks = intValue("armouriesStartTicks", 24);
  const classicFinalTrainTicks = intValue("classicFinalTrainTicks", 9);
  const benedictionStartTicks = intValue("benedictionStartTicks", 84);
  const benedictionHasteSwitchTicks = intValue("benedictionHasteSwitchTicks", 24);
  const stablesStartTicks = timelineType === "haste" ? hasteOnlyStartTicks : defaultStablesStartTicks;

  const events = [];

  if (timelineType === "benediction") {
    addEvent(
      events,
      benedictionStartTicks,
      "Benediction ritual active",
      "Economy and draft-cost phase begins. Haste will replace Benediction later.",
      null,
      "Benediction ritual active."
    );
  }

  addEvent(
    events,
    draftStartTicksBeforeCf,
    "Start drafting",
    `Start Emergency Draft with Patriotism. This is ${draftDurationTicks} ticks before the calculated draft-target date.`,
    null,
    "Start Emergency Draft + Patriotism."
  );

  addEvent(
    events,
    draftTargetTicksBeforeCf,
    "Draft target reached",
    "Calculated as CF end minus training time, so final drafted soldiers can be trained by CF end.",
    null,
    "Be at target draft. Stop/adjust draft as needed."
  );

  if (timelineType === "haste") {
    addEvent(
      events,
      hasteOnlyStartTicks,
      "Haste ritual active",
      "Speed phase begins for construction and training.",
      null,
      "Haste ritual active."
    );

    addEvent(
      events,
      stablesStartTicks,
      "Build Stables with Builder’s Boon + Haste",
      "Cast Love & Peace once Stables complete.",
      buildTicks,
      "Build Stables. Use BB and current ritual modifiers."
    );
  } else {
    addEvent(
      events,
      stablesStartTicks,
      "Build Stables with Builder’s Boon under Benediction",
      "Use the build time shown in-game. Cast Love & Peace once Stables complete.",
      buildTicks,
      "Build Stables. Use BB and current ritual modifiers."
    );

    addEvent(
      events,
      benedictionHasteSwitchTicks,
      "Haste ritual active, replacing Benediction",
      "Only one ritual is modeled as active at a time.",
      null,
      "Haste ritual active, replacing Benediction."
    );
  }

  addCompletionEvent(
    events,
    stablesStartTicks,
    buildTicks,
    "Cast Love & Peace",
    "Generated from the Stables completion date.",
    "Cast Love & Peace after Stables complete."
  );

  addEvent(
    events,
    armouriesStartTicks,
    "Raise military wages back up",
    "Do this early enough for military efficiency to recover before the next fight.",
    null,
    "Raise wages back up."
  );

  addEvent(
    events,
    armouriesStartTicks,
    "Build Armouries with Builder’s Boon + Haste if mass-training elites",
    "Armouries should complete before the main training order.",
    buildTicks,
    "Build Armouries if mass training elites."
  );

  addEvent(
    events,
    trainingTicks,
    "Ready-by-CF training order",
    `Train defense and any offense that must be ready exactly when CF ends. Uses entered training time: ${trainingTicks} ticks.`,
    trainingTicks,
    "Train all defense and any offense that must be ready at CF end."
  );

  addEvent(
    events,
    classicFinalTrainTicks,
    "Classic final drafted-soldier train",
    `Preserves the old -${classicFinalTrainTicks} tick final train timing.`,
    trainingTicks,
    "Optional final offense train from last drafted soldiers; may finish after CF depending on training time."
  );

  addEvent(
    events,
    buildTicks,
    "Convert Armouries into pump/war build with Builder’s Boon + Haste",
    `Calculated from entered build time so the build should finish by CF end. Entered build time: ${buildTicks} ticks.`,
    buildTicks,
    "Convert Armouries into pump/war build."
  );

  addEvent(
    events,
    0,
    "Ceasefire ends",
    "Verify wages, self-spells, horses, defense, offense, and build completion.",
    null,
    "CF ends. Check wages, self-spells, horses, defense, offense, and build."
  );

  return events.sort((a, b) => b.ticksBeforeCf - a.ticksBeforeCf || a.action.localeCompare(b.action));
}

function eventEtaTick(event, eventTick) {
  if (event.durationTicks === null || event.durationTicks === undefined) {
    return null;
  }

  return eventTick + event.durationTicks;
}

function renderTimeline() {
  const cfTick = currentCfTick();
  const events = buildEvents();

  const rows = events.map((event) => {
    const eventTick = cfTick - event.ticksBeforeCf;
    const etaTick = eventEtaTick(event, eventTick);

    return {
      ticksBeforeCf: event.ticksBeforeCf,
      timing: formatTiming(event.ticksBeforeCf),
      utopiaDate: formatUtopiaDateFromTick(eventTick),
      action: event.action,
      note: `${etaTick === null ? "" : formatEta(etaTick, cfTick) + " "}${event.note}`.trim(),
      royalText: event.royalText
    };
  });

  state.rows = rows;

  const tbody = $("timelineTable").querySelector("tbody");
  tbody.innerHTML = "";

  for (const row of rows) {
    const tr = document.createElement("tr");

    const timing = document.createElement("td");
    timing.className = "offset";
    timing.textContent = row.timing;

    const date = document.createElement("td");
    date.textContent = row.utopiaDate;

    const action = document.createElement("td");
    action.textContent = row.action;

    const note = document.createElement("td");
    note.className = "note";
    note.textContent = row.note;

    tr.append(timing, date, action, note);
    tbody.appendChild(tr);
  }

  $("timelineStatus").textContent = `${$("timelineType").selectedOptions[0].textContent} timeline for CF ending ${formatUtopiaDateFromTick(cfTick)}.`;

  renderWarnings();
  renderRoyalCommands(cfTick, rows);
  saveSettings();
}

function renderRoyalCommands(cfTick, rows) {
  const timelineType = $("timelineType").selectedOptions[0].textContent;
  const trainingTicks = intValue("trainingTicks", 14);
  const buildTicks = intValue("buildTicks", 9);
  const draftDurationTicks = intValue("draftDurationTicks", 13);

  const lines = [
    "EOWCF PUMP ORDERS",
    `CF Ends: ${formatUtopiaDateFromTick(cfTick)}`,
    `Plan: ${timelineType}`,
    `Use your in-game values. Current order defaults: train ${trainingTicks} ticks, build ${buildTicks} ticks.`,
    ""
  ];

  for (const row of rows) {
    if (!row.royalText) continue;
    lines.push(`${row.utopiaDate}: ${row.royalText}`);
  }

  lines.push(
    "",
    `These dates are based on ${draftDurationTicks} ticks to draft and ${trainingTicks} tick training time.`
  );

  state.royalCommandsText = lines.join("\n");
  $("royalCommandsOutput").value = state.royalCommandsText;
}

function renderWarnings() {
  const warnings = [];
  const trainingTicks = intValue("trainingTicks", 14);
  const classicFinalTrainTicks = intValue("classicFinalTrainTicks", 9);
  const armouriesStartTicks = intValue("armouriesStartTicks", 24);
  const buildTicks = intValue("buildTicks", 9);
  const draftDurationTicks = intValue("draftDurationTicks", 13);
  const timelineType = $("timelineType").value;
  const stablesStartTicks = timelineType === "haste" ? intValue("hasteOnlyStartTicks", 38) : intValue("defaultStablesStartTicks", 38);

  if (draftDurationTicks < 1) {
    warnings.push("Ticks to draft target must be at least 1.");
  }

  if (trainingTicks > classicFinalTrainTicks) {
    warnings.push(`Classic final train starts too late for CF readiness; it completes ${trainingTicks - classicFinalTrainTicks} tick${trainingTicks - classicFinalTrainTicks === 1 ? "" : "s"} after CF.`);
  }

  if (buildTicks > armouriesStartTicks) {
    warnings.push("Entered build time is longer than the Armouries build window.");
  }

  if (buildTicks > stablesStartTicks) {
    warnings.push("Entered build time means Stables complete after CF.");
  }

  const warningBox = $("warningBox");
  if (warnings.length) {
    warningBox.hidden = false;
    warningBox.textContent = warnings.join(" ");
  } else {
    warningBox.hidden = true;
    warningBox.textContent = "";
  }
}

function copyText() {
  if (!state.rows.length) {
    renderTimeline();
  }

  const text = state.rows
    .map((row) => `${row.timing} | ${row.utopiaDate} | ${row.action}${row.note ? " | " + row.note : ""}`)
    .join("\n");

  navigator.clipboard.writeText(text);
}

function copyRoyalCommands() {
  if (!state.royalCommandsText) {
    renderTimeline();
  }

  navigator.clipboard.writeText(state.royalCommandsText);
}

function csvEscape(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function copyCsv() {
  if (!state.rows.length) {
    renderTimeline();
  }

  const csv = [
    "Timing,Utopia Date,Action,ETA Notes",
    ...state.rows.map((row) => [row.timing, row.utopiaDate, row.action, row.note].map(csvEscape).join(","))
  ].join("\n");

  navigator.clipboard.writeText(csv);
}

function settingsSnapshot() {
  const fields = [
    "cfYear",
    "cfMonth",
    "cfDay",
    "timelineType",
    "draftDurationTicks",
    "trainingTicks",
    "buildTicks",
    "hasteOnlyStartTicks",
    "defaultStablesStartTicks",
    "armouriesStartTicks",
    "classicFinalTrainTicks",
    "benedictionStartTicks",
    "benedictionHasteSwitchTicks"
  ];

  const data = {};
  for (const id of fields) {
    data[id] = $(id).value;
  }

  return data;
}

function saveSettings() {
  localStorage.setItem("utopiaEowcfSettingsV6", JSON.stringify(settingsSnapshot()));
}

function loadSettings() {
  const raw = localStorage.getItem("utopiaEowcfSettingsV6");
  if (!raw) return;

  try {
    const data = JSON.parse(raw);
    for (const [id, value] of Object.entries(data)) {
      const el = $(id);
      if (el) {
        el.value = value;
      }
    }
  } catch {
    localStorage.removeItem("utopiaEowcfSettingsV6");
  }
}

function bindEvents() {
  const inputs = document.querySelectorAll("input, select");
  for (const input of inputs) {
    input.addEventListener("input", renderTimeline);
    input.addEventListener("change", renderTimeline);
  }

  $("generateBtn").addEventListener("click", renderTimeline);
  $("copyTextBtn").addEventListener("click", copyText);
  $("copyCsvBtn").addEventListener("click", copyCsv);
  $("copyRoyalBtn").addEventListener("click", copyRoyalCommands);
}

function init() {
  loadSettings();
  bindEvents();
  renderTimeline();
}

init();
