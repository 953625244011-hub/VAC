// ---------- DOM ----------
const $ = (id) => document.getElementById(id);

const modal = $("modal"), modalTitle = $("modalTitle");
const nameInput = $("name"), rollInput = $("roll"), courseInput = $("course");
const marksInput = $("marks"), emailInput = $("email"), phoneInput = $("phone");
const saveBtnText = $("saveBtnText");
const searchInput = $("search"), sortSelect = $("sort"), courseFilter = $("courseFilter");
const list = $("list"), toast = $("toast"), themeBtn = $("themeBtn");

// ---------- State ----------
let students = JSON.parse(localStorage.getItem("students")) || [];
let editId = null;
let viewMode = localStorage.getItem("viewMode") || "grid";

const colors = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#3b82f6", "#8b5cf6", "#ef4444", "#14b8a6"];
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

// Make old saved data compatible with new fields
students = students.map(s => ({
  email: "", phone: "", marks: 0, attendance: {}, ...s
}));

// ---------- Helpers ----------
const saveData = () => localStorage.setItem("students", JSON.stringify(students));

const escapeHTML = (text) => {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
};

const colorFor = (name) => {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return colors[sum % colors.length];
};

const showToast = (msg, type = "success") => {
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  setTimeout(() => toast.classList.remove("show"), 2500);
};

const getGrade = (m) => {
  if (m >= 90) return { label: "A+", cls: "g-Aplus", color: "#10b981" };
  if (m >= 80) return { label: "A",  cls: "g-A",     color: "#10b981" };
  if (m >= 70) return { label: "B",  cls: "g-B",     color: "#3b82f6" };
  if (m >= 60) return { label: "C",  cls: "g-C",     color: "#f59e0b" };
  if (m >= 50) return { label: "D",  cls: "g-D",     color: "#f97316" };
  return { label: "F", cls: "g-F", color: "#ef4444" };
};

const attendancePercent = (s) => {
  const days = Object.values(s.attendance || {});
  if (days.length === 0) return 0;
  return Math.round((days.filter(Boolean).length / days.length) * 100);
};

