
/* =================================
   MARVÉA — LOCAL APP STORAGE
================================= */

const DATA_STORAGE_KEY = "marvea_data_v1";

let data = {
  photos: [],
  journal: [],
  keepsakes: [],
  dates: []
};

let currentType = "";
let editingId = null;
let toastTimer = null;


/* =================================
   DATA STORAGE
================================= */

function emptyData() {
  return {
    photos: [],
    journal: [],
    keepsakes: [],
    dates: []
  };
}

function isValidData(value) {
  return value &&
    Array.isArray(value.photos) &&
    Array.isArray(value.journal) &&
    Array.isArray(value.keepsakes) &&
    Array.isArray(value.dates);
}

function loadData() {
  try {
    const saved = localStorage.getItem(DATA_STORAGE_KEY);

    if (!saved) {
      data = emptyData();
      return true;
    }

    const parsed = JSON.parse(saved);

    if (!isValidData(parsed)) {
      throw new Error("Invalid saved data.");
    }

    data = parsed;
    return true;

  } catch (error) {
    console.error("Data loading failed:", error);
    data = emptyData();
    toast("Unable to load saved data.");
    return false;
  }
}

async function saveData() {
  try {
    if (!isValidData(data)) {
      throw new Error("Invalid app data.");
    }

    localStorage.setItem(
      DATA_STORAGE_KEY,
      JSON.stringify(data)
    );

    return true;

  } catch (error) {
    console.error("Data save failed:", error);
    toast("Unable to save. Please try again.");
    return false;
  }
}

/* =================================
   APP LOCK
================================= */

function lockVault() {
  data = emptyData();

  closeFab();
  closeModal();
  closeViewer();

  const containers = [
    "homeRecent",
    "galleryGrid",
    "journalList",
    "keepsakeList",
    "dateList"
  ];

  containers.forEach(id => {
    const element = document.getElementById(id);
    if (element) element.innerHTML = "";
  });
}


/* =================================
   APP INITIALIZATION
================================= */


function startMarveaApp() {
  const loaded = loadData();

  if (!loaded) {
    return false;
  }

  renderAll();
  return true;
}



/* =================================
   NAVIGATION
================================= */

function showPage(pageName) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const selectedPage = document.getElementById(pageName);

  if (selectedPage) {
    selectedPage.classList.add("active");
  }

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageName
    );
  });

  closeFab();
  renderAll();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


/* =================================
   FLOATING MENU
================================= */

function toggleFab() {
  document.getElementById("fabMenu")?.classList.toggle("open");
}

function closeFab() {
  document.getElementById("fabMenu")?.classList.remove("open");
}

document.addEventListener("click", function(event) {
  const menu = document.getElementById("fabMenu");
  const fab = document.querySelector(".fab");

  if (
    menu &&
    fab &&
    !menu.contains(event.target) &&
    !fab.contains(event.target)
  ) {
    menu.classList.remove("open");
  }
});


/* =================================
   ENTRY KEYS
================================= */

function getKey(type) {
  const keys = {
    photo: "photos",
    journal: "journal",
    keepsake: "keepsakes",
    date: "dates"
  };

  return keys[type];
}

/* =================================
   MODAL
================================= */

