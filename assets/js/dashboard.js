
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    collection,
    doc,
    addDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    onSnapshot,
    serverTimestamp,
    getDoc,
    getDocs,
    deleteField,
    orderBy,
    limit,
    documentId
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// =====================================
// DOM
// =====================================

const $ = id => document.getElementById(id);

const notesGrid = $("notesGrid");
const noteModal = $("noteModal");
const noteForm = $("noteForm");
const noteTitle = $("noteTitle");
const noteContent = $("noteContent");
const noteError = $("noteError");
const modalTitle = $("modalTitle");
const saveNoteBtn = $("saveNoteBtn");
const searchInput = $("searchInput");

const shareModal = $("shareModal");
const shareForm = $("shareForm");
const shareUsername = $("shareUsername");
const sharePermission = $("sharePermission");
const shareError = $("shareError");
const shareNoteName = $("shareNoteName");
const sharedUsersList = $("sharedUsersList");

const sectionTitle = $("sectionTitle");
const sectionSubtitle = $("sectionSubtitle");
const notesCount = $("notesCount");
const allCount = $("allCount");
const notesStatus = $("notesStatus");
const sidebar = $("sidebar");

let currentUser = null;
let notes = [];
let sharedNotes = [];

let activeFilter = "all";
let editingNoteId = null;
let selectedColor = "yellow";
let draggedNoteId = null;

let unsubscribeNotes = null;
let unsubscribeSharedNotes = null;

let sharingNoteId = null;
let viewingSharedNote = false;

let selectedRecipient = null;
let usernameSearchTimer = null;
let usernameSearchRequest = 0;

// =====================================
// NOTIFICATIONS
// =====================================

function injectNotificationStyles() {
    if ($("palagaiNotificationStyles")) return;

    const style = document.createElement("style");
    style.id = "palagaiNotificationStyles";

    style.textContent = `
    #palagaiToastContainer {
      position: fixed;
      top: 22px;
      right: 22px;
      z-index: 99999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: min(360px, calc(100vw - 32px));
      pointer-events: none;
    }

    .palagai-toast {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 15px 16px;
      border: 1px solid #eaeaea;
      border-radius: 13px;
      background: #fff;
      box-shadow: 0 12px 38px rgba(0,0,0,.10);
      color: #262626;
      font-family: 'Outfit', sans-serif;
      animation: palagaiToastIn .25s ease both;
      pointer-events: auto;
    }

    .palagai-toast.removing {
      animation: palagaiToastOut .2s ease both;
    }

    .palagai-toast-icon {
      width: 32px;
      height: 32px;
      flex-shrink: 0;
      display: grid;
      place-items: center;
      border-radius: 10px;
      background: #f3f3f3;
      color: #555;
      font-size: 17px;
    }

    .palagai-toast.success .palagai-toast-icon {
      background: #eaf8ef;
      color: #219653;
    }

    .palagai-toast.error .palagai-toast-icon {
      background: #fff0ef;
      color: #dc5148;
    }

    .palagai-toast.warning .palagai-toast-icon {
      background: #fff7e8;
      color: #bd801c;
    }

    .palagai-toast-copy {
      flex: 1;
      min-width: 0;
      padding-top: 1px;
    }

    .palagai-toast-copy strong {
      display: block;
      margin-bottom: 3px;
      font-size: 12px;
      font-weight: 600;
    }

    .palagai-toast-copy p {
      margin: 0;
      color: #858585;
      font-size: 11px;
      line-height: 1.5;
    }

    .palagai-toast-close {
      border: 0;
      background: transparent;
      color: #aaa;
      cursor: pointer;
      font-size: 17px;
      padding: 0;
    }

    @keyframes palagaiToastIn {
      from { opacity: 0; transform: translateY(-8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @keyframes palagaiToastOut {
      to { opacity: 0; transform: translateX(12px); }
    }

    #palagaiConfirmOverlay {
      position: fixed;
      inset: 0;
      z-index: 99998;
      display: grid;
      place-items: center;
      padding: 20px;
      background: rgba(20,20,20,.35);
      backdrop-filter: blur(5px);
    }

    .palagai-confirm-box {
      width: min(390px, 100%);
      padding: 25px;
      border: 1px solid #ededed;
      border-radius: 17px;
      background: white;
      box-shadow: 0 25px 80px rgba(0,0,0,.18);
      font-family: 'Outfit', sans-serif;
      animation: palagaiToastIn .2s ease both;
    }

    .palagai-confirm-icon {
      width: 42px;
      height: 42px;
      display: grid;
      place-items: center;
      margin-bottom: 16px;
      border-radius: 12px;
      background: #fff0ef;
      color: #dc5148;
      font-size: 21px;
    }

    .palagai-confirm-box h3 {
      margin: 0 0 7px;
      color: #222;
      font-size: 17px;
      font-weight: 600;
    }

    .palagai-confirm-box p {
      margin: 0;
      color: #888;
      font-size: 12px;
      line-height: 1.6;
    }

    .palagai-confirm-actions {
      display: flex;
      justify-content: flex-end;
      gap: 9px;
      margin-top: 23px;
    }

    .palagai-confirm-actions button {
      min-height: 38px;
      padding: 0 15px;
      border: 1px solid #e8e8e8;
      border-radius: 8px;
      background: white;
      color: #555;
      font-family: inherit;
      font-size: 12px;
      cursor: pointer;
    }

    .palagai-confirm-actions .danger {
      border-color: #dc5148;
      background: #dc5148;
      color: white;
    }

    .username-input-wrapper {
      position: relative;
      width: 100%;
    }

    #shareUsername {
      width: 100%;
      height: 45px;
      padding: 0 14px;
      border: 1px solid #e5e5e5;
      border-radius: 9px;
      background: #fafafa;
      color: #222;
      font-family: 'Outfit', sans-serif;
      font-size: 13px;
      outline: none;
      transition: .2s ease;
    }

    #shareUsername:focus {
      border-color: #a78bfa;
      background: white;
      box-shadow: 0 0 0 3px rgba(167,139,250,.12);
    }

    .username-dropdown {
      position: absolute;
      top: calc(100% + 7px);
      left: 0;
      right: 0;
      max-height: 240px;
      overflow-y: auto;
      padding: 5px;
      border: 1px solid #ededed;
      border-radius: 11px;
      background: white;
      box-shadow: 0 12px 35px rgba(0,0,0,.11);
      z-index: 300;
    }

    .username-dropdown[hidden] {
      display: none;
    }

    .username-option {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 10px;
      border: 0;
      border-radius: 8px;
      background: white;
      text-align: left;
      cursor: pointer;
    }

    .username-option:hover {
      background: #f7f7f7;
    }

    .username-avatar {
      width: 34px;
      height: 34px;
      flex-shrink: 0;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: #eeeaff;
      color: #7659ca;
      font-size: 13px;
      font-weight: 600;
    }

    .username-option-details {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .username-option-details strong {
      color: #262626;
      font-size: 12px;
      font-weight: 600;
    }

    .username-option-details small {
      color: #999;
      font-size: 11px;
    }

    .username-empty {
      padding: 17px 10px;
      color: #999;
      text-align: center;
      font-size: 12px;
    }
  `;

    document.head.appendChild(style);
}

