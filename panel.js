import { db, isFirebaseConfigured } from "./firebase-config.js";
import {
  ref,
  onValue,
  update,
  remove,
  set,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

const roomInput = document.querySelector("#roomInput");
const quotaInput = document.querySelector("#quotaInput");
const openRoomBtn = document.querySelector("#openRoomBtn");
const saveQuotaBtn = document.querySelector("#saveQuotaBtn");
const activeRoomLabel = document.querySelector("#activeRoomLabel");
const participantForm = document.querySelector("#participantForm");
const bibInput = document.querySelector("#bibInput");
const scoreInput = document.querySelector("#scoreInput");
const participantTable = document.querySelector("#participantTable");
const participantBody = document.querySelector("#participantBody");
const emptyState = document.querySelector("#emptyState");
const participantCount = document.querySelector("#participantCount");
const resetBtn = document.querySelector("#resetBtn");
const connectionPill = document.querySelector("#connectionPill");
const connectionText = document.querySelector("#connectionText");
const toast = document.querySelector("#toast");

let roomId = sanitizeRoom(new URLSearchParams(location.search).get("room") || "utama");
let participants = {};
let quota = 8;
let unsubscribeRoom = null;

roomInput.value = roomId;
activeRoomLabel.textContent = roomId;

function sanitizeRoom(value) {
  return String(value || "utama")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40) || "utama";
}

function sanitizeBib(value) {
  return String(value || "")
    .trim()
    .replace(/[.#$/[\]]/g, "-")
    .slice(0, 16);
}

function roomRef(path = "") {
  return ref(db, `semifinalRooms/${roomId}${path ? `/${path}` : ""}`);
}

function showToast(message, type = "success") {
  toast.textContent = message;
  toast.dataset.type = type;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function setConnection(status, text) {
  connectionPill.dataset.status = status;
  connectionText.textContent = text;
}

function connectRoom() {
  if (unsubscribeRoom) unsubscribeRoom();

  activeRoomLabel.textContent = roomId;
  setConnection("connecting", "Menghubungkan…");

  const url = new URL(location.href);
  url.searchParams.set("room", roomId);
  history.replaceState({}, "", url);

  unsubscribeRoom = onValue(
    roomRef(),
    (snapshot) => {
      const data = snapshot.val() || {};
      participants = data.participants || {};
      quota = Math.max(1, Number(data.quota || 8));
      quotaInput.value = quota;
      setConnection("online", "Terhubung");
      renderTable();
    },
    (error) => {
      console.error(error);
      setConnection("offline", "Gagal terhubung");
      showToast("Gagal membaca Firebase. Periksa konfigurasi dan rules.", "error");
    }
  );
}

function getSortedParticipants() {
  return Object.values(participants)
    .map((item) => ({
      bib: String(item.bib ?? ""),
      score: Number(item.score || 0),
      updatedAt: Number(item.updatedAt || 0)
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.bib.localeCompare(b.bib, undefined, {
        numeric: true,
        sensitivity: "base"
      });
    });
}

function renderTable() {
  const sorted = getSortedParticipants();
  participantCount.textContent = `${sorted.length} peserta`;
  emptyState.hidden = sorted.length > 0;
  participantTable.hidden = sorted.length === 0;
  participantBody.innerHTML = "";

  sorted.forEach((participant, index) => {
    const rank = index + 1;
    const qualified = rank <= quota;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>#${rank}</strong></td>
      <td><span class="table-bib">${escapeHtml(participant.bib)}</span></td>
      <td><strong class="table-score">${participant.score}</strong></td>
      <td>
        <span class="status-chip ${qualified ? "qualified" : "waiting"}">
          ${qualified ? "Lolos semifinal" : "Belum lolos"}
        </span>
      </td>
      <td class="action-cell">
        <button class="mini-btn edit-btn" data-action="edit" data-bib="${escapeHtml(participant.bib)}">
          Edit
        </button>
        <button class="mini-btn delete-btn" data-action="delete" data-bib="${escapeHtml(participant.bib)}">
          Hapus
        </button>
      </td>
    `;
    participantBody.appendChild(row);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

openRoomBtn.addEventListener("click", () => {
  roomId = sanitizeRoom(roomInput.value);
  roomInput.value = roomId;
  connectRoom();
  showToast(`Room “${roomId}” dibuka.`);
});

saveQuotaBtn.addEventListener("click", async () => {
  const nextQuota = Math.max(1, Math.floor(Number(quotaInput.value || 1)));

  try {
    await update(roomRef(), {
      quota: nextQuota,
      updatedAt: serverTimestamp()
    });
    showToast(`Kuota semifinal disimpan: ${nextQuota} peserta.`);
  } catch (error) {
    console.error(error);
    showToast("Gagal menyimpan kuota.", "error");
  }
});

participantForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const bib = sanitizeBib(bibInput.value);
  const score = Number(scoreInput.value);

  if (!bib) {
    showToast("Nomor dada tidak boleh kosong.", "error");
    return;
  }

  if (!Number.isFinite(score)) {
    showToast("Skor harus berupa angka.", "error");
    return;
  }

  try {
    await update(roomRef(), {
      [`participants/${bib}`]: {
        bib,
        score,
        updatedAt: serverTimestamp()
      },
      quota,
      updatedAt: serverTimestamp()
    });

    bibInput.value = "";
    scoreInput.value = "";
    bibInput.focus();
    showToast(`Nomor dada ${bib} berhasil disimpan.`);
  } catch (error) {
    console.error(error);
    showToast("Gagal menyimpan peserta.", "error");
  }
});

participantBody.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const bib = button.dataset.bib;
  const participant = participants[bib];
  if (!participant) return;

  if (button.dataset.action === "edit") {
    bibInput.value = bib;
    scoreInput.value = Number(participant.score || 0);
    scoreInput.focus();
    scoreInput.select();
    showToast(`Silakan ubah skor nomor dada ${bib}.`);
  }

  if (button.dataset.action === "delete") {
    const confirmed = confirm(`Hapus nomor dada ${bib}?`);
    if (!confirmed) return;

    try {
      await remove(roomRef(`participants/${bib}`));
      await update(roomRef(), { updatedAt: serverTimestamp() });
      showToast(`Nomor dada ${bib} dihapus.`);
    } catch (error) {
      console.error(error);
      showToast("Gagal menghapus peserta.", "error");
    }
  }
});

resetBtn.addEventListener("click", async () => {
  const confirmed = confirm(`Hapus seluruh data peserta di room “${roomId}”?`);
  if (!confirmed) return;

  try {
    await set(roomRef("participants"), null);
    await update(roomRef(), { updatedAt: serverTimestamp() });
    showToast("Seluruh data peserta berhasil dihapus.");
  } catch (error) {
    console.error(error);
    showToast("Gagal menghapus seluruh data.", "error");
  }
});

if (!isFirebaseConfigured) {
  setConnection("offline", "Firebase belum disetel");
  showToast("Isi firebase-config.js terlebih dahulu.", "error");
} else {
  connectRoom();
}