function openModal(type, id = null) {
  currentType = type;
  editingId = id;

  closeFab();

  const key = getKey(type);
  const item = id
    ? data[key].find(entry => entry.id === id)
    : null;

  const fields = document.getElementById("modalFields");
  const title = document.getElementById("modalTitle");

  let html = "";

  if (type === "photo") {
    title.textContent = item ? "Edit photograph" : "Add photograph";

    html = `
      <div class="field">
        <label>PHOTO TITLE</label>
        <input name="title" maxlength="100" required
          placeholder="A moment worth keeping"
          value="${escapeAttr(item?.title || "")}">
      </div>

      <div class="field">
        <label>CAPTION</label>
        <textarea name="text" maxlength="2000"
          placeholder="Write something about this photo...">${escapeHtml(item?.text || "")}</textarea>
      </div>

      <div class="field">
        <label>CHOOSE PHOTO</label>
        <input type="file" name="image" accept="image/*"
          ${item ? "" : "required"}>
      </div>

      ${item ? `<p class="subtitle">Choose a new photo only if you want to replace the current one.</p>` : ""}
    `;
  }

  if (type === "journal") {
    title.textContent = item ? "Edit journal" : "Write something";

    html = `
      <div class="field">
        <label>TITLE</label>
        <input name="title" maxlength="100" required
          placeholder="A thought to remember"
          value="${escapeAttr(item?.title || "")}">
      </div>

      <div class="field">
        <label>YOUR WORDS</label>
        <textarea name="text" maxlength="12000" required
          placeholder="Write your thoughts here...">${escapeHtml(item?.text || "")}</textarea>
      </div>
    `;
  }

  if (type === "keepsake") {
    title.textContent = item ? "Edit keepsake" : "Save a keepsake";

    html = `
      <div class="field">
        <label>TITLE</label>
        <input name="title" maxlength="100" required
          placeholder="Something special"
          value="${escapeAttr(item?.title || "")}">
      </div>

      <div class="field">
        <label>MEMORY</label>
        <textarea name="text" maxlength="12000" required
          placeholder="Why is this worth keeping?">${escapeHtml(item?.text || "")}</textarea>
      </div>
    `;
  }

  if (type === "date") {
    title.textContent = item ? "Edit important date" : "Add an important date";

    html = `
      <div class="field">
        <label>OCCASION</label>
        <input name="title" maxlength="100" required
          placeholder="A special day"
          value="${escapeAttr(item?.title || "")}">
      </div>

      <div class="field">
        <label>DATE</label>
        <input type="date" name="date" required
          value="${escapeAttr(item?.date || "")}">
      </div>

      <div class="field">
        <label>NOTE</label>
        <textarea name="text" maxlength="2000"
          placeholder="A little note about this day...">${escapeHtml(item?.text || "")}</textarea>
      </div>
    `;
  }

  fields.innerHTML = html;

  document.querySelector(".primary-btn").textContent =
    item ? "SAVE CHANGES" : "SAVE TO MARVÉA";

  document.getElementById("modalOverlay").classList.add("open");
}

function closeModal() {
  document.getElementById("modalOverlay").classList.remove("open");
  document.getElementById("entryForm").reset();
  document.getElementById("modalFields").innerHTML = "";

  editingId = null;
  currentType = "";
}

function overlayClose(event) {
  if (event.target.id === "modalOverlay") {
    closeModal();
  }
}


/* =================================
   SAVE ENTRY
================================= */

async function saveEntry(event) {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);

  const title = String(formData.get("title") || "").trim();
  const text = String(formData.get("text") || "").trim();

  if (!title) {
    toast("Please enter a title.");
    return;
  }

  const key = getKey(currentType);
  if (!key) return;

  const oldItem = editingId
    ? data[key].find(item => item.id === editingId)
    : null;

  const entry = {
    id: editingId || Date.now().toString(),
    title,
    text,
    created: oldItem?.created || new Date().toISOString()
  };

  if (currentType === "date") {
    entry.date = String(formData.get("date") || "");

    if (!entry.date) {
      toast("Please choose a date.");
      return;
    }
  }

  if (currentType === "photo") {
    entry.image = oldItem?.image || "";

    const file = form.querySelector('input[name="image"]')?.files?.[0];

    if (file) {
      if (!file.type.startsWith("image/")) {
        toast("Please select an image.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast("Please choose a photo under 5 MB.");
        return;
      }

      try {
        entry.image = await readImage(file);
      } catch {
        toast("Unable to read this photo.");
        return;
      }
    }

    if (!entry.image) {
      toast("Please choose a photo.");
      return;
    }
  }

  await finishSave(key, entry);
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Image read failed"));

    reader.readAsDataURL(file);
  });
}

async function finishSave(key, entry) {
  const previousId = editingId;

  const oldData = [...data[key]];

  if (previousId) {
    const index = data[key].findIndex(item => item.id === previousId);

    if (index !== -1) {
      data[key][index] = entry;
    }
  } else {
    data[key].unshift(entry);
  }

  const success = await saveData();

  if (!success) {
    data[key] = oldData;
    return;
  }

  closeModal();
  renderAll();
  toast("Saved to MARVÉA.");
}


/* =================================
   DELETE ENTRY
================================= */

let pendingDelete = null;

function deleteEntry(type, id) {
  const key = getKey(type);
  if (!key) return;

  const item = data[key].find(entry => entry.id === id);
  if (!item) return;

  pendingDelete = { type, id };

  document.getElementById("deleteConfirmOverlay")
    .classList.add("open");
}

function closeDeleteConfirm() {
  document.getElementById("deleteConfirmOverlay")
    .classList.remove("open");

  pendingDelete = null;
}

