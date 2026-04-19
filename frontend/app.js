const statusBanner = document.getElementById("statusBanner");
const healthBadge = document.getElementById("healthBadge");
const loadingBanner = document.getElementById("loadingBanner");
const loadingTitle = document.getElementById("loadingTitle");
const loadingMessage = document.getElementById("loadingMessage");
const fileInput = document.getElementById("fileInput");
const importBtn = document.getElementById("importBtn");
const startCameraBtn = document.getElementById("startCameraBtn");
const takePictureBtn = document.getElementById("takePictureBtn");
const stopCameraBtn = document.getElementById("stopCameraBtn");
const drawingPreview = document.getElementById("drawingPreview");
const cameraPreview = document.getElementById("cameraPreview");
const capturePreview = document.getElementById("capturePreview");
const cameraBadge = document.getElementById("cameraBadge");
const cameraControls = document.getElementById("cameraControls");
const cameraFlash = document.getElementById("cameraFlash");
const captureCanvas = document.getElementById("captureCanvas");
const monsterName = document.getElementById("monsterName");
const descriptionBox = document.getElementById("descriptionBox");
const nameMicBtn = document.getElementById("nameMicBtn");
const descriptionMicBtn = document.getElementById("descriptionMicBtn");
const clearTextBtn = document.getElementById("clearTextBtn");
const generateBtn = document.getElementById("generateBtn");
const promptPreview = document.getElementById("promptPreview");
const artworkPreview = document.getElementById("artworkPreview");
const resultCardPreview = document.getElementById("resultCardPreview");
const saveCardBtn = document.getElementById("saveCardBtn");
const printCardBtn = document.getElementById("printCardBtn");
const addToSheetBtn = document.getElementById("addToSheetBtn");
const libraryGrid = document.getElementById("libraryGrid");
const sheetCardLibrary = document.getElementById("sheetCardLibrary");
const slotPicker = document.getElementById("slotPicker");
const sheetGrid = document.getElementById("sheetGrid");
const saveSheetBtn = document.getElementById("saveSheetBtn");
const printSheetBtn = document.getElementById("printSheetBtn");
const refreshLibraryBtn = document.getElementById("refreshLibraryBtn");

const state = {
  activeImageBlob: null,
  activeImageName: "drawing.png",
  cameraStream: null,
  recognition: null,
  isListening: false,
  currentSpeechTarget: null,
  speechBaseValue: "",
  currentPrompt: "",
  currentResultId: null,
  currentArtworkUrl: null,
  savedCards: [],
  selectedPrintCardId: null,
  sheetSlots: Array(9).fill(true),
};

function setStatus(message, isError = false) {
  statusBanner.textContent = message;
  statusBanner.style.borderColor = isError
    ? "rgba(239, 68, 68, 0.55)"
    : "rgba(56, 189, 248, 0.4)";
  statusBanner.style.background = isError
    ? "rgba(239, 68, 68, 0.14)"
    : "rgba(56, 189, 248, 0.12)";
}

function setLoading(active, title, message) {
  loadingBanner.hidden = !active;
  if (title) {
    loadingTitle.textContent = title;
  }
  if (message) {
    loadingMessage.textContent = message;
  }
  generateBtn.disabled = active;
}

function resetLargePreview() {
  drawingPreview.hidden = true;
  drawingPreview.removeAttribute("src");
  cameraPreview.hidden = true;
  cameraPreview.srcObject = null;
}

function showCapturedImage(url) {
  capturePreview.src = url;
  capturePreview.hidden = false;
}

