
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
  renderBouquet();
  renderBouquetArchive();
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

    const appBackup = {
      data: data,
      bouquet: localStorage.getItem("marvea_bouquet_v2"),
      archive: localStorage.getItem("marvea_bouquet_archive_v1"),
      colors: localStorage.getItem("marvea_bouquet_colors_v1")
    };

    const payload = await MARVEA_ENCRYPTION.encrypt(
      appBackup,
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

    if (
      !imported ||
      !isValidData(imported.data) ||
      typeof imported.bouquet !== "string" &&
      imported.bouquet !== null ||
      typeof imported.archive !== "string" &&
      imported.archive !== null ||
      typeof imported.colors !== "string" &&
      imported.colors !== null
    ) {
      throw new Error("Invalid backup contents.");
    }

    const oldData = data;

    const oldBouquet = localStorage.getItem("marvea_bouquet_v2");
    const oldArchive = localStorage.getItem("marvea_bouquet_archive_v1");
    const oldColors = localStorage.getItem("marvea_bouquet_colors_v1");

    data = imported.data;

    const success = await saveData();

    if (!success) {
      data = oldData;
      throw new Error("Unable to save restored data.");
    }

    try {
      const restoreKey = (key, value) => {
        if (value === null) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, value);
        }
      };

      restoreKey("marvea_bouquet_v2", imported.bouquet);
      restoreKey("marvea_bouquet_archive_v1", imported.archive);
      restoreKey("marvea_bouquet_colors_v1", imported.colors);

    } catch (error) {
      data = oldData;
      await saveData();

      const restoreOld = (key, value) => {
        if (value === null) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, value);
        }
      };

      restoreOld("marvea_bouquet_v2", oldBouquet);
      restoreOld("marvea_bouquet_archive_v1", oldArchive);
      restoreOld("marvea_bouquet_colors_v1", oldColors);

      throw error;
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
   MARVÉA — RESET APP DATA
================================= */

function resetApp() {
  document.getElementById("resetOverlay").classList.add("open");
}

function closeResetModal() {
  document.getElementById("resetOverlay").classList.remove("open");
}




async function confirmReset() {
  const resetButton = document.querySelector(".reset-confirm");
  resetButton.disabled = true;

  const oldData = data;

  try {
    data = emptyData();

    const success = await saveData();

    if (!success) {
      data = oldData;
      return;
    }

    localStorage.removeItem("marvea_bouquet_v2");
    localStorage.removeItem("marvea_bouquet_archive_v1");
    localStorage.removeItem("marvea_bouquet_colors_v1");

    closeResetModal();

    try {
      renderAll();
    } catch (error) {
      console.error("Refresh error:", error);
    }

    toast("MARVÉA has been reset.");

  } catch (error) {
    data = oldData;
    console.error("Reset error:", error);
    toast("Reset failed. Check console.");

  } finally {
    resetButton.disabled = false;
  }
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



/* =================================
   MARVÉA — MONTHLY GROWING BOUQUET
================================= */

const BOUQUET_STORAGE_KEY = "marvea_bouquet_v2";

function getMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function getDaysInMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

function getTodayKey() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");
}

function getBouquetData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(BOUQUET_STORAGE_KEY)
    );

    if (saved && saved.month !== getMonthKey()) {
      if (
        Array.isArray(saved.claimedDays) &&
        saved.claimedDays.length > 0
      ) {
        let archive = JSON.parse(
          localStorage.getItem(BOUQUET_ARCHIVE_KEY) || "[]"
        );

        if (!Array.isArray(archive)) archive = [];

        const alreadySaved = archive.some(
          item => item.month === saved.month
        );

        if (!alreadySaved) {
          archive.push({
            month: saved.month,
            claimedDays: saved.claimedDays
          });

          archive.sort((a, b) =>
            b.month.localeCompare(a.month)
          );

          localStorage.setItem(
            BOUQUET_ARCHIVE_KEY,
            JSON.stringify(archive)
          );
        }
      }
    }

    if (
      saved &&
      saved.month === getMonthKey() &&
      Array.isArray(saved.claimedDays) &&
      saved.claimedDays.every(
        day => Number.isInteger(day) &&
        day >= 1 && day <= getDaysInMonth()
      )
    ) {
      return saved;
    }

  } catch (error) {
    console.error("Bouquet loading failed:", error);
  }

  return {
    month: getMonthKey(),
    claimedDays: [],
    lastClaimDate: ""
  };
}