async function confirmDeleteEntry() {
  if (!pendingDelete) return;

  const { type, id } = pendingDelete;
  const key = getKey(type);

  if (!key) return;

  const oldData = [...data[key]];

  data[key] = data[key].filter(item => item.id !== id);

  const success = await saveData();

  if (!success) {
    data[key] = oldData;
    closeDeleteConfirm();
    return;
  }

  closeDeleteConfirm();
  renderAll();
  toast("Entry deleted.");
}


/* =================================
   RENDER EVERYTHING
================================= */


function renderAll() {
  renderHome();
  renderGallery();
  renderJournal();
  renderKeepsakes();
  renderDates();
}



/* =================================
   HOME
================================= */

function renderHome() {
  const recent = [
    ...data.keepsakes.map(item => ({...item, kind: "KEEPSAKE"})),
    ...data.journal.map(item => ({...item, kind: "JOURNAL"})),
    ...data.photos.map(item => ({...item, kind: "PHOTO"}))
  ]
  .sort((a, b) => new Date(b.created) - new Date(a.created))
  .slice(0, 3);

  const container = document.getElementById("homeRecent");
  if (!container) return;

  if (!recent.length) {
    container.innerHTML = emptyState(
      "✧",
      "Nothing saved just yet",
      "Your little collection will begin here."
    );
    return;
  }

  container.innerHTML = recent.map(item => `
    <div class="journal-card">
      <div class="journal-date">${item.kind}</div>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml((item.text || "A moment worth keeping.").slice(0, 180))}</p>
    </div>
  `).join("");
}


/* =================================
   GALLERY
================================= */

function renderGallery() {
  const container = document.getElementById("galleryGrid");
  if (!container) return;

  if (!data.photos.length) {
    container.innerHTML = emptyState(
      "▧",
      "Your gallery is waiting",
      "Add your first photograph to begin."
    );
    return;
  }

  container.innerHTML = data.photos.map(item => `
    <div class="memory-card">
      <img
        src="${item.image}"
        alt="${escapeAttr(item.title)}"
        onclick="openViewer('${escapeAttr(item.id)}')"
      >

      <div class="memory-info">
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.text || "")}</p>
      </div>

      <div class="card-actions">
        <button onclick="openModal('photo','${escapeAttr(item.id)}')">EDIT</button>
        <button class="delete" onclick="deleteEntry('photo','${escapeAttr(item.id)}')">DELETE</button>
      </div>
    </div>
  `).join("");
}


/* =================================
   JOURNAL
================================= */

function renderJournal() {
  const container = document.getElementById("journalList");
  if (!container) return;

  if (!data.journal.length) {
    container.innerHTML = emptyState(
      "✎",
      "A page waiting for words",
      "Your thoughts and letters will live here."
    );
    return;
  }

  container.innerHTML = data.journal.map(item => `
    <div class="journal-card">
      <div class="journal-date">${formatDate(item.created)}</div>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.text)}</p>

      <div class="card-actions" style="padding:15px 0 0">
        <button onclick="openModal('journal','${escapeAttr(item.id)}')">EDIT</button>
        <button class="delete" onclick="deleteEntry('journal','${escapeAttr(item.id)}')">DELETE</button>
      </div>
    </div>
  `).join("");
}


/* =================================
   KEEPSAKES
================================= */

function renderKeepsakes() {
  const container = document.getElementById("keepsakeList");
  if (!container) return;

  if (!data.keepsakes.length) {
    container.innerHTML = emptyState(
      "♡",
      "Nothing to keep yet",
      "Save a memory or a little thing that matters."
    );
    return;
  }

  container.innerHTML = data.keepsakes.map(item => `
    <div class="journal-card">
      <div class="journal-date">KEEPSAKE · ${formatDate(item.created)}</div>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.text)}</p>

      <div class="card-actions" style="padding:15px 0 0">
        <button onclick="openModal('keepsake','${escapeAttr(item.id)}')">EDIT</button>
        <button class="delete" onclick="deleteEntry('keepsake','${escapeAttr(item.id)}')">DELETE</button>
      </div>
    </div>
  `).join("");
}


/* =================================
   IMPORTANT DATES
================================= */