function sanitizeFilePart(value) {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function buildPrompt() {
  const desc = descriptionBox.value.trim();
  const name = monsterName.value.trim();
  if (!desc) {
    promptPreview.textContent = "";
    return "";
  }

  const prompt =
    `Please use the uploaded drawing image as the source reference for this child-created monster.\n\n` +
    `Create a single finished fantasy trading-card-style image in portrait orientation that is inspired by the Yu-Gi-Oh monster cards.\n\n` +
    `Important rules:\n` +
    `- This is based on a child's hand-drawn creature.\n` +
    `- Preserve the main identity, shapes, and special features from the drawing.\n` +
    `- Make it dramatic, ultra-detailed, imaginative, polished, and child-friendly.\n` +
    `- Do not make it gory, disturbing, sexualized, or overly scary.\n` +
    `- Keep the final result print-friendly and clearly framed like a custom monster card.\n` +
    `- Match standard Yu-Gi-Oh card proportions as closely as possible: 2.25 inches by 3.25 inches.\n` +
    `- Add a full card border or frame, plus a name, type, short description, level stars, ATK, and DEF to the card.\n` +
    `- Do not include HP anywhere on the card.\n` +
    `- If the child already provided a name, use it. If not, make up a fitting name.\n\n` +
    `Child-provided name: ${name || "(none provided — please create one if needed)"}\n\n` +
    `Child description:\n${desc}`;

  state.currentPrompt = prompt;
  promptPreview.textContent = prompt;
  return prompt;
}

function setMicButtons() {
  const nameActive = state.isListening && state.currentSpeechTarget === monsterName;
  const descActive = state.isListening && state.currentSpeechTarget === descriptionBox;
  nameMicBtn.classList.toggle("active", nameActive);
  descriptionMicBtn.classList.toggle("active", descActive);
  nameMicBtn.textContent = nameActive ? "Stop Name" : "Mic Name";
  descriptionMicBtn.textContent = descActive ? "Stop Description" : "Mic Description";
}

function ensureRecognition() {
  const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognitionCtor) {
    return null;
  }
  if (state.recognition) {
    return state.recognition;
  }

  const recognition = new SpeechRecognitionCtor();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = true;

  recognition.onstart = () => {
    state.isListening = true;
    setMicButtons();
    setStatus("Listening. Speak clearly into the microphone.");
  };

  recognition.onresult = (event) => {
    if (!state.currentSpeechTarget) {
      return;
    }

    let finalText = "";
    let interimText = "";
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const piece = event.results[index][0].transcript;
      if (event.results[index].isFinal) {
        finalText += piece;
      } else {
        interimText += piece;
      }
    }

    const base = state.speechBaseValue;
    const combined = `${base}${finalText}${interimText}`.trim();
    state.currentSpeechTarget.value = combined;

    if (finalText) {
      const spacer = state.currentSpeechTarget === descriptionBox ? " " : "";
      state.speechBaseValue = `${base}${finalText}`.trim() + spacer;
    }

    buildPrompt();
  };

  recognition.onerror = (event) => {
    state.isListening = false;
    state.currentSpeechTarget = null;
    state.speechBaseValue = "";
    setMicButtons();
    setStatus(`Microphone transcription error: ${event.error}`, true);
  };

  recognition.onend = () => {
    state.isListening = false;
    state.currentSpeechTarget = null;
    state.speechBaseValue = "";
    setMicButtons();
    setStatus("Microphone stopped.");
  };

  state.recognition = recognition;
  return recognition;
}

function startListening(target) {
  const recognition = ensureRecognition();
  if (!recognition) {
    setStatus("Speech recognition is not available in this browser.", true);
    return;
  }

  if (state.isListening && state.currentSpeechTarget === target) {
    recognition.stop();
    return;
  }

  if (state.isListening) {
    recognition.stop();
  }

  state.currentSpeechTarget = target;
  state.speechBaseValue = target.value ? `${target.value.trim()} ` : "";
  try {
    recognition.start();
  } catch (error) {
    setStatus(`Could not start microphone transcription: ${error.message}`, true);
  }
  setMicButtons();
}

