(function () {
  "use strict";

  // ---------- Constants ----------
  var SKILLS = [
    "First Aid",
    "Logistics",
    "Medical",
    "Engineering",
    "Search & Rescue",
    "Communication",
    "Water & Sanitation"
  ];

  var STATUS_FLOW = ["Pending", "Active", "Completed"];
  var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var STORAGE_KEY = "drm_portal_state_v3";

  // ---------- State ----------
  var state = {
    admins: [],
    sessionAdminId: null,
    tasks: [],
    volunteers: [],
    activePriorityFilter: "All",
    searchTerm: "",
    openAssignTaskId: null,
    activeView: "dashboard"
  };

  var els = {};
  var lastFocusedBeforeModal = null;
  var trapHandlers = new Map();
  var escHandlers = new Map();

  function q(id) { return document.getElementById(id); }
  function uid(prefix) {
    return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function initials(s) {
    if (!s) return "?";
    var parts = s.trim().split(/\s+/);
    return ((parts[0] || "")[0] || "" + (parts[1] ? parts[1][0] : "")).toUpperCase() || "?";
  }

  // ---------- Init ----------
  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheElements();
    hydrateState();
    renderSkillCheckboxes();
    bindEvents();
    syncAuthView();
    setView(state.activeView || "dashboard");
    renderAll();
  }

  function cacheElements() {
    els.authApp = q("authApp");
    els.dashboardApp = q("dashboardApp");
    els.adminIdentity = q("adminIdentity");
    els.userAvatar = q("userAvatar");
    els.logoutBtn = q("logoutBtn");
    els.sidebarToggle = q("sidebarToggle");
    els.sidebarNav = q("sidebarNav");

    els.showLoginTab = q("showLoginTab");
    els.showSignupTab = q("showSignupTab");
    els.loginFormWrap = q("loginFormWrap");
    els.signupFormWrap = q("signupFormWrap");
    els.loginForm = q("loginForm");
    els.signupForm = q("signupForm");

    els.viewDashboard = q("viewDashboard");
    els.viewOperations = q("viewOperations");
    els.viewVolunteers = q("viewVolunteers");
    els.pageTitle = q("pageTitle");
    els.pageSub = q("pageSub");

    // Stats
    els.statTotalTasks = q("statTotalTasks");
    els.statActiveTasks = q("statActiveTasks");
    els.statPendingTasks = q("statPendingTasks");
    els.statCompletedTasks = q("statCompletedTasks");
    els.statTotalVolunteers = q("statTotalVolunteers");
    els.statAvailableVolunteers = q("statAvailableVolunteers");
    els.priorityBars = q("priorityBars");
    els.recentTasks = q("recentTasks");
    els.recentVolunteers = q("recentVolunteers");

    // Operations
    els.taskSearchInput = q("taskSearchInput");
    els.priorityTabs = Array.prototype.slice.call(document.querySelectorAll(".pill-tab"));
    els.openTaskModalBtn = q("openTaskModalBtn");
    els.colPending = q("colPending");
    els.colActive = q("colActive");
    els.colCompleted = q("colCompleted");
    els.countPending = q("countPending");
    els.countActive = q("countActive");
    els.countCompleted = q("countCompleted");
    els.emptyPending = q("emptyPending");
    els.emptyActive = q("emptyActive");
    els.emptyCompleted = q("emptyCompleted");

    // Task modal
    els.taskModalOverlay = q("taskModalOverlay");
    els.cancelTaskModalBtn = q("cancelTaskModalBtn");
    els.closeTaskModalBtn = q("closeTaskModalBtn");
    els.taskForm = q("taskForm");
    els.taskDescription = q("taskDescription");
    els.taskDescriptionCounter = q("taskDescriptionCounter");
    els.taskSkillsWrap = q("taskSkillsWrap");

    // Volunteers
    els.openVolunteerModalBtn = q("openVolunteerModalBtn");
    els.volunteerModalOverlay = q("volunteerModalOverlay");
    els.cancelVolunteerModalBtn = q("cancelVolunteerModalBtn");
    els.closeVolunteerModalBtn = q("closeVolunteerModalBtn");
    els.volunteerForm = q("volunteerForm");
    els.volunteerSkillsWrap = q("volunteerSkillsWrap");
    els.volunteerList = q("volunteerList");
    els.volunteerEmpty = q("volunteerEmpty");
    els.volunteerCount = q("volunteerCount");
    els.volAvailable = q("volAvailable");
    els.volOnTask = q("volOnTask");

    // Sidebar badges
    els.navTaskCount = q("navTaskCount");
    els.navVolCount = q("navVolCount");

    els.toastHost = q("toastHost");
  }

  // ---------- Persistence ----------
  function hydrateState() {
    try {
      var persisted = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      state.admins = Array.isArray(persisted.admins) ? persisted.admins : [];
      state.tasks = Array.isArray(persisted.tasks) ? persisted.tasks : [];
      state.volunteers = Array.isArray(persisted.volunteers) ? persisted.volunteers : [];
      state.sessionAdminId = persisted.sessionAdminId || null;
      state.activeView = persisted.activeView || "dashboard";
    } catch (e) { /* fallthrough */ }
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        admins: state.admins,
        tasks: state.tasks,
        volunteers: state.volunteers,
        sessionAdminId: state.sessionAdminId,
        activeView: state.activeView
      }));
    } catch (e) { /* ignore */ }
  }

  // ---------- Events ----------
  function bindEvents() {
    els.showLoginTab.addEventListener("click", function () { setAuthTab("login"); });
    els.showSignupTab.addEventListener("click", function () { setAuthTab("signup"); });
    els.signupForm.addEventListener("submit", onSignupSubmit);
    els.loginForm.addEventListener("submit", onLoginSubmit);
    els.logoutBtn.addEventListener("click", onLogout);

    if (els.sidebarToggle) {
      els.sidebarToggle.addEventListener("click", function () {
        els.dashboardApp.classList.toggle("sidebar-open");
      });
    }

    Array.prototype.forEach.call(els.sidebarNav.querySelectorAll(".nav-item"), function (btn) {
      btn.addEventListener("click", function () {
        setView(btn.getAttribute("data-view"));
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-goto]"), function (btn) {
      btn.addEventListener("click", function () {
        setView(btn.getAttribute("data-goto"));
      });
    });

    els.openTaskModalBtn.addEventListener("click", function () { openModal(els.taskModalOverlay); });
    els.cancelTaskModalBtn.addEventListener("click", function () { closeModal(els.taskModalOverlay, true); });
    els.closeTaskModalBtn.addEventListener("click", function () { closeModal(els.taskModalOverlay, true); });
    els.taskModalOverlay.addEventListener("mousedown", function (event) {
      if (event.target === els.taskModalOverlay) closeModal(els.taskModalOverlay, true);
    });
    els.taskForm.addEventListener("submit", onCreateTask);
    els.taskDescription.addEventListener("input", onDescriptionInput);

    els.openVolunteerModalBtn.addEventListener("click", function () { openModal(els.volunteerModalOverlay); });
    els.cancelVolunteerModalBtn.addEventListener("click", function () { closeModal(els.volunteerModalOverlay, true); });
    els.closeVolunteerModalBtn.addEventListener("click", function () { closeModal(els.volunteerModalOverlay, true); });
    els.volunteerModalOverlay.addEventListener("mousedown", function (event) {
      if (event.target === els.volunteerModalOverlay) closeModal(els.volunteerModalOverlay, true);
    });
    els.volunteerForm.addEventListener("submit", onVolunteerSubmit);

    els.taskSearchInput.addEventListener("input", function (event) {
      state.searchTerm = (event.target.value || "").trim().toLowerCase();
      renderTasks();
    });

    els.priorityTabs.forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        state.activePriorityFilter = tabBtn.getAttribute("data-priority");
        els.priorityTabs.forEach(function (btn) {
          var isActive = btn === tabBtn;
          btn.classList.toggle("active", isActive);
          btn.setAttribute("aria-selected", isActive ? "true" : "false");
        });
        renderTasks();
      });
    });

    document.addEventListener("mousedown", function (event) {
      if (state.openAssignTaskId && !event.target.closest(".assign-wrap")) {
        state.openAssignTaskId = null;
        renderTasks();
      }
    });
  }

  // ---------- View Switching ----------
  function setView(view) {
    var allowed = { dashboard: 1, operations: 1, volunteers: 1 };
    if (!allowed[view]) view = "dashboard";
    state.activeView = view;
    persistState();

    Array.prototype.forEach.call(els.sidebarNav.querySelectorAll(".nav-item"), function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-view") === view);
    });

    els.viewDashboard.hidden = view !== "dashboard";
    els.viewOperations.hidden = view !== "operations";
    els.viewVolunteers.hidden = view !== "volunteers";

    if (view === "dashboard") {
      els.pageTitle.textContent = "Dashboard";
      els.pageSub.textContent = "Overview of relief operations";
    } else if (view === "operations") {
      els.pageTitle.textContent = "Operations";
      els.pageSub.textContent = "Manage tasks and assignments";
    } else {
      els.pageTitle.textContent = "Volunteers";
      els.pageSub.textContent = "Manage your volunteer registry";
    }

    if (window.innerWidth < 980) {
      els.dashboardApp.classList.remove("sidebar-open");
    }
  }

  // ---------- Auth ----------
  function setAuthTab(type) {
    var isLogin = type === "login";
    els.showLoginTab.classList.toggle("active", isLogin);
    els.showSignupTab.classList.toggle("active", !isLogin);
    els.showLoginTab.setAttribute("aria-selected", isLogin ? "true" : "false");
    els.showSignupTab.setAttribute("aria-selected", isLogin ? "false" : "true");
    els.loginFormWrap.hidden = !isLogin;
    els.signupFormWrap.hidden = isLogin;
  }

  function onSignupSubmit(event) {
    event.preventDefault();
    clearAuthErrors();
    var name = q("signupName").value.trim();
    var email = q("signupEmail").value.trim().toLowerCase();
    var password = q("signupPassword").value;

    var ok = true;
    if (name.length < 2) { q("signupNameError").textContent = "Name is required."; ok = false; }
    if (!EMAIL_REGEX.test(email)) { q("signupEmailError").textContent = "Enter a valid email."; ok = false; }
    if (password.length < 6) { q("signupPasswordError").textContent = "Password must be at least 6 characters."; ok = false; }
    if (!ok) return;

    if (state.admins.some(function (a) { return a.email === email; })) {
      q("signupError").textContent = "An admin with this email already exists.";
      return;
    }

    state.admins.push({ id: uid("admin"), name: name, email: email, password: password });
    persistState();
    q("signupSuccess").textContent = "Admin account created. You can now log in.";
    els.signupForm.reset();
    setAuthTab("login");
    showToast("Admin account created", "success");
  }

  function onLoginSubmit(event) {
    event.preventDefault();
    clearAuthErrors();
    var email = q("loginEmail").value.trim().toLowerCase();
    var password = q("loginPassword").value;

    var ok = true;
    if (!EMAIL_REGEX.test(email)) { q("loginEmailError").textContent = "Enter a valid email."; ok = false; }
    if (!password) { q("loginPasswordError").textContent = "Password is required."; ok = false; }
    if (!ok) return;

    var admin = state.admins.find(function (a) { return a.email === email && a.password === password; });
    if (!admin) {
      q("loginError").textContent = "Invalid email or password.";
      return;
    }
    state.sessionAdminId = admin.id;
    persistState();
    syncAuthView();
    showToast("Welcome, " + admin.name, "success");
  }

  function onLogout() {
    state.sessionAdminId = null;
    persistState();
    syncAuthView();
    showToast("Logged out", "success");
  }

  function clearAuthErrors() {
    [
      "loginEmailError", "loginPasswordError", "loginError",
      "signupNameError", "signupEmailError", "signupPasswordError",
      "signupError", "signupSuccess"
    ].forEach(function (id) { q(id).textContent = ""; });
  }

  function syncAuthView() {
    var admin = getCurrentAdmin();
    var loggedIn = Boolean(admin);
    els.authApp.hidden = loggedIn;
    els.dashboardApp.hidden = !loggedIn;
    if (admin) {
      els.adminIdentity.textContent = admin.name;
      els.userAvatar.textContent = initials(admin.name);
    }
  }

  function getCurrentAdmin() {
    return state.admins.find(function (a) { return a.id === state.sessionAdminId; }) || null;
  }

  function requireAuth() {
    if (!getCurrentAdmin()) { syncAuthView(); showToast("Session expired. Please log in.", "error"); return false; }
    return true;
  }

  // ---------- Skills ----------
  function renderSkillCheckboxes() {
    els.taskSkillsWrap.innerHTML = "";
    els.volunteerSkillsWrap.innerHTML = "";
    SKILLS.forEach(function (skill, index) {
      els.taskSkillsWrap.appendChild(createCheckboxRow("taskSkill_" + index, "taskSkill", skill));
      els.volunteerSkillsWrap.appendChild(createCheckboxRow("volunteerSkill_" + index, "volunteerSkill", skill));
    });
  }
  function createCheckboxRow(id, name, label) {
    var row = document.createElement("label");
    row.className = "check-row"; row.setAttribute("for", id);
    var input = document.createElement("input");
    input.type = "checkbox"; input.id = id; input.name = name; input.value = label;
    var span = document.createElement("span"); span.textContent = label;
    row.appendChild(input); row.appendChild(span);
    return row;
  }
  function getSelectedSkills(name) {
    return Array.prototype.slice
      .call(document.querySelectorAll('input[name="' + name + '"]:checked'))
      .map(function (n) { return n.value; });
  }

  // ---------- Task creation ----------
  function onDescriptionInput() {
    var count = els.taskDescription.value.length;
    els.taskDescriptionCounter.textContent = count + " / 200";
    els.taskDescriptionCounter.classList.toggle("limit", count >= 200);
  }

  function onCreateTask(event) {
    event.preventDefault();
    if (!requireAuth()) return;
    clearTaskErrors();

    var title = q("taskTitle").value.trim();
    var description = q("taskDescription").value.trim();
    var priority = q("taskPriority").value;
    var minVolunteers = Number(q("taskMinVolunteers").value);
    var requiredSkills = getSelectedSkills("taskSkill");

    var ok = true;
    if (title.length < 5) { q("taskTitleError").textContent = "Title is required and must be at least 5 characters."; ok = false; }
    if (!description) { q("taskDescriptionError").textContent = "Description is required."; ok = false; }
    else if (description.length > 200) { q("taskDescriptionError").textContent = "Description cannot exceed 200 characters."; ok = false; }
    if (!Number.isInteger(minVolunteers) || minVolunteers < 1) { q("taskMinVolunteersError").textContent = "Minimum volunteers must be at least 1."; ok = false; }
    if (!ok) return;

    state.tasks.unshift({
      id: uid("task"),
      title: title, description: description,
      priority: priority, minVolunteers: minVolunteers,
      requiredSkills: requiredSkills,
      assignedVolunteers: [],
      status: "Pending",
      createdAt: Date.now()
    });
    persistState();
    renderAll();
    closeModal(els.taskModalOverlay, true);
    showToast("Task created", "success");
  }
  function clearTaskErrors() {
    q("taskTitleError").textContent = "";
    q("taskDescriptionError").textContent = "";
    q("taskMinVolunteersError").textContent = "";
  }

  // ---------- Volunteer creation ----------
  function onVolunteerSubmit(event) {
    event.preventDefault();
    if (!requireAuth()) return;
    clearVolunteerErrors();

    var name = q("volunteerName").value.trim();
    var email = q("volunteerEmail").value.trim().toLowerCase();
    var skills = getSelectedSkills("volunteerSkill");

    var ok = true;
    if (!name) { q("volunteerNameError").textContent = "Name is required."; ok = false; }
    if (!EMAIL_REGEX.test(email)) { q("volunteerEmailError").textContent = "Enter a valid email."; ok = false; }
    if (skills.length < 1) { q("volunteerSkillsError").textContent = "Select at least one skill."; ok = false; }
    if (!ok) return;

    if (state.volunteers.some(function (v) { return v.email === email; })) {
      q("volunteerEmailError").textContent = "Volunteer email already registered.";
      return;
    }
    state.volunteers.unshift({
      id: uid("vol"),
      name: name, email: email,
      skills: skills,
      availability: "Available",
      createdAt: Date.now()
    });
    persistState();
    renderAll();
    closeModal(els.volunteerModalOverlay, true);
    showToast("Volunteer registered", "success");
  }
  function clearVolunteerErrors() {
    q("volunteerNameError").textContent = "";
    q("volunteerEmailError").textContent = "";
    q("volunteerSkillsError").textContent = "";
  }

  // ---------- Render ----------
  function renderAll() { renderStats(); renderTasks(); renderVolunteers(); renderDashboardExtras(); onDescriptionInput(); }

  function renderStats() {
    var total = state.tasks.length;
    var active = state.tasks.filter(function (t) { return t.status === "Active"; }).length;
    var pending = state.tasks.filter(function (t) { return t.status === "Pending"; }).length;
    var completed = state.tasks.filter(function (t) { return t.status === "Completed"; }).length;
    var totalVol = state.volunteers.length;
    var availableVol = state.volunteers.filter(function (v) { return v.availability === "Available"; }).length;
    var onTask = totalVol - availableVol;

    els.statTotalTasks.textContent = String(total);
    els.statActiveTasks.textContent = String(active);
    els.statPendingTasks.textContent = String(pending);
    els.statCompletedTasks.textContent = String(completed);
    els.statTotalVolunteers.textContent = String(totalVol);
    els.statAvailableVolunteers.textContent = String(availableVol);

    els.volunteerCount.textContent = String(totalVol);
    els.volAvailable.textContent = String(availableVol);
    els.volOnTask.textContent = String(onTask);

    els.navTaskCount.textContent = String(total);
    els.navVolCount.textContent = String(totalVol);
  }

  function renderDashboardExtras() {
    // Priority distribution bars
    var counts = { Critical: 0, High: 0, Medium: 0 };
    state.tasks.forEach(function (t) { if (counts[t.priority] !== undefined) counts[t.priority]++; });
    var max = Math.max(1, counts.Critical, counts.High, counts.Medium);

    els.priorityBars.innerHTML = "";
    [{ k: "Critical", cls: "critical" }, { k: "High", cls: "high" }, { k: "Medium", cls: "medium" }].forEach(function (item) {
      var n = counts[item.k];
      var pct = Math.round((n / max) * 100);
      var bar = document.createElement("div"); bar.className = "pbar";
      var top = document.createElement("div"); top.className = "pbar-top";
      var left = document.createElement("span"); left.textContent = item.k;
      var right = document.createElement("span"); right.textContent = String(n);
      top.appendChild(left); top.appendChild(right);
      var track = document.createElement("div"); track.className = "pbar-track";
      var fill = document.createElement("div"); fill.className = "pbar-fill " + item.cls;
      fill.style.width = pct + "%";
      track.appendChild(fill);
      bar.appendChild(top); bar.appendChild(track);
      els.priorityBars.appendChild(bar);
    });

    // Recent tasks (top 5 newest)
    els.recentTasks.innerHTML = "";
    var recentT = state.tasks.slice(0, 5);
    if (!recentT.length) {
      var none = document.createElement("p"); none.className = "empty-sub";
      none.textContent = "No tasks yet."; els.recentTasks.appendChild(none);
    } else {
      recentT.forEach(function (t) {
        var item = document.createElement("div"); item.className = "recent-item";
        var dot = document.createElement("span");
        dot.className = "recent-dot " + (t.priority === "Critical" ? "critical" : t.priority === "High" ? "high" : "medium");
        var main = document.createElement("div"); main.className = "recent-main";
        var title = document.createElement("p"); title.className = "recent-title"; title.textContent = t.title;
        var sub = document.createElement("p"); sub.className = "recent-sub";
        sub.textContent = t.priority + " • " + t.assignedVolunteers.length + " / " + t.minVolunteers + " assigned";
        main.appendChild(title); main.appendChild(sub);
        var tag = document.createElement("span");
        tag.className = "recent-tag badge status-" + t.status.toLowerCase();
        tag.textContent = t.status;
        item.appendChild(dot); item.appendChild(main); item.appendChild(tag);
        els.recentTasks.appendChild(item);
      });
    }

    // Recent volunteers (top 5 newest)
    els.recentVolunteers.innerHTML = "";
    var recentV = state.volunteers.slice(0, 5);
    if (!recentV.length) {
      var noneV = document.createElement("p"); noneV.className = "empty-sub";
      noneV.textContent = "No volunteers yet."; els.recentVolunteers.appendChild(noneV);
    } else {
      recentV.forEach(function (v) {
        var item = document.createElement("div"); item.className = "recent-item";
        var dot = document.createElement("span");
        dot.className = "recent-dot " + (v.availability === "Available" ? "high" : "gray");
        var main = document.createElement("div"); main.className = "recent-main";
        var name = document.createElement("p"); name.className = "recent-title"; name.textContent = v.name;
        var sub = document.createElement("p"); sub.className = "recent-sub"; sub.textContent = v.skills.join(", ");
        main.appendChild(name); main.appendChild(sub);
        var pill = document.createElement("span");
        pill.className = "availability-pill " + (v.availability === "Available" ? "availability-available" : "availability-on-task");
        pill.textContent = v.availability;
        item.appendChild(dot); item.appendChild(main); item.appendChild(pill);
        els.recentVolunteers.appendChild(item);
      });
    }
  }

  function filteredTasks() {
    return state.tasks.filter(function (task) {
      var passPriority = state.activePriorityFilter === "All" || task.priority === state.activePriorityFilter;
      var passSearch = !state.searchTerm || task.title.toLowerCase().indexOf(state.searchTerm) !== -1;
      return passPriority && passSearch;
    });
  }

  function renderTasks() {
    els.colPending.innerHTML = "";
    els.colActive.innerHTML = "";
    els.colCompleted.innerHTML = "";

    var visible = filteredTasks();
    var grouped = { Pending: [], Active: [], Completed: [] };
    visible.forEach(function (t) { if (grouped[t.status]) grouped[t.status].push(t); });

    grouped.Pending.forEach(function (t) { els.colPending.appendChild(buildTaskCard(t)); });
    grouped.Active.forEach(function (t) { els.colActive.appendChild(buildTaskCard(t)); });
    grouped.Completed.forEach(function (t) { els.colCompleted.appendChild(buildTaskCard(t)); });

    els.countPending.textContent = String(grouped.Pending.length);
    els.countActive.textContent = String(grouped.Active.length);
    els.countCompleted.textContent = String(grouped.Completed.length);

    els.emptyPending.hidden = grouped.Pending.length !== 0;
    els.emptyActive.hidden = grouped.Active.length !== 0;
    els.emptyCompleted.hidden = grouped.Completed.length !== 0;

    renderStats();
  }

  function priorityClass(p) { return p === "Critical" ? "critical" : p === "High" ? "high" : "medium"; }
  function borderColor(p) { return p === "Critical" ? "var(--critical)" : p === "High" ? "var(--high)" : "var(--medium)"; }

  function buildTaskCard(task) {
    var card = document.createElement("article");
    card.className = "task-card";
    card.style.borderLeftColor = borderColor(task.priority);

    var top = document.createElement("div"); top.className = "task-top";
    var title = document.createElement("h3"); title.className = "task-title"; title.textContent = task.title;
    var deleteBtn = document.createElement("button");
    deleteBtn.className = "task-delete-btn"; deleteBtn.type = "button";
    deleteBtn.setAttribute("aria-label", "Delete task"); deleteBtn.title = "Delete task";
    deleteBtn.textContent = "✕";
    deleteBtn.addEventListener("click", function () { deleteTaskWithAnimation(task, card); });
    top.appendChild(title); top.appendChild(deleteBtn);

    var meta = document.createElement("div"); meta.className = "task-meta-row";
    var pBadge = document.createElement("span");
    pBadge.className = "badge badge-priority-" + priorityClass(task.priority);
    pBadge.textContent = task.priority;
    var sBtn = document.createElement("button");
    sBtn.type = "button";
    sBtn.className = "badge status-btn status-" + task.status.toLowerCase();
    sBtn.textContent = task.status;
    sBtn.title = "Click to change status";
    sBtn.addEventListener("click", function () { cycleStatus(task); });
    meta.appendChild(pBadge); meta.appendChild(sBtn);

    var desc = document.createElement("p"); desc.className = "task-desc"; desc.textContent = task.description;

    var skills = document.createElement("div"); skills.className = "skill-chips";
    if (task.requiredSkills.length) {
      task.requiredSkills.forEach(function (s) {
        var chip = document.createElement("span"); chip.className = "chip"; chip.textContent = s;
        skills.appendChild(chip);
      });
    } else {
      var none = document.createElement("span"); none.className = "chip"; none.textContent = "No specific skills"; skills.appendChild(none);
    }

    var infoRow = document.createElement("div"); infoRow.className = "task-info-row";
    var assigned = task.assignedVolunteers.length;
    var min = task.minVolunteers;
    var pwrap = document.createElement("div"); pwrap.className = "progress-wrap";
    var pbar = document.createElement("div"); pbar.className = "progress-bar";
    pbar.style.width = (min > 0 ? Math.min(100, Math.round((assigned / min) * 100)) : 0) + "%";
    if (assigned >= min && min > 0) pbar.classList.add("complete");
    pwrap.appendChild(pbar);
    var info = document.createElement("span"); info.textContent = "Assigned " + assigned + " / " + min;
    infoRow.appendChild(pwrap); infoRow.appendChild(info);

    var assignedRow = document.createElement("div"); assignedRow.className = "assigned-chips";
    task.assignedVolunteers.forEach(function (vid) {
      var v = state.volunteers.find(function (x) { return x.id === vid; });
      if (!v) return;
      var chip = document.createElement("span"); chip.className = "chip assigned"; chip.textContent = v.name;
      var x = document.createElement("button");
      x.className = "chip-x"; x.type = "button";
      x.setAttribute("aria-label", "Unassign " + v.name); x.title = "Unassign";
      x.textContent = "✕";
      x.addEventListener("click", function (e) { e.stopPropagation(); unassignVolunteer(task, v); });
      chip.appendChild(x); assignedRow.appendChild(chip);
    });

    var actions = document.createElement("div"); actions.className = "task-actions";
    var assignWrap = document.createElement("div"); assignWrap.className = "assign-wrap";
    var assignBtn = document.createElement("button");
    assignBtn.type = "button"; assignBtn.className = "secondary-btn";
    assignBtn.textContent = "Assign Volunteer";
    assignBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      state.openAssignTaskId = state.openAssignTaskId === task.id ? null : task.id;
      renderTasks();
    });
    assignWrap.appendChild(assignBtn);
    if (state.openAssignTaskId === task.id) {
      assignWrap.appendChild(buildAssignDropdown(task));
    }
    actions.appendChild(assignWrap);

    card.appendChild(top); card.appendChild(meta); card.appendChild(desc); card.appendChild(skills);
    card.appendChild(infoRow);
    if (assignedRow.children.length) card.appendChild(assignedRow);
    card.appendChild(actions);
    return card;
  }

  function cycleStatus(task) {
    var idx = STATUS_FLOW.indexOf(task.status);
    task.status = STATUS_FLOW[(idx + 1) % STATUS_FLOW.length];
    persistState(); renderTasks(); renderDashboardExtras();
  }

  function deleteTaskWithAnimation(task, card) {
    if (card.classList.contains("deleting")) return;
    card.classList.add("deleting");
    var done = false;
    var finish = function () {
      if (done) return; done = true;
      task.assignedVolunteers.forEach(function (vid) {
        var v = state.volunteers.find(function (x) { return x.id === vid; });
        if (v) v.availability = "Available";
      });
      state.tasks = state.tasks.filter(function (t) { return t.id !== task.id; });
      persistState(); renderAll();
      showToast("Task deleted", "success");
    };
    card.addEventListener("transitionend", function (e) {
      if (e.propertyName === "max-height") finish();
    }, { once: true });
    setTimeout(finish, 600);
  }

  function buildAssignDropdown(task) {
    var list = document.createElement("div"); list.className = "assign-dropdown";
    list.setAttribute("role", "listbox");
    var available = state.volunteers.filter(function (v) { return v.availability === "Available"; });
    if (!available.length) {
      var empty = document.createElement("button");
      empty.type = "button"; empty.className = "assign-option";
      empty.textContent = "No available volunteers"; empty.disabled = true;
      list.appendChild(empty); return list;
    }
    available.forEach(function (v) {
      var option = document.createElement("button");
      option.type = "button"; option.className = "assign-option"; option.setAttribute("role", "option");
      var nameEl = document.createElement("span"); nameEl.className = "assign-name"; nameEl.textContent = v.name;
      var skillsEl = document.createElement("span"); skillsEl.className = "assign-skills"; skillsEl.textContent = v.skills.join(", ");
      option.appendChild(nameEl); option.appendChild(skillsEl);
      option.addEventListener("click", function () { assignVolunteer(task, v); });
      list.appendChild(option);
    });
    return list;
  }

  function assignVolunteer(task, vol) {
    if (task.assignedVolunteers.indexOf(vol.id) === -1) task.assignedVolunteers.push(vol.id);
    vol.availability = "On Task";
    state.openAssignTaskId = null;
    persistState(); renderAll();
    showToast(vol.name + " assigned to \"" + task.title + "\"", "success");
  }

  function unassignVolunteer(task, vol) {
    task.assignedVolunteers = task.assignedVolunteers.filter(function (id) { return id !== vol.id; });
    var still = state.tasks.some(function (t) { return t.assignedVolunteers.indexOf(vol.id) !== -1; });
    if (!still) vol.availability = "Available";
    persistState(); renderAll();
    showToast(vol.name + " unassigned", "success");
  }

  function renderVolunteers() {
    els.volunteerList.innerHTML = "";
    state.volunteers.forEach(function (v) {
      var card = document.createElement("article"); card.className = "volunteer-card";
      var topRow = document.createElement("div"); topRow.className = "v-row";
      var nameWrap = document.createElement("div"); nameWrap.className = "v-name-wrap";
      var avatar = document.createElement("span"); avatar.className = "v-avatar"; avatar.textContent = initials(v.name);
      var nameEl = document.createElement("h3"); nameEl.className = "v-name"; nameEl.textContent = v.name;
      nameWrap.appendChild(avatar); nameWrap.appendChild(nameEl);
      var pill = document.createElement("span");
      pill.className = "availability-pill " + (v.availability === "Available" ? "availability-available" : "availability-on-task");
      pill.textContent = v.availability;
      topRow.appendChild(nameWrap); topRow.appendChild(pill);
      var email = document.createElement("p"); email.className = "v-email"; email.textContent = v.email;
      var chips = document.createElement("div"); chips.className = "skill-chips";
      v.skills.forEach(function (s) { var c = document.createElement("span"); c.className = "chip"; c.textContent = s; chips.appendChild(c); });
      card.appendChild(topRow); card.appendChild(email); card.appendChild(chips);
      els.volunteerList.appendChild(card);
    });
    els.volunteerEmpty.hidden = state.volunteers.length !== 0;
  }

  // ---------- Modals ----------
  function openModal(overlay) {
    if (!requireAuth()) return;
    lastFocusedBeforeModal = document.activeElement;
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    if (overlay === els.taskModalOverlay) {
      resetTaskForm();
      setTimeout(function () { q("taskTitle").focus(); }, 0);
    } else if (overlay === els.volunteerModalOverlay) {
      resetVolunteerForm();
      setTimeout(function () { q("volunteerName").focus(); }, 0);
    }
    trapFocus(overlay); bindEsc(overlay);
  }

  function closeModal(overlay, shouldReset) {
    overlay.hidden = true;
    document.body.style.overflow = "";
    if (overlay === els.taskModalOverlay && shouldReset) resetTaskForm();
    if (overlay === els.volunteerModalOverlay && shouldReset) resetVolunteerForm();
    removeTrapFocus(overlay); unbindEsc(overlay);
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
      try { lastFocusedBeforeModal.focus(); } catch (e) { /* ignore */ }
    }
  }

  function resetTaskForm() {
    els.taskForm.reset();
    q("taskPriority").value = "Medium";
    q("taskMinVolunteers").value = "1";
    clearTaskErrors(); onDescriptionInput();
  }
  function resetVolunteerForm() { els.volunteerForm.reset(); clearVolunteerErrors(); }

  function trapFocus(overlay) {
    var handler = function (event) {
      if (event.key !== "Tab") return;
      var focusables = overlay.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
      var first = focusables[0]; var last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    };
    overlay.addEventListener("keydown", handler);
    trapHandlers.set(overlay, handler);
  }
  function removeTrapFocus(overlay) {
    var h = trapHandlers.get(overlay);
    if (h) { overlay.removeEventListener("keydown", h); trapHandlers.delete(overlay); }
  }
  function bindEsc(overlay) {
    var handler = function (event) { if (event.key === "Escape") closeModal(overlay, true); };
    document.addEventListener("keydown", handler);
    escHandlers.set(overlay, handler);
  }
  function unbindEsc(overlay) {
    var h = escHandlers.get(overlay);
    if (h) { document.removeEventListener("keydown", h); escHandlers.delete(overlay); }
  }

  // ---------- Toast ----------
  function showToast(message, type) {
    if (!els.toastHost) return;
    var t = document.createElement("div");
    t.className = "toast " + (type || ""); t.textContent = message;
    els.toastHost.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3200);
  }
})();