/* =================================
   BOUQUET ILLUSTRATION — RANDOM PASTELS
================================= */

function createBouquetIllustration(claimedDays) {
  const positions = [];

  for (let i = 0; i < 31; i++) {
    const angle = (i / 31) * Math.PI * 2;
    const radius = 48 + (i % 4) * 12;

    positions.push({
      x: 150 + Math.cos(angle) * radius,
      y: 135 + Math.sin(angle) * radius * 0.65
    });
  }

  const colors = [
    "#EAB7C2",
    "#F4D9A6",
    "#F5EEE3",
    "#C9B8DC",
    "#EBC2AD",
    "#B9CEDB",
    "#D8A7B1",
    "#D9C6A5",
    "#C5D4B8",
    "#E6C4D8",
    "#F1D5C8",
    "#AFC5B5",
    "#D7C9E8",
    "#F3E0A8",
    "#D9B5A0"
  ];

  const colorStorageKey = "marvea_bouquet_colors_v1";

  let savedColors = {};

  try {
    savedColors = JSON.parse(
      localStorage.getItem(colorStorageKey) || "{}"
    );
  } catch (error) {
    savedColors = {};
  }

  let flowers = "";

  claimedDays.forEach(day => {
    const pos = positions[day - 1];
    if (!pos) return;

    if (!savedColors[day]) {
      savedColors[day] =
        colors[Math.floor(Math.random() * colors.length)];

      localStorage.setItem(
        colorStorageKey,
        JSON.stringify(savedColors)
      );
    }

    const color = savedColors[day];

    const controlX = 150 + (pos.x - 150) * 0.45;
    const controlY = 205;

    function stemPoint(t) {
      const x =
        (1 - t) * (1 - t) * 150 +
        2 * (1 - t) * t * controlX +
        t * t * pos.x;

      const y =
        (1 - t) * (1 - t) * 255 +
        2 * (1 - t) * t * controlY +
        t * t * (pos.y + 8);

      return { x, y };
    }

    const leaf = stemPoint(0.55);

    flowers += `
      <g>
        <!-- Stem -->
        <path
          d="M150 255 Q${controlX} ${controlY} ${pos.x} ${pos.y + 8}"
          fill="none"
          stroke="#829B79"
          stroke-width="2"
          stroke-linecap="round"
        />

        <!-- Left leaf -->
        <path
          d="
            M${leaf.x} ${leaf.y}
            Q${leaf.x - 8} ${leaf.y - 7}
             ${leaf.x - 21} ${leaf.y - 3}
            Q${leaf.x - 14} ${leaf.y}
             ${leaf.x} ${leaf.y}
          "
          fill="#9DB58D"
          stroke="#829B79"
          stroke-width=".8"
        />

        <!-- Right leaf -->
        <path
          d="
            M${leaf.x} ${leaf.y}
            Q${leaf.x + 9} ${leaf.y - 27}
             ${leaf.x + 22} ${leaf.y - 25}
            Q${leaf.x + 16} ${leaf.y - 14}
             ${leaf.x} ${leaf.y}
          "
          fill="#829B79"
          stroke="#6F8B69"
          stroke-width=".8"
        />

        <!-- Flower -->
        <g transform="translate(${pos.x}, ${pos.y})">
          ${[0, 72, 144, 216, 288].map(a => `
            <ellipse
              cx="0"
              cy="-10"
              rx="7"
              ry="12"
              fill="${color}"
              transform="rotate(${a})"
            />
          `).join("")}

          <circle cx="0" cy="0" r="4" fill="#D5A85F"/>
        </g>
      </g>
    `;
  });

  return `
    <svg viewBox="0 0 300 340"
         xmlns="http://www.w3.org/2000/svg">

      ${flowers}

      <!-- Vase -->
      <path
        d="M105 250 L195 250 L183 320
           Q150 335 117 320 Z"
        fill="#C9A96E"
        opacity="0.9"
      />

      <path
        d="M105 250 Q150 260 195 250"
        fill="none"
        stroke="#F7E8C8"
        stroke-width="3"
      />

      <path
        d="M120 270 Q150 280 180 270"
        fill="none"
        stroke="#F7E8C8"
        stroke-width="1.5"
        opacity="0.6"
      />
    </svg>
  `;
}



