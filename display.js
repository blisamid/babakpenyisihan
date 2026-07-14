import { db, isFirebaseConfigured } from "./firebase-config.js";
import {
  ref,
  onValue
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

const leaderboard = document.querySelector("#leaderboard");
const displayEmpty = document.querySelector("#displayEmpty");
const roomLabel = document.querySelector("#roomLabel");
const quotaLabel = document.querySelector("#quotaLabel");
const displayStatus = document.querySelector("#displayStatus");
const displayStatusText = document.querySelector("#displayStatusText");
const lastUpdated = document.querySelector("#lastUpdated");
const confettiLayer = document.querySelector("#confettiLayer");

const roomId = sanitizeRoom(new URLSearchParams(location.search).get("room") || "utama");
roomLabel.textContent = roomId;

let previousRanks = new Map();
let previousScores = new Map();
let previousQualified = new Set();
let hasRendered = false;

function sanitizeRoom(value) {
  return String(value || "utama")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40) || "utama";
}

function setStatus(status, text) {
  displayStatus.dataset.status = status;
  displayStatusText.textContent = text;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function animateNumber(element, from, to) {
  if (from === to) {
    element.textContent = to;
    return;
  }

  const duration = 700;
  const start = performance.now();

  function frame(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = Math.round(from + (to - from) * eased);

    if (progress < 1) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function movementFor(bib, rank) {
  const oldRank = previousRanks.get(bib);

  if (!oldRank || oldRank === rank) {
    return { className: "same", symbol: "—", text: "Tetap" };
  }

  if (rank < oldRank) {
    return { className: "up", symbol: "▲", text: `Naik ${oldRank - rank}` };
  }

  return { className: "down", symbol: "▼", text: `Turun ${rank - oldRank}` };
}

function rankBadge(rank) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return String(rank);
}

function burstConfetti() {
  confettiLayer.innerHTML = "";
  const symbols = ["◆", "●", "▲", "✦"];

  for (let i = 0; i < 36; i++) {
    const particle = document.createElement("span");
    particle.textContent = symbols[i % symbols.length];
    particle.style.setProperty("--x", `${Math.random() * 100}vw`);
    particle.style.setProperty("--delay", `${Math.random() * 0.35}s`);
    particle.style.setProperty("--duration", `${1.7 + Math.random() * 1.3}s`);
    particle.style.setProperty("--rotation", `${Math.random() * 720 - 360}deg`);
    particle.style.setProperty("--drift", `${Math.random() * 180 - 90}px`);
    confettiLayer.appendChild(particle);
  }

  setTimeout(() => {
    confettiLayer.innerHTML = "";
  }, 3300);
}

function render(data) {
  const quota = Math.max(1, Number(data?.quota || 8));
  quotaLabel.textContent = quota;

  const sorted = Object.values(data?.participants || {})
    .map((item) => ({
      bib: String(item.bib ?? ""),
      score: Number(item.score || 0)
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.bib.localeCompare(b.bib, undefined, {
        numeric: true,
        sensitivity: "base"
      });
    });

  displayEmpty.hidden = sorted.length > 0;

  const firstPositions = new Map(
    [...leaderboard.children].map((node) => [
      node.dataset.bib,
      node.getBoundingClientRect()
    ])
  );

  const nextRanks = new Map();
  const nextScores = new Map();
  const nextQualified = new Set();
  const fragment = document.createDocumentFragment();

  sorted.forEach((participant, index) => {
    const rank = index + 1;
    const qualified = rank <= quota;
    const movement = movementFor(participant.bib, rank);
    const oldScore = previousScores.get(participant.bib) ?? participant.score;
    const existing = leaderboard.querySelector(
      `[data-bib="${CSS.escape(participant.bib)}"]`
    );
    const row = existing || document.createElement("article");

    nextRanks.set(participant.bib, rank);
    nextScores.set(participant.bib, participant.score);
    if (qualified) nextQualified.add(participant.bib);

    row.className = `leader-row ${qualified ? "qualified-row" : "waiting-row"} rank-${Math.min(rank, 4)}`;
    row.dataset.bib = participant.bib;
    row.innerHTML = `
      <div class="rank-cell">
        <span class="rank-badge">${rankBadge(rank)}</span>
        <span class="movement ${movement.className}" title="${movement.text}">
          ${movement.symbol}
        </span>
      </div>

      <div class="bib-cell">
        <span class="cell-label">NOMOR DADA</span>
        <strong>${escapeHtml(participant.bib)}</strong>
      </div>

      <div class="score-cell">
        <strong class="animated-score">${participant.score}</strong>
        <span>POIN</span>
      </div>

      <div class="qualification-cell">
        <span class="qualification-badge ${qualified ? "qualified" : "waiting"}">
          ${qualified ? "LOLOS SEMIFINAL" : "BELUM LOLOS"}
        </span>
      </div>

      <div class="row-shine" aria-hidden="true"></div>
    `;

    fragment.appendChild(row);

    requestAnimationFrame(() => {
      const scoreElement = row.querySelector(".animated-score");
      animateNumber(scoreElement, oldScore, participant.score);

      if (participant.score !== oldScore) {
        scoreElement.classList.add(
          participant.score > oldScore ? "score-increase" : "score-decrease"
        );
        setTimeout(() => {
          scoreElement.classList.remove("score-increase", "score-decrease");
        }, 900);
      }
    });
  });

  leaderboard.replaceChildren(fragment);

  requestAnimationFrame(() => {
    for (const row of leaderboard.children) {
      const first = firstPositions.get(row.dataset.bib);
      const last = row.getBoundingClientRect();

      if (first) {
        const deltaY = first.top - last.top;
        const deltaX = first.left - last.left;

        if (deltaX || deltaY) {
          row.animate(
            [
              {
                transform: `translate(${deltaX}px, ${deltaY}px)`,
                zIndex: 20
              },
              {
                transform: "translate(0, 0)",
                zIndex: 1
              }
            ],
            {
              duration: 850,
              easing: "cubic-bezier(.2,.8,.2,1)"
            }
          );
        }
      } else {
        row.animate(
          [
            { opacity: 0, transform: "translateY(28px) scale(.97)" },
            { opacity: 1, transform: "translateY(0) scale(1)" }
          ],
          {
            duration: 600,
            easing: "cubic-bezier(.2,.8,.2,1)"
          }
        );
      }
    }
  });

  if (hasRendered) {
    const newlyQualified = [...nextQualified].filter(
      (bib) => !previousQualified.has(bib)
    );

    if (newlyQualified.length) {
      burstConfetti();

      for (const bib of newlyQualified) {
        const row = leaderboard.querySelector(`[data-bib="${CSS.escape(bib)}"]`);
        row?.classList.add("newly-qualified");
        setTimeout(() => row?.classList.remove("newly-qualified"), 1600);
      }
    }
  }

  previousRanks = nextRanks;
  previousScores = nextScores;
  previousQualified = nextQualified;
  hasRendered = true;

  if (data?.updatedAt) {
    lastUpdated.textContent = `Update: ${new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).format(new Date(data.updatedAt))}`;
  }
}

if (!isFirebaseConfigured) {
  setStatus("offline", "FIREBASE BELUM DISETEL");
  displayEmpty.hidden = false;
  displayEmpty.querySelector("h2").textContent = "Firebase belum dikonfigurasi";
  displayEmpty.querySelector("p").textContent =
    "Isi firebase-config.js, lalu muat ulang halaman.";
} else {
  setStatus("connecting", "CONNECTING");

  onValue(
    ref(db, `semifinalRooms/${roomId}`),
    (snapshot) => {
      setStatus("online", "LIVE");
      render(snapshot.val() || {});
    },
    (error) => {
      console.error(error);
      setStatus("offline", "OFFLINE");
      displayEmpty.hidden = false;
      displayEmpty.querySelector("h2").textContent = "Koneksi terputus";
      displayEmpty.querySelector("p").textContent =
        "Periksa internet, konfigurasi Firebase, dan database rules.";
    }
  );
}