async function startCamera() {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Camera access is not available in this browser.");
    }
    if (state.cameraStream) {
      setStatus("Camera is already running.");
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    state.cameraStream = stream;
    drawingPreview.hidden = true;
    drawingPreview.removeAttribute("src");
    cameraPreview.srcObject = stream;
    cameraPreview.hidden = false;
    takePictureBtn.disabled = false;
    stopCameraBtn.disabled = false;
    cameraBadge.hidden = false;
    cameraControls.hidden = false;
    setStatus("Camera started. Line up the drawing, then click Take Picture.");
  } catch (error) {
    setStatus(`Could not start camera: ${error.message}`, true);
  }
}

function stopCamera(updateStatus = true) {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((track) => track.stop());
    state.cameraStream = null;
  }
  cameraPreview.srcObject = null;
  cameraPreview.hidden = true;
  takePictureBtn.disabled = true;
  stopCameraBtn.disabled = true;
  cameraBadge.hidden = true;
  cameraControls.hidden = true;
  if (updateStatus) {
    setStatus("Camera stopped.");
  }
}

function flashCamera() {
  cameraFlash.classList.remove("active");
  void cameraFlash.offsetWidth;
  cameraFlash.classList.add("active");
}

async function handleImportedFile(file) {
  if (!file) {
    return;
  }
  state.activeImageBlob = file;
  state.activeImageName = file.name || "drawing.png";
  showCapturedImage(URL.createObjectURL(file));
  if (!state.cameraStream) {
    resetLargePreview();
  }
  setStatus(`Loaded drawing: ${state.activeImageName}`);
}

async function takePicture() {
  if (!cameraPreview.srcObject) {
    setStatus("Start the camera first.", true);
    return;
  }

  const width = cameraPreview.videoWidth || 1280;
  const height = cameraPreview.videoHeight || 720;
  captureCanvas.width = width;
  captureCanvas.height = height;
  const context = captureCanvas.getContext("2d");
  context.drawImage(cameraPreview, 0, 0, width, height);
  flashCamera();
  const blob = await new Promise((resolve) => captureCanvas.toBlob(resolve, "image/png"));
  if (!blob) {
    setStatus("Could not capture the camera image.", true);
    return;
  }

  state.activeImageBlob = blob;
  state.activeImageName = "webcam-capture.png";
  showCapturedImage(URL.createObjectURL(blob));
  setStatus("Picture captured.");
}

async function generateCard() {
  if (!state.activeImageBlob) {
    setStatus("Please import or capture a drawing first.", true);
    return;
  }
  const description = descriptionBox.value.trim();
  if (!description) {
    setStatus("Please enter a description first.", true);
    return;
  }

  setLoading(true, "Generating card...", "OpenAI is turning the drawing into a finished monster card.");
  setStatus("Generating the finished card through the local backend...");
  const prompt = buildPrompt();

  try {
    const formData = new FormData();
    formData.append("monster_name", monsterName.value.trim());
    formData.append("monster_description", description);
    formData.append("drawing_image", state.activeImageBlob, state.activeImageName);

    const response = await fetch("/api/generate", {
      method: "POST",
      body: formData,
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.detail || "Generation failed.");
    }

    state.currentResultId = payload.result_id;
    state.currentArtworkUrl = payload.artwork_url;
    artworkPreview.src = payload.artwork_url;
    artworkPreview.hidden = false;
    resultCardPreview.src = payload.artwork_url;
    resultCardPreview.hidden = false;
    promptPreview.textContent = prompt;
    saveCardBtn.disabled = false;
    printCardBtn.disabled = false;
    addToSheetBtn.disabled = false;
    setStatus("Finished card is ready. Save it, print it, or add it to the print sheet.");
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    setLoading(false);
  }
}

async function saveCurrentCard() {
  if (!state.currentResultId) {
    setStatus("Generate a card first.", true);
    return null;
  }

  try {
    const response = await fetch("/api/save-result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ result_id: state.currentResultId }),
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.detail || "Could not save the card.");
    }

    await refreshLibrary();
    setStatus("Card saved to the local library.");
    return payload.card;
  } catch (error) {
    setStatus(error.message, true);
    return null;
  }
}