function showToast(message, type = "success", title = "") {
    let container = $("palagaiToastContainer");

    if (!container) {
        container = document.createElement("div");
        container.id = "palagaiToastContainer";
        document.body.appendChild(container);
    }

    const titles = {
        success: "All done",
        error: "Something went wrong",
        warning: "Please check",
        info: "Palagai"
    };

    const icons = {
        success: "solar:check-circle-linear",
        error: "solar:danger-circle-linear",
        warning: "solar:info-circle-linear",
        info: "solar:bell-linear"
    };

    const toast = document.createElement("div");
    toast.className = `palagai-toast ${type}`;

    toast.innerHTML = `
    <div class="palagai-toast-icon">
      <iconify-icon icon="${icons[type] || icons.info}"></iconify-icon>
    </div>

    <div class="palagai-toast-copy">
      <strong>${escapeHTML(title || titles[type] || "Palagai")}</strong>
      <p>${escapeHTML(message)}</p>
    </div>

    <button class="palagai-toast-close" type="button" aria-label="Close">
      ×
    </button>
  `;

    container.appendChild(toast);

    const removeToast = () => {
        if (!toast.isConnected) return;
        toast.classList.add("removing");
        setTimeout(() => toast.remove(), 200);
    };

    toast.querySelector(".palagai-toast-close")
        .addEventListener("click", removeToast);

    setTimeout(removeToast, 3500);
}

function showConfirm({
    title = "Are you sure?",
    message = "This action cannot be undone.",
    confirmText = "Continue",
    cancelText = "Cancel"
} = {}) {
    return new Promise(resolve => {
        const overlay = document.createElement("div");
        overlay.id = "palagaiConfirmOverlay";

        overlay.innerHTML = `
      <div class="palagai-confirm-box" role="dialog" aria-modal="true">
        <div class="palagai-confirm-icon">
          <iconify-icon icon="solar:trash-bin-trash-linear"></iconify-icon>
        </div>

        <h3>${escapeHTML(title)}</h3>
        <p>${escapeHTML(message)}</p>

        <div class="palagai-confirm-actions">
          <button type="button" data-choice="cancel">
            ${escapeHTML(cancelText)}
          </button>

          <button type="button" class="danger" data-choice="confirm">
            ${escapeHTML(confirmText)}
          </button>
        </div>
      </div>
    `;

        document.body.appendChild(overlay);

        const finish = result => {
            overlay.remove();
            resolve(result);
        };

        overlay.querySelector('[data-choice="cancel"]')
            .addEventListener("click", () => finish(false));

        overlay.querySelector('[data-choice="confirm"]')
            .addEventListener("click", () => finish(true));

        overlay.addEventListener("click", event => {
            if (event.target === overlay) finish(false);
        });

        const escapeHandler = event => {
            if (event.key === "Escape" && overlay.isConnected) {
                document.removeEventListener("keydown", escapeHandler);
                finish(false);
            }
        };

        document.addEventListener("keydown", escapeHandler);
    });
}

