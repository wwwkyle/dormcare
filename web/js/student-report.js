/* DormCare · 我要报修 — the repair request page
 *
 * One menu card, one page, one job: describe the fault and file the request.
 * Everything else a student can do — read their records, correct their room,
 * change their password — lives on its own page behind its own card.
 *
 * The AI intake and the form are on the same page on purpose: the intake
 * FILLS the form, so splitting them would mean the student filling in the same
 * fields twice or being sent away and back with the text in their hands.
 *
 * Depends on common.js (window.DC) loaded first.
 */
(function (DC) {
  "use strict";

  var t = DC.t, esc = DC.esc, md = DC.md, fill = DC.fill;
  var fillSelect = DC.fillSelect, priLabel = DC.priLabel, pairsText = DC.pairsText;
  var SLOT_COUNT = DC.SLOT_COUNT;

  var types = [];
  var priorities = ["urgent", "high", "normal", "low"];
  var selType = null;
  var selPriority = "normal";
  var slots = [];
  var slotPainting = null;
  //: Off by default. The address is a property of the account, so the room
  //: fields stay hidden until the student says this is a shared area.
  var publicArea = false;
  var reportUploads = [];
  var agentSessionId = "";
  var agentRequestPending = false;
  var SESSION_KEY = "dormcare.agentSession";
  var draftSaveTimer = null;
  var identityDefaultsInitialized = false;

  function $(id) { return document.getElementById(id); }

  var Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  var asrRecording = false, asrTimer = null, asrStream = null,
      asrContext = null, asrProcessor = null, asrChunks = [], asrSampleRate = 16000,
      asrSamples = 0, asrPending = false;
  var speechRec = null, speechRunning = false;
  var ASR_MAX_SECONDS = 60;
  // Browsers capture at whatever the device runs at (44.1k, 48k, sometimes
  // 96k). The server only accepts a fixed set of rates, so the clip is always
  // resampled to 16 kHz mono — which also keeps 60 s at ~1.9 MB instead of
  // ~5.8 MB, well inside the 8 MB cap.
  var ASR_OUT_RATE = 16000;
  var ASR_MAX_BYTES = 8 * 1024 * 1024;

  function setSpeechHint(key) {
    var el = $("speechHint");
    if (!el) return;
    el.hidden = !key;
    el.textContent = key ? t(key) : "";
  }

  function asrEnabled() { return !!(DC.cfg && DC.cfg.asr_enabled); }

  function renderSpeechMode() {
    var btn = $("speechBtn");
    if (!btn) return;
    if (asrRecording || speechRunning) {
      btn.disabled = false;
      btn.textContent = t("asrStop");
      return;
    }
    btn.textContent = t(asrEnabled() ? "asrButton" : "speechStart");
    if (!asrEnabled() && !Speech) {
      btn.disabled = true;
      setSpeechHint("speechUnsupported");
    } else {
      btn.disabled = false;
    }
  }

  function writeAscii(view, offset, value) {
    for (var i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  }

  // Box-filter resampler. Averaging the samples that fall into one output
  // bin is a cheap anti-alias and is exact for integer ratios such as 48k->16k.
  function downsample(chunks, fromRate, toRate) {
    var total = 0, i, j;
    for (i = 0; i < chunks.length; i++) total += chunks[i].length;
    var outLen = Math.max(1, Math.floor(total * toRate / fromRate));
    var out = new Float32Array(outLen);
    if (fromRate === toRate) {
      var at = 0;
      for (i = 0; i < chunks.length; i++) {
        out.set(chunks[i].subarray(0, Math.max(0, outLen - at)), at);
        at += chunks[i].length;
        if (at >= outLen) break;
      }
      return out;
    }
    var step = fromRate / toRate, pos = 0;
    for (i = 0; i < chunks.length; i++) {
      var chunk = chunks[i];
      for (j = 0; j < chunk.length; j++, pos++) {
        var bin = Math.floor(pos / step);
        if (bin < outLen) out[bin] += chunk[j];
      }
    }
    for (i = 0; i < outLen; i++) out[i] = out[i] / step;
    return out;
  }

  // 16-bit mono PCM WAV: exactly what DeepSeek ASR accepts.
  function buildWav(pcm, rate) {
    var samples = pcm.length;
    var buffer = new ArrayBuffer(44 + samples * 2);
    var view = new DataView(buffer);
    writeAscii(view, 0, "RIFF");
    view.setUint32(4, 36 + samples * 2, true);
    writeAscii(view, 8, "WAVE");
    writeAscii(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeAscii(view, 36, "data");
    view.setUint32(40, samples * 2, true);
    for (var i = 0, offset = 44; i < samples; i++, offset += 2) {
      var value = Math.max(-1, Math.min(1, pcm[i]));
      view.setInt16(offset, value < 0 ? value * 0x8000 : value * 0x7fff, true);
    }
    return buffer;
  }

  function toBase64(buffer) {
    var bytes = new Uint8Array(buffer), binary = "", step = 0x8000;
    for (var i = 0; i < bytes.length; i += step) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return window.btoa(binary);
  }

  function appendTranscript(text) {
    var box = $("intakeText");
    text = (text || "").trim();
    if (!box || !text) return;
    box.value = (box.value.trim() + " " + text).trim();
    box.focus();
  }

  function stopAsrRecording() {
    if (!asrRecording) return;
    asrRecording = false;
    if (asrTimer) { window.clearTimeout(asrTimer); asrTimer = null; }
    var chunks = asrChunks.slice(), rate = asrSampleRate;
    asrChunks = [];
    try {
      if (asrProcessor) asrProcessor.disconnect();
      if (asrStream) asrStream.getTracks().forEach(function (track) { track.stop(); });
      if (asrContext) asrContext.close();
    } catch (ignore) {}
    asrProcessor = null; asrStream = null; asrContext = null;
    renderSpeechMode();

    var samples = 0;
    for (var i = 0; i < chunks.length; i++) samples += chunks[i].length;
    if (!rate || samples < rate / 2) { setSpeechHint("asrNoAudio"); return; }
    var limit = (DC.cfg && DC.cfg.asr_max_seconds) || ASR_MAX_SECONDS;
    // Trim to the product limit rather than discarding: running five seconds
    // long should cost those five seconds, not the whole description.
    var pcm = downsample(chunks, rate, ASR_OUT_RATE);
    var maxSamples = Math.floor(limit * ASR_OUT_RATE);
    if (pcm.length > maxSamples) pcm = pcm.subarray(0, maxSamples);
    var wav = buildWav(pcm, ASR_OUT_RATE);
    if (wav.byteLength > ASR_MAX_BYTES) { setSpeechHint("asrTooLong"); return; }
    setSpeechHint("asrBusy");
    DC.post("/api/asr/transcribe", { audio: toBase64(wav), mime: "audio/wav" })
      .then(function (res) {
        var code = (res.data && res.data.code) || "asrFailed";
        if (!res.ok || !res.data || !res.data.ok || !res.data.text) {
          setSpeechHint(t(code) !== code ? code : "asrFailed");
          return;
        }
        appendTranscript(res.data.text);
        setSpeechHint("");
      }).catch(function () { setSpeechHint("asrFailed"); });
  }

  function startAsrRecording() {
    var nav = window.navigator || {};
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!nav.mediaDevices || !nav.mediaDevices.getUserMedia || !Ctx
        || (!Ctx.prototype.createScriptProcessor && !Ctx.prototype.createJavaScriptNode)) {
      setSpeechHint("asrUnsupported");
      return;
    }
    if (asrPending) return;      // a second click while the mic is opening
    // Permission + device handshake takes a moment; saying so stops the
    // student from starting the description into a closed microphone.
    asrPending = true;
    setSpeechHint("asrOpening");
    nav.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true }
    }).then(function (stream) {
      asrPending = false;
      var ctx = new Ctx();
      if (ctx.state === "suspended" && ctx.resume) ctx.resume();
      var source = ctx.createMediaStreamSource(stream);
      var processor = ctx.createScriptProcessor
        ? ctx.createScriptProcessor(4096, 1, 1) : ctx.createJavaScriptNode(4096, 1, 1);
      var silent = ctx.createGain();
      silent.gain.value = 0;
      asrChunks = [];
      asrSamples = 0;
      asrSampleRate = ctx.sampleRate || 16000;
      var limit = (DC.cfg && DC.cfg.asr_max_seconds) || ASR_MAX_SECONDS;
      var limitSamples = Math.ceil(limit * asrSampleRate);
      processor.onaudioprocess = function (e) {
        if (!asrRecording) return;
        var data = new Float32Array(e.inputBuffer.getChannelData(0));
        // The 60 s timer is throttled in a background tab, so the buffer gets
        // its own ceiling — the clip is trimmed on send anyway.
        if (asrSamples + data.length > limitSamples) {
          window.setTimeout(stopAsrRecording, 0);
          return;
        }
        asrSamples += data.length;
        asrChunks.push(data);
      };
      source.connect(processor);
      processor.connect(silent);
      silent.connect(ctx.destination);
      asrStream = stream; asrContext = ctx; asrProcessor = processor;
      asrRecording = true;
      setSpeechHint("asrRecording");
      renderSpeechMode();
      asrTimer = window.setTimeout(stopAsrRecording, limit * 1000);
    }).catch(function () {
      asrPending = false;
      setSpeechHint("asrDenied");
    });
  }

  // Browser dictation (Web Speech API). Only used when the server has no
  // DeepSeek key. Two things used to truncate every take: `continuous` was
  // left at its default false, so the recognizer ended at the first pause,
  // and onresult read only `results[0][0]`, throwing away every phrase after
  // the first one in the same event.
  function fallbackSpeech() {
    if (speechRunning && speechRec) {
      try { speechRec.stop(); } catch (ignore) {}
      return;
    }
    if (!Speech) { setSpeechHint("speechUnsupported"); return; }
    var rec = new Speech();
    // Dictation follows the device language, not the page language: speaking
    // English into a zh-CN recognizer produces gibberish.
    var device = (window.navigator && window.navigator.language) || "";
    rec.lang = /^zh/i.test(device) ? "zh-CN"
      : /^en/i.test(device) ? "en-US"
      : (DC.lang === "zh" ? "zh-CN" : "en-US");
    rec.continuous = true;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    var heard = false, failed = "";
    rec.onresult = function (event) {
      var text = "";
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var result = event.results[i];
        if (!result.isFinal) continue;
        text += (text ? " " : "") + (result[0].transcript || "");
      }
      text = text.trim();
      if (!text) return;
      heard = true;
      appendTranscript(text);
      setSpeechHint("");
    };
    rec.onerror = function (event) {
      var code = (event && event.error) || "";
      failed = code || "failed";
      if (code === "not-allowed" || code === "service-not-allowed") {
        setSpeechHint("asrDenied");
      } else if (code === "network") {
        // Chrome sends the audio to a cloud recognizer; where that host is
        // unreachable the take dies immediately, which is the usual cause of
        // an instant failure in mainland China.
        setSpeechHint("speechNetwork");
      } else if (code === "no-speech" || code === "aborted") {
        setSpeechHint("asrNoAudio");
      } else {
        setSpeechHint("speechFailed");
      }
    };
    rec.onend = function () {
      speechRunning = false; speechRec = null;
      renderSpeechMode();
      if (!failed && !heard) setSpeechHint("asrNoAudio");
      else if (!failed) setSpeechHint("");
    };
    speechRec = rec;
    speechRunning = true;
    setSpeechHint("speechListening");
    renderSpeechMode();
    try { rec.start(); } catch (e) {
      speechRunning = false; speechRec = null;
      renderSpeechMode();
      setSpeechHint("speechFailed");
    }
  }

  /* ====================================================================== */
  /*  chips                                                                 */
  /* ====================================================================== */

  function renderTypeChips() {
    var node = $("typeChips");
    if (!node) return;
    // The fixed labour time used to ride along here as a <small>. It is an
    // internal scheduling constant: showing it to the student invites an
    // argument about a number that was never negotiable, and it is none of
    // their business how the technician's day is costed.
    node.innerHTML = types.map(function (x) {
      return '<button type="button" data-t="' + esc(x.id) + '" aria-pressed="' +
        (x.id === selType ? "true" : "false") + '" title="' +
        esc(DC.lang === "zh" ? x.zh_note : x.en_note) + '">' +
        esc(DC.lang === "zh" ? x.zh : x.en) + "</button>";
    }).join("");
  }

  function renderPriorityChips() {
    var node = $("priChips");
    if (!node) return;
    node.innerHTML = priorities.map(function (p) {
      var info = (DC.cfg && DC.cfg.priorities && DC.cfg.priorities[p]) || {};
      var name = info[DC.lang] || p;
      var desc = (DC.lang === "zh" ? info.zh_desc : info.en_desc) || "";
      return '<button type="button" data-p="' + esc(p) + '" aria-pressed="' +
        (p === selPriority ? "true" : "false") + '" title="' + esc(desc) + '">' +
        esc(name) + "</button>";
    }).join("");
  }

  /* ====================================================================== */
  /*  address + dates                                                       */
  /* ====================================================================== */

  function renderCollegeOptions() {
    if (!DC.cfg) return;
    fillSelect($("fCollege"), DC.collegeOptionsHtml());
    renderBlockOptions();
  }

  /** Block/tower picker — driven by the college's recorded block list. */
  function renderBlockOptions() {
    var sel = $("fCollege"), blk = $("fBlock"), hint = $("blockHint");
    if (!sel || !blk || !DC.cfg) return;
    fillSelect(blk, DC.blockOptionsHtml(sel.value));
    blk.disabled = !DC.realBlockCount(sel.value);
    if (hint) hint.textContent = DC.blockHintText(sel.value);
  }

  function renderDateOptions() {
    if (!DC.cfg) return;
    fillSelect($("fDate"), (DC.cfg.days || []).map(function (d) {
      return '<option value="' + esc(d) + '">' + esc(DC.dayLabel(d)) + "</option>";
    }).join(""));
  }

  /**
   * The address block: locked to the account, unlocked only for a shared area.
   *
   * This used to be three editable fields filled in on every report, which is
   * how one account ended up holding tickets in nine colleges. The server now
   * stamps the address from the account, so the inputs only exist for the one
   * case that legitimately needs a different address.
   */
  function renderAddress(user) {
    var own = $("addrOwn"), fields = $("addrFields"), note = $("addrNote");
    if (own) own.textContent = DC.ownAddress(user) || t("addrUnknown");
    if (fields) fields.hidden = !publicArea;
    if (note) note.textContent = publicArea ? t("addrPublicNote") : t("addrLockedNote");
    var box = $("addr");
    if (box) box.dataset.public = publicArea ? "1" : "0";
    if (publicArea) renderBlockOptions();
  }

  function initializeIdentityDefaults(user) {
    if (identityDefaultsInitialized || !user) return;
    identityDefaultsInitialized = true;
    var name = $("fName"), contact = $("fContact"), hint = $("contactHint");
    if (name && !name.value) name.value = DC.defaultStudentName(user, DC.lang);
    if (contact && !contact.value && user.phone) contact.value = user.phone;
    if (hint) {
      hint.hidden = !!user.phone;
      hint.textContent = user.phone ? "" : t("contactMissingPhone");
    }
  }

  /* ====================================================================== */
  /*  availability grid                                                     */
  /* ====================================================================== */

  function renderSlots() {
    var node = $("slotGrid");
    if (!node) return;
    var html = "";
    for (var i = 0; i < SLOT_COUNT; i++) {
      var lunch = (i >= DC.LUNCH_FROM && i < DC.LUNCH_TO);
      html += '<button type="button" data-i="' + i + '" class="' + (lunch ? "lunch" : "") +
        '" aria-pressed="' + (slots[i] ? "true" : "false") + '">' +
        DC.slotTimeText(i) + "</button>";
    }
    node.innerHTML = html;
    renderSlotSummary();
  }

  /** Merge consecutive selected slots into [start, end] pairs. */
  function selectedPairs() {
    var pairs = [], run = null;
    for (var i = 0; i < SLOT_COUNT; i++) {
      if (slots[i]) {
        if (run === null) run = i;
      } else if (run !== null) {
        pairs.push([run, i - 1]);
        run = null;
      }
    }
    if (run !== null) pairs.push([run, SLOT_COUNT - 1]);
    return pairs;
  }

  function renderSlotSummary() {
    var node = $("slotSummary");
    if (!node) return;
    var pairs = selectedPairs();
    if (!pairs.length) {
      node.className = "slot-summary";
      node.textContent = t("slotNone");
    } else {
      var count = slots.filter(Boolean).length;
      node.className = "slot-summary has";
      node.textContent = fill(t("slotPicked"), { n: count, list: pairsText(pairs) });
    }
  }

  function setAll(on) {
    slots = slots.map(function () { return on; });
    renderSlots();
  }

  function renderPhotos() {
    var node = $("photoPreview");
    node.innerHTML = reportUploads.map(function (x) {
      return '<figure><img src="' + esc(x.url) + '" alt=""><button type="button" ' +
        'class="btn tiny danger" aria-label="' + esc(t("photoRemove")) +
        '" data-remove-photo="' + esc(x.id) + '">×</button></figure>';
    }).join("");
  }

  function fileData(file) {
    return new Promise(function (resolve, reject) {
      if (!/^(image\/jpeg|image\/png)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
        reject(new Error(t("photoInvalid"))); return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        resolve({ mime: file.type, data: String(reader.result).split(",", 2)[1] });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function agentImageLimit() {
    return (DC.cfg && DC.cfg.agent_image_limit) || 5;
  }

  function renderPhotoRules() {
    $("agentPhotoRules").textContent = fill(t("agentPhotoRules"), { n: agentImageLimit() });
  }

  function uploadFiles(files, purpose) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return Promise.resolve([]);
    if (list.length + reportUploads.length > agentImageLimit()) {
      return Promise.reject(new Error(fill(t("agentPhotoTooMany"), { n: agentImageLimit() })));
    }
    return Promise.all(list.map(fileData)).then(function (images) {
      return DC.post("/api/uploads", { purpose: purpose || "ticket", images: images });
    }).then(function (res) {
      if (!res.ok) throw new Error(DC.errorText(res.data));
      return res.data.uploads || [];
    });
  }

  /* ====================================================================== */
  /*  Unified conversational intake                                         */
  /* ====================================================================== */

  var conversation = [];
  var lastAgentResult = null;
  var lastAgentDraft = null;

  function setStage(stage) {
    var order = ["describe", "assist", "draft", "confirm"];
    var index = Math.max(0, order.indexOf(stage));
    Array.prototype.forEach.call($("intakeSteps").querySelectorAll("li"), function (node, i) {
      node.className = i < index ? "done" : (i === index ? "active" : "");
    });
  }

  function repairName(id) {
    var item = types.filter(function (x) { return x.id === id; })[0];
    return item ? (DC.lang === "zh" ? item.zh : item.en) : id;
  }

  function renderConversation() {
    var log = $("agentLog");
    // The latest assistant turn is rendered as the structured result card
    // below; keep earlier turns here so the current reply is not duplicated.
    var turns = conversation.slice();
    if (turns.length && turns[turns.length - 1].role === "assistant") turns.pop();
    log.hidden = !turns.length;
    log.innerHTML = turns.map(function (turn) {
      var assistant = turn.role === "assistant";
      return '<div class="agent-turn"><strong>' +
        esc(assistant ? t("agentAssistant") : t("agentYou")) + '：</strong><div class="' +
        (assistant ? "markdown-body" : "agent-user-text") + '">' +
        (assistant ? md(turn.text || "") : esc(turn.text || "")) + "</div></div>";
    }).join("");
  }

  function applyAgentDraft(draft, noScroll) {
    if (!draft) return;
    lastAgentDraft = draft;
    if (draft.repair_type) selType = draft.repair_type;
    if (draft.priority) selPriority = draft.priority;
    if (draft.title) $("fTitle").value = draft.title;
    if (draft.description) $("fDesc").value = draft.description;
    if (typeof draft.public_area === "boolean") {
      var user = DC.me || {};
      publicArea = draft.public_area;
      $("fPublic").checked = publicArea;
      if (publicArea) $("fCollege").value = draft.college || user.college || "";
      renderAddress();
      if (publicArea) {
        $("fBlock").value = draft.block || user.block || "";
        $("fDorm").value = draft.dorm || "";
      }
    }
    $("formAiTag").hidden = false;
    renderTypeChips();
    renderPriorityChips();
    $("draftSection").hidden = false;
    $("agentDraft").hidden = false;
    $("agentDraft").innerHTML =
      "<strong>" + esc(t("agentDraftSummary")) + "</strong><div class=\"kv\">" +
      "<b>" + esc(t("aiClass")) + "：" + esc(repairName(draft.repair_type)) + "</b>" +
      "<b>" + esc(t("aiPriority")) + "：" + esc(priLabel(draft.priority)) + "</b>" +
      "<b>" + esc(t("reportPhotos")) + "：" + (draft.image_ids || []).length + "</b></div>";
    $("agentConfirm").hidden = false;
    $("submitBtn").hidden = true;
    setStage("draft");
    if (!noScroll) $("draftSection").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderAgentResult(data) {
    lastAgentResult = data;
    $("agentResult").hidden = false;
    $("agentResult").className = "agent-result";
    $("agentReply").innerHTML = md(data.reply || "");
    $("safetyAlert").hidden = true;
    $("safetyAlert").textContent = "";
    $("agentMeta").hidden = true;
    $("agentMeta").textContent = "";
    if (data.image_delivery && data.image_delivery.status === "sent") {
      $("agentMeta").hidden = false;
      $("agentMeta").textContent = fill(t("agentImagesDelivered"), { n: data.image_delivery.count });
    }
    if (!data.ready && !data.complete && data.stage !== "manual") $("agentConfirm").hidden = true;
    var missing = data.missing || [];
    $("agentMissing").hidden = !missing.length;
    $("agentMissing").innerHTML = missing.length
      ? "<strong>" + esc(t("missingTitle")) + "</strong><ul>" +
        missing.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") +
        "</ul>" : "";
    var options = data.question_options || [];
    $("questionOptions").hidden = !options.length;
    $("questionOptions").innerHTML = options.map(function (x) {
      return '<button type="button" class="btn ghost" data-question-option="' +
        esc(x.value) + '">' + esc(x.label) + "</button>";
    }).join("");
    var routes = data.route_options || [];
    var firstChoice = data.state === "route_choice" || data.stage === "route_choice";
    $("routeActions").hidden = !firstChoice;
    $("routeSelfHelp").hidden =
      !routes.some(function (x) { return x.id === "self_help" && x.enabled; });
    $("routeRepair").textContent = t("routeRepair");
    $("agentAdvice").hidden =
      data.stage !== "advice" && data.stage !== "no_solution";
    if (data.stage === "follow_up" || data.stage === "advice") setStage("assist");
    if (data.stage === "resolved") {
      setStage("confirm");
      $("agentAdvice").hidden = true;
      $("intakeText").disabled = true;
      $("agentSend").disabled = true;
    }
  }

  function setAgentBusy(button, pending) {
    agentRequestPending = pending;
    DC.busy(button, pending);
    var disabled = pending || (lastAgentResult && lastAgentResult.stage === "resolved");
    ["agentSend", "agentResolved", "agentNeedRepair", "routeSelfHelp", "routeRepair"].forEach(function (id) {
      $(id).disabled = !!disabled;
    });
    ["photoInput", "intakeClearBtn", "manualOpen"].forEach(function (id) {
      $(id).disabled = pending;
    });
  }

  function sendAgentMessage() {
    if (agentRequestPending) return;
    var text = $("intakeText").value.trim();
    if (!text && !reportUploads.length) {
      DC.setMsg($("agentMsg"), "err_empty_text", "err");
      return;
    }
    setAgentBusy($("agentSend"), true);
    var start = agentSessionId ? Promise.resolve() :
      DC.post("/api/agent/session", { lang: DC.lang }).then(function (res) {
        if (!res.ok) throw new Error(DC.errorText(res.data));
        agentSessionId = res.data.session.id;
      });
    start.then(function () {
      return DC.post("/api/agent/message", {
        id: agentSessionId,
        lang: DC.lang,
        text: text,
        image_ids: reportUploads.map(function (x) { return x.id; })
      });
    }).then(function (res) {
      if (!res.ok) throw new Error(DC.errorText(res.data));
      conversation.push({
        role: "user",
        text: text || fill(t("agentImagesOnly"), { n: reportUploads.length })
      });
      conversation.push({
        role: "assistant",
        lang: res.data.lang || DC.lang,
        text: res.data.reply || ""
      });
      renderConversation();
      renderAgentResult(res.data);
      if (res.data.ready) applyAgentDraft(res.data.draft);
      $("intakeText").value = "";
      try { localStorage.setItem(SESSION_KEY, agentSessionId); } catch (ignore) {}
      DC.setMsg($("agentMsg"), "", "");
    }).catch(function (e) {
      conversation.push({ role: "assistant", text: e.message || t("err_network") });
      renderConversation();
      DC.setMsg($("agentMsg"), "", "err");
      $("agentMsg").textContent = t("agentFallback");
    }).then(function () {
      setAgentBusy($("agentSend"), false);
    });
  }

  function agentAction(action) {
    if (!agentSessionId || agentRequestPending) return;
    var button = action === "resolved" ? $("agentResolved") :
      (action === "self_help" ? $("routeSelfHelp") :
       (action === "create_draft" ? $("agentNeedRepair") : $("routeRepair")));
    setAgentBusy(button, true);
    DC.post("/api/agent/message", {
      id: agentSessionId, action: action, lang: DC.lang,
      image_ids: reportUploads.map(function (x) { return x.id; })
    }).then(function (res) {
      if (!res.ok) throw new Error(DC.errorText(res.data));
      if (res.data.user_message) {
        conversation.push({ role: "user", text: res.data.user_message });
      }
      conversation.push({ role: "assistant", lang: res.data.lang || DC.lang,
                          text: res.data.reply || "" });
      renderConversation();
      renderAgentResult(res.data);
      if (res.data.draft && (res.data.ready || res.data.stage === "manual")) {
        applyAgentDraft(res.data.draft);
      }
    }).catch(function (e) {
      DC.setMsg($("agentMsg"), "", "err");
      $("agentMsg").textContent = e.message;
    }).then(function () { setAgentBusy(button, false); });
  }

  function track(event, extra) {
    if (!agentSessionId) return;
    var body = extra || {};
    body.id = agentSessionId;
    body.event = event;
    body.lang = DC.lang;
    DC.post("/api/agent/event", body).catch(function () {});
  }

  function saveServerDraft() {
    if (!agentSessionId || $("draftSection").hidden) return;
    window.clearTimeout(draftSaveTimer);
    draftSaveTimer = window.setTimeout(function () {
      DC.post("/api/agent/message", {
        id: agentSessionId, action: "save_draft", lang: DC.lang,
        draft: {
          title: $("fTitle").value.trim(), repair_type: selType,
          priority: selPriority, description: $("fDesc").value.trim(),
          expected_date: $("fDate").value, slots: selectedPairs(),
          contact: $("fContact").value.trim(), public_area: publicArea,
          college: publicArea ? $("fCollege").value : "",
          block: publicArea ? $("fBlock").value : "",
          dorm: publicArea ? $("fDorm").value.trim() : ""
        }
      }).then(function (res) { if (res.ok) track("draft_saved"); });
    }, 350);
  }

  function restoreAgentSession() {
    var id = "";
    try { id = localStorage.getItem(SESSION_KEY) || ""; } catch (ignore) {}
    if (!id) return Promise.resolve();
    return DC.api("/api/agent/session?id=" + encodeURIComponent(id) +
      "&lang=" + encodeURIComponent(DC.lang)).then(function (res) {
      if (!res.ok || !res.data.session || res.data.session.ticket_id ||
          res.data.session.resolved) {
        try { localStorage.removeItem(SESSION_KEY); } catch (ignore) {}
        return;
      }
      var s = res.data.session;
      agentSessionId = s.id;
      conversation = (s.history || []).map(function (x) {
        return { role: x.role, text: x.content || "", lang: x.lang || "zh" };
      });
      reportUploads = (s.image_ids || []).map(function (imageId) {
        return { id: imageId, url: "/api/uploads/" + encodeURIComponent(imageId) };
      });
      renderPhotos();
      renderConversation();
      renderAgentResult(s);
      if (s.draft && (s.ready || s.stage === "manual")) applyAgentDraft(s.draft, true);
      DC.setMsg($("agentMsg"), "", "ok");
      $("agentMsg").textContent = t("draftRestored");
      track("draft_restored");
    }).catch(function () {
      try { localStorage.removeItem(SESSION_KEY); } catch (ignore) {}
    });
  }

  function refreshDraftImages() {
    if (!agentSessionId || !lastAgentDraft || agentRequestPending) return;
    setAgentBusy($("agentSend"), true);
    $("agentConfirm").hidden = true;
    DC.post("/api/agent/message", {
      id: agentSessionId, action: "create_draft", lang: DC.lang,
      image_ids: reportUploads.map(function (x) { return x.id; })
    }).then(function (res) {
      if (!res.ok) throw new Error(DC.errorText(res.data));
      renderAgentResult(res.data);
      if (res.data.ready) applyAgentDraft(res.data.draft, true);
    }).catch(function (e) {
      DC.setMsg($("agentMsg"), "", "err");
      $("agentMsg").textContent = e.message;
    }).then(function () { setAgentBusy($("agentSend"), false); });
  }

  /* ====================================================================== */
  /*  submit                                                                */
  /* ====================================================================== */

  function submitTicket() {
    var pairs = selectedPairs();
    var msg = $("formMsg");
    if (!selType) { DC.setMsg(msg, "needType", "err"); return; }
    // The room is only the student's problem to state when it is NOT their
    // own room — otherwise the server already knows it.
    if (publicArea && !$("fDorm").value.trim()) {
      DC.setMsg(msg, "needPublicWhere", "err");
      return;
    }
    if (!pairs.length) { DC.setMsg(msg, "needSlots", "err"); return; }

    DC.busy($("submitBtn"), true);
    DC.setMsg(msg, "", "");

    var payload = {
      lang: DC.lang,
      // The one flag that lets a ticket carry an address other than the
      // account's own room. Everything below it is ignored unless it is set.
      public_area: publicArea,
      repair_type: selType,
      priority: selPriority,
      date: $("fDate").value,
      slots: pairs,
      description: $("fDesc").value.trim(),
      title: $("fTitle").value.trim(),
      student_name: $("fName").value.trim(),
      contact: $("fContact").value.trim(),
      ai_reason: "",
      ai_source: "",
      image_ids: reportUploads.map(function (x) { return x.id; })
    };
    if (publicArea) {
      payload.college = $("fCollege").value;
      payload.block = $("fBlock") ? ($("fBlock").value || "") : "";
      payload.dorm = $("fDorm").value.trim();
    }

    var endpoint = "/api/tickets";
    if (agentSessionId) {
      endpoint = "/api/agent/confirm";
      payload.id = agentSessionId;
    }
    DC.post(endpoint, payload).then(function (res) {
      DC.busy($("submitBtn"), false);
      if (!res.ok) {
        msg.dataset.code = "";
        msg.dataset.state = "err";
        msg.textContent = DC.errorText(res.data);
        return;
      }
      msg.dataset.code = "";
      msg.dataset.state = "ok";
      // The new ticket now lives on the records page, so send them there
      // rather than leaving them on a form they have already submitted.
      DC.setMsg(msg, "submitOkRedirect", "ok");
      try { localStorage.removeItem(SESSION_KEY); } catch (ignore) {}
      window.setTimeout(function () { window.location.replace("/records.html"); }, 1400);
      DC.refreshHealth();
    }).catch(function () {
      DC.busy($("submitBtn"), false);
      DC.setMsg(msg, "err_network", "err");
    });
  }

  /* ====================================================================== */
  /*  events + boot                                                         */
  /* ====================================================================== */

  function wire() {
    $("typeChips").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-t]");
      if (!b) return;
      selType = b.getAttribute("data-t");
      renderTypeChips();
    });

    $("priChips").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-p]");
      if (!b) return;
      selPriority = b.getAttribute("data-p");
      renderPriorityChips();
    });

    $("fCollege").addEventListener("change", renderBlockOptions);

    // Ticking "public area" is the only way to unlock the address fields.
    $("fPublic").addEventListener("change", function () {
      publicArea = !!this.checked;
      if (publicArea) {
        // Start from the student's own college so the picker is never blank,
        // then let them move the pin to wherever the shared area actually is.
        if (DC.me && DC.me.college) $("fCollege").value = DC.me.college;
      }
      renderAddress();
      if (publicArea && DC.me && DC.me.block) $("fBlock").value = DC.me.block;
    });

    /* drag-select the availability grid */
    var grid = $("slotGrid");
    function slotFromEvent(e) {
      var b = e.target.closest("button[data-i]");
      return b ? Number(b.getAttribute("data-i")) : null;
    }
    grid.addEventListener("mousedown", function (e) {
      var i = slotFromEvent(e);
      if (i === null) return;
      e.preventDefault();
      slotPainting = !slots[i];
      slots[i] = slotPainting;
      renderSlots();
    });
    grid.addEventListener("mouseover", function (e) {
      if (slotPainting === null) return;
      var i = slotFromEvent(e);
      if (i === null || slots[i] === slotPainting) return;
      slots[i] = slotPainting;
      renderSlots();
    });
    document.addEventListener("mouseup", function () { slotPainting = null; });
    grid.addEventListener("click", function (e) {
      // keyboard / tap fallback: mousedown already handled mouse, so only act
      // when the pointer did not come from a mouse drag
      if (e.detail === 0) {
        var i = slotFromEvent(e);
        if (i === null) return;
        slots[i] = !slots[i];
        renderSlots();
      }
    });

    $("slotClear").addEventListener("click", function () { setAll(false); });
    $("slotMorning").addEventListener("click", function () {
      slots = slots.map(function (_, i) { return i < DC.LUNCH_FROM; }); renderSlots();
    });
    $("slotAfternoon").addEventListener("click", function () {
      slots = slots.map(function (_, i) { return i >= DC.LUNCH_TO; }); renderSlots();
    });
    $("slotAll").addEventListener("click", function () { setAll(true); });

    $("agentSend").addEventListener("click", sendAgentMessage);
    $("agentResolved").addEventListener("click", function () { agentAction("resolved"); });
    $("agentNeedRepair").addEventListener("click", function () { agentAction("create_draft"); });
    $("routeSelfHelp").addEventListener("click", function () { agentAction("self_help"); });
    $("routeRepair").addEventListener("click", function () { agentAction("smart_repair"); });
    $("questionOptions").addEventListener("click", function (e) {
      var b = e.target.closest("[data-question-option]");
      if (!b || !agentSessionId || agentRequestPending) return;
      setAgentBusy(b, true);
      DC.post("/api/agent/message", {
        id: agentSessionId, lang: DC.lang,
        option: b.getAttribute("data-question-option"),
        image_ids: reportUploads.map(function (x) { return x.id; })
      }).then(function (res) {
        if (!res.ok) throw new Error(DC.errorText(res.data));
        renderAgentResult(res.data);
        if (res.data.ready) applyAgentDraft(res.data.draft);
        track("question_answered");
      }).catch(function (e2) {
        DC.setMsg($("agentMsg"), "", "err"); $("agentMsg").textContent = e2.message;
      }).then(function () { setAgentBusy(b, false); });
    });
    $("manualOpen").addEventListener("click", function () {
      if (agentSessionId) {
        DC.post("/api/agent/message", {
          id: agentSessionId, action: "manual", lang: DC.lang
        })
          .then(function (res) {
            if (res.ok && res.data.draft) applyAgentDraft(res.data.draft, true);
          });
      }
      $("draftSection").hidden = false;
      $("formAiTag").hidden = true;
      $("agentDraft").hidden = true;
      $("agentConfirm").hidden = true;
      $("submitBtn").hidden = false;
      setStage("draft");
      $("draftSection").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("intakeClearBtn").addEventListener("click", function () {
      var previous = agentSessionId;
      $("intakeText").value = "";
      $("intakeText").disabled = false;
      $("agentSend").disabled = false;
      $("fTitle").value = "";
      $("fDesc").value = "";
      $("agentResult").hidden = true;
      $("agentAdvice").hidden = true;
      $("routeActions").hidden = true;
      $("questionOptions").hidden = true;
      $("agentDraft").hidden = true;
      $("agentConfirm").hidden = true;
      $("submitBtn").hidden = false;
      $("draftSection").hidden = true;
      $("formAiTag").hidden = true;
      conversation = [];
      lastAgentResult = null;
      lastAgentDraft = null;
      reportUploads = [];
      agentSessionId = "";
      try { localStorage.removeItem(SESSION_KEY); } catch (ignore) {}
      setStage("describe");
      renderConversation();
      renderPhotos();
      DC.setMsg($("agentMsg"), "", "");
      DC.setMsg($("formMsg"), "", "");
      if (previous) {
        DC.post("/api/agent/message", {
          id: previous, action: "reset", lang: DC.lang
        }).catch(function () {});
      }
    });

    $("submitBtn").addEventListener("click", submitTicket);
    $("draftSection").addEventListener("input", saveServerDraft);
    $("draftSection").addEventListener("change", saveServerDraft);

    $("photoInput").addEventListener("change", function () {
      if (agentRequestPending) return;
      setAgentBusy($("agentSend"), true);
      uploadFiles(this.files, "agent").then(function (items) {
        reportUploads = reportUploads.concat(items);
        renderPhotos();
        setAgentBusy($("agentSend"), false);
        refreshDraftImages();
      }).catch(function (e) {
        setAgentBusy($("agentSend"), false);
        DC.setMsg($("agentMsg"), "", "err");
        $("agentMsg").textContent = e.message + " " + t("photoFallback");
      });
      this.value = "";
    });
    $("photoPreview").addEventListener("click", function (e) {
      var b = e.target.closest("[data-remove-photo]");
      if (!b || agentRequestPending) return;
      reportUploads = reportUploads.filter(function (x) {
        return x.id !== b.getAttribute("data-remove-photo");
      });
      renderPhotos();
      refreshDraftImages();
    });

    $("speechBtn").addEventListener("click", function () {
      if (asrRecording) { stopAsrRecording(); return; }
      if (asrEnabled()) startAsrRecording();
      else fallbackSpeech();
    });
    renderSpeechMode();

    $("agentConfirm").addEventListener("click", function () {
      var pairs = selectedPairs();
      if (!pairs.length) { DC.setMsg($("formMsg"), "needSlots", "err"); return; }
      DC.busy($("agentConfirm"), true);
      setStage("confirm");
      DC.post("/api/agent/confirm", {
        id: agentSessionId, lang: DC.lang,
        date: $("fDate").value, slots: pairs,
        student_name: $("fName").value.trim(),
        contact: $("fContact").value.trim(),
        title: $("fTitle").value.trim(),
        repair_type: selType, priority: selPriority,
        description: $("fDesc").value.trim(),
        public_area: publicArea,
        college: publicArea ? $("fCollege").value : "",
        block: publicArea ? $("fBlock").value : "",
        dorm: publicArea ? $("fDorm").value.trim() : ""
      }).then(function (res) {
        if (!res.ok) throw new Error(DC.errorText(res.data));
        track("confirm_succeeded");
        try { localStorage.removeItem(SESSION_KEY); } catch (ignore) {}
        window.location.replace("/records.html");
      }).catch(function (e) {
        DC.busy($("agentConfirm"), false);
        DC.setMsg($("formMsg"), "", "err");
        $("formMsg").textContent = e.message;
      });
    });
  }

  DC.afterLang(function () {
    renderCollegeOptions();
    renderTypeChips();
    renderPriorityChips();
    renderDateOptions();
    renderSlots();
    renderAddress();
    renderPhotoRules();
    renderSpeechMode();
    var contactHint = $("contactHint");
    if (contactHint && !contactHint.hidden) contactHint.textContent = t("contactMissingPhone");
    renderConversation();
    if (lastAgentResult) renderAgentResult(lastAgentResult);
    if (lastAgentDraft) applyAgentDraft(lastAgentDraft, true);
  });

  wire();
  slots = slots.map(function () { return false; });

  // `"student"` is the second argument: identity is settled before the page
  // paints, and anyone who is not a student is sent to the menu instead.
  DC.start(function (user) {
    return DC.loadConfig().then(function () {
      types = (DC.cfg && DC.cfg.repair_types) || [];
      if (!selType && types.length) selType = types[0].id;
      renderCollegeOptions();
      // The picker starts on the student's own college — it is hidden until
      // "public area" is ticked, and it should already point somewhere sane
      // when it appears.
      if (user && user.college) $("fCollege").value = user.college;
      renderBlockOptions();
      if (user && user.block) $("fBlock").value = user.block;
      renderTypeChips();
      renderPriorityChips();
      renderDateOptions();
      renderSlots();
      renderAddress(user);
      renderPhotoRules();
      renderSpeechMode();
      initializeIdentityDefaults(user);
      return restoreAgentSession();
    });
  }, "student");
})(window.DC);