// ---------- Stats, chart, topper ----------
const updateDashboard = () => {
  $("totalCount").textContent = students.length;

  const courseMap = {};
  students.forEach(s => {
    const key = s.course.trim().toUpperCase();
    courseMap[key] = (courseMap[key] || 0) + 1;
  });
  $("courseCount").textContent = Object.keys(courseMap).length;

  const avg = students.length
    ? Math.round(students.reduce((t, s) => t + Number(s.marks), 0) / students.length)
    : 0;
  $("avgMarks").textContent = avg + "%";

  $("presentToday").textContent = students.filter(s => s.attendance[today()] === true).length;

  // Course chart
  const entries = Object.entries(courseMap).sort((a, b) => b[1] - a[1]);
  const max = entries.length ? entries[0][1] : 1;
  $("chart").innerHTML = entries.length
    ? entries.map(([course, count]) => `
        <div class="chart-row">
          <span class="chart-label">${escapeHTML(course)}</span>
          <div class="chart-track"><div class="chart-bar" style="width:${(count / max) * 100}%"></div></div>
          <span class="chart-value">${count}</span>
        </div>`).join("")
    : '<p class="info">No data yet. Add students to see the chart.</p>';

  // Top performer
  if (students.length) {
    const top = students.reduce((a, b) => (Number(b.marks) > Number(a.marks) ? b : a));
    $("topper").innerHTML = `
      <div class="crown"><i class="fa-solid fa-crown"></i></div>
      <div class="avatar" style="background:${colorFor(top.name)}">${escapeHTML(top.name.charAt(0).toUpperCase())}</div>
      <h4>${escapeHTML(top.name)}</h4>
      <p>${escapeHTML(top.course)} | ${top.marks}% | Grade ${getGrade(top.marks).label}</p>`;
  } else {
    $("topper").innerHTML = '<p class="info">No students yet.</p>';
  }

  // Course filter dropdown (keeps current selection)
  const current = courseFilter.value;
  courseFilter.innerHTML = '<option value="all">All courses</option>' +
    entries.map(([c]) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  courseFilter.value = entries.some(([c]) => c === current) ? current : "all";
};

// ---------- Filter, sort, render ----------
const getVisible = () => {
  const q = searchInput.value.toLowerCase().trim();
  const cf = courseFilter.value;

  let result = students.filter(s => {
    const matchText = [s.name, s.roll, s.course, s.email]
      .some(v => (v || "").toLowerCase().includes(q));
    const matchCourse = cf === "all" || s.course.trim().toUpperCase() === cf;
    return matchText && matchCourse;
  });

  const sorters = {
    newest: (a, b) => b.id - a.id,
    oldest: (a, b) => a.id - b.id,
    az: (a, b) => a.name.localeCompare(b.name),
    za: (a, b) => b.name.localeCompare(a.name),
    marksHigh: (a, b) => b.marks - a.marks,
    marksLow: (a, b) => a.marks - b.marks,
    attendance: (a, b) => attendancePercent(b) - attendancePercent(a)
  };
  return result.sort(sorters[sortSelect.value]);
};

const render = () => {
  updateDashboard();
  const data = getVisible();

  list.className = `list ${viewMode === "grid" ? "grid" : "rows"}`;
  $("gridBtn").classList.toggle("active", viewMode === "grid");
  $("listBtn").classList.toggle("active", viewMode === "list");
  $("resultInfo").textContent = `Showing ${data.length} of ${students.length} students`;

  if (data.length === 0) {
    list.innerHTML = `
      <div class="empty">
        <i class="fa-solid fa-user-slash"></i>
        <h3>No students found</h3>
        <p>Click "Add Student" or change your search and filters.</p>
      </div>`;
    return;
  }

  list.innerHTML = data.map(s => {
    const g = getGrade(s.marks);
    const att = attendancePercent(s);
    const status = s.attendance[today()];
    return `
    <div class="card glass" style="--accent:${colorFor(s.name)}">
      <div class="card-top">
        <div class="avatar" style="background:${colorFor(s.name)}">${escapeHTML(s.name.charAt(0).toUpperCase())}</div>
        <div>
          <h4>${escapeHTML(s.name)}</h4>
          <small>${escapeHTML(s.roll)} | ${escapeHTML(s.course)}</small>
        </div>
        <span class="grade ${g.cls}">${g.label}</span>
      </div>

      <p class="info"><i class="fa-solid fa-envelope"></i> ${escapeHTML(s.email || "No email")}</p>
      <p class="info"><i class="fa-solid fa-phone"></i> ${escapeHTML(s.phone || "No phone")}</p>

      <div class="meter">
        <div class="meter-head"><span>Marks</span><b>${s.marks}%</b></div>
        <div class="meter-track"><div class="meter-fill" style="width:${s.marks}%;background:${g.color}"></div></div>
      </div>
      <div class="meter">
        <div class="meter-head"><span>Attendance</span><b>${att}%</b></div>
        <div class="meter-track"><div class="meter-fill" style="width:${att}%;background:${att >= 75 ? "#10b981" : "#ef4444"}"></div></div>
      </div>

      <div class="row-extra">Marks ${s.marks}% | Attendance ${att}%</div>

      <div class="attendance">
        <span>Today:</span>
        <button class="att-btn present ${status === true ? "active" : ""}" data-action="present" data-id="${s.id}">
          <i class="fa-solid fa-check"></i> Present
        </button>
        <button class="att-btn absent ${status === false ? "active" : ""}" data-action="absent" data-id="${s.id}">
          <i class="fa-solid fa-xmark"></i> Absent
        </button>
      </div>

      <div class="card-actions">
        <button class="edit-btn" data-action="edit" data-id="${s.id}"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="delete-btn" data-action="delete" data-id="${s.id}"><i class="fa-solid fa-trash"></i> Delete</button>
      </div>
    </div>`;
  }).join("");
};

// ---------- Modal ----------
const openModal = () => modal.classList.remove("hidden");

const closeModal = () => {
  modal.classList.add("hidden");
  [nameInput, rollInput, courseInput, marksInput, emailInput, phoneInput].forEach(i => (i.value = ""));
  editId = null;
  modalTitle.innerHTML = '<i class="fa-solid fa-user-plus"></i> Add New Student';
  saveBtnText.textContent = "Add Student";
};

const saveStudent = () => {
  const name = nameInput.value.trim();
  const roll = rollInput.value.trim();
  const course = courseInput.value.trim();
  const marks = Number(marksInput.value);
  const email = emailInput.value.trim();
  const phone = phoneInput.value.trim();

  if (!name || !roll || !course || marksInput.value === "") {
    return showToast("Please fill all required fields", "error");
  }
  if (marks < 0 || marks > 100) {
    return showToast("Marks must be between 0 and 100", "error");
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return showToast("Enter a valid email address", "error");
  }
  if (phone && !/^\d{10}$/.test(phone)) {
    return showToast("Phone number must be 10 digits", "error");
  }

  const duplicate = students.some(s =>
    s.roll.toLowerCase() === roll.toLowerCase() && s.id !== editId
  );
  if (duplicate) return showToast("This roll number already exists", "error");

  if (editId) {
    students = students.map(s => (s.id === editId ? { ...s, name, roll, course, marks, email, phone } : s));
    showToast("Student updated successfully", "info");
  } else {
    students.push({ id: Date.now(), name, roll, course, marks, email, phone, attendance: {} });
    showToast("Student added successfully", "success");
  }

  saveData();
  closeModal();
  render();
};

const startEdit = (id) => {
  const s = students.find(st => st.id === id);
  if (!s) return;
  editId = id;
  nameInput.value = s.name;
  rollInput.value = s.roll;
  courseInput.value = s.course;
  marksInput.value = s.marks;
  emailInput.value = s.email;
  phoneInput.value = s.phone;
  modalTitle.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit Student';
  saveBtnText.textContent = "Update Student";
  openModal();
};

const deleteStudent = (id) => {
  if (!confirm("Are you sure you want to delete this student?")) return;
  students = students.filter(s => s.id !== id);
  saveData();
  render();
  showToast("Student deleted", "error");
};

const markAttendance = (id, present) => {
  const s = students.find(st => st.id === id);
  if (!s) return;
  s.attendance[today()] = present;
  saveData();
  render();
};

// ---------- Export and backup ----------
const download = (content, filename, type) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const exportCSV = () => {
  if (!students.length) return showToast("No data to export", "error");
  const header = ["Roll", "Name", "Course", "Marks", "Grade", "Attendance %", "Email", "Phone"];
  const rows = students.map(s => [
    s.roll, s.name, s.course, s.marks, getGrade(s.marks).label, attendancePercent(s), s.email, s.phone
  ]);
  const csv = [header, ...rows]
    .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  download(csv, "students.csv", "text/csv");
  showToast("CSV exported", "success");
};

const backupData = () => {
  download(JSON.stringify(students, null, 2), "students-backup.json", "application/json");
  showToast("Backup downloaded", "success");
};

const restoreData = (file) => {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data)) throw new Error("Invalid file");
      students = data.map(s => ({ email: "", phone: "", marks: 0, attendance: {}, ...s }));
      saveData();
      render();
      showToast("Backup restored", "success");
    } catch {
      showToast("Invalid backup file", "error");
    }
  };
  reader.readAsText(file);
};