function downloadCurrentCard() {
  if (!state.currentArtworkUrl) {
    setStatus("Generate a card first.", true);
    return;
  }
  const fileStem = sanitizeFilePart(monsterName.value || "monster-card") || "monster-card";
  const link = document.createElement("a");
  link.href = state.currentArtworkUrl;
  link.download = `${fileStem}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setStatus("Card downloaded.");
}

function printSingleCard() {
  if (!state.currentArtworkUrl) {
    setStatus("Generate a card first.", true);
    return;
  }
  const printWindow = window.open("", "_blank", "width=900,height=1200");
  if (!printWindow) {
    setStatus("The print window was blocked by the browser.", true);
    return;
  }
  printWindow.document.write(`
    <html>
      <head>
        <title>Print Card</title>
        <style>
          @page { size: letter portrait; margin: 0.75in; }
          body { margin: 0; display: grid; place-items: center; min-height: 100vh; }
          img { width: 2.25in; height: 3.25in; object-fit: fill; }
        </style>
      </head>
      <body>
        <img src="${state.currentArtworkUrl}" alt="Monster card" />
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 250);
}

function activateTab(tabId) {
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === tabId);
  });
}

function renderLibrary() {
  const renderInto = (container, compact = false) => {
    container.innerHTML = "";
    if (!state.savedCards.length) {
      container.innerHTML = `<p class="tiny">No saved cards yet.</p>`;
      return;
    }
    state.savedCards.forEach((card) => {
      const imageUrl = card.rendered_card_path || card.generated_art_path || card.source_image_path;
      const cardEl = document.createElement("article");
      cardEl.className = "library-card";
      if (state.selectedPrintCardId === card.id) {
        cardEl.classList.add("selected");
      }
      cardEl.innerHTML = `
        <img src="${imageUrl}" alt="${card.monster_name || "Monster card"}">
        <div class="meta">
          <strong>${card.monster_name || "Mystery Monster"}</strong>
          <div class="tiny">${compact ? card.status : new Date(card.created_at).toLocaleString()}</div>
        </div>
      `;
      cardEl.addEventListener("click", () => {
        state.selectedPrintCardId = card.id;
        renderLibrary();
        renderSlotPicker();
        renderSheet();
      });
      container.appendChild(cardEl);
    });
  };

  renderInto(libraryGrid, false);
  renderInto(sheetCardLibrary, true);
}

function renderSlotPicker() {
  slotPicker.innerHTML = "";
  for (let index = 0; index < 9; index += 1) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "button slot-button";
    if (state.sheetSlots[index]) {
      btn.classList.add("active");
    }
    btn.textContent = String(index + 1);
    btn.title = state.sheetSlots[index]
      ? `Card slot ${index + 1} enabled`
      : `Card slot ${index + 1} disabled`;
    btn.addEventListener("click", () => {
      state.sheetSlots[index] = !state.sheetSlots[index];
      renderSlotPicker();
      renderSheet();
    });
    slotPicker.appendChild(btn);
  }
}

function renderSheet() {
  sheetGrid.innerHTML = "";
  const selectedCard = state.savedCards.find((card) => card.id === state.selectedPrintCardId);
  const imageUrl = selectedCard
    ? selectedCard.rendered_card_path || selectedCard.generated_art_path || selectedCard.source_image_path
    : null;

  for (let index = 0; index < 9; index += 1) {
    const cell = document.createElement("div");
    cell.className = "sheet-cell";
    if (imageUrl && state.sheetSlots[index]) {
      const img = document.createElement("img");
      img.src = imageUrl;
      img.alt = selectedCard.monster_name || `Card ${index + 1}`;
      cell.appendChild(img);
    } else {
      cell.textContent = state.sheetSlots[index] ? "Loading..." : "Disabled";
    }
    sheetGrid.appendChild(cell);
  }
}

