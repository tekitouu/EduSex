document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const db = window.edusexDb;
  const ready = Boolean(db);
  const feedback = (el, message, error = false) => {
    if (!el) return;
    el.textContent = message;
    el.classList.toggle("error", error);
  };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const validate = input => {
    if (!input) return true;
    const valid = input.checkValidity();
    input.classList.toggle("is-valid", valid);
    input.classList.toggle("is-invalid", !valid);
    return valid;
  };
  document.querySelectorAll("[data-toggle-password]").forEach(button => button.addEventListener("click", () => {
    const input = $(button.dataset.togglePassword);
    if (input) input.type = input.type === "password" ? "text" : "password";
  }));
  const mobileMenu = $("mobileMenu"), siteNav = $("siteNav");
  mobileMenu?.addEventListener("click", () => {
    const open = siteNav.classList.toggle("open");
    mobileMenu.setAttribute("aria-expanded", String(open));
    mobileMenu.textContent = open ? "×" : "☰";
  });
  if (!ready) document.querySelectorAll("[data-supabase-required]").forEach(el => el.textContent = "Conexión pendiente: agrega la URL y la clave pública de tu proyecto Supabase en supabase-config.js.");

  // Autenticación real con Supabase Auth. No se guardan cuentas ni contraseñas en el navegador.
  const loginForm = $("loginForm");
  // Mantiene la sesión en este dispositivo y evita pedir correo/contraseña en cada visita.
  // La sesión se guarda con el almacenamiento persistente configurado en supabase-config.js.
  if (ready && loginForm) {
    db.auth.getSession().then(({ data: { session } }) => {
      if (session) location.replace("inicio.html");
    });
  }
  loginForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const email = $("loginEmail"), password = $("loginPassword");
    if (![email, password].map(validate).every(Boolean)) return feedback($("loginFeedback"), "Revisa los campos marcados.", true);
    if (!ready) return feedback($("loginFeedback"), "Configura primero la conexión con Supabase.", true);
    const button = loginForm.querySelector('button[type="submit"], input[type="submit"]');
    if (button) button.disabled = true;
    try {
      const { error } = await db.auth.signInWithPassword({ email: email.value.trim(), password: password.value });
      if (error) {
        feedback($("loginFeedback"), error.message, true);
        return;
      }
      location.href = "inicio.html";
    } catch (err) {
      feedback($("loginFeedback"), "Error al conectar con Supabase: " + (err?.message || String(err)), true);
    } finally {
      if (button) button.disabled = false;
    }
  });
  const registerForm = $("registerForm");
  registerForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const name = $("registerName"), email = $("registerEmail"), password = $("registerPassword"), confirm = $("registerConfirm"), terms = $("registerTerms");
    confirm.setCustomValidity(password.value === confirm.value ? "" : "Las contraseñas no coinciden.");
    if (![name, email, password, confirm, terms].map(validate).every(Boolean)) return feedback($("registerFeedback"), "Revisa los campos y acepta el aviso de privacidad.", true);
    if (!ready) return feedback($("registerFeedback"), "Configura primero la conexión con Supabase.", true);
    // No detener el registro si el botón no se encuentra por cambios en el HTML.
    const button = registerForm.querySelector('button[type="submit"], input[type="submit"]');
    if (button) button.disabled = true;
    feedback($("registerFeedback"), "Enviando tu registro a Supabase…");
    try {
      const { data, error } = await db.auth.signUp({
        email: email.value.trim(),
        password: password.value,
        options: {
          data: { nombre_completo: name.value.trim() }
        }
      });

      if (error) {
        feedback($("registerFeedback"), "No se pudo crear la cuenta: " + error.message, true);
        return;
      }

      // Con confirmación de correo activada, Supabase devuelve usuario pero no sesión.
      if (data?.user && !data.session) {
        feedback($("registerFeedback"), "Tu cuenta fue enviada correctamente. Revisa tu correo y la carpeta de spam para confirmar la dirección antes de iniciar sesión.");
      } else if (data?.user && data.session) {
        feedback($("registerFeedback"), "Tu cuenta se creó correctamente. Ya puedes iniciar sesión.");
      } else {
        feedback($("registerFeedback"), "Supabase no confirmó la creación de la cuenta. Inténtalo de nuevo o revisa la configuración del proyecto.", true);
      }
    } catch (err) {
      feedback($("registerFeedback"), "Error al conectar con Supabase: " + (err?.message || String(err)), true);
    } finally {
      if (button) button.disabled = false;
    }
  });
  const recoverForm = $("recoverForm");
  recoverForm?.addEventListener("submit", async event => {
    event.preventDefault(); const email = $("recoverEmail");
    if (!validate(email)) return feedback($("recoverFeedback"), "Escribe un correo válido.", true);
    if (!ready) return feedback($("recoverFeedback"), "Configura primero la conexión con Supabase.", true);
    const { error } = await db.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: `${location.origin}${location.pathname.replace(/[^/]*$/, "actualizar-contrasena.html")}` });
    feedback($("recoverFeedback"), error ? error.message : "Si la cuenta existe, recibirás instrucciones en tu correo.", Boolean(error));
  });
  const signOut = $("signOut");
  signOut?.addEventListener("click", async () => { if (ready) await db.auth.signOut(); location.href = "index.html"; });

  // Muestra únicamente información real de la sesión/perfil.
  const loadProfile = async () => {
    if (!ready) return;
    const { data: { user } } = await db.auth.getUser();
    if (!user) return;
    const { data, error } = await db.from("perfiles").select("nombre_completo,id,avatar_url").eq("id", user.id).maybeSingle();
    if (error) {
      if ($("profileFeedback")) feedback($("profileFeedback"), "No se pudo consultar tu perfil: " + error.message, true);
      return;
    }
    const displayName = (data?.nombre_completo || user.user_metadata?.nombre_completo || "Mi perfil").trim();
    document.querySelectorAll("#navProfileName").forEach(node => node.textContent = displayName.split(" ")[0]);
    if (data?.avatar_url) {
      const { data: signed } = await db.storage.from("comunidad-imagenes").createSignedUrl(data.avatar_url, 3600);
      if (signed?.signedUrl) {
        const navAvatar = $("navProfileAvatar");
        if (navAvatar) navAvatar.innerHTML = `<img src="${esc(signed.signedUrl)}" alt="Foto de perfil">`;
        if ($("profileAvatar")) $("profileAvatar").innerHTML = `<img src="${esc(signed.signedUrl)}" alt="Foto de perfil">`;
      }
    }
    if ($("profileForm")) {
      $("profileName").value = data?.nombre_completo || "";
      $("profileEmail").value = user.email || "";
      $("profileDisplayName").textContent = displayName;
      $("profileDisplayEmail").textContent = user.email || "";
    }
  };
  loadProfile();
  const protectedPage = ["comunidad.html", "perfil.html", "ciclo.html", "progreso.html"].includes(location.pathname.split("/").pop());
  if (ready && protectedPage) {
    db.auth.getSession().then(({ data: { session } }) => { if (!session) location.replace("index.html"); });
  }
  const profileAvatarInput = $("profileAvatarInput");
  profileAvatarInput?.addEventListener("change", async () => {
    const file = profileAvatarInput.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      profileAvatarInput.value = "";
      return feedback($("profileFeedback"), "Selecciona una imagen PNG, JPG o WEBP de máximo 5 MB.", true);
    }
    const { data: { user } } = await db.auth.getUser();
    if (!user) return location.href = "index.html";
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    feedback($("profileFeedback"), "Subiendo tu foto de perfil…");
    const { error: uploadError } = await db.storage.from("comunidad-imagenes").upload(path, file, { contentType: file.type, upsert: true });
    if (uploadError) return feedback($("profileFeedback"), "No se pudo subir la foto: " + uploadError.message, true);
    const { error: updateError } = await db.from("perfiles").update({ avatar_url: path }).eq("id", user.id);
    if (updateError) {
      await db.storage.from("comunidad-imagenes").remove([path]);
      return feedback($("profileFeedback"), "La imagen se subió, pero no se pudo guardar en el perfil: " + updateError.message, true);
    }
    const { data: signed } = await db.storage.from("comunidad-imagenes").createSignedUrl(path, 3600);
    if (signed?.signedUrl) {
      $("profileAvatar").innerHTML = `<img src="${esc(signed.signedUrl)}" alt="Foto de perfil">`;
      const navAvatar = $("navProfileAvatar");
      if (navAvatar) navAvatar.innerHTML = `<img src="${esc(signed.signedUrl)}" alt="Foto de perfil">`;
    }
    feedback($("profileFeedback"), "Foto de perfil actualizada.");
  });

  const profileForm = $("profileForm");
  profileForm?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!ready) return feedback($("profileFeedback"), "Configura primero Supabase.", true);
    const { data: { user } } = await db.auth.getUser();
    if (!user) return location.href = "index.html";
    const nombre = $("profileName").value.trim();
    if (nombre.length < 3) return feedback($("profileFeedback"), "Escribe un nombre válido.", true);
    const { error } = await db.from("perfiles").update({ nombre_completo: nombre }).eq("id", user.id);
    if (error) return feedback($("profileFeedback"), error.message, true);
    await db.auth.updateUser({ data: { nombre_completo: nombre } });
    $("profileDisplayName").textContent = nombre;
    feedback($("profileFeedback"), "Perfil actualizado en Supabase.");
  });

  // Comunidad: usa exclusivamente las tablas y columnas del esquema inicial EduSex.
  const communityImageInput = $("communityImage");
  communityImageInput?.addEventListener("change", () => {
    const label = $("communityFileName");
    if (label) label.textContent = communityImageInput.files[0]?.name || "PNG, JPG o WEBP · máximo 5 MB";
  });
  const community = $("communityFeed");
  if (community) {
    const status = $("communityStatus");
    const bucket = "comunidad-imagenes";
    const loadCommunity = async () => {
      if (!ready) return feedback(status, "No se pudo conectar con Supabase.", true);
      const { data: { user } } = await db.auth.getUser();
      if (!user) return feedback(status, "Inicia sesión para participar en Comunidad EduSex.", true);
      const { data: posts, error } = await db.from("publicaciones")
        .select("id,usuario_id,contenido,imagen_path,creado_en,comentarios(id,usuario_id,contenido,creado_en),reacciones(usuario_id)")
        .eq("estado", "publicada").order("creado_en", { ascending: false });
      if (error) return feedback(status, "No se pudieron cargar las publicaciones: " + error.message, true);
      community.replaceChildren();
      if (!posts?.length) return feedback(status, "Todavía no hay publicaciones. Puedes crear la primera.");
      const authorIds = [...new Set(posts.flatMap(p => [p.usuario_id, ...(p.comentarios || []).map(c => c.usuario_id)]).filter(Boolean))];
      const { data: profiles, error: profilesError } = await db.from("perfiles").select("id,nombre_completo").in("id", authorIds);
      if (profilesError) return feedback(status, "No se pudieron cargar los nombres de usuario: " + profilesError.message, true);
      const names = Object.fromEntries((profiles || []).map(p => [p.id, p.nombre_completo || "Usuario de EduSex"]));
      feedback(status, `${posts.length} publicación(es)`);
      for (const post of posts) {
        let imageUrl = "";
        if (post.imagen_path) {
          const { data: signed, error: signedError } = await db.storage.from(bucket).createSignedUrl(post.imagen_path, 3600);
          if (!signedError) imageUrl = signed?.signedUrl || "";
        }
        const comments = (post.comentarios || []).sort((a,b) => new Date(a.creado_en)-new Date(b.creado_en))
          .map(c => `<div class="community-comment"><b>${esc(names[c.usuario_id] || "Usuario de EduSex")}</b><p>${esc(c.contenido)}</p></div>`).join("");
        const liked = (post.reacciones || []).some(r => r.usuario_id === user.id);
        const card = document.createElement("article"); card.className = "community-post";
        card.innerHTML = `<div class="community-post-head"><div><b>${esc(names[post.usuario_id] || "Usuario de EduSex")}</b><small>${new Date(post.creado_en).toLocaleString("es-MX")}</small></div><button class="community-report" data-report="${post.id}" type="button">Reportar</button></div><p class="community-post-text">${esc(post.contenido)}</p>${imageUrl ? `<img class="community-post-image" src="${imageUrl}" alt="Imagen compartida por un usuario" loading="lazy">` : ""}<div class="community-actions"><button type="button" data-like="${post.id}" aria-pressed="${liked}">${liked ? "♥" : "♡"} ${(post.reacciones || []).length} Me gusta</button><span>${(post.comentarios || []).length} comentarios</span>${post.usuario_id === user.id ? `<button type="button" data-delete-post="${post.id}" data-image="${esc(post.imagen_path || "")}">Eliminar</button>` : ""}</div><div class="community-comments">${comments}<form data-comment-form="${post.id}" class="community-comment-form"><input name="contenido" maxlength="1200" required placeholder="Escribe un comentario…"><button type="submit">Comentar</button></form></div>`;
        community.appendChild(card);
      }
    };
    const postForm = $("communityPostForm");
    postForm?.addEventListener("submit", async event => {
      event.preventDefault();
      if (!ready) return feedback(status, "No se pudo conectar con Supabase.", true);
      const { data: { user } } = await db.auth.getUser();
      if (!user) return feedback(status, "Inicia sesión para publicar.", true);
      const content = $("communityText").value.trim(), file = $("communityImage").files[0];
      if (!content && !file) return feedback(status, "Escribe algo o selecciona una imagen.", true);
      if (content.length > 3000) return feedback(status, "El texto no puede superar 3000 caracteres.", true);
      if (file && (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 5*1024*1024)) return feedback(status, "Selecciona PNG, JPG o WEBP de máximo 5 MB.", true);
      const submit = postForm.querySelector('button[type="submit"]'); submit.disabled = true;
      let path = null;
      if (file) {
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        path = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await db.storage.from(bucket).upload(path, file, { contentType:file.type, upsert:false });
        if (uploadError) { submit.disabled = false; return feedback(status, "No se pudo subir la imagen: " + uploadError.message, true); }
      }
      const { error } = await db.from("publicaciones").insert({ usuario_id:user.id, contenido:content || (file ? "Imagen compartida por la comunidad." : ""), imagen_path:path, estado:"publicada" });
      submit.disabled = false;
      if (error) { if (path) await db.storage.from(bucket).remove([path]); return feedback(status, "No se pudo publicar: " + error.message, true); }
      postForm.reset(); if ($("communityFileName")) $("communityFileName").textContent = "PNG, JPG o WEBP · máximo 5 MB";
      await loadCommunity(); feedback(status, "Tu publicación se guardó en Supabase.");
    });
    community.addEventListener("submit", async event => {
      const form = event.target.closest("[data-comment-form]"); if (!form) return;
      event.preventDefault();
      const { data: { user } } = await db.auth.getUser(); if (!user) return feedback(status, "Inicia sesión para comentar.", true);
      const contenido = new FormData(form).get("contenido").toString().trim(); if (!contenido) return;
      const { error } = await db.from("comentarios").insert({ publicacion_id:form.dataset.commentForm, usuario_id:user.id, contenido });
      if (error) return feedback(status, "No se pudo comentar: " + error.message, true);
      await loadCommunity();
    });
    community.addEventListener("click", async event => {
      const like = event.target.closest("[data-like]"), del = event.target.closest("[data-delete-post]"), report = event.target.closest("[data-report]");
      const { data: { user } } = await db.auth.getUser(); if (!user) return feedback(status, "Inicia sesión para continuar.", true);
      if (like) {
        const { data: existing, error: findError } = await db.from("reacciones").select("id").eq("publicacion_id",like.dataset.like).eq("usuario_id",user.id).eq("tipo","me_gusta").maybeSingle();
        if (findError) return feedback(status, findError.message, true);
        const result = existing ? await db.from("reacciones").delete().eq("id",existing.id) : await db.from("reacciones").insert({publicacion_id:like.dataset.like,usuario_id:user.id,tipo:"me_gusta"});
        if (result.error) return feedback(status,result.error.message,true);
        await loadCommunity();
      }
      if (del && confirm("¿Eliminar esta publicación?")) {
        const { error } = await db.from("publicaciones").delete().eq("id",del.dataset.deletePost);
        if (error) return feedback(status,error.message,true);
        if (del.dataset.image) await db.storage.from(bucket).remove([del.dataset.image]);
        await loadCommunity();
      }
      if (report) {
        const motivo = prompt("Describe brevemente por qué reportas esta publicación:");
        if (!motivo?.trim()) return;
        const { error } = await db.from("reportes").insert({publicacion_id:report.dataset.report,reportante_id:user.id,motivo:motivo.trim()});
        feedback(status,error ? "No se pudo enviar el reporte: "+error.message : "Reporte enviado para revisión.",Boolean(error));
      }
    });
    loadCommunity();
  }

  // Historial de evaluaciones: columnas reales de public.intentos_cuestionario.
  const progressPanel = $("progressSummary");
  if (progressPanel) {
    (async () => {
      if (!ready) return feedback(progressPanel, "No se pudo inicializar la conexión con Supabase.", true);
      const { data: { user } } = await db.auth.getUser();
      if (!user) return feedback(progressPanel, "Inicia sesión para consultar tu progreso.", true);
      const { data, error } = await db.from("intentos_cuestionario")
        .select("id,cuestionario_id,puntuacion,total_preguntas,completado_en")
        .eq("usuario_id",user.id).order("completado_en",{ascending:false});
      if (error) return feedback(progressPanel,"No se pudo consultar tu historial: "+error.message,true);
      const total=data.length, correct=data.reduce((s,r)=>s+Number(r.puntuacion||0),0), possible=data.reduce((s,r)=>s+r.total_preguntas,0);
      const ids=[...new Set(data.map(r=>r.cuestionario_id))];
      let titles={};
      if(ids.length){const {data:qdata,error:qerror}=await db.from("cuestionarios").select("id,titulo").in("id",ids);if(!qerror)titles=Object.fromEntries(qdata.map(q=>[q.id,q.titulo]));}
      progressPanel.innerHTML=`<div class="grid grid-3"><article class="mini-card"><h3>${total}</h3><p>Evaluaciones realizadas</p></article><article class="mini-card"><h3>${correct}</h3><p>Aciertos acumulados</p></article><article class="mini-card"><h3>${possible?Math.round(correct/possible*100):0}%</h3><p>Porcentaje de aciertos</p></article></div><h3 class="mt-4">Historial de evaluaciones</h3>${total?data.map(r=>`<article class="cycle-record"><div><b>${esc(titles[r.cuestionario_id]||"Evaluación")}</b><small>${new Date(r.completado_en).toLocaleString("es-MX")}</small></div><div><b>${Number(r.puntuacion||0)} / ${r.total_preguntas}</b><small>Respuestas correctas</small></div></article>`).join(""):"<p class='muted'>Todavía no tienes evaluaciones guardadas.</p>"}`;
    })();
  }

  // Registro del ciclo: una sola carga actualiza historial y calendario desde Supabase.
  const cycleForm = $("cycleForm");
  if (cycleForm) {
    const calendar = $("cycleCalendar");
    let cycleRows = [];
    let shownMonth = new Date();
    shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth(), 1);

    const renderCalendar = () => {
      if (!calendar) return;
      $("cycleMonthLabel").textContent = shownMonth.toLocaleDateString("es-MX", {month:"long", year:"numeric"});
      const first = new Date(shownMonth.getFullYear(), shownMonth.getMonth(), 1);
      const offset = (first.getDay() + 6) % 7;
      const days = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 0).getDate();
      const today = new Date();
      const todayKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
      const byDate = new Map(cycleRows.map(r => [String(r.fecha_inicio).slice(0,10), r]));
      calendar.innerHTML = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"].map(d => `<div class="cycle-weekday">${d}</div>`).join("");
      for (let i=0; i<offset; i++) calendar.insertAdjacentHTML("beforeend", '<div class="cycle-day empty"></div>');
      for (let day=1; day<=days; day++) {
        const key = `${shownMonth.getFullYear()}-${String(shownMonth.getMonth()+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
        const row = byDate.get(key);
        const state = row?.menstruacion === "Sí" ? "period" : row?.menstruacion === "Manchado" ? "spotting" : "";
        calendar.insertAdjacentHTML("beforeend", `<button type="button" class="cycle-day ${state} ${key===todayKey?"is-today":""}" data-cycle-day="${key}" aria-label="${day}${state==="period"?", menstruación":state==="spotting"?", manchado":""}">${day}</button>`);
      }
    };

    const loadCycle = async () => {
      if (!ready) return feedback($("cycleFeedback"), "No se pudo conectar con Supabase. Abre el proyecto mediante Live Server y revisa supabase-config.js.", true);
      const {data:{user}, error:userError} = await db.auth.getUser();
      if (userError || !user) return feedback($("cycleFeedback"), "Tu sesión no está activa. Inicia sesión de nuevo.", true);
      const {data, error} = await db.from("registros_ciclo")
        .select("id,fecha_inicio,fecha_fin,menstruacion,estado_animo,sintomas,notas")
        .eq("usuario_id", user.id).order("fecha_inicio", {ascending:false});
      if (error) return feedback($("cycleFeedback"), "No se pudieron consultar tus registros: " + error.message, true);
      cycleRows = data || [];
      const list = $("cycleRecords");
      if (list) list.innerHTML = cycleRows.length ? cycleRows.map(r => `<article class="cycle-record"><div><b>${esc(String(r.fecha_inicio).slice(0,10))}</b><small>${esc(r.menstruacion || "Registro")}</small></div><div><b>${esc(r.estado_animo || "")}</b><small>${esc((r.sintomas || []).join(", "))}</small>${r.notas?`<small>${esc(r.notas)}</small>`:""}</div><button type="button" data-delete-record="${r.id}">Eliminar</button></article>`).join("") : "<p class='muted'>Aún no tienes registros.</p>";
      renderCalendar();
    };

    cycleForm.addEventListener("submit", async event => {
      event.preventDefault();

      // Lee los controles directamente del formulario para evitar depender
      // de estados visuales o de valores antiguos del navegador.
      const formData = new FormData(cycleForm);
      const date = String(formData.get("cycleDate") || $("cycleDate")?.value || "").trim();
      const menstruation = String(formData.get("menstruation") || "").trim();
      const mood = String($("cycleMood")?.value || "").trim();

      if (!date || !menstruation || !mood) {
        const missing = [
          !date ? "la fecha" : "",
          !menstruation ? "si hubo menstruación" : "",
          !mood ? "tu estado de ánimo" : ""
        ].filter(Boolean);
        return feedback($("cycleFeedback"), "Falta seleccionar: " + missing.join(", ") + ".", true);
      }

      if (!ready) return feedback($("cycleFeedback"), "No hay conexión con Supabase. Abre EduSex con Live Server y revisa supabase-config.js.", true);

      const submit = cycleForm.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      feedback($("cycleFeedback"), "Guardando tu registro en Supabase…");

      try {
        const { data: authData, error: userError } = await db.auth.getUser();
        const user = authData?.user;
        if (userError || !user) {
          feedback($("cycleFeedback"), "Tu sesión no está activa. Inicia sesión y vuelve a intentarlo.", true);
          return;
        }

        const symptoms = [...cycleForm.querySelectorAll('input[name="cycleSymptoms"]:checked')].map(input => input.value);
        const payload = {
          usuario_id: user.id,
          fecha_inicio: date,
          menstruacion: menstruation,
          estado_animo: mood,
          sintomas: symptoms,
          notas: String($("cycleNotes")?.value || "").trim()
        };

        // Solicita la fila insertada para confirmar que Supabase realmente la guardó.
        const { data: inserted, error } = await db
          .from("registros_ciclo")
          .insert(payload)
          .select("id,fecha_inicio,fecha_fin,menstruacion,estado_animo,sintomas,notas")
          .single();

        if (error) {
          feedback($("cycleFeedback"), "No se pudo guardar en Supabase: " + error.message, true);
          return;
        }

        // Actualiza inmediatamente calendario e historial con la fila confirmada.
        cycleRows = [inserted, ...cycleRows.filter(row => row.id !== inserted.id)];
        cycleRows.sort((a, b) => String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)));
        const target = new Date(date + "T12:00:00");
        shownMonth = new Date(target.getFullYear(), target.getMonth(), 1);

        const list = $("cycleRecords");
        if (list) list.innerHTML = cycleRows.length ? cycleRows.map(r => `<article class="cycle-record"><div><b>${esc(String(r.fecha_inicio).slice(0,10))}</b><small>${esc(r.menstruacion || "Registro")}</small></div><div><b>${esc(r.estado_animo || "")}</b><small>${esc((r.sintomas || []).join(", "))}</small>${r.notas?`<small>${esc(r.notas)}</small>`:""}</div><button type="button" data-delete-record="${r.id}">Eliminar</button></article>`).join("") : "<p class='muted'>Aún no tienes registros.</p>";

        renderCalendar();
        $("cycleSelectedDay").textContent = `${date}: ${menstruation === "Sí" ? "Menstruación" : menstruation === "Manchado" ? "Manchado" : "Sin menstruación"} · ${mood}${symptoms.length ? " · " + symptoms.join(", ") : ""}`;
        feedback($("cycleFeedback"), "Registro guardado correctamente. El día ya aparece en tu calendario.");
        cycleForm.reset();
      } catch (err) {
        feedback($("cycleFeedback"), "Ocurrió un error al guardar: " + (err?.message || String(err)), true);
      } finally {
        if (submit) submit.disabled = false;
      }
    });

    $("cycleRecords")?.addEventListener("click", async event => {
      const button = event.target.closest("[data-delete-record]");
      if (!button) return;
      const {data:{user}} = await db.auth.getUser();
      if (!user) return feedback($("cycleFeedback"), "Inicia sesión para eliminar registros.", true);
      const {error} = await db.from("registros_ciclo").delete().eq("id", button.dataset.deleteRecord).eq("usuario_id", user.id);
      if (error) return feedback($("cycleFeedback"), "No se pudo eliminar: " + error.message, true);
      await loadCycle();
      feedback($("cycleFeedback"), "Registro eliminado.");
    });

    $("cyclePrevMonth")?.addEventListener("click", () => { shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth()-1, 1); renderCalendar(); });
    $("cycleNextMonth")?.addEventListener("click", () => { shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth()+1, 1); renderCalendar(); });
    calendar?.addEventListener("click", event => {
      const button = event.target.closest("[data-cycle-day]");
      if (!button) return;
      const row = cycleRows.find(r => String(r.fecha_inicio).slice(0,10) === button.dataset.cycleDay);
      $("cycleSelectedDay").textContent = row ? `${button.dataset.cycleDay}: ${row.menstruacion === "Sí" ? "Menstruación" : row.menstruacion === "Manchado" ? "Manchado" : "Sin menstruación"} · ${row.estado_animo || "Sin estado de ánimo registrado"}${row.sintomas?.length ? " · " + row.sintomas.join(", ") : ""}` : `${button.dataset.cycleDay}: no hay un registro guardado.`;
      $("cycleDate").value = button.dataset.cycleDay;
      if (row) cycleForm.querySelector(`[name="menstruation"][value="${row.menstruacion}"]`)?.click();
    });
    loadCycle();
  }

  // Hikaru: chat educativo de respuestas guiadas; historial persistido en Supabase.
  const hikaruForm = $("hikaruForm");
  if (hikaruForm) {
    const box=$("hikaruMessages"), input=$("hikaruInput"), status=$("hikaruFeedback");
    const renderMessage=(role,content)=>{const node=document.createElement("div");node.className=`hikaru-message ${role}`;node.innerHTML=role==="bot"?`<img src="hikaru-avatar.webp" alt=""><div><b>Hikaru</b><p>${esc(content)}</p></div>`:`<div><b>Tú</b><p>${esc(content)}</p></div>`;box.append(node);box.scrollTop=box.scrollHeight;};
    const answer=(q)=>{
      const t=q.toLowerCase();
      if(/consent|permiso|presion|presión/.test(t))return "El consentimiento debe ser libre, informado, específico y reversible. Nadie debe presionarte; puedes cambiar de opinión en cualquier momento. Si no hay un sí libre, no hay consentimiento. 💗";
      if(/anticoncept|condon|condón|embaraz/.test(t))return "Hay métodos como el condón externo e interno, pastillas, implante, inyección y DIU. El condón ayuda a reducir el riesgo de ITS y embarazo; otros métodos previenen embarazo, pero no ITS. Para elegir, pide orientación en un centro de salud.";
      if(/its|infeccion|infección|vih|sida/.test(t))return "Las ITS pueden transmitirse por contacto sexual y algunas no presentan síntomas. El uso correcto del condón, las pruebas y la atención médica ayudan a prevenir complicaciones. No se puede saber si alguien tiene una ITS solo por su apariencia.";
      if(/menstru|periodo|ciclo|regla/.test(t))return "El ciclo menstrual se cuenta desde el primer día de una menstruación hasta el día anterior a la siguiente. Puede variar entre personas y entre meses. Registrar fechas y síntomas ayuda a observar patrones, pero no confirma la ovulación ni sirve como método anticonceptivo.";
      if(/violencia|abuso|miedo|peligro|forzad/.test(t))return "Siento que estés pasando por algo así. No es tu culpa y mereces estar a salvo. Si estás en peligro inmediato llama al 911 o acude con una persona adulta de confianza o un servicio de salud. No tienes que contarme detalles personales.";
      if(/hola|buenas|hey|ola/.test(t))return "¡Holaaa! ✨ Soy Hikaru. Me da gusto que estés aquí. Pregunta lo que quieras sobre salud sexual, relaciones o autocuidado; no voy a juzgarte.";
      return "Mmm, quiero orientarte bien y no inventarte información. ¿Tu duda está relacionada con consentimiento, anticonceptivos, ITS, menstruación o relaciones? También puedes consultar la sección Aprende y los Centros de salud.";
    };
    const saveChat=async(role,content)=>{
      if(!ready)return feedback(status,"No hay conexión con Supabase; el mensaje no se guardó.",true);
      const {data:{user}}=await db.auth.getUser();if(!user)return feedback(status,"Inicia sesión para usar y guardar tu conversación.",true);
      const {error}=await db.from("mensajes_chat").insert({usuario_id:user.id,rol:role,contenido:content});
      if(error)feedback(status,"No se pudo guardar el mensaje: "+error.message,true);
      else feedback(status,"Conversación guardada en tu cuenta de Supabase.");
    };
    const loadChat=async()=>{
      if(!ready)return feedback(status,"Conexión con Supabase pendiente.",true);
      const {data:{user}}=await db.auth.getUser();if(!user)return feedback(status,"Inicia sesión para conversar con Hikaru.",true);
      const {data,error}=await db.from("mensajes_chat").select("rol,contenido").eq("usuario_id",user.id).order("creado_en",{ascending:true}).limit(100);
      if(error){feedback(status,"No se pudo cargar el historial: "+error.message,true);return;}
      if(data?.length){box.replaceChildren();data.forEach(m=>renderMessage(m.rol==="assistant"?"bot":"user",m.contenido));}
    };
    const send=async text=>{
      const q=text.trim();if(!q)return;
      renderMessage("user",q);input.value="";await saveChat("user",q);
      const response=answer(q);renderMessage("bot",response);await saveChat("assistant",response);
    };
    hikaruForm.addEventListener("submit",e=>{e.preventDefault();send(input.value);});
    document.querySelectorAll("[data-hikaru-prompt]").forEach(b=>b.addEventListener("click",()=>send(b.dataset.hikaruPrompt)));
    loadChat();
  }

  // Interacciones locales no persistentes: cuestionarios, mitos, FAQ y accesibilidad.
  const mythList = $("mythQuizList");
  if (mythList) {
    const cards = [...mythList.querySelectorAll(".myth-quiz-card")]; let correct = 0, answered = 0;
    const update = () => { if ($("mythScore")) $("mythScore").textContent = `${correct} / ${answered}`; };
    cards.forEach(card => card.querySelectorAll(".myth-choice").forEach(button => button.addEventListener("click", () => {
      if (card.dataset.done) return; const ok = button.dataset.choice === card.dataset.answer; card.dataset.done="true"; card.dataset.correct=String(ok); answered++; if(ok) correct++;
      card.classList.add(ok ? "is-correct":"is-incorrect"); card.querySelectorAll(".myth-choice").forEach(b=>b.disabled=true);
      const f=card.querySelector(".myth-feedback"); if(f){f.hidden=false;f.classList.toggle("incorrect",!ok);f.querySelector(".myth-result").textContent=ok?"¡Correcto!":"Revisa la explicación.";} update();
    })));
    $("resetMythQuiz")?.addEventListener("click",()=>location.reload()); $("tryAgainMyths")?.addEventListener("click",()=>location.reload());
  }
  document.querySelectorAll(".faq-question").forEach(button => button.addEventListener("click", () => { const item=button.closest(".faq-item"); const open=item.classList.toggle("open"); button.setAttribute("aria-expanded",String(open)); const icon=button.querySelector("span"); if(icon)icon.textContent=open?"−":"＋"; }));
  $("faqSearch")?.addEventListener("input", event => document.querySelectorAll(".faq-item").forEach(item=>item.hidden=!item.textContent.toLowerCase().includes(event.target.value.toLowerCase())));
  document.querySelectorAll("[data-font-size]").forEach(button=>button.addEventListener("click",()=>{document.body.classList.remove("font-small","font-large");if(button.dataset.fontSize==="small")document.body.classList.add("font-small");if(button.dataset.fontSize==="large")document.body.classList.add("font-large");}));
  $("saveAccessibility")?.addEventListener("click",()=>{document.body.classList.toggle("high-contrast",Boolean($("highContrast")?.checked));document.body.classList.toggle("reduce-motion",Boolean($("reduceMotion")?.checked));feedback($("accessFeedback"),"Preferencias aplicadas a esta sesión.");});

  const quizQuestion = $("quizQuestion");
  if (quizQuestion) {
    const questions = [
      {topic:"Prevención",question:"¿Qué método ayuda a reducir el riesgo de muchas ITS?",options:["Pastillas anticonceptivas","Preservativo","Implante subdérmico","Inyección hormonal"],correct:1,explanation:"El preservativo reduce el riesgo de muchas ITS cuando se utiliza correctamente y de forma constante."},
      {topic:"Consentimiento",question:"¿Qué caracteriza al consentimiento?",options:["Aceptar por presión","Ser libre, informado y reversible","Guardar silencio","Aceptar una vez para siempre"],correct:1,explanation:"El consentimiento debe ser libre, informado y puede retirarse en cualquier momento."},
      {topic:"Anticoncepción",question:"¿Cuál afirmación es correcta?",options:["Todos los métodos previenen ITS","El DIU previene ITS","Muchos métodos previenen embarazos, pero no ITS","No se necesita orientación"],correct:2,explanation:"La mayoría de los métodos anticonceptivos no protegen frente a las ITS."},
      {topic:"Autocuidado",question:"¿Para qué sirve registrar el ciclo menstrual?",options:["Confirmar la ovulación con certeza","Diagnosticar una enfermedad","Observar patrones y preparar preguntas","Sustituir una consulta"],correct:2,explanation:"El registro permite observar patrones, pero no confirma la ovulación ni diagnostica enfermedades."},
      {topic:"Atención de salud",question:"Si no entiendes una explicación médica, ¿qué puedes hacer?",options:["No preguntar","Pedir que la expliquen de otra manera","Aceptar sin entender","Buscar cualquier publicación"],correct:1,explanation:"Puedes pedir explicaciones claras y preguntar por tus opciones."}
    ];
    let index=0, score=0, answered=false;
    const render=()=>{const q=questions[index];$("quizTopic").textContent=q.topic;$("quizProgress").textContent=`${index+1} de ${questions.length}`;$("quizProgressBar").style.width=`${(index+1)/questions.length*100}%`;quizQuestion.textContent=q.question;$("quizFeedback").hidden=true;$("quizOptions").replaceChildren();$("quizNext").disabled=true;$("quizNext").textContent=index===questions.length-1?"Ver resultado":"Siguiente →";answered=false;q.options.forEach((option,i)=>{const label=document.createElement("label");label.className="quiz-option";label.innerHTML=`<input type="radio" name="quizAnswer" value="${i}"><span>${esc(option)}</span>`;label.addEventListener("click",()=>{if(answered)return;answered=true;const correct=i===q.correct;if(correct)score++;label.classList.add("selected");label.querySelector("input").checked=true;const f=$("quizFeedback");f.textContent=`${correct?"¡Correcto!":"Vamos a repasar."} ${q.explanation}`;f.hidden=false;f.classList.toggle("wrong",!correct);$("quizNext").disabled=false;});$("quizOptions").append(label);});};
    $("quizNext")?.addEventListener("click",async()=>{if(!answered)return;if(index<questions.length-1){index++;render();return;}quizQuestion.textContent=`Terminaste: ${score} de ${questions.length} respuestas correctas.`;$("quizTopic").textContent="Resultado";$("quizOptions").replaceChildren();$("quizNext").disabled=true;$("quizFeedback").hidden=false;const {data:{user}}=ready?await db.auth.getUser():{data:{user:null}};if(!ready||!user){$("quizFeedback").textContent="Inicia sesión para guardar tu resultado en tu cuenta.";}else{const {data:quiz,error:quizError}=await db.from("cuestionarios").select("id").eq("titulo","Conocimientos generales").maybeSingle();if(quizError||!quiz){$("quizFeedback").textContent="No está configurado el cuestionario en Supabase. Ejecuta la migración incluida en el ZIP.";}else{const {error}=await db.from("intentos_cuestionario").insert({usuario_id:user.id,cuestionario_id:quiz.id,puntuacion:score,total_preguntas:questions.length,respuestas:{correctas:score}});$("quizFeedback").textContent=error?`No se pudo guardar el resultado en Supabase: ${error.message}`:`Resultado guardado en Supabase: ${score} de ${questions.length} respuestas correctas.`;}}$("quizNext").textContent="Volver a intentar";$("quizNext").disabled=false;$("quizNext").onclick=()=>{index=0;score=0;$("quizNext").onclick=null;render();};});
    $("quizRestart")?.addEventListener("click",()=>{index=0;score=0;render();});render();
  }

});