// ---------- Theme ----------
const applyTheme = (dark) => {
  document.body.classList.toggle("dark", dark);
  themeBtn.innerHTML = dark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
};

// ---------- Events ----------
$("openModalBtn").addEventListener("click", openModal);
$("closeModalBtn").addEventListener("click", closeModal);
$("cancelBtn").addEventListener("click", closeModal);
$("saveBtn").addEventListener("click", saveStudent);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

[nameInput, rollInput, courseInput, marksInput, emailInput, phoneInput].forEach(i =>
  i.addEventListener("keydown", (e) => { if (e.key === "Enter") saveStudent(); })
);

searchInput.addEventListener("input", render);
sortSelect.addEventListener("change", render);
courseFilter.addEventListener("change", render);

$("gridBtn").addEventListener("click", () => { viewMode = "grid"; localStorage.setItem("viewMode", viewMode); render(); });
$("listBtn").addEventListener("click", () => { viewMode = "list"; localStorage.setItem("viewMode", viewMode); render(); });

$("exportBtn").addEventListener("click", exportCSV);
$("backupBtn").addEventListener("click", backupData);
$("restoreBtn").addEventListener("click", () => $("restoreFile").click());
$("restoreFile").addEventListener("change", (e) => {
  if (e.target.files[0]) restoreData(e.target.files[0]);
  e.target.value = "";
});

themeBtn.addEventListener("click", () => {
  const dark = !document.body.classList.contains("dark");
  applyTheme(dark);
  localStorage.setItem("darkMode", dark);
});

list.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const action = btn.dataset.action;

  if (action === "edit") startEdit(id);
  if (action === "delete") deleteStudent(id);
  if (action === "present") markAttendance(id, true);
  if (action === "absent") markAttendance(id, false);
});

// ---------- Start ----------
applyTheme(localStorage.getItem("darkMode") === "true");
render();