// =====================================
// HELPERS
// =====================================

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getTimestampValue(timestamp) {
    if (!timestamp) return 0;

    if (typeof timestamp.toMillis === "function") {
        return timestamp.toMillis();
    }

    if (typeof timestamp.toDate === "function") {
        return timestamp.toDate().getTime();
    }

    const date = new Date(timestamp);

    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function formatDate(timestamp) {
    const value = getTimestampValue(timestamp);

    if (!value) return "Just now";

    return new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getNoteById(id) {
    return notes.find(note => note.id === id)
        || sharedNotes.find(note => note.id === id);
}

function isNoteOwner(note) {
    return note.ownerId === currentUser?.uid;
}

function getSharedRole(note) {
    return note.sharedWith?.[currentUser?.uid]?.role || "viewer";
}

function canEditNote(note) {
    return isNoteOwner(note) || getSharedRole(note) === "editor";
}

// =====================================
// AUTHENTICATION
// =====================================

onAuthStateChanged(auth, async user => {
    if (!user) {
        window.location.replace("./login.html");
        return;
    }

    currentUser = user;

    const fallbackName = user.displayName || "Palagai User";

    updateProfileUI(fallbackName, user.email || "");

    try {
        const userSnapshot = await getDoc(doc(db, "users", user.uid));

        if (userSnapshot.exists()) {
            const profile = userSnapshot.data();

            updateProfileUI(
                profile.name || fallbackName,
                profile.email || user.email || ""
            );
        }
    } catch (error) {
        console.error("Profile loading error:", error);
    }

    startNotesListener();
    startSharedNotesListener();
});

function updateProfileUI(name, email) {
    const firstLetter = name.trim().charAt(0).toUpperCase() || "P";

    $("sidebarName").textContent = name;
    $("sidebarEmail").textContent = email;
    $("sidebarAvatar").textContent = firstLetter;
}

// =====================================
// OWN NOTES LISTENER
// =====================================

function startNotesListener() {
    if (!currentUser) return;

    unsubscribeNotes?.();

    const notesQuery = query(
        collection(db, "notes"),
        where("ownerId", "==", currentUser.uid)
    );

    notesStatus.textContent = "Connecting to Firebase...";

    unsubscribeNotes = onSnapshot(
        notesQuery,
        snapshot => {
            notes = snapshot.docs.map(item => ({
                id: item.id,
                ...item.data()
            }));

            sortNotes();
            notesStatus.textContent = "Synced with Firebase";

            renderNotes();

            if (sharingNoteId) renderSharedUsers();
        },
        error => {
            console.error("Notes listener error:", error);
            notesStatus.textContent = "Sync error";

            notesGrid.innerHTML = `
        <div class="empty-state">
          <h3>Unable to load notes</h3>
          <p>Check your Firestore rules and internet connection.</p>
        </div>
      `;
        }
    );
}

// =====================================
// SHARED NOTES LISTENER
// =====================================

function startSharedNotesListener() {
    if (!currentUser) return;

    unsubscribeSharedNotes?.();

    const sharedField = `sharedWith.${currentUser.uid}`;

    const sharedQuery = query(
        collection(db, "notes"),
        where(`${sharedField}.role`, "in", ["viewer", "editor"])
    );

    unsubscribeSharedNotes = onSnapshot(
        sharedQuery,
        snapshot => {
            sharedNotes = snapshot.docs
                .map(item => ({
                    id: item.id,
                    ...item.data()
                }))
                .filter(note => !isNoteOwner(note));

            sortSharedNotes();

            if (activeFilter === "shared") renderNotes();
        },
        error => {
            console.error("Shared notes listener error:", error);
            sharedNotes = [];

            if (activeFilter === "shared") renderNotes();
        }
    );
}

function sortNotes() {
    notes.sort((a, b) =>
        (Number(b.sortOrder) || 0) - (Number(a.sortOrder) || 0)
    );
}

function sortSharedNotes() {
    sharedNotes.sort((a, b) =>
        getTimestampValue(b.updatedAt) - getTimestampValue(a.updatedAt)
    );
}

// =====================================
// FILTERS
// =====================================

function getFilteredNotes() {
    let filtered = activeFilter === "shared"
        ? [...sharedNotes]
        : [...notes];

    if (activeFilter === "favorites") {
        filtered = filtered.filter(note => note.isFavorite === true);
    }

    if (activeFilter === "recent") {
        const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

        filtered = filtered.filter(
            note => getTimestampValue(note.updatedAt) >= sevenDaysAgo
        );
    }

    const searchTerm = searchInput.value.trim().toLowerCase();

    if (searchTerm) {
        filtered = filtered.filter(note => {
            const title = (note.title || "").toLowerCase();
            const content = (note.content || "").toLowerCase();

            return title.includes(searchTerm) || content.includes(searchTerm);
        });
    }

    return filtered;
}

// =====================================
// RENDER NOTES
// =====================================

function renderNotes() {
    const filteredNotes = getFilteredNotes();

    allCount.textContent = notes.length;

    notesCount.textContent =
        `${filteredNotes.length} ${filteredNotes.length === 1 ? "note" : "notes"}`;

    if (!filteredNotes.length) {
        const hasSearch = searchInput.value.trim().length > 0;

        const emptyTitle = hasSearch
            ? "No matching notes"
            : activeFilter === "favorites"
                ? "No favorite notes yet"
                : activeFilter === "recent"
                    ? "Nothing recent"
                    : activeFilter === "shared"
                        ? "No shared notes yet"
                        : "Your space is ready";

        const emptyDescription = hasSearch
            ? "Try another search keyword."
            : activeFilter === "shared"
                ? "Notes shared with you will appear here."
                : "Create a note and let your ideas flow.";

        notesGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <iconify-icon icon="${activeFilter === "shared"
                ? "solar:users-group-rounded-linear"
                : "solar:documents-minimalistic-linear"
            }"></iconify-icon>
        </div>

        <h3>${emptyTitle}</h3>
        <p>${emptyDescription}</p>

        ${!hasSearch && activeFilter === "all" ? `
          <button id="emptyCreateBtn" class="empty-create-button" type="button">
            Create your first note
          </button>
        ` : ""}
      </div>
    `;

        $("emptyCreateBtn")?.addEventListener("click", openCreateModal);
        return;
    }

    notesGrid.innerHTML = filteredNotes.map((note, index) => {
        const owner = isNoteOwner(note);
        const role = owner ? "Owner" : getSharedRole(note);

        return `
      <article
        class="sticky-note ${escapeHTML(note.color || "yellow")}"
        draggable="${owner && activeFilter !== "shared"}"
        data-note-id="${escapeHTML(note.id)}"
        style="animation-delay:${(index % 5) * 0.05}s">

        <div class="note-header">
          <span class="note-date">
            ${escapeHTML(formatDate(note.updatedAt))}
          </span>

          <div class="note-actions">
            ${owner ? `
              <button class="note-action"
                data-action="share"
                data-id="${escapeHTML(note.id)}"
                type="button"
                title="Share note"
                aria-label="Share note">
                <iconify-icon icon="solar:share-linear"></iconify-icon>
              </button>

              <button class="note-action ${note.isFavorite ? "favorite-active" : ""}"
                data-action="favorite"
                data-id="${escapeHTML(note.id)}"
                type="button"
                title="${note.isFavorite ? "Remove favorite" : "Add favorite"}"
                aria-label="${note.isFavorite ? "Remove favorite" : "Add favorite"}">
                <iconify-icon icon="${note.isFavorite ? "solar:heart-bold" : "solar:heart-linear"
                }"></iconify-icon>
              </button>

              <button class="note-action"
                data-action="delete"
                data-id="${escapeHTML(note.id)}"
                type="button"
                title="Delete note"
                aria-label="Delete note">
                <iconify-icon icon="solar:trash-bin-trash-linear"></iconify-icon>
              </button>
            ` : `
              <span class="shared-role-label">${escapeHTML(role)}</span>
            `}
          </div>
        </div>

        <div class="note-text-wrapper">
          <h3 class="note-title">
            ${escapeHTML(note.title || "Untitled note")}
          </h3>

          <p class="note-content">${escapeHTML(note.content || "")}</p>
        </div>

        <div class="note-footer">
          <span>${owner
                ? note.isFavorite ? "Favorite" : "Personal note"
                : `Shared · ${escapeHTML(role)}`
            }</span>

          <span>${owner && activeFilter !== "shared" ? "Drag to move" : "Open note"
            }</span>
        </div>
      </article>
    `;
    }).join("");

    attachNoteEvents();
}

// =====================================
// NOTE CARD EVENTS
// =====================================

function attachNoteEvents() {
    document.querySelectorAll(".sticky-note").forEach(card => {
        const note = getNoteById(card.dataset.noteId);
        if (!note) return;

        card.addEventListener("click", event => {
            if (event.target.closest(".note-action")) return;

            if (isNoteOwner(note)) {
                openEditModal(note.id);
            } else {
                openSharedNote(note.id);
            }
        });

        if (isNoteOwner(note) && activeFilter !== "shared") {
            card.addEventListener("dragstart", () => {
                draggedNoteId = card.dataset.noteId;
                card.classList.add("dragging");
            });

            card.addEventListener("dragend", () => {
                card.classList.remove("dragging");

                document.querySelectorAll(".sticky-note").forEach(item => {
                    item.classList.remove("drag-over");
                });

                draggedNoteId = null;
            });

            card.addEventListener("dragover", event => {
                event.preventDefault();

                if (card.dataset.noteId !== draggedNoteId) {
                    card.classList.add("drag-over");
                }
            });

            card.addEventListener("dragleave", () => {
                card.classList.remove("drag-over");
            });

            card.addEventListener("drop", async event => {
                event.preventDefault();
                card.classList.remove("drag-over");

                const targetId = card.dataset.noteId;
                const sourceId = draggedNoteId;

                if (!sourceId || sourceId === targetId) return;

                await moveNote(sourceId, targetId);
            });
        }
    });

    document.querySelectorAll(".note-action").forEach(button => {
        button.addEventListener("click", event => {
            event.stopPropagation();

            const id = button.dataset.id;
            const action = button.dataset.action;

            if (action === "favorite") toggleFavorite(id);
            if (action === "delete") deleteNote(id);
            if (action === "share") openShareModal(id);
        });
    });
}

// =====================================
// DRAG AND DROP
// =====================================

async function moveNote(sourceId, targetId) {
    const visibleNotes = getFilteredNotes();

    const sourceIndex = visibleNotes.findIndex(note => note.id === sourceId);
    const targetIndex = visibleNotes.findIndex(note => note.id === targetId);

    if (sourceIndex < 0 || targetIndex < 0) return;

    const reorderedVisible = [...visibleNotes];
    const [movedNote] = reorderedVisible.splice(sourceIndex, 1);

    reorderedVisible.splice(targetIndex, 0, movedNote);

    const orderedIds = reorderedVisible.map(note => note.id);

    const reorderedAll = [...notes].sort((a, b) => {
        const aPosition = orderedIds.indexOf(a.id);
        const bPosition = orderedIds.indexOf(b.id);

        if (aPosition === -1 && bPosition === -1) {
            return (Number(b.sortOrder) || 0) - (Number(a.sortOrder) || 0);
        }

        if (aPosition === -1) return 1;
        if (bPosition === -1) return -1;

        return aPosition - bPosition;
    });

    try {
        await Promise.all(
            reorderedAll.map((note, index) =>
                updateDoc(doc(db, "notes", note.id), {
                    sortOrder: reorderedAll.length - index
                })
            )
        );

        showToast("Your note position has been updated.", "success", "Note moved");
    } catch (error) {
        console.error("Note reorder error:", error);
        showToast("Unable to move this note. Please try again.", "error");
    }
}

// =====================================
// NOTE MODAL
// =====================================

function openCreateModal() {
    viewingSharedNote = false;
    editingNoteId = null;

    noteForm.reset();

    modalTitle.textContent = "Create a note";
    saveNoteBtn.textContent = "Save Note";
    saveNoteBtn.hidden = false;

    noteTitle.readOnly = false;
    noteContent.readOnly = false;

    noteError.textContent = "";

    setSelectedColor("yellow");

    noteModal.classList.add("open");
    noteTitle.focus();
}

function openEditModal(id) {
    const note = notes.find(item => item.id === id);
    if (!note) return;

    viewingSharedNote = false;
    editingNoteId = id;

    modalTitle.textContent = "Edit your note";
    saveNoteBtn.textContent = "Update Note";
    saveNoteBtn.hidden = false;

    noteTitle.readOnly = false;
    noteContent.readOnly = false;

    noteTitle.value = note.title || "";
    noteContent.value = note.content || "";

    noteError.textContent = "";
    setSelectedColor(note.color || "yellow");

    noteModal.classList.add("open");
    noteTitle.focus();
}

function openSharedNote(id) {
    const note = sharedNotes.find(item => item.id === id);
    if (!note) return;

    viewingSharedNote = true;
    editingNoteId = id;

    const canEdit = canEditNote(note);

    modalTitle.textContent = canEdit ? "Edit shared note" : "Shared note";
    saveNoteBtn.textContent = "Update Note";
    saveNoteBtn.hidden = !canEdit;

    noteTitle.readOnly = !canEdit;
    noteContent.readOnly = !canEdit;

    noteTitle.value = note.title || "";
    noteContent.value = note.content || "";

    noteError.textContent = canEdit
        ? ""
        : "You have read-only access to this note.";

    setSelectedColor(note.color || "yellow");

    noteModal.classList.add("open");
    noteTitle.focus();
}

function closeModal() {
    noteModal.classList.remove("open");

    editingNoteId = null;
    viewingSharedNote = false;

    noteForm.reset();
    noteError.textContent = "";

    noteTitle.readOnly = false;
    noteContent.readOnly = false;

    saveNoteBtn.hidden = false;
    saveNoteBtn.disabled = false;
    saveNoteBtn.textContent = "Save Note";
}

function setSelectedColor(color) {
    const validColors = ["yellow", "red", "green", "blue", "black"];

    selectedColor = validColors.includes(color) ? color : "yellow";

    document.querySelectorAll(".color-choice").forEach(button => {
        button.classList.toggle("active", button.dataset.color === selectedColor);

        const note = getNoteById(editingNoteId);
        button.disabled = viewingSharedNote && (!note || !canEditNote(note));
    });
}

// =====================================
// SAVE / UPDATE NOTE
// =====================================

noteForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = noteTitle.value.trim();
    const content = noteContent.value.trim();

    if (!title) {
        noteError.textContent = "Please enter a note title.";
        noteTitle.focus();
        return;
    }

    if (!content) {
        noteError.textContent = "Please write something in your note.";
        noteContent.focus();
        return;
    }

    if (!currentUser) {
        noteError.textContent = "Please sign in again.";
        return;
    }

    const isEditing = Boolean(editingNoteId);
    const noteId = editingNoteId;

    saveNoteBtn.disabled = true;
    saveNoteBtn.textContent = "Saving...";

    const noteData = {
        title,
        content,
        color: selectedColor,
        updatedAt: serverTimestamp()
    };

    try {
        if (isEditing) {
            const note = getNoteById(noteId);

            if (!note || !canEditNote(note)) {
                throw new Error("You do not have permission to edit this note.");
            }

            await updateDoc(doc(db, "notes", noteId), noteData);
        } else {
            await addDoc(collection(db, "notes"), {
                ...noteData,
                ownerId: currentUser.uid,
                isFavorite: false,
                sortOrder: Date.now(),
                createdAt: serverTimestamp()
            });
        }

        closeModal();
        showToast(isEditing ? "Your changes have been saved." : "Your new note is ready.", "success",
            isEditing ? "Note updated" : "Note created");

    } catch (error) {
        console.error("Save note error:", error);

        noteError.textContent = error.message.includes("permission")
            ? error.message
            : "Unable to save note. Check your connection and try again.";

    } finally {
        saveNoteBtn.disabled = false;

        if (noteModal.classList.contains("open") && !saveNoteBtn.hidden) {
            saveNoteBtn.textContent = isEditing ? "Update Note" : "Save Note";
        }
    }
});

// =====================================
// FAVORITES
// =====================================

async function toggleFavorite(id) {
    const note = notes.find(item => item.id === id);
    if (!note) return;

    try {
        await updateDoc(doc(db, "notes", id), {
            isFavorite: !note.isFavorite,
            updatedAt: serverTimestamp()
        });

        showToast(
            note.isFavorite ? "Removed from your favorites." : "Added to your favorites.",
            "success",
            note.isFavorite ? "Favorite removed" : "Added to favorites"
        );
    } catch (error) {
        console.error("Favorite error:", error);
        showToast("Unable to update favorite. Please try again.", "error");
    }
}

// =====================================
// DELETE NOTE
// =====================================

async function deleteNote(id) {
    const confirmed = await showConfirm({
        title: "Delete this note?",
        message: "This note will be permanently deleted. You cannot undo this action.",
        confirmText: "Delete note"
    });

    if (!confirmed) return;

    try {
        await deleteDoc(doc(db, "notes", id));
        showToast("The note has been deleted.", "success", "Note deleted");
    } catch (error) {
        console.error("Delete note error:", error);
        showToast("Unable to delete this note. Please try again.", "error");
    }
}

// =====================================
// SHARE MODAL SETUP
// =====================================

let usernameDropdown = null;

function setupUsernameDropdown() {
    if (!shareUsername || usernameDropdown) return;

    const wrapper = document.createElement("div");
    wrapper.className = "username-input-wrapper";

    shareUsername.parentNode.insertBefore(wrapper, shareUsername);
    wrapper.appendChild(shareUsername);

    usernameDropdown = document.createElement("div");
    usernameDropdown.className = "username-dropdown";
    usernameDropdown.id = "usernameDropdown";
    usernameDropdown.hidden = true;

    wrapper.appendChild(usernameDropdown);
}

function openShareModal(id) {
    const note = notes.find(item => item.id === id);
    if (!note) return;

    sharingNoteId = id;
    selectedRecipient = null;

    shareForm.reset();
    shareError.textContent = "";

    hideUsernameDropdown();

    shareNoteName.textContent = `Sharing: ${note.title || "Untitled note"}`;

    renderSharedUsers();

    shareModal.classList.add("open");
    shareUsername.focus();
}

function closeShareModal() {
    shareModal.classList.remove("open");

    sharingNoteId = null;
    selectedRecipient = null;

    clearTimeout(usernameSearchTimer);
    usernameSearchRequest++;

    hideUsernameDropdown();

    shareForm.reset();
    shareError.textContent = "";
}

function hideUsernameDropdown() {
    if (!usernameDropdown) return;

    usernameDropdown.hidden = true;
    usernameDropdown.innerHTML = "";
}

// =====================================
// USERNAME AUTOCOMPLETE
// =====================================

async function searchPalagaiUsers(searchTerm) {
    const requestId = ++usernameSearchRequest;

    if (!currentUser || !searchTerm) return;

    usernameDropdown.innerHTML = `
    <div class="username-empty">Searching Palagai users...</div>
  `;
    usernameDropdown.hidden = false;

    try {
        const usersQuery = query(
            collection(db, "usernames"),
            where(documentId(), ">=", searchTerm),
            where(documentId(), "<=", searchTerm + "\uf8ff"),
            orderBy(documentId()),
            limit(8)
        );

        const snapshot = await getDocs(usersQuery);

        if (requestId !== usernameSearchRequest) return;

        const results = snapshot.docs
            .map(item => {
                const data = item.data();

                return {
                    uid: data.uid,
                    username: item.id,
                    name: data.name || data.displayName || item.id
                };
            })
            .filter(user =>
                user.uid && user.uid !== currentUser.uid
            );

        renderUsernameResults(results);

    } catch (error) {
        console.error("Username search error:", error);

        if (requestId === usernameSearchRequest) {
            usernameDropdown.innerHTML = `
        <div class="username-empty">
          Unable to search users. Check Firestore rules.
        </div>
      `;
            usernameDropdown.hidden = false;
        }
    }
}

function renderUsernameResults(users) {
    if (!users.length) {
        usernameDropdown.innerHTML = `
      <div class="username-empty">
        No matching Palagai users found.
      </div>
    `;

        usernameDropdown.hidden = false;
        return;
    }

    usernameDropdown.innerHTML = users.map(user => `
    <button
      type="button"
      class="username-option"
      data-uid="${escapeHTML(user.uid)}"
      data-username="${escapeHTML(user.username)}">

      <span class="username-avatar">
        ${escapeHTML((user.name || user.username).charAt(0).toUpperCase())}
      </span>

      <span class="username-option-details">
        <strong>${escapeHTML(user.name || user.username)}</strong>
        <small>@${escapeHTML(user.username)}</small>
      </span>

      <iconify-icon icon="solar:arrow-right-up-linear"></iconify-icon>
    </button>
  `).join("");

    usernameDropdown.hidden = false;

    usernameDropdown.querySelectorAll(".username-option").forEach(button => {
        button.addEventListener("click", () => {
            selectedRecipient = {
                uid: button.dataset.uid,
                username: button.dataset.username
            };

            shareUsername.value = button.dataset.username;

            hideUsernameDropdown();
            shareError.textContent = "";
        });
    });
}

function setupUsernameSearch() {
    setupUsernameDropdown();

    shareUsername.addEventListener("input", () => {
        const searchTerm = shareUsername.value
            .trim()
            .replace(/^@/, "")
            .toLowerCase();

        selectedRecipient = null;
        shareError.textContent = "";

        clearTimeout(usernameSearchTimer);

        if (searchTerm.length < 2) {
            usernameSearchRequest++;
            hideUsernameDropdown();
            return;
        }

        usernameSearchTimer = setTimeout(() => {
            searchPalagaiUsers(searchTerm);
        }, 250);
    });

    shareUsername.addEventListener("focus", () => {
        const term = shareUsername.value.trim()
            .replace(/^@/, "")
            .toLowerCase();

        if (term.length >= 2 && !selectedRecipient) {
            searchPalagaiUsers(term);
        }
    });

    document.addEventListener("click", event => {
        if (
            !event.target.closest("#shareUsername") &&
            !event.target.closest("#usernameDropdown")
        ) {
            hideUsernameDropdown();
        }
    });
}

// =====================================
// SHARED USERS LIST
// =====================================

function renderSharedUsers() {
    if (!sharingNoteId || !sharedUsersList) return;

    const note = notes.find(item => item.id === sharingNoteId);

    if (!note) {
        sharedUsersList.innerHTML = "<p>No one has access yet.</p>";
        return;
    }

    const users = Object.entries(note.sharedWith || {});

    if (!users.length) {
        sharedUsersList.innerHTML = "<p>No one has access yet.</p>";
        return;
    }

    sharedUsersList.innerHTML = users.map(([uid, user]) => `
    <div class="shared-user-row">
      <div>
        <strong>@${escapeHTML(user.username || "user")}</strong>
        <span>${escapeHTML(user.role || "viewer")}</span>
      </div>

      <button
        type="button"
        class="revoke-share-button"
        data-revoke-uid="${escapeHTML(uid)}">
        Remove
      </button>
    </div>
  `).join("");

    sharedUsersList.querySelectorAll("[data-revoke-uid]").forEach(button => {
        button.addEventListener("click", () => {
            revokeShare(button.dataset.revokeUid);
        });
    });
}

// =====================================
// SHARE NOTE
// =====================================

shareForm?.addEventListener("submit", async event => {
    event.preventDefault();

    if (!sharingNoteId || !currentUser) return;

    const username = shareUsername.value
        .trim()
        .replace(/^@/, "")
        .toLowerCase();

    const role = sharePermission.value;

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        shareError.textContent = "Enter a valid Palagai username.";
        return;
    }

    if (!["viewer", "editor"].includes(role)) {
        shareError.textContent = "Choose a valid permission.";
        return;
    }

    const note = notes.find(item => item.id === sharingNoteId);

    if (!note || !isNoteOwner(note)) {
        shareError.textContent = "Only the note owner can share this note.";
        return;
    }

    shareError.textContent = "";

    const confirmButton = $("confirmShareBtn");
    confirmButton.disabled = true;
    confirmButton.textContent = "Sharing...";

    try {
        let recipientUid = selectedRecipient?.uid;

        if (
            !selectedRecipient ||
            selectedRecipient.username !== username
        ) {
            const usernameSnapshot = await getDoc(
                doc(db, "usernames", username)
            );

            if (!usernameSnapshot.exists()) {
                throw new Error("Username not found. Select a user from the suggestions.");
            }

            recipientUid = usernameSnapshot.data().uid;
        }

        if (!recipientUid) {
            throw new Error("This username does not have a valid account.");
        }

        if (recipientUid === currentUser.uid) {
            throw new Error("You cannot share a note with yourself.");
        }

        await updateDoc(doc(db, "notes", sharingNoteId), {
            [`sharedWith.${recipientUid}`]: {
                username,
                role,
                sharedAt: new Date().toISOString()
            },
            updatedAt: serverTimestamp()
        });

        selectedRecipient = null;
        shareUsername.value = "";
        hideUsernameDropdown();

        shareError.textContent = "";
        showToast(`Note shared with @${username}.`, "success", "Note shared");

        renderSharedUsers();

    } catch (error) {
        console.error("Share note error:", error);

        shareError.textContent =
            error.message || "Unable to share this note. Please try again.";

    } finally {
        confirmButton.disabled = false;
        confirmButton.textContent = "Share Note";
    }
});

// =====================================
// REVOKE SHARING
// =====================================

async function revokeShare(uid) {
    if (!sharingNoteId) return;

    const confirmed = await showConfirm({
        title: "Remove access?",
        message: "This person will no longer be able to open this shared note.",
        confirmText: "Remove access"
    });

    if (!confirmed) return;

    try {
        await updateDoc(doc(db, "notes", sharingNoteId), {
            [`sharedWith.${uid}`]: deleteField(),
            updatedAt: serverTimestamp()
        });

        showToast("Access to this note has been removed.", "success", "Access removed");
        renderSharedUsers();

    } catch (error) {
        console.error("Revoke share error:", error);
        showToast("Unable to remove access. Please try again.", "error");
    }
}

// =====================================
// SIDEBAR NAVIGATION
// =====================================

const viewHeadings = {
    all: ["My Notes", "All your thoughts, in one place."],
    favorites: ["Favorites", "Your most important thoughts."],
    recent: ["Recent Notes", "Your recently updated notes."],
    shared: ["Shared with Me", "Notes shared by others."]
};

document.querySelectorAll("[data-view]").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll("[data-view]").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        activeFilter = button.dataset.view;

        sectionTitle.textContent = viewHeadings[activeFilter][0];
        sectionSubtitle.textContent = viewHeadings[activeFilter][1];

        renderNotes();
        sidebar.classList.remove("open");
    });
});

// =====================================
// SEARCH
// =====================================

searchInput.addEventListener("input", renderNotes);

// =====================================
// BUTTON EVENTS
// =====================================

$("headingCreateBtn").addEventListener("click", openCreateModal);

$("closeModalBtn").addEventListener("click", closeModal);
$("cancelNoteBtn").addEventListener("click", closeModal);

noteModal.addEventListener("click", event => {
    if (event.target === noteModal) closeModal();
});

$("closeShareModal")?.addEventListener("click", closeShareModal);
$("cancelShareBtn")?.addEventListener("click", closeShareModal);

shareModal?.addEventListener("click", event => {
    if (event.target === shareModal) closeShareModal();
});

document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;

    if (noteModal.classList.contains("open")) closeModal();
    if (shareModal?.classList.contains("open")) closeShareModal();
});

// =====================================
// COLOUR PICKER
// =====================================

document.querySelectorAll(".color-choice").forEach(button => {
    button.addEventListener("click", () => {
        setSelectedColor(button.dataset.color);
    });
});

// =====================================
// MOBILE SIDEBAR
// =====================================

$("mobileMenuBtn").addEventListener("click", () => {
    sidebar.classList.toggle("open");
});

document.addEventListener("click", event => {
    const isMobile = window.innerWidth <= 768;

    if (
        isMobile &&
        sidebar.classList.contains("open") &&
        !sidebar.contains(event.target) &&
        !$("mobileMenuBtn").contains(event.target)
    ) {
        sidebar.classList.remove("open");
    }
});

// =====================================
// LOGOUT
// =====================================

$("logoutBtn").addEventListener("click", async () => {
    const confirmed = await showConfirm({
        title: "Logout from Palagai?",
        message: "Are you sure you want to end your current session?",
        confirmText: "Logout",
        cancelText: "Stay here"
    });

    if (!confirmed) return;

    try {
        unsubscribeNotes?.();
        unsubscribeSharedNotes?.();

        await signOut(auth);

        window.location.replace("./login.html");

    } catch (error) {
        console.error("Logout error:", error);
        showToast("Unable to logout. Please try again.", "error");
    }
});

// =====================================
// SETTINGS / HELP
// =====================================

$("settingsBtn").addEventListener("click", () => {
    showToast("Settings will be available in the next update.", "info");
});

$("helpBtn").addEventListener("click", () => {
    showToast("Help & Support will be available in the next update.", "info");
});

// =====================================
// INITIALIZE
// =====================================

injectNotificationStyles();
setupUsernameSearch();