async function addCurrentCardToSheet() {
  if (!state.currentResultId) {
    setStatus("Generate a card first.", true);
    return;
  }

  const savedCard = await saveCurrentCard();
  if (!savedCard) {
    return;
  }

  state.selectedPrintCardId = savedCard.id;
  state.sheetSlots = Array(9).fill(true);
  renderLibrary();
  renderSlotPicker();
  renderSheet();
  activateTab("printTab");
  setStatus(`Selected "${savedCard.monster_name || "Monster card"}" for the print sheet. Use buttons 1 through 9 to turn positions on or off.`);
}

async function saveSheetLayout() {
  if (!state.selectedPrintCardId) {
    setStatus("Choose a saved card for the print sheet first.", true);
    return;
  }

  try {
    const response = await fetch("/api/print-sheets/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slots: state.sheetSlots.map((enabled) => (enabled ? state.selectedPrintCardId : null)),
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.detail || "Could not save the print sheet.");
    }
    setStatus("Print sheet layout saved.");
  } catch (error) {
    setStatus(error.message, true);
  }
}

function printSheet() {
  activateTab("printTab");
  window.print();
}

async function refreshLibrary() {
  try {
    const response = await fetch("/api/results");
    const payload = await response.json();
    state.savedCards = payload.cards || [];
    if (!state.selectedPrintCardId && state.savedCards.length) {
      state.selectedPrintCardId = state.savedCards[0].id;
    }
    if (
      state.selectedPrintCardId &&
      !state.savedCards.some((card) => card.id === state.selectedPrintCardId)
    ) {
      state.selectedPrintCardId = state.savedCards[0]?.id || null;
    }
    renderLibrary();
    renderSlotPicker();
    renderSheet();
  } catch (error) {
    setStatus(`Could not load saved cards: ${error.message}`, true);
  }
}

async function loadHealth() {
  try {
    const response = await fetch("/health");
    const payload = await response.json();
    if (!response.ok) {
      throw new Error("Health check failed.");
    }
    healthBadge.textContent = payload.openai_configured
      ? "Local backend ready"
      : "Backend ready - add API key";
  } catch (error) {
    healthBadge.textContent = "Backend unavailable";
    setStatus("Could not reach the local backend.", true);
  }
}

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => activateTab(button.dataset.tab));
});

importBtn.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => handleImportedFile(fileInput.files?.[0]));
startCameraBtn.addEventListener("click", startCamera);
takePictureBtn.addEventListener("click", takePicture);
stopCameraBtn.addEventListener("click", () => stopCamera(true));
nameMicBtn.addEventListener("click", () => startListening(monsterName));
descriptionMicBtn.addEventListener("click", () => startListening(descriptionBox));
monsterName.addEventListener("input", buildPrompt);
descriptionBox.addEventListener("input", buildPrompt);
clearTextBtn.addEventListener("click", () => {
  monsterName.value = "";
  descriptionBox.value = "";
  state.currentPrompt = "";
  promptPreview.textContent = "";
  setStatus("Text cleared.");
});
generateBtn.addEventListener("click", generateCard);
saveCardBtn.addEventListener("click", saveCurrentCard);
printCardBtn.addEventListener("click", printSingleCard);
addToSheetBtn.addEventListener("click", addCurrentCardToSheet);
refreshLibraryBtn.addEventListener("click", refreshLibrary);
saveSheetBtn.addEventListener("click", saveSheetLayout);
printSheetBtn.addEventListener("click", printSheet);

window.addEventListener("beforeunload", () => {
  stopCamera(false);
  if (state.recognition && state.isListening) {
    state.recognition.stop();
  }
});

setMicButtons();
buildPrompt();
renderSlotPicker();
loadHealth();
refreshLibrary();
