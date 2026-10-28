document.addEventListener("DOMContentLoaded", () => {
  const byId = id => document.getElementById(id);
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const setFeedback = (element, message, error = false) => {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("error", error);
  };
  const validateInput = input => {
    if (!input) return true;
    const valid = input.checkValidity();
    input.classList.toggle("is-valid", valid);
    input.classList.toggle("is-invalid", !valid);
    return valid;
  };
  const bindLiveValidation = form => {
    if (!form) return;
    form.querySelectorAll("input, select, textarea").forEach(input => {
      input.addEventListener("input", () => validateInput(input));
      input.addEventListener("change", () => validateInput(input));
    });
  };
  document.querySelectorAll("[data-toggle-password]").forEach(button => {
    button.addEventListener("click", () => {
      const input = byId(button.dataset.togglePassword);
      if (input) input.type = input.type === "password" ? "text" : "password";
    });
  });

  const mobileMenu = byId("mobileMenu");
  const siteNav = byId("siteNav");
  if (mobileMenu && siteNav) {
    mobileMenu.addEventListener("click", () => {
      const open = siteNav.classList.toggle("open");
      mobileMenu.setAttribute("aria-expanded", String(open));
      mobileMenu.textContent = open ? "×" : "☰";
    });
  }

  const mythQuizList = byId("mythQuizList");
  if (mythQuizList) {
    const cards = [...mythQuizList.querySelectorAll(".myth-quiz-card")];
    const scoreLabel = byId("mythScore");
    const filter = byId("mythFilter");
    const finish = byId("mythFinish");
    const finishText = byId("mythFinishText");
    let correct = 0;
    let answered = 0;
    const updateScore = () => {
      scoreLabel.textContent = `${correct} / ${answered}`;
      const visible = cards.filter(card => !card.hidden);
      if (visible.length && visible.every(card => card.dataset.done === "true")) {
        finish.hidden = false;
        finishText.textContent = `Acertaste ${visible.filter(card => card.dataset.correct === "true").length} de ${visible.length} afirmaciones. ¡Sigue aprendiendo y consulta fuentes confiables!`;
      } else finish.hidden = true;
    };
    cards.forEach(card => {
      card.querySelectorAll(".myth-choice").forEach(button => button.addEventListener("click", () => {
        if (card.dataset.done === "true") return;
        const isCorrect = button.dataset.choice === card.dataset.answer;
        card.dataset.done = "true";
        card.dataset.correct = String(isCorrect);
        answered += 1;
        if (isCorrect) correct += 1;
        card.classList.add(isCorrect ? "is-correct" : "is-incorrect");
        card.querySelectorAll(".myth-choice").forEach(choice => {
          choice.disabled = true;
          if (choice.dataset.choice === card.dataset.answer) choice.classList.add("answer-correct");
        });
        const feedback = card.querySelector(".myth-feedback");
        feedback.hidden = false;
        feedback.classList.toggle("incorrect", !isCorrect);
        feedback.querySelector(".myth-result").textContent = isCorrect ? "¡Correcto!" : `No exactamente. La respuesta es ${card.dataset.answer === "mito" ? "MITO" : "REALIDAD"}.`;
        updateScore();
      }));
    });
    filter?.addEventListener("change", () => {
      cards.forEach(card => { card.hidden = filter.value !== "todos" && card.dataset.topic !== filter.value; });
      updateScore();
    });
    const resetQuiz = () => {
      correct = 0; answered = 0;
      cards.forEach(card => {
        delete card.dataset.done; delete card.dataset.correct;
        card.hidden = false;
        card.classList.remove("is-correct", "is-incorrect");
        card.querySelectorAll(".myth-choice").forEach(button => { button.disabled = false; button.classList.remove("answer-correct"); });
        const feedback = card.querySelector(".myth-feedback"); feedback.hidden = true; feedback.classList.remove("incorrect");
      });
      if (filter) filter.value = "todos";
      finish.hidden = true;
      updateScore();
    };
    byId("resetMythQuiz")?.addEventListener("click", resetQuiz);
    byId("tryAgainMyths")?.addEventListener("click", resetQuiz);
    updateScore();
  }

  const loginForm = byId("loginForm");
  bindLiveValidation(loginForm);
  if (loginForm) {
    loginForm.addEventListener("submit", event => {
      event.preventDefault();
      const email = byId("loginEmail");
      const password = byId("loginPassword");
      const valid = [email, password].map(validateInput).every(Boolean);
      if (!valid) {
        setFeedback(byId("loginFeedback"), "Revisa los campos marcados para continuar.", true);
        return;
      }
      const account = read("edusexAccount", null);
      const registered = read("edusexAccounts", []);
      const known = account && account.email === email.value.trim() && account.password === password.value;
      const knownList = registered.find(item => item.email === email.value.trim() && item.password === password.value);
      if (known || knownList || email.value.trim() && password.value.length >= 6) {
        const name = known ? account.name : knownList ? knownList.name : email.value.split("@")[0];
        write("edusexSession", {name, email: email.value.trim(), avatar: (known ? account.avatar : knownList ? knownList.avatar : "heart") || "heart"});
        window.location.href = "inicio.html";
      } else {
        setFeedback(byId("loginFeedback"), "No se pudo iniciar sesión. Revisa tus datos e inténtalo de nuevo.", true);
      }
    });
  }

  const registerForm = byId("registerForm");
  bindLiveValidation(registerForm);
  if (registerForm) {
    registerForm.addEventListener("submit", event => {
      event.preventDefault();
      const name = byId("registerName");
      const email = byId("registerEmail");
      const age = byId("registerAge");
      const password = byId("registerPassword");
      const confirm = byId("registerConfirm");
      const terms = byId("registerTerms");
      confirm.setCustomValidity(password.value === confirm.value ? "" : "Las contraseñas no coinciden.");
      const valid = [name, email, age, password, confirm, terms].map(validateInput).every(Boolean);
      if (!valid) {
        setFeedback(byId("registerFeedback"), "Revisa los campos marcados y acepta los términos.", true);
        return;
      }
      const accounts = read("edusexAccounts", []);
      if (accounts.some(item => item.email === email.value.trim())) {
        setFeedback(byId("registerFeedback"), "Ya existe una cuenta con ese correo.", true);
        return;
      }
      const avatar = registerForm.querySelector("input[name=registerAvatar]:checked")?.value || "heart";
      const account = {name: name.value.trim(), email: email.value.trim(), age: Number(age.value), password: password.value, avatar};
      accounts.push(account);
      write("edusexAccounts", accounts);
      write("edusexAccount", account);
      write("edusexSession", {name: account.name, email: account.email, avatar: account.avatar});
      setFeedback(byId("registerFeedback"), "¡Tu cuenta está lista! Te estamos llevando a EduSex.");
      setTimeout(() => window.location.href = "inicio.html", 700);
    });
  }

  const recoverForm = byId("recoverForm");
  bindLiveValidation(recoverForm);
  if (recoverForm) {
    recoverForm.addEventListener("submit", event => {
      event.preventDefault();
      const email = byId("recoverEmail");
      if (!validateInput(email)) {
        setFeedback(byId("recoverFeedback"), "Escribe un correo válido.", true);
        return;
      }
      setFeedback(byId("recoverFeedback"), "Si el correo está registrado, podrás continuar con el proceso de recuperación.");
    });
  }

  const session = read("edusexSession", null);
  const avatarSymbols = {heart: "♥", star: "★", swirl: "꩜"};
  document.querySelectorAll(".profile-link").forEach(link => {
    if (session) {
      const avatar = link.querySelector(".profile-dot");
      const label = link.querySelector("span:last-child");
      const avatarType = session.avatar || "heart";
      if (avatar) {
        avatar.textContent = avatarSymbols[avatarType] || avatarSymbols.heart;
        avatar.dataset.avatar = avatarType;
        avatar.setAttribute("aria-label", avatarType === "swirl" ? "Remolino morado" : avatarType === "star" ? "Estrella azul" : "Corazón rosa");
      }
      if (label) label.textContent = (session.name || "Mi perfil").split(" ")[0];
    }
  });

  const resourceSearch = byId("resourceSearch");
  const filterResources = () => {
    const query = (resourceSearch?.value || "").toLowerCase().trim();
    document.querySelectorAll(".resource-card").forEach(card => {
      card.hidden = !card.dataset.search.includes(query) && !card.textContent.toLowerCase().includes(query);
    });
  };
  if (resourceSearch) {
    resourceSearch.addEventListener("input", filterResources);
    byId("resourceSearchBtn")?.addEventListener("click", filterResources);
  }


  const loadFeaturedResources = byId("loadFeaturedResources");
  if (loadFeaturedResources) {
    loadFeaturedResources.addEventListener("click", async () => {
      const output = byId("featuredResources");
      const feedback = byId("loadResourcesFeedback");
      loadFeaturedResources.disabled = true;
      loadFeaturedResources.textContent = "Cargando...";
      feedback.textContent = "";
      try {
        const response = await fetch("recursos.html", {method: "GET"});
        if (!response.ok) throw new Error("No fue posible consultar los recursos.");
        const markup = await response.text();
        const documentFromResponse = new DOMParser().parseFromString(markup, "text/html");
        const cards = [...documentFromResponse.querySelectorAll(".resource-link-card")];
        output.innerHTML = cards.map(card => {
          const title = card.querySelector("h3")?.textContent || "Recurso educativo";
          const description = card.querySelector("p")?.textContent || "";
          const link = card.querySelector("a");
          const linkText = link?.textContent || "Consultar recurso";
          const href = link?.getAttribute("href") || "recursos.html";
          const external = /^https?:/i.test(href);
          return `<article class="resource-link-card"><div class="resource-logo">✿</div><div><h3>${escapeHTML(title)}</h3><p>${escapeHTML(description)}</p><a class="text-link" href="${escapeHTML(href)}" ${external ? 'target="_blank" rel="noopener"' : ""}>${escapeHTML(linkText)}</a></div></article>`;
        }).join("");
        feedback.textContent = "Recursos recomendados cargados.";
      } catch (error) {
        feedback.textContent = "No se pudieron cargar los recursos. Inténtalo de nuevo.";
      } finally {
        loadFeaturedResources.disabled = false;
        loadFeaturedResources.textContent = "Actualizar recursos recomendados";
      }
    });
  }

  const centerSearch = byId("centerSearch");
  const filterCenters = () => {
    const query = (centerSearch?.value || "").toLowerCase().trim();
    document.querySelectorAll(".center-card").forEach(card => {
      card.hidden = !card.dataset.search.includes(query) && !card.textContent.toLowerCase().includes(query);
    });
  };
  if (centerSearch) {
    centerSearch.addEventListener("input", filterCenters);
    byId("centerSearchBtn")?.addEventListener("click", filterCenters);
  }

  const faqSearch = byId("faqSearch");
  if (faqSearch) {
    faqSearch.addEventListener("input", () => {
      const query = faqSearch.value.toLowerCase().trim();
      document.querySelectorAll(".faq-item").forEach(item => {
        item.hidden = !item.textContent.toLowerCase().includes(query);
      });
    });
  }
  document.querySelectorAll(".faq-question").forEach(button => {
    button.addEventListener("click", () => {
      const item = button.closest(".faq-item");
      const open = item.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
      const icon = button.querySelector("span");
      if (icon) icon.textContent = open ? "−" : "＋";
    });
  });

  const cycleForm = byId("cycleForm");
  const cycleStoreKey = "edusexCycleRecords";
  const calendar = byId("cycleCalendar");
  let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const renderCalendar = () => {
    if (!calendar) return;
    const label = byId("calendarMonthLabel");
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    label.textContent = calendarMonth.toLocaleDateString("es-MX", {month:"long", year:"numeric"});
    const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const records = read(cycleStoreKey, []);
    const recordByDate = new Map(records.map(record => [record.date, record]));
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
    let html = "";
    for (let i = 0; i < firstDay; i++) html += '<div class="calendar-day empty" aria-hidden="true"></div>';
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
      const record = recordByDate.get(key);
      const classes = ["calendar-day", key === todayKey ? "is-today" : "", record ? "has-record" : "", record && record.menstruation === "Sí" ? "is-period" : "", byId("cycleDate")?.value === key ? "selected" : ""].filter(Boolean).join(" ");
      html += `<button type="button" class="${classes}" data-calendar-date="${key}" aria-label="${day} de ${calendarMonth.toLocaleDateString("es-MX",{month:"long"})}${record ? ', día registrado' : ''}">${day}${record ? '<i class="day-dot"></i>' : ''}</button>`;
    }
    calendar.innerHTML = html;
  };
  if (calendar) {
    byId("calendarPrev").addEventListener("click", () => { calendarMonth.setMonth(calendarMonth.getMonth()-1); renderCalendar(); });
    byId("calendarNext").addEventListener("click", () => { calendarMonth.setMonth(calendarMonth.getMonth()+1); renderCalendar(); });
    calendar.addEventListener("click", event => {
      const day = event.target.closest("[data-calendar-date]");
      if (!day) return;
      byId("cycleDate").value = day.dataset.calendarDate;
      renderCalendar();
    });
    renderCalendar();
  }
  const renderCycleRecords = () => {
    const container = byId("cycleRecords");
    if (!container) return;
    const records = read(cycleStoreKey, []).slice().sort((a, b) => b.date.localeCompare(a.date));
    if (!records.length) {
      container.innerHTML = '<p class="muted">Tus registros aparecerán aquí.</p>';
      return;
    }
    container.innerHTML = records.slice(0, 10).map(record => `
      <article class="cycle-record">
        <div><b>${escapeHTML(record.date)}</b><small>${escapeHTML(record.menstruation)}</small></div>
        <div><b>${escapeHTML(record.mood)}</b><small>${escapeHTML((record.symptoms || []).join(", ") || "Sin síntomas marcados")}</small></div>
        <button type="button" data-delete-record="${record.id}" aria-label="Eliminar registro">Eliminar</button>
      </article>`).join("");
  };
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  if (cycleForm) {
    const dateInput = byId("cycleDate");
    dateInput.value = new Date().toISOString().slice(0, 10);
    bindLiveValidation(cycleForm);
    cycleForm.addEventListener("submit", event => {
      event.preventDefault();
      const required = [dateInput, byId("cycleMood")];
      const valid = required.map(validateInput).every(Boolean) && !!cycleForm.querySelector('input[name="menstruation"]:checked');
      if (!valid) {
        setFeedback(byId("cycleFeedback"), "Completa la fecha, el estado de ánimo y la menstruación.", true);
        return;
      }
      const symptoms = [...cycleForm.querySelectorAll('input[name="cycleSymptoms"]:checked')].map(input => input.value);
      const record = {
        id: Date.now(),
        date: dateInput.value,
        menstruation: cycleForm.querySelector('input[name="menstruation"]:checked').value,
        mood: byId("cycleMood").value,
        symptoms,
        notes: byId("cycleNotes").value.trim()
      };
      const records = read(cycleStoreKey, []);
      records.push(record);
      write(cycleStoreKey, records);
      cycleForm.reset();
      dateInput.value = new Date().toISOString().slice(0, 10);
      renderCycleRecords();
      renderCalendar();
      setFeedback(byId("cycleFeedback"), "Registro guardado correctamente.");
    });
    renderCycleRecords();
  }
  document.addEventListener("click", event => {
    const deleteButton = event.target.closest("[data-delete-record]");
    if (!deleteButton) return;
    const id = Number(deleteButton.dataset.deleteRecord);
    write(cycleStoreKey, read(cycleStoreKey, []).filter(record => record.id !== id));
    renderCycleRecords();
    renderCalendar();
  });

  const clearCycle = byId("clearCycle");
  if (clearCycle) {
    clearCycle.addEventListener("click", () => {
      if (confirm("¿Quieres borrar todos tus registros?")) {
        write(cycleStoreKey, []);
        renderCycleRecords();
        renderCalendar();
      }
    });
  }
  const downloadFile = (filename, content, type) => {
    const blob = new Blob([content], {type});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const getCycleRecords = () => read(cycleStoreKey, []);
  const exportCycleExcel = byId("exportCycleExcel");
  if (exportCycleExcel) {
    exportCycleExcel.addEventListener("click", () => {
      const records = getCycleRecords();
      if (!records.length) {
        alert("Aún no hay registros para exportar.");
        return;
      }
      const rows = [["Fecha", "Menstruación", "Estado de ánimo", "Síntomas", "Notas"], ...records.map(r => [r.date, r.menstruation, r.mood, (r.symptoms || []).join(", "), r.notes || ""])];
      const csv = "\ufeff" + rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
      downloadFile("registros-edusex.csv", csv, "text/csv;charset=utf-8;");
    });
  }
  const exportCyclePDF = byId("exportCyclePDF");
  if (exportCyclePDF) {
    exportCyclePDF.addEventListener("click", () => {
      const records = getCycleRecords();
      if (!records.length) {
        alert("Aún no hay registros para exportar.");
        return;
      }
      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        alert("Permite las ventanas emergentes para generar el reporte.");
        return;
      }
      const rows = records.map(r => `<tr><td>${escapeHTML(r.date)}</td><td>${escapeHTML(r.menstruation)}</td><td>${escapeHTML(r.mood)}</td><td>${escapeHTML((r.symptoms || []).join(", "))}</td><td>${escapeHTML(r.notes || "")}</td></tr>`).join("");
      printWindow.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Registros EduSex</title><style>body{font-family:Arial,sans-serif;padding:32px;color:#273653}h1{color:#b72b69}table{border-collapse:collapse;width:100%;margin-top:20px}th,td{border:1px solid #ead8e3;padding:9px;text-align:left;font-size:12px}th{background:#ffe5ef}p{color:#777}</style></head><body><h1>EduSex Villa Victoria</h1><h2>Registro de ciclo menstrual</h2><p>Reporte de registros seleccionados</p><table><thead><tr><th>Fecha</th><th>Menstruación</th><th>Estado de ánimo</th><th>Síntomas</th><th>Notas</th></tr></thead><tbody>${rows}</tbody></table><script>window.onload=()=>window.print()<\/script></body></html>`);
      printWindow.document.close();
    });
  }

  const quizQuestions = [
    {topic:"Prevención", question:"¿Qué método ayuda a reducir el riesgo de muchas ITS?", options:["Pastillas anticonceptivas","Preservativo","Implante subdérmico","Inyección hormonal"], correct:1, explanation:"El preservativo reduce el riesgo de muchas ITS cuando se utiliza correctamente y de forma constante."},
    {topic:"Consentimiento", question:"¿Qué caracteriza al consentimiento?", options:["Aceptar por presión","Ser libre, informado y reversible","Guardar silencio","Aceptar una vez para siempre"], correct:1, explanation:"El consentimiento debe ser libre, informado y puede retirarse en cualquier momento."},
    {topic:"Anticoncepción", question:"¿Cuál afirmación es correcta?", options:["Todos los métodos previenen ITS","El DIU previene ITS","Muchos métodos previenen embarazos, pero no ITS","No se necesita orientación"], correct:2, explanation:"La mayoría de los métodos anticonceptivos no protegen frente a las ITS."},
    {topic:"Autocuidado", question:"¿Para qué sirve registrar el ciclo menstrual?", options:["Confirmar la ovulación con certeza","Diagnosticar una enfermedad","Observar patrones y preparar preguntas","Sustituir una consulta"], correct:2, explanation:"El registro permite observar patrones, pero no confirma la ovulación ni diagnostica enfermedades."},
    {topic:"Atención de salud", question:"Si no entiendes una explicación médica, ¿qué puedes hacer?", options:["No preguntar","Pedir que la expliquen de otra manera","Aceptar sin entender","Buscar cualquier publicación"], correct:1, explanation:"Puedes pedir explicaciones claras y preguntar por tus opciones."}
  ];
  const quizQuestion = byId("quizQuestion");
  if (quizQuestion) {
    let index = 0;
    let score = 0;
    let answered = false;
    const renderQuestion = () => {
      const question = quizQuestions[index];
      byId("quizTopic").textContent = question.topic;
      byId("quizProgress").textContent = `${index + 1} de ${quizQuestions.length}`;
      byId("quizProgressBar").style.width = `${(index + 1) / quizQuestions.length * 100}%`;
      quizQuestion.textContent = question.question;
      byId("quizFeedback").hidden = true;
      byId("quizOptions").innerHTML = "";
      byId("quizNext").disabled = true;
      answered = false;
      question.options.forEach((option, optionIndex) => {
        const label = document.createElement("label");
        label.className = "quiz-option";
        label.innerHTML = `<input type="radio" name="quizAnswer" value="${optionIndex}"><span>${escapeHTML(option)}</span>`;
        label.addEventListener("click", () => chooseAnswer(optionIndex, label));
        byId("quizOptions").appendChild(label);
      });
    };
    const chooseAnswer = (optionIndex, label) => {
      if (answered) return;
      answered = true;
      const question = quizQuestions[index];
      byId("quizOptions").querySelectorAll(".quiz-option").forEach(option => option.classList.remove("selected"));
      label.classList.add("selected");
      label.querySelector("input").checked = true;
      const feedback = byId("quizFeedback");
      const correct = optionIndex === question.correct;
      if (correct) score++;
      feedback.classList.toggle("wrong", !correct);
      feedback.textContent = `${correct ? "¡Correcto!" : "Vamos a repasar."} ${question.explanation}`;
      feedback.hidden = false;
      byId("quizNext").disabled = false;
      write("edusexQuizDone", {score, total: index + 1});
    };
    byId("quizNext").addEventListener("click", () => {
      if (!answered) return;
      if (index < quizQuestions.length - 1) {
        index++;
        renderQuestion();
      } else {
        byId("quizOptions").innerHTML = "";
        quizQuestion.textContent = `¡Terminaste! Tu resultado es ${score} de ${quizQuestions.length}.`;
        byId("quizTopic").textContent = "Test completado";
        byId("quizFeedback").textContent = "Puedes volver a intentarlo o explorar los recursos para reforzar tus conocimientos.";
        byId("quizFeedback").hidden = false;
        byId("quizNext").textContent = "Intentar de nuevo";
        byId("quizNext").disabled = false;
        byId("quizNext").onclick = () => {
          index = 0;
          score = 0;
          byId("quizNext").textContent = "Siguiente →";
          byId("quizNext").onclick = null;
          renderQuestion();
        };
      }
    });
    byId("quizRestart").addEventListener("click", () => {
      index = 0;
      score = 0;
      byId("quizNext").textContent = "Siguiente →";
      byId("quizNext").onclick = null;
      renderQuestion();
    });
    renderQuestion();
  }

  const consultForm = byId("consultForm");
  if (consultForm) {
    consultForm.addEventListener("submit", event => {
      event.preventDefault();
      const checked = [...consultForm.querySelectorAll('input[type="checkbox"]')].filter(input => input.checked).length;
      setFeedback(byId("consultFeedback"), checked >= 3 ? "¡Vas bien! Ya tienes una buena base para preparar tu consulta." : "Revisa la lista y marca los puntos que ya completaste.");
    });
  }

  const profileForm = byId("profileForm");
  if (profileForm) {
    const current = read("edusexSession", {});
    byId("profileName").value = current.name || "";
    byId("profileEmail").value = current.email || "";
    const updateProfile = () => {
      byId("profileDisplayName").textContent = byId("profileName").value || "Tu perfil";
      byId("profileDisplayEmail").textContent = byId("profileEmail").value || "Completa tus datos";
      const avatarChoice = document.querySelector("input[name=profileAvatarChoice]:checked")?.value || current.avatar || "heart";
      const avatarSymbols = {heart: "♥", star: "★", swirl: "꩜"};
      byId("profileAvatar").textContent = avatarSymbols[avatarChoice] || "♥";
      byId("profileAvatar").dataset.avatar = avatarChoice;
    };
    profileForm.addEventListener("input", updateProfile);
    document.querySelectorAll("input[name=profileAvatarChoice]").forEach(input => {
      input.checked = (input.value === (current.avatar || "heart"));
      input.addEventListener("change", updateProfile);
    });
    profileForm.addEventListener("submit", event => {
      event.preventDefault();
      const name = byId("profileName").value.trim();
      const email = byId("profileEmail").value.trim();
      if (!name || !email.includes("@")) {
        setFeedback(byId("profileFeedback"), "Completa tu nombre y correo válido.", true);
        return;
      }
      const avatar = document.querySelector("input[name=profileAvatarChoice]:checked")?.value || current.avatar || "heart";
      write("edusexSession", {...current, name, email, avatar});
      const accounts = read("edusexAccounts", []);
      const updatedAccounts = accounts.map(account => account.email === current.email ? {...account, name, email, avatar} : account);
      write("edusexAccounts", updatedAccounts);
      write("edusexAccount", updatedAccounts.find(account => account.email === email) || {...current, name, email, avatar});
      updateProfile();
      setFeedback(byId("profileFeedback"), "Tu perfil se ha actualizado.");
    });
    updateProfile();
  }

  const progressTopics = byId("progressTopics");
  if (progressTopics) {
    const cycleRecords = read(cycleStoreKey, []);
    const quiz = read("edusexQuizDone", {score:0,total:0});
    progressTopics.textContent = String(new Set(["inicio", ...(read("edusexVisited", []))]).size - 1);
    byId("progressTests").textContent = String(quiz.total ? 1 : 0);
    byId("progressSaved").textContent = String(cycleRecords.length);
  }
  const currentPage = location.pathname.split("/").pop() || "index.html";
  if (currentPage !== "index.html" && currentPage !== "registro.html" && currentPage !== "recuperar.html") {
    const visited = read("edusexVisited", []);
    const key = currentPage.replace(".html", "");
    if (!visited.includes(key)) {
      visited.push(key);
      write("edusexVisited", visited);
    }
  }

  const accessButtons = document.querySelectorAll("[data-font-size]");
  accessButtons.forEach(button => button.addEventListener("click", () => {
    document.body.classList.remove("font-small", "font-large");
    if (button.dataset.fontSize === "small") document.body.classList.add("font-small");
    if (button.dataset.fontSize === "large") document.body.classList.add("font-large");
  }));
  byId("saveAccessibility")?.addEventListener("click", () => {
    document.body.classList.toggle("high-contrast", !!byId("highContrast")?.checked);
    document.body.classList.toggle("reduce-motion", !!byId("reduceMotion")?.checked);
    setFeedback(byId("accessFeedback"), "Preferencias aplicadas.");
  });

  const chatForm = byId("chatForm");
  if (chatForm) {
    const apiKeyInput = byId("apiKeyInput");
    const chatBox = byId("chatBox");
    const sendBtn = byId("sendBtn");
    const systemInstruction = "Eres un asistente virtual empático, seguro y comprensivo especializado en prevención del embarazo adolescente, salud sexual y reproductiva, y redes de apoyo. Utiliza lenguaje claro y respetuoso, ofrece información educativa rigurosa, recomienda atención profesional ante angustia o sospecha de embarazo, y responde en 2 o 3 párrafos breves. No diagnostiques, no inventes teléfonos de ayuda y recomienda servicios oficiales.";
    const models = ["gemini-2.5-flash", "gemini-1.5-flash"];
    const appendMessage = (sender, text) => {
      const wrapper = document.createElement("div");
      wrapper.className = `message ${sender === "user" ? "user-message" : "bot-message"}`;
      const bubble = document.createElement("div");
      bubble.className = "message-content";
      bubble.textContent = text;
      wrapper.appendChild(bubble);
      chatBox.appendChild(wrapper);
      chatBox.scrollTop = chatBox.scrollHeight;
    };
    const fallbackResponse = input => {
      const text = input.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (/hola|buenas|saludos/.test(text)) return "Hola ♡ Este es un espacio para hablar con respeto. ¿Qué te gustaría conocer sobre salud sexual, prevención o redes de apoyo?";
      if (/metodo|anticonceptivo|condon|preservativo|pastilla|implante|diu/.test(text)) return "Existen métodos de barrera, hormonales y de larga duración. El preservativo reduce el riesgo de muchas ITS y también ayuda a prevenir embarazos. Personal de salud puede orientarte sobre las opciones, su uso y sus posibles efectos.";
      if (/embarazo|sospecha|retraso|prueba/.test(text)) return "Un retraso menstrual puede tener distintas causas. Una prueba de embarazo siguiendo las instrucciones del producto o la orientación de un servicio de salud puede ayudarte a aclararlo. Si hubo una relación sin protección reciente, consulta cuanto antes sobre anticoncepción de emergencia.";
      if (/consentimiento|presion|limite|relacion/.test(text)) return "El consentimiento debe ser libre, informado, específico y reversible. Puedes cambiar de opinión en cualquier momento y nadie debe presionarte. Si te sientes en riesgo, busca a una persona de confianza o un servicio de apoyo.";
      if (/its|infeccion|vih|sintoma|prueba/.test(text)) return "Algunas ITS pueden no presentar síntomas. El preservativo reduce el riesgo de muchas infecciones y las pruebas pueden ser importantes según la situación. Consulta a personal de salud para recibir orientación adecuada.";
      if (/ayuda|apoyo|miedo|angustia|violencia|abuso/.test(text)) return "Siento que estés pasando por algo difícil. Si existe peligro inmediato, busca un lugar seguro y contacta a los servicios de emergencia de tu localidad o a una persona adulta de confianza. También puedes acudir a un centro de salud para recibir orientación.";
      return "Gracias por compartir tu duda. Puedo orientarte sobre consentimiento, anticoncepción, ITS, embarazo, pubertad y bienestar emocional. También puedes consultar los recursos educativos de EduSex o hablar con personal de salud.";
    };
    const requestGemini = async prompt => {
      const key = apiKeyInput.value.trim();
      if (!key) return fallbackResponse(prompt);
      for (const model of models) {
        try {
          const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
            method: "POST",
            headers: {"Content-Type":"application/json"},
            body: JSON.stringify({contents:[{role:"user",parts:[{text:`${systemInstruction}\n\nConsulta: ${prompt}`}]}]})
          });
          if (!response.ok) continue;
          const data = await response.json();
          const answer = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\n").trim();
          if (answer) return answer;
        } catch (error) {
          continue;
        }
      }
      return fallbackResponse(prompt);
    };
    const submitMessage = async text => {
      if (!text.trim()) return;
      appendMessage("user", text.trim());
      const loading = document.createElement("div");
      loading.className = "message bot-message";
      loading.innerHTML = '<div class="message-content">Escribiendo respuesta…</div>';
      chatBox.appendChild(loading);
      chatBox.scrollTop = chatBox.scrollHeight;
      sendBtn.disabled = true;
      byId("userInput").disabled = true;
      const response = await requestGemini(text.trim());
      loading.remove();
      appendMessage("bot", response);
      sendBtn.disabled = false;
      byId("userInput").disabled = false;
      byId("userInput").focus();
    };
    chatForm.addEventListener("submit", event => {
      event.preventDefault();
      const input = byId("userInput");
      const text = input.value.trim();
      input.value = "";
      submitMessage(text);
    });
    document.querySelectorAll(".quick-topic").forEach(button => button.addEventListener("click", () => {
      submitMessage(`Quiero información sobre ${button.dataset.topic}`);
    }));
    byId("clearChat")?.addEventListener("click", () => {
      chatBox.innerHTML = "";
      appendMessage("bot", "Hola ♡ Conversación reiniciada. ¿En qué puedo ayudarte?");
    });
    byId("saveApiKey")?.addEventListener("click", () => {
      setFeedback(byId("apiKeyInput").parentElement.querySelector(".api-feedback"), apiKeyInput.value.trim() ? "Clave lista para usar." : "Escribe tu clave para activar Gemini.", !apiKeyInput.value.trim());
    });
  }
});