/* =================================
   RENDER BOUQUET
================================= */

function renderBouquet() {
  const bouquet = getBouquetData();
  const count = bouquet.claimedDays.length;
  const total = getDaysInMonth();

  const preview = document.getElementById("bouquetPreview");
  const progress = document.getElementById("bouquetProgress");
  const button = document.getElementById("claimFlowerBtn");

  if (!preview || !progress || !button) return;

  preview.innerHTML = createBouquetIllustration(
    bouquet.claimedDays
  );

  progress.textContent = count === total
    ? "Your bouquet is complete."
    : `${count} of ${total} flowers collected`;

  const claimedToday =
    bouquet.claimedDays.includes(new Date().getDate());

  if (count === total) {
    button.textContent = "BOUQUET COMPLETE";
    button.disabled = true;
  } else if (claimedToday) {
    button.textContent = "COME BACK TOMORROW";
    button.disabled = true;
  } else {
    button.textContent = "CLAIM TODAY'S FLOWER";
    button.disabled = false;
  }
}


/* =================================
   MARVÉA — MY BOUQUETS SHELF
================================= */

function renderBouquetArchive() {
  const container = document.getElementById("bouquetArchive");
  if (!container) return;

  let archive = [];

  try {
    archive = JSON.parse(
      localStorage.getItem(BOUQUET_ARCHIVE_KEY) || "[]"
    );

    if (!Array.isArray(archive)) archive = [];
  } catch (error) {
    console.error("Archive loading failed:", error);
  }

  if (archive.length === 0) {
    container.innerHTML = `
      <div class="empty-shelf">
        <div class="shelf-empty-message">
          <span>✿</span>
          <p>Your shelf is waiting for blooms.</p>
        </div>
        <div class="shelf-board"></div>
        <div class="shelf-shadow"></div>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="bouquet-shelf">
      ${archive.map(item => {
        const [year, month] = item.month.split("-");

        const monthName = new Date(
          Number(year),
          Number(month) - 1
        ).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric"
        });

        return `
          <div class="shelf-bouquet">
            <div class="shelf-bouquet-art">
              ${createBouquetIllustration(item.claimedDays)}
            </div>
            <p class="shelf-month">${monthName}</p>
            <p class="shelf-count">
              ${item.claimedDays.length} blooms
            </p>
          </div>
        `;
      }).join("")}
      <div class="shelf-board"></div>
      <div class="shelf-shadow"></div>
    </div>
  `;
}




/* =================================
   CLAIM DAILY FLOWER
================================= */

function claimDailyFlower() {
  const bouquet = getBouquetData();
  const today = new Date();
  const todayKey = getTodayKey();
  const dayOfMonth = today.getDate();

  if (bouquet.claimedDays.includes(dayOfMonth)) {
    toast("You already claimed today's flower.");
    return;
  }

  bouquet.claimedDays.push(dayOfMonth);
  bouquet.claimedDays.sort((a, b) => a - b);
  bouquet.lastClaimDate = todayKey;

  try {
    localStorage.setItem(
      BOUQUET_STORAGE_KEY,
      JSON.stringify(bouquet)
    );

    renderBouquet();
    showPetalAnimation();

    toast(
      bouquet.claimedDays.length === getDaysInMonth()
        ? "Your monthly bouquet is complete!"
        : "A new flower has joined your bouquet."
    );

  } catch (error) {
    console.error("Bouquet save failed:", error);
    toast("Unable to save your flower.");
  }
}


/* =================================
   FALLING PETALS ANIMATION
================================= */

function showPetalAnimation() {
  const container = document.createElement("div");
  container.className = "petal-animation";

  const colors = [
    "#e8b8c5",
    "#f3d5d9",
    "#d9c4a5",
    "#fff0e8",
    "#c9a96e"
  ];

  for (let i = 0; i < 22; i++) {
    const petal = document.createElement("span");

    petal.className = "falling-petal";
    petal.style.left = Math.random() * 100 + "%";
    petal.style.background =
      colors[Math.floor(Math.random() * colors.length)];
    petal.style.animationDelay = Math.random() * 1.5 + "s";
    petal.style.animationDuration = 2.5 + Math.random() * 1.5 + "s";

    container.appendChild(petal);
  }

  document.body.appendChild(container);

  setTimeout(() => {
    container.remove();
  }, 5000);
}