function renderDates() {
  const container = document.getElementById("dateList");
  if (!container) return;

  const sorted = [...data.dates].sort((a, b) =>
    new Date(a.date) - new Date(b.date)
  );

  if (!sorted.length) {
    container.innerHTML = emptyState(
      "▦",
      "Save the special days",
      "Add an important date to keep it close."
    );
    return;
  }

  container.innerHTML = sorted.map(item => {
    const date = new Date(item.date + "T12:00:00");

    const month = date.toLocaleString("en-US", {
      month: "short"
    }).toUpperCase();

    const day = date.getDate();

    return `
      <div class="date-card">
        <div class="date-number">
          <span>${month}</span>
          <strong>${day}</strong>
        </div>

        <div class="date-info">
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.text || formatDate(item.date))}</p>

          <div class="card-actions" style="padding:10px 0 0;justify-content:flex-start">
            <button onclick="openModal('date','${escapeAttr(item.id)}')">EDIT</button>
            <button class="delete" onclick="deleteEntry('date','${escapeAttr(item.id)}')">DELETE</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

/* =================================
   IMAGE VIEWER
================================= */

function openViewer(id) {
  const item = data.photos.find(photo => photo.id === id);

  if (!item) return;

  document.getElementById("viewerImage").src = item.image;
  document.getElementById("imageViewer").classList.add("open");
}

function closeViewer() {
  document.getElementById("imageViewer").classList.remove("open");
  document.getElementById("viewerImage").src = "";
}



/* =================================
   ENCRYPTED BACKUP EXPORT
================================= */

async function exportData() {
  try {
    const backupPassword = prompt(
      "Create a backup password (at least 12 characters):"
    );

    if (backupPassword === null) return;

    if (backupPassword.length < 12) {
      toast("Password must be at least 12 characters.");
      return;
    }

    const confirmPassword = prompt(
      "Confirm your backup password:"
    );

    if (confirmPassword === null) return;

    if (backupPassword !== confirmPassword) {
      toast("Passwords do not match.");
      return;
    }

    const result = await MARVEA_ENCRYPTION.createKey(
      backupPassword
    );

    const payload = await MARVEA_ENCRYPTION.encrypt(
      data,
      result.key
    );

    const backup = {
      app: "MARVEA",
      version: 2,
      salt: result.salt,
      payload
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "marvea-encrypted-backup.json";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    toast("Encrypted backup exported.");

  } catch (error) {
    console.error("Backup export failed:", error);
    toast("Backup export failed.");
  }
}




/* =================================
   ENCRYPTED BACKUP IMPORT
================================= */

async function importData(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  try {
    const text = await file.text();
    const backup = JSON.parse(text);

    if (
      backup.app !== "MARVEA" ||
      backup.version !== 2 ||
      !backup.salt ||
      !backup.payload
    ) {
      throw new Error("Invalid backup.");
    }

    if (!confirm("Replace current data with this backup?")) {
      return;
    }

    const backupPassword = prompt(
      "Enter the password used for this backup:"
    );

    if (backupPassword === null) return;

    if (backupPassword.length < 12) {
      toast("Invalid backup password.");
      return;
    }

    const importedKey = await MARVEA_ENCRYPTION.openKey(
      backupPassword,
      backup.salt
    );

    const imported = await MARVEA_ENCRYPTION.decrypt(
      backup.payload,
      importedKey
    );

    if (!isValidData(imported)) {
      throw new Error("Invalid backup contents.");
    }

    const oldData = data;
    data = imported;

    const success = await saveData();

    if (!success) {
      data = oldData;
      throw new Error("Unable to save restored data.");
    }

    renderAll();
    toast("Backup restored.");

  } catch (error) {
    console.error("Backup import failed:", error);
    toast("Unable to restore backup. Check the file and password.");

  } finally {
    event.target.value = "";
  }
}



/* =================================
   RESET APP DATA
================================= */

async function resetApp() {
  if (!confirm("Delete all MARVÉA memories?")) return;

  if (!confirm("This cannot be undone. Continue?")) return;

  const oldData = data;
  data = emptyData();

  const success = await saveData();

  if (!success) {
    data = oldData;
    return;
  }

  renderAll();
  toast("MARVÉA has been reset.");
}



/* =================================
   HELPERS
================================= */

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

/* =================================
   EMPTY STATE
================================= */

function emptyState(icon, title, message) {
  return `
    <div class="empty-state">
      <div class="empty-icon">${escapeHtml(icon)}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
}

/* =================================
   TOAST MESSAGE
================================= */

function toast(message) {
  const box = document.getElementById("toast");

  if (!box) return;

  box.textContent = message;
  box.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    box.classList.remove("show");
  }, 2500);
}

