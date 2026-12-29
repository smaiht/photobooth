const core = window.PhotoboothCore;
const previewRoute = core.previewRoute(location.hash);

const NEXT_POSE_INTRO_DELAY_MS = 400;

const NEXT_POSE_INTRO_FADE_IN_MS = 200;

const POSE_INTRO_HOLD_MS = 1200; // Показ до начала разъезда
const TEST_POSE_INTRO_HOLD_MS = POSE_INTRO_HOLD_MS;

const POSE_INTRO_MOVE_MS = 300;

// How long one package tile keeps the idle highlight before it moves on.
const PACKAGE_HIGHLIGHT_STEP_MS = 3000;

const screens = {
    no_camera: document.getElementById("screen-no-camera"),
    idle: document.getElementById("screen-idle"),
    shooting: document.getElementById("screen-shooting"),
    processing: document.getElementById("screen-processing"),
    template: document.getElementById("screen-template"),
    done: document.getElementById("screen-done"),
};

const previewController = window.photoboothPreview;
const previewMode = previewRoute !== null;

const liveView = document.getElementById("live-view");
const countdownNum = document.getElementById("countdown-number");
const photoCounter = document.getElementById("photo-counter");
const poseRails = {
    left: document.getElementById("pose-rail-left"),
    right: document.getElementById("pose-rail-right"),
};
const poseIntro = document.getElementById("pose-intro");
const poseIntroCards = document.getElementById("pose-intro-cards");
const idlePoseField = document.getElementById("idle-pose-field");
const idleExplainer = document.getElementById("idle-explainer");
const idlePackages = document.getElementById("idle-packages");
const idlePayment = document.getElementById("idle-payment");
const phonePrintButton = document.getElementById("phone-print-button");
const phonePrintScreen = document.getElementById("phone-print-screen");
const phonePrintClose = document.getElementById("phone-print-close");
const phonePrintTelegram = document.getElementById("phone-print-telegram");
const phonePrintVk = document.getElementById("phone-print-vk");
const btnPhonePrint = document.getElementById("btn-phone-print");
const paymentTitle = document.getElementById("payment-title");
const paymentHint = document.getElementById("payment-hint");
const paymentQr = document.getElementById("payment-qr");
const paymentSuccessIcon = document.getElementById("payment-success-icon");
const paymentStartButton = document.getElementById("payment-start-button");
const paymentCancelButton = document.getElementById("payment-cancel-button");
const btnIdleExplainer = document.getElementById("btn-idle-explainer");

/*
 * Operator switch, not a config field: it changes nothing on the booth besides
 * this one panel, so it applies at once with no restart. Stored locally so it
 * survives one.
 */
const IDLE_EXPLAINER_KEY = "photobooth.idleExplainer";
let idleExplainerEnabled = localStorage.getItem(IDLE_EXPLAINER_KEY) !== "off";
let idleExplainerActive = false;

/*
 * The explainer runs its own timeline inside the iframe: it plays only while the
 * switch is on and the idle screen is up, rewound on every entry so a guest
 * always sees the story from the start, and stopped otherwise so the kiosk is
 * not animating around the clock. The last applied intent is remembered, because
 * payment updates call this often and each seek(0) would restart the story.
 */
let idleExplainerPlaying = null;

function refreshIdleExplainer() {
    if (btnIdleExplainer) {
        btnIdleExplainer.textContent = idleExplainerEnabled
            ? "Объяснялка: ВКЛ"
            : "Объяснялка: ВЫКЛ";
    }
    if (!idleExplainer) return;
    idleExplainer.hidden = !idleExplainerEnabled || !idlePayment.hidden;
    const timeline = idleExplainer.contentWindow
        && idleExplainer.contentWindow.idleTimeline;
    if (!timeline) return;
    const play = !idleExplainer.hidden && idleExplainerActive;
    if (play === idleExplainerPlaying) return;
    idleExplainerPlaying = play;
    if (play) {
        timeline.seek(0);
        timeline.play();
    } else {
        timeline.pause();
    }
}

function setIdleExplainer(active) {
    idleExplainerActive = active;
    refreshIdleExplainer();
}

function toggleIdleExplainer() {
    idleExplainerEnabled = !idleExplainerEnabled;
    localStorage.setItem(IDLE_EXPLAINER_KEY, idleExplainerEnabled ? "on" : "off");
    refreshIdleExplainer();
    showServiceToast(idleExplainerEnabled
        ? "Объяснялка включена"
        : "Объяснялка выключена");
}

// The first state can arrive before the iframe is ready, so apply it on load.
if (idleExplainer) {
    idleExplainer.addEventListener("load", refreshIdleExplainer);
}
refreshIdleExplainer();
const idlePoseRows = Array.from(document.querySelectorAll(".idle-pose-row"));
const idlePackageTemplate = document.getElementById("idle-package-template");
const idleStartButton = document.getElementById("idle-start-button");
const templateTimer = document.getElementById("template-timer");
const templateOptions = document.getElementById("template-options");
const templateSkip = document.getElementById("template-skip");
const templateMulti = document.getElementById("template-multi");
const templatePrint = document.getElementById("template-print");
const templatePrintCount = document.getElementById("template-print-count");
const templateHeroOrb = document.querySelector(".template-hero-orb");
const templateHeroOrbCanvas = document.querySelector(".template-hero-orb-canvas");
const photoChoicePanel = document.getElementById("photo-choice-panel");
const photoChoiceOptions = document.getElementById("photo-choice-options");
const frameOn = document.getElementById("frame-on");
const frameOff = document.getElementById("frame-off");
const photoViewer = document.getElementById("photo-viewer");
const photoViewerClose = document.getElementById("photo-viewer-close");
const photoViewerViewport = document.getElementById("photo-viewer-viewport");
const photoViewerImage = document.getElementById("photo-viewer-image");
const photoViewerPrev = document.getElementById("photo-viewer-prev");
const photoViewerNext = document.getElementById("photo-viewer-next");
const photoViewerThumbs = document.getElementById("photo-viewer-thumbs");
const qrModal = document.getElementById("qr-modal");
const qrModalClose = document.getElementById("qr-modal-close");
const qrModalCode = document.getElementById("qr-modal-code");
const qrModalText = document.getElementById("qr-modal-text");
const resultQrPanel = document.getElementById("result-qr-panel");
const resultQrCode = document.getElementById("result-qr-code");
const doneTitle = document.getElementById("done-title");
const cameraStatusTitle = document.getElementById("camera-status-title");
const cameraStatusSubtitle = document.getElementById("camera-status-subtitle");
const tapLockStatus = document.querySelector(".tap-lock-status");
const serviceModal = document.getElementById("service-modal");
const serviceBack = document.getElementById("service-back");
const serviceTitle = document.getElementById("service-title");
const serviceClose = document.getElementById("service-close");
const serviceToast = document.getElementById("service-toast");
const serviceHome = document.getElementById("service-home");
const serviceRuntimeStatus = document.getElementById("service-runtime-status");
const serviceConfigPage = document.getElementById("service-config-page");
const serviceConfigFields = document.getElementById("service-config-fields");
const serviceConfigDiscard = document.getElementById("service-config-discard");
const serviceConfigApply = document.getElementById("service-config-apply");
const serviceUnlockPage = document.getElementById("service-unlock-page");
const serviceUnlockCurrent = document.getElementById("service-unlock-current");
const serviceUnlockInput = document.getElementById("service-unlock-input");
const serviceUnlockMinus = document.getElementById("service-unlock-minus");
const serviceUnlockPlus = document.getElementById("service-unlock-plus");
const serviceUnlockPresets = document.getElementById("service-unlock-presets");
const serviceUnlockCancel = document.getElementById("service-unlock-cancel");
const serviceUnlockSave = document.getElementById("service-unlock-save");
const serviceTemplatePage = document.getElementById("service-template-page");
const serviceTemplateList = document.getElementById("service-template-list");
const serviceTemplateConfirm = document.getElementById("service-template-confirm");
const serviceTemplateName = document.getElementById("service-template-name");
const serviceTemplateSource = document.getElementById("service-template-source");
const serviceTemplateGridPreview = document.getElementById("service-template-grid-preview");
const serviceTemplateGridImage = document.getElementById("service-template-grid-image");
const serviceTemplateStripsPreview = document.getElementById("service-template-strips-preview");
const serviceTemplateStripsImage = document.getElementById("service-template-strips-image");
const serviceTemplateChange = document.getElementById("service-template-change");
const serviceTemplateApply = document.getElementById("service-template-apply");
const serviceEditorPage = document.getElementById("service-editor-page");
const serviceEditorComment = document.getElementById("service-editor-comment");
const serviceEditorOptions = document.getElementById("service-editor-options");
const serviceEditorInput = document.getElementById("service-editor-input");
const serviceEditorCancel = document.getElementById("service-editor-cancel");
const serviceEditorSave = document.getElementById("service-editor-save");
const networkAdapters = document.getElementById("network-adapters");
const btnConfigApp = document.getElementById("btn-config-app");
const btnConfigCamera = document.getElementById("btn-config-camera");
const btnTemplatePack = document.getElementById("btn-template-pack");
const btnTestSession = document.getElementById("btn-test-session");
const btnStress = document.getElementById("btn-stress");
const btnStressShots = document.getElementById("btn-stress-shots");
const btnEvfPause = document.getElementById("btn-evf-pause");
const btnModelingLight = document.getElementById("btn-modeling-light");
const btnChargerSession = document.getElementById("btn-charger-session");
const btnRestartSpooler = document.getElementById("btn-restart-spooler");
let stressRunning = false;
let evfPause = true;
let modelingLight = true;
let chargerOffInSession = true;
const btnBoothUnblock = document.getElementById("btn-booth-unblock");
const btnBoothBlock = document.getElementById("btn-booth-block");
const btnClearAll = document.getElementById("btn-clear-all");
const btnClearPrintQueue = document.getElementById("btn-clear-print-queue");
const btnClearPhotos = document.getElementById("btn-clear-photos");
const btnClearPrintJobs = document.getElementById("btn-clear-print-jobs");
const btnClearLogs = document.getElementById("btn-clear-logs");
const btnCameraPowerOn = document.getElementById("btn-camera-power-on");
const btnCameraPowerOff = document.getElementById("btn-camera-power-off");
const btnFlashPowerOn = document.getElementById("btn-flash-power-on");
const btnFlashPowerOff = document.getElementById("btn-flash-power-off");
const btnSysLock = document.getElementById("btn-sys-lock");
const btnSysTaskmgr = document.getElementById("btn-sys-taskmgr");
const btnSysKeyboard = document.getElementById("btn-sys-keyboard");
const btnAppRestart = document.getElementById("btn-app-restart");
const btnSysLogoff = document.getElementById("btn-sys-logoff");

let ws = null;
let currentState = "idle";
let startLocked = true;
let templateTimeout = null;
let liveViewStarted = false;
let currentSessionId = "";
let displayedQrUrl = "";
let dismissedQrSessionId = "";
let renderedTemplateSignature = "";
let photoChoiceTemplate = null;
let photoChoiceWithFrame = false;
// Multi-select basket. Keyed exactly like the backend keys a print item, so a
// framed and an unframed copy of the same photo stay separate entries.
let multiPrintAvailable = false;
let multiPrintMaxSheets = 0;
let multiSelectActive = false;
const printBasket = new Map();
let currentShootingPhotoIndex = 0;
let technicalEventActive = false;
let phonePrint = { enabled: true, event: "", telegram: "", vk: "" };
let phonePrintTimer = null;
let paymentState = { available: false, status: "idle", packages: [] };
let renderedPackages = "";
let highlightedPackage = 0;
let packageHighlightTimer = null;
let renderedPaymentQr = "";
let idleStartRequested = false;
const sessionLinks = new Map();

let poseExampleUrls = [];
let poseExamplesPerSide = 0;
let poseImagePreloaders = [];
let idlePoseGroups = [];
let shootingPosePool = [];
const shootingPoseSelections = new Map();
let renderedPoseSignature = "";
let poseIntroTimer = null;
let poseIntroRun = 0;

const IDLE_POSE_GROUP_COUNT = 2;

function startTemplateOrbField() {
    if (!templateHeroOrb || !templateHeroOrbCanvas) return;
    const context = templateHeroOrbCanvas.getContext("2d");
    if (!context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let lastDraw = 0;
    let staticFrameDrawn = false;

    const resize = () => {
        const nextWidth = Math.round(templateHeroOrb.clientWidth);
        const nextHeight = Math.round(templateHeroOrb.clientHeight);
        const nextRatio = Math.min(window.devicePixelRatio || 1, 2);
        if (nextWidth < 1 || nextHeight < 1) return false;

        const changed = nextWidth !== width
            || nextHeight !== height
            || nextRatio !== pixelRatio;
        if (!changed) return false;

        width = nextWidth;
        height = nextHeight;
        pixelRatio = nextRatio;
        templateHeroOrbCanvas.width = Math.round(width * pixelRatio);
        templateHeroOrbCanvas.height = Math.round(height * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        return true;
    };

    const gaussian = (x, y, centerX, centerY, sigma) => {
        const dx = x - centerX;
        const dy = y - centerY;
        return Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
    };

    const draw = (milliseconds) => {
        const time = milliseconds / 1000;
        const motionTime = time * 1.25;
        const spacing = width / 46;
        const halfWidth = width / 2;
        const halfHeight = height / 2;

        const firstX = width * (0.62 + 0.11 * Math.sin(motionTime * 0.72));
        const firstY = height * (0.62 + 0.12 * Math.cos(motionTime * 0.57));
        const firstSigma = width * (0.14 + 0.014 * Math.sin(motionTime * 0.83));
        const secondX = width * (0.72 + 0.09 * Math.cos(motionTime * 0.43 + 1.4));
        const secondY = height * (0.58 + 0.14 * Math.sin(motionTime * 0.67 + 0.8));
        const thirdX = width * (0.52 + 0.08 * Math.sin(motionTime * 0.51 + 2.4));
        const thirdY = height * (0.70 + 0.10 * Math.cos(motionTime * 0.74));

        context.clearRect(0, 0, width, height);
        context.fillStyle = "#173b29";

        for (let y = spacing / 2; y < height; y += spacing) {
            for (let x = spacing / 2; x < width; x += spacing) {
                const edgeX = (x - halfWidth) / halfWidth;
                const edgeY = (y - halfHeight) / halfHeight;
                if (edgeX * edgeX + edgeY * edgeY > 1) continue;

                const sampleX = x
                    + Math.sin(y * 0.013 + motionTime * 0.8) * width * 0.012;
                const sampleY = y
                    + Math.sin(x * 0.011 - motionTime * 0.65) * height * 0.01;
                const first = gaussian(
                    sampleX, sampleY, firstX, firstY, firstSigma,
                );
                const second = gaussian(
                    sampleX, sampleY, secondX, secondY, width * 0.105,
                );
                const third = gaussian(
                    sampleX, sampleY, thirdX, thirdY, width * 0.08,
                );
                const field = 1
                    - (1 - first) * (1 - second * 0.82) * (1 - third * 0.62);
                const texture = 0.96
                    + 0.07 * Math.sin(x * 0.018 + motionTime * 0.9)
                    * Math.sin(y * 0.016 - motionTime * 0.65);
                const strength = Math.max(0, Math.min(1, field * texture));
                const radius = spacing
                    * (0.025 + 0.075 * Math.pow(strength, 0.82));

                context.globalAlpha = 0.1 + strength * 0.38;
                context.beginPath();
                context.arc(x, y, radius, 0, Math.PI * 2);
                context.fill();
            }
        }
        context.globalAlpha = 1;
    };

    const frame = (now) => {
        if (screens.template.hidden || document.hidden) {
            staticFrameDrawn = false;
        } else {
            if (resize()) staticFrameDrawn = false;
            if (width > 0 && height > 0) {
                if (reducedMotion.matches) {
                    if (!staticFrameDrawn) {
                        draw(0);
                        staticFrameDrawn = true;
                    }
                } else if (now - lastDraw >= 1000 / 30) {
                    draw(now);
                    lastDraw = now;
                }
            }
        }
        requestAnimationFrame(frame);
    };

    reducedMotion.addEventListener?.("change", () => {
        staticFrameDrawn = false;
    });
    requestAnimationFrame(frame);
}

startTemplateOrbField();

function resetIdlePoseGroups() {
    idlePoseGroups = Array.from(
        { length: IDLE_POSE_GROUP_COUNT },
        () => [],
    );
    core.shuffledCopy(poseExampleUrls).forEach((url, index) => {
        idlePoseGroups[index % IDLE_POSE_GROUP_COUNT].push(url);
    });
}

function resetShootingPosePool() {
    shootingPosePool = core.shuffledCopy(poseExampleUrls);
    shootingPoseSelections.clear();
    renderedPoseSignature = "";
}

function takeShootingPoseSelection(photoIndex, count) {
    if (shootingPoseSelections.has(photoIndex)) {
        return shootingPoseSelections.get(photoIndex);
    }

    const selection = shootingPosePool.splice(0, count);
    shootingPoseSelections.set(photoIndex, selection);
    return selection;
}

function clearPoseIntro() {
    poseIntroRun++;
    clearTimeout(poseIntroTimer);
    poseIntroTimer = null;
    poseIntro.querySelectorAll(".pose-intro-card").forEach(card => {
        card.getAnimations().forEach(animation => animation.cancel());
    });
    poseIntroCards.replaceChildren();
    poseIntro.classList.remove("moving");
    poseIntro.hidden = true;
    Object.values(poseRails).forEach(rail => {
        rail.querySelectorAll(".pose-card-target").forEach(card => {
            card.classList.remove("pose-card-target");
        });
    });
}

function showPoseIntro(urls, delayMs, holdMs, fadeInMs) {
    clearPoseIntro();
    const targets = [
        ...poseRails.left.querySelectorAll(".pose-card"),
        ...poseRails.right.querySelectorAll(".pose-card"),
    ];
    if (!urls.length || targets.length !== urls.length) return;

    const run = poseIntroRun;
    const cards = urls.map(url => {
        const card = document.createElement("img");
        card.className = "pose-intro-card";
        card.src = url;
        card.alt = "";
        card.draggable = false;
        card.decoding = "async";
        return card;
    });
    targets.forEach(card => card.classList.add("pose-card-target"));
    poseIntroCards.replaceChildren(...cards);
    poseIntro.style.animationDuration = `${fadeInMs}ms`;

    const moveToRails = () => {
        if (run !== poseIntroRun) return;
        poseIntro.classList.add("moving");
        const animations = cards.map((card, index) => {
            const from = card.getBoundingClientRect();
            const to = targets[index].getBoundingClientRect();
            if (!from.width || !from.height || !to.width || !to.height) {
                return null;
            }
            const x = to.left + to.width / 2 - from.left - from.width / 2;
            const y = to.top + to.height / 2 - from.top - from.height / 2;
            const scale = Math.min(to.width / from.width, to.height / from.height);
            return card.animate([
                { transform: "translate3d(0, 0, 0) scale(1)" },
                { transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})` },
            ], {
                duration: POSE_INTRO_MOVE_MS,
                easing: "cubic-bezier(0.22, 0.75, 0.25, 1)",
                fill: "forwards",
            });
        }).filter(Boolean);

        if (!animations.length) {
            clearPoseIntro();
            return;
        }
        Promise.all(animations.map(animation => animation.finished)).then(() => {
            if (run === poseIntroRun) clearPoseIntro();
        }).catch(() => {});
    };

    poseIntroTimer = setTimeout(() => {
        if (run !== poseIntroRun) return;
        poseIntro.hidden = false;
        poseIntroTimer = setTimeout(moveToRails, holdMs);
    }, delayMs);
}

function renderIdlePoseBackdrop() {
    if (!idlePoseField) return;
    const hidden = !poseExampleUrls.length;
    idlePoseField.hidden = hidden;
    if (hidden) {
        idlePoseRows.forEach(row => row.replaceChildren());
        return;
    }

    const sequenceCopies = 6;
    const centralRowStart = Math.max(
        0,
        Math.floor((idlePoseRows.length - IDLE_POSE_GROUP_COUNT) / 2),
    );
    idlePoseRows.forEach((row, rowIndex) => {
        const groupIndex = (
            (rowIndex - centralRowStart) % IDLE_POSE_GROUP_COUNT
            + IDLE_POSE_GROUP_COUNT
        ) % IDLE_POSE_GROUP_COUNT;
        const group = idlePoseGroups[groupIndex]?.length
            ? idlePoseGroups[groupIndex]
            : poseExampleUrls;
        const configuredOffset = Math.floor(Number(row.dataset.poseOffset)) || 0;
        const startIndex = configuredOffset % group.length;
        const urls = Array.from({ length: group.length }, (_, index) => (
            group[(startIndex + index) % group.length]
        ));
        const track = document.createElement("div");
        track.className = "idle-pose-track";
        for (let copyIndex = 0; copyIndex < sequenceCopies; copyIndex++) {
            const sequence = document.createElement("div");
            sequence.className = "idle-pose-sequence";
            urls.forEach(url => {
                const image = document.createElement("img");
                image.className = "idle-pose-tile";
                image.src = url;
                image.alt = "";
                image.draggable = false;
                image.decoding = "async";
                sequence.appendChild(image);
            });
            track.appendChild(sequence);
        }
        row.replaceChildren(track);
    });
}

// A basket keeps the printer busy well past the done screen, so the guest is
// told how many sheets are still coming instead of leaving after the first one.
function renderDoneTitle(data = {}) {
    const sheets = Math.floor(Number(data.print_sheets));
    doneTitle.textContent = Number.isFinite(sheets) && sheets > 1
        ? `Печатаем ${sheets} ${core.sheetWord(sheets)}…`
        : "Идёт печать";
}

// Tiles are rebuilt only when the configured packages change, so the running
// highlight is not restarted by every state message.
function renderIdlePackages(packages) {
    const signature = JSON.stringify(packages);
    if (signature === renderedPackages) return;
    renderedPackages = signature;
    // The discount compares a package with the priciest session on offer.
    const dearest = Math.max(...packages.map(pack => pack.price / pack.sessions), 0);
    idlePackages.replaceChildren(...packages.map(pack => {
        const tile = idlePackageTemplate.content.firstElementChild.cloneNode(true);
        const discount = dearest > 0
            ? Math.round((1 - pack.price / pack.sessions / dearest) * 100)
            : 0;
        const save = tile.querySelector(".idle-package-save");
        save.hidden = discount <= 0;
        save.textContent = `−${discount}%`;
        tile.querySelector(".idle-package-name").textContent =
            `${pack.sessions} ${core.sessionWord(pack.sessions)}`;
        tile.querySelector(".idle-package-amount").textContent =
            pack.price.toLocaleString("ru-RU");
        tile.addEventListener("click", () => buyPackage(pack.sessions));
        return tile;
    }));
    highlightedPackage = 0;
}

// One tile at a time carries the highlight, so a guest who is not looking at
// the screen still sees the row is meant to be pressed.
function showIdleHighlight() {
    const tiles = [...idlePackages.children];
    tiles.forEach((tile, index) => tile.classList.toggle(
        "is-highlighted",
        tiles.length > 1 && index === highlightedPackage % tiles.length,
    ));
}

function moveIdleHighlight(active) {
    if (!active) {
        clearInterval(packageHighlightTimer);
        packageHighlightTimer = null;
        [...idlePackages.children].forEach(
            tile => tile.classList.remove("is-highlighted"));
        return;
    }
    if (packageHighlightTimer === null) {
        packageHighlightTimer = setInterval(() => {
            highlightedPackage += 1;
            showIdleHighlight();
        }, PACKAGE_HIGHLIGHT_STEP_MS);
    }
    showIdleHighlight();
}

function syncTechnicalEvent(data = {}) {
    if (typeof data.technical_event_active === "boolean") {
        technicalEventActive = data.technical_event_active;
    }
}

function closePhonePrint() {
    phonePrintScreen.hidden = true;
    clearTimeout(phonePrintTimer);
    phonePrintTimer = null;
}

function renderPhonePrint() {
    btnPhonePrint.textContent = `Печать с телефона: ${phonePrint.enabled ? "ВКЛ" : "ВЫКЛ"}`;
    const available = currentState === "idle" && !technicalEventActive
        && phonePrint.enabled && phonePrint.telegram && phonePrint.vk
        && typeof qrcode === "function";
    phonePrintButton.hidden = !available;
    if (!available) closePhonePrint();
}

function syncEvfPause(data = {}) {
    if (typeof data.evf_pause !== "boolean") return;
    evfPause = data.evf_pause;
    if (btnEvfPause) btnEvfPause.textContent = `Просмотр на съёмке: ${evfPause ? "пауза" : "всегда"}`;
}

function syncModelingLight(data = {}) {
    if (typeof data.modeling_light !== "boolean") return;
    modelingLight = data.modeling_light;
    if (btnModelingLight) btnModelingLight.textContent = `Модельный свет: ${modelingLight ? "ВКЛ" : "ВЫКЛ"}`;
}

function syncChargerSession(data = {}) {
    if (typeof data.charger_off_in_session !== "boolean") return;
    chargerOffInSession = data.charger_off_in_session;
    if (btnChargerSession) {
        btnChargerSession.textContent = `Зарядка в сессии: ${chargerOffInSession ? "ВЫКЛ" : "идёт"}`;
    }
}

function syncPhonePrint(data = {}) {
    if (!data.phone_print) return;
    const next = data.phone_print;
    if (next.event !== phonePrint.event || next.telegram !== phonePrint.telegram
            || next.vk !== phonePrint.vk) {
        closePhonePrint();
    }
    phonePrint = next;
    renderPhonePrint();
}

function openPhonePrint() {
    if (phonePrintButton.hidden) return;
    try {
        for (const [element, url] of [
            [phonePrintTelegram, phonePrint.telegram],
            [phonePrintVk, phonePrint.vk],
        ]) {
            const qr = qrcode(0, "M");
            qr.addData(url);
            qr.make();
            element.innerHTML = qr.createSvgTag(8);
        }
    } catch (error) {
        console.error("Could not render phone print QR codes", error);
        return;
    }
    phonePrintScreen.hidden = false;
    clearTimeout(phonePrintTimer);
    phonePrintTimer = setTimeout(closePhonePrint, 30000);
}

phonePrintButton.addEventListener("click", openPhonePrint);
phonePrintClose.addEventListener("click", closePhonePrint);

function renderPoseExamples(
    photoIndex = 0,
    introDelayMs = 0,
    introHoldMs = 0,
    introFadeInMs = 0,
) {
    const parsedIndex = Number(photoIndex);
    const safeIndex = Number.isFinite(parsedIndex)
        ? Math.max(0, Math.floor(parsedIndex))
        : 0;
    const imagesPerShot = poseExamplesPerSide * 2;
    if (!imagesPerShot || !poseExampleUrls.length) return;

    const selectedUrls = takeShootingPoseSelection(safeIndex, imagesPerShot);
    const signature = `${safeIndex}:${poseExamplesPerSide}:${selectedUrls.join("\n")}`;
    if (signature !== renderedPoseSignature) {
        clearPoseIntro();
        renderedPoseSignature = signature;

        Object.entries(poseRails).forEach(([side, rail]) => {
            const sideOffset = side === "left" ? 0 : poseExamplesPerSide;
            const cards = selectedUrls
                .slice(sideOffset, sideOffset + poseExamplesPerSide)
                .map((url, index) => {
                    const card = document.createElement("img");
                    card.className = "pose-card";
                    card.src = url;
                    card.alt = `Пример позы ${sideOffset + index + 1}`;
                    card.draggable = false;
                    card.decoding = "async";
                    return card;
                });
            rail.replaceChildren(...cards);
        });
    }
    if (introHoldMs > 0) {
        showPoseIntro(selectedUrls, introDelayMs, introHoldMs, introFadeInMs);
    }
}

function configurePoseExamples(cfg) {
    poseExampleUrls = Array.isArray(cfg.pose_example_urls)
        ? cfg.pose_example_urls.filter(url => typeof url === "string" && url)
        : [];
    poseImagePreloaders = poseExampleUrls.map(url => {
        const image = new Image();
        image.decoding = "async";
        image.src = url;
        return image;
    });
    resetIdlePoseGroups();
    resetShootingPosePool();
    const configuredCount = Math.floor(Number(cfg.pose_examples_per_side));
    poseExamplesPerSide = Number.isFinite(configuredCount)
        ? Math.max(0, configuredCount)
        : 2;
    const layoutCount = Math.max(1, poseExamplesPerSide);
    const gapVh = 0.8;
    document.documentElement.style.setProperty(
        "--pose-card-max-height",
        `calc((100% - ${(layoutCount - 1) * gapVh}vh) / ${layoutCount})`,
    );
    const hidden = !poseExamplesPerSide || !poseExampleUrls.length;
    Object.values(poseRails).forEach(rail => {
        rail.hidden = hidden;
        if (hidden) rail.replaceChildren();
    });
    if (!hidden) renderPoseExamples(currentShootingPhotoIndex);
    renderIdlePoseBackdrop();
}

// --- WebSocket ---
let wsReconnectTimer = null;
function connect() {
    if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) return;
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    ws = new WebSocket(`${proto}//${location.host}/ws`);

    ws.onmessage = (e) => {
        handleMessage(JSON.parse(e.data));
    };

    ws.onclose = () => {
        idleStartRequested = false;
        renderIdlePayment();
        clearTimeout(wsReconnectTimer);
        wsReconnectTimer = setTimeout(connect, 1000);
    };
    ws.onerror = () => ws.close();
}

// State sync — catch missed WS messages
if (!previewMode) {
    setInterval(() => {
        fetch(`/api/state?frontend=${currentState}`).then(r => r.json()).then(s => {
            if (s.state !== currentState) {
                console.warn(`State desync: frontend=${currentState} backend=${s.state}, fixing`);
                switchScreen(s.state, s);
            } else {
                syncStartLock(s);
                syncTechnicalEvent(s);
                syncPhonePrint(s);
                syncEvfPause(s);
                syncModelingLight(s);
                syncChargerSession(s);
                syncPayment(s);
                syncSessionContext(s.state, s);
                if (s.state === "template_select") {
                    syncMultiPrintConfig(s);
                    renderTemplateOptions(s.templates);
                }
                refreshQr();
            }
        }).catch(() => {});
    }, 1000);
}

function send(msg) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(msg));
    return true;
}

// --- Sound ---
let audioCtx = null;
function beep(freq, duration) {
    if (!audioCtx) audioCtx = new AudioContext();
    // Until someone touches the screen the context stays suspended. A presenter
    // keypress counts as user activation, so its first beep is audible too.
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration / 1000);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration / 1000);
}

// --- QR modal ---
function renderQrCodes(url) {
    if (!config.show_qr || !url || typeof qrcode === "undefined") return;
    if (displayedQrUrl !== url) {
        const qr = qrcode(0, "M");
        qr.addData(url);
        qr.make();
        const markup = qr.createSvgTag(8);
        qrModalCode.innerHTML = markup;
        resultQrCode.innerHTML = markup;
        displayedQrUrl = url;
    }
    return true;
}

function showQrModal(url, text) {
    if (!renderQrCodes(url)) return;
    qrModalText.textContent = text;
    qrModal.hidden = false;
}

function hideQrModal() {
    qrModal.hidden = true;
}

function showResultQr(url) {
    if (!renderQrCodes(url)) return;
    resultQrPanel.hidden = false;
}

function hideResultQr() {
    resultQrPanel.hidden = true;
}

qrModalClose.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    dismissedQrSessionId = currentSessionId;
    hideQrModal();
});

function syncSessionContext(state, data = {}) {
    const sessionId = typeof data.session_id === "string" ? data.session_id : "";
    if (sessionId) {
        if (sessionId !== currentSessionId) {
            currentSessionId = sessionId;
            resetShootingPosePool();
            sessionLinks.clear();
            displayedQrUrl = "";
            dismissedQrSessionId = "";
            hideQrModal();
            hideResultQr();
        }
        if (data.session_link) sessionLinks.set(sessionId, data.session_link);
    }
}

function refreshQr() {
    const url = sessionLinks.get(currentSessionId);
    const presentation = core.qrPresentation(currentState, {
        available: Boolean(config.show_qr && url
            && typeof qrcode !== "undefined"),
        dismissed: dismissedQrSessionId === currentSessionId,
    });
    if (!presentation.modal && !presentation.result) {
        hideQrModal();
        hideResultQr();
        return;
    }

    if (presentation.result) {
        showResultQr(url);
    } else {
        hideResultQr();
    }

    if (!presentation.modal) {
        hideQrModal();
        return;
    }
    showQrModal(url, "ФОТО И ВИДЕО С ПОСЛЕДНЕЙ СЪЕМКИ ЗАГРУЖАЮТСЯ СЮДА");
}

// --- Message handler ---
function handleMessage(msg) {
    switch (msg.type) {
        case "state":
            switchScreen(msg.state, msg);
            break;
        case "session_link":
            if (msg.session_id && msg.url) {
                sessionLinks.set(msg.session_id, msg.url);
                refreshQr();
            }
            break;
        case "template_timer":
            if (currentState === "template_select" && !templateSkip.disabled) {
                startTemplateTimer(msg.timeout ?? templateTimerSeconds);
            }
            break;
        case "countdown":
            showCountdown(msg.value);
            if (msg.beep) beep(440 + (msg.beep_index ?? 0) * 110, 500);
            break;
        case "flash":
            if (msg.beep !== false) beep(880, 500);
            const flashEl = document.getElementById("flash-overlay");
            flashEl.style.opacity = "1";
            setTimeout(() => flashEl.style.opacity = "0", 150);
            break;
        case "error":
            console.error("Server:", msg.message);
            const errDiv = document.createElement("div");
            errDiv.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.9);display:flex;align-items:center;justify-content:center;font-size:3vw;z-index:999;color:#f55";
            errDiv.textContent = msg.message;
            document.body.appendChild(errDiv);
            setTimeout(() => errDiv.remove(), 3000);
            break;
    }
}

// --- Screen management ---
const tapPrompt = document.querySelector(".tap-prompt");
let sessionStarting = false;

function syncStartLock(data = {}) {
    if (typeof data.start_locked !== "boolean") return;
    startLocked = data.start_locked;
}

function syncPayment(data = {}) {
    if (data.payment) paymentState = data.payment;
    renderIdlePayment();
}

function renderIdlePayment() {
    const packages = technicalEventActive && Array.isArray(paymentState.packages)
        ? paymentState.packages : [];
    const online = previewMode || ws?.readyState === WebSocket.OPEN;
    const status = technicalEventActive ? paymentState.status : "idle";
    const busy = ["creating", "pending", "waiting_for_capture"].includes(status);
    const success = status === "succeeded";
    const visible = status !== "idle" && currentState === "idle";
    // Buying and shooting are separate: one payment at a time, and a paid
    // allowance can still be topped up while НАЧАТЬ stays available.
    const canBuy = online && paymentState.available && !busy && status !== "review";
    renderIdlePackages(packages);
    idlePackages.hidden = packages.length === 0 || currentState !== "idle";
    [...idlePackages.children].forEach(tile => { tile.disabled = !canBuy; });
    moveIdleHighlight(!idlePackages.hidden && canBuy);
    const hero = idlePackages.closest(".idle-hero-wrap");
    hero.classList.toggle("has-packages", !idlePackages.hidden);
    idleStartButton.disabled = !online || idleStartRequested || startLocked;
    tapLockStatus.hidden = !startLocked || (packages.length > 0 && paymentState.available);
    tapLockStatus.textContent = technicalEventActive && !paymentState.available
        ? "Оплата временно недоступна" : "(ЗАБЛОКИРОВАНО)";
    idlePayment.hidden = !visible;
    hero.classList.toggle("payment-active", visible);
    paymentSuccessIcon.hidden = !success;
    paymentStartButton.hidden = !success;
    paymentStartButton.disabled = idleStartButton.disabled;
    paymentQr.hidden = !busy;
    // waiting_for_capture means the bank app has already paid: nothing to cancel.
    paymentCancelButton.hidden = !["creating", "pending"].includes(status);
    paymentCancelButton.disabled = !online;

    const titles = {
        creating: "Готовим QR-код…",
        pending: `Оплатите ${Number(paymentState.amount).toLocaleString("ru-RU")} ₽`,
        waiting_for_capture: "Проверяем оплату…",
        succeeded: "Оплата прошла!",
        review: "Нужна помощь администратора",
    };
    const hints = {
        creating: "Это займёт несколько секунд",
        pending: "Сканируйте в приложении банка",
        waiting_for_capture: "Дождитесь подтверждения",
        succeeded: "Чтобы начать, нажмите «Начать»",
        review: "Обратитесь к администратору",
    };
    paymentTitle.textContent = titles[status] || "";
    paymentHint.textContent = !online && visible ? "Восстанавливаем соединение…"
        : [paymentState.message || hints[status] || "",
           busy ? "Ждёте слишком долго? Позовите администратора" : ""]
            .filter(Boolean).join("\n");

    // An empty box is the loader, so the next payment never shows an old code.
    const qrUrl = status === "pending" ? paymentState.qr || "" : "";
    if (qrUrl !== renderedPaymentQr) {
        paymentQr.replaceChildren();
        renderedPaymentQr = "";
        if (qrUrl) {
            try {
                const qr = qrcode(0, "M");
                qr.addData(qrUrl);
                qr.make();
                // No margin of its own: the white box around it is the quiet zone.
                paymentQr.innerHTML = qr.createSvgTag(8, 0);
                renderedPaymentQr = qrUrl;
            } catch (error) {
                console.error("Could not render payment QR", error);
                paymentHint.textContent = "Не удалось показать QR-код. Обратитесь к администратору";
            }
        }
    }
    refreshIdleExplainer();
}

function setLiveView(active) {
    if (active === liveViewStarted) return;
    liveViewStarted = active;
    if (active) {
        liveView.src = previewMode ? previewController.liveViewUrl : "/live";
    } else {
        liveView.removeAttribute("src");
    }
}

function switchScreen(state, data = {}) {
    syncStartLock(data);
    syncTechnicalEvent(data);
    syncPhonePrint(data);
    syncEvfPause(data);
    syncModelingLight(data);
    syncChargerSession(data);
    if (state !== "idle") closePhonePrint();
    if (data.payment) paymentState = data.payment;
    syncSessionContext(state, data);

    // First countdown of a new session — delay screen switch, animate tap prompt
    if (state === "countdown" && data.photo_index === 0 && !sessionStarting) {
        sessionStarting = true;
        setLiveView(true); // connect to /live in background while animating
        hideQrModal();
        tapPrompt.classList.add("exiting");
        const warmup = (config.live_view_warmup ?? 0.3) * 1000;
        setTimeout(() => {
            sessionStarting = false;
            tapPrompt.classList.remove("exiting");
            _doSwitch(state, data);
        }, warmup);
        return;
    }

    _doSwitch(state, data);
}

function _doSwitch(state, data) {
    const previousState = currentState;
    currentState = state;
    idleStartRequested = false;
    renderIdlePayment();
    renderPhonePrint();
    if (state === "idle" && previousState !== "idle") {
        resetIdlePoseGroups();
        renderIdlePoseBackdrop();
    }
    Object.values(screens).forEach((s) => (s.hidden = true));

    const key = core.screenForState(state);
    if (key && screens[key]) screens[key].hidden = false;
    setIdleExplainer(key === "idle");
    setLiveView(key === "shooting");
    if (key !== "shooting") clearPoseIntro();
    if (key === "done") renderDoneTitle(data);

    if (key === "no_camera") {
        const searching = state === "camera_searching";
        cameraStatusTitle.textContent = searching
            ? "ИЩЕМ КАМЕРУ…"
            : "КАМЕРА НЕДОСТУПНА";
        cameraStatusSubtitle.textContent = searching
            ? "Пытаемся восстановить связь с камерой, подождите…"
            : "";
    }

    if (state === "countdown" || state === "shooting") {
        const photoIndex = data.photo_index ?? 0;
        currentShootingPhotoIndex = photoIndex;
        const idx = photoIndex + 1;
        photoCounter.textContent = `${idx} / ${data.total ?? 4}`;
        const firstPhoto = Number(photoIndex) === 0;
        const introHoldMs = firstPhoto
            ? 0
            : data.test_session
                ? TEST_POSE_INTRO_HOLD_MS
                : POSE_INTRO_HOLD_MS;
        renderPoseExamples(
            photoIndex,
            NEXT_POSE_INTRO_DELAY_MS,
            introHoldMs,
            NEXT_POSE_INTRO_FADE_IN_MS,
        );
    }

    // New session — hide QR
    if (state === "countdown" && data.photo_index === 0) {
        hideQrModal();
        hideResultQr();
    }

    if (state === "template_select") {
        templateSkip.disabled = false;
        syncMultiPrintConfig(data);
        renderTemplateOptions(data.templates);
        startTemplateTimer(data.timeout ?? config.template_select_timeout ?? 5);
    } else {
        clearInterval(templateTimeout);
        setTemplateTimerText("");
        resetTemplateSelection();
    }

    refreshQr();
}

// --- Countdown ---
function showCountdown(value) {
    countdownNum.textContent = value;
    countdownNum.classList.add("visible");
    countdownNum.style.transform = "scale(1.3)";
    setTimeout(() => { countdownNum.style.transform = "scale(1)"; }, 100);
    setTimeout(() => { countdownNum.classList.remove("visible"); }, 800);
}

// --- Template selection ---

function lockTemplateSelection() {
    closePhotoViewer();
    clearInterval(templateTimeout);
    setTemplateTimerText("");
    templateSkip.disabled = true;
    templateMulti.disabled = true;
    templatePrint.disabled = true;
    templateOptions.querySelectorAll("button").forEach((item) => {
        item.disabled = true;
    });
    photoChoiceOptions.querySelectorAll("button").forEach((item) => {
        item.disabled = true;
    });
    frameOn.disabled = true;
    frameOff.disabled = true;
}

// --- Multi-select basket ---
// One entry per distinct sheet layout. The key matches what the backend treats
// as one print item, so a framed and an unframed copy of the same photo are
// separate entries and identical taps only raise a counter.
function basketTotal() {
    let total = 0;
    printBasket.forEach((entry) => { total += entry.copies; });
    return total;
}

function basketCopies(item) {
    return printBasket.get(core.printItemKey(item))?.copies ?? 0;
}

function adjustBasket(item, delta) {
    // templateSkip.disabled marks a locked-in selection: the choice is already
    // sent, so the basket must not change any more.
    if (!multiSelectActive || templateSkip.disabled) return;
    const key = core.printItemKey(item);
    const current = basketCopies(item);
    // The cap counts physical sheets, so it is checked against the whole
    // basket and not against one tile.
    const next = core.nextBasketCopies(
        current,
        delta,
        basketTotal(),
        multiPrintMaxSheets,
    );
    if (next === current) return;
    if (next === 0) {
        printBasket.delete(key);
    } else {
        printBasket.set(key, { ...item, copies: next });
    }
    renderBasket();
}

function renderBasket() {
    const total = basketTotal();
    const full = total >= multiPrintMaxSheets;
    templateOptions.querySelectorAll(".print-badge").forEach((badge) => {
        const item = badge.printItem;
        if (!item) return;
        applyBadgeState(badge, basketCopies(item), full);
    });
    photoChoiceOptions.querySelectorAll(".print-badge").forEach((badge) => {
        const item = badge.printItem;
        if (!item) return;
        applyBadgeState(badge, basketCopies(item), full);
    });
    templatePrintCount.textContent = total;
    // A locked-in selection must stay locked: the once-per-second state poll
    // re-renders this screen and must not hand the button back.
    templatePrint.disabled = total === 0 || templateSkip.disabled;
}

function applyBadgeState(badge, copies, full) {
    badge.querySelector(".print-badge-count").textContent = copies;
    badge.classList.toggle("empty", copies === 0);
    const locked = templateSkip.disabled;
    badge.querySelector(".print-badge-minus").disabled = locked || copies === 0;
    badge.querySelector(".print-badge-plus").disabled = locked || full;
}

function createPrintBadge(item) {
    const badge = document.createElement("div");
    badge.className = "print-badge empty";
    badge.printItem = item;

    const minus = document.createElement("button");
    minus.type = "button";
    minus.className = "print-badge-minus";
    minus.textContent = "−";
    minus.setAttribute("aria-label", "Убрать один отпечаток");

    const count = document.createElement("span");
    count.className = "print-badge-count";
    count.textContent = "0";

    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "print-badge-plus";
    plus.textContent = "+";
    plus.setAttribute("aria-label", "Добавить один отпечаток");

    minus.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        adjustBasket(item, -1);
    });
    plus.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        adjustBasket(item, 1);
    });

    badge.append(minus, count, plus);
    return badgeLayer(badge);
}

// The counter belongs over the middle of the preview image, not of the whole
// tile: a tile may also carry a caption below the preview, which would push a
// tile-centred badge off the photo.
function badgeLayer(badge) {
    const layer = document.createElement("div");
    layer.className = "print-badge-layer";
    layer.appendChild(badge);
    return layer;
}

function syncMultiPrintConfig(data = {}) {
    multiPrintAvailable = data.multi_print === true;
    const configuredMax = Math.floor(Number(data.multi_print_max_sheets));
    multiPrintMaxSheets = Number.isFinite(configuredMax)
        ? Math.max(1, configuredMax)
        : 1;
    templateMulti.hidden = !multiPrintAvailable;
    // The state poll re-runs this every second, so a locked-in selection must
    // not get its controls back.
    templateMulti.disabled = templateSkip.disabled;
}

function setMultiSelect(active) {
    multiSelectActive = active === true && multiPrintAvailable;
    screens.template.classList.toggle("multi-select", multiSelectActive);
    templateMulti.setAttribute("aria-pressed", String(multiSelectActive));
    templateMulti.setAttribute(
        "aria-label",
        `${multiSelectActive ? "Выключить" : "Включить"} режим «Несколько копий»`,
    );
    templatePrint.hidden = !multiSelectActive;
    // Leaving the mode drops the basket: a hidden selection that still prints
    // would be impossible for the guest to check.
    if (!multiSelectActive) printBasket.clear();
    renderBasket();
}

templateMulti.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (currentState !== "template_select" || templateMulti.disabled) return;
    setMultiSelect(!multiSelectActive);
});

templatePrint.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (currentState !== "template_select" || templatePrint.disabled) return;
    const items = [...printBasket.values()].map((entry) => ({
        template: entry.template,
        photo_index: entry.photo_index ?? null,
        with_frame: entry.with_frame,
        copies: entry.copies,
    }));
    if (!items.length) return;
    if (!send({ type: "select_template", items })) return;
    lockTemplateSelection();
});

templateSkip.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (currentState !== "template_select" || !send({ type: "skip_print" })) return;
    lockTemplateSelection();
});

function renderTemplateOptions(options) {
    if (!Array.isArray(options)) return;
    const signature = JSON.stringify(options.map((option) => [
        option.name,
        option.label,
        option.preview_url,
        option.photo_choice === true,
        Array.isArray(option.photo_previews)
            ? option.photo_previews.map((preview) => [
                preview.photo_index,
                preview.with_frame_url,
                preview.without_frame_url,
                preview.original_url,
            ])
            : [],
    ]));
    if (signature === renderedTemplateSignature) return;

    renderedTemplateSignature = signature;
    resetPhotoChoice();
    templateOptions.replaceChildren();
    const photoChoice = options.find((option) => (
        option?.photo_choice === true
        && typeof option.name === "string"
        && Array.isArray(option.photo_previews)
        && option.photo_previews.length > 0
    ));
    options.forEach((option) => {
        if (option?.photo_choice === true) return;
        if (!option || typeof option.name !== "string"
                || typeof option.preview_url !== "string") return;

        const label = typeof option.label === "string" && option.label
            ? option.label
            : option.name;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "template-btn";

        const preview = document.createElement("img");
        preview.className = "template-preview";
        preview.src = option.preview_url;
        preview.alt = label;
        preview.draggable = false;

        const caption = document.createElement("span");
        caption.className = "template-caption";
        const captionLabel = document.createElement("span");
        captionLabel.className = "template-caption-label";
        captionLabel.textContent = label;
        // Every sheet is 10×15; the strips sheet is cut into two 5×15 strips.
        const size = document.createElement("span");
        size.className = "print-size";
        size.textContent = option.name === "strips" ? "5×15\u00a0см" : "10×15\u00a0см";
        caption.append(captionLabel, size);
        button.append(preview, caption);
        // A badge holds its own buttons, so it must be a sibling of the tile
        // button rather than a child: nested buttons are invalid HTML.
        const printItem = {
            template: option.name,
            photo_index: null,
            with_frame: true,
        };
        const tile = document.createElement("div");
        tile.className = "template-tile";
        tile.appendChild(button);
        tile.appendChild(createPrintBadge(printItem));
        button.addEventListener("click", () => {
            if (multiSelectActive) {
                adjustBasket(printItem, 1);
                return;
            }
            if (!send({ type: "select_template", template: option.name })) return;
            lockTemplateSelection();
        });
        templateOptions.appendChild(tile);
    });
    configurePhotoViewer(options);
    if (photoChoice) {
        showPhotoChoice(photoChoice);
    } else {
        renderBasket();
    }
}

// The frame default lives in config_app.json, so backend and frontend cannot
// drift apart. Missing config keeps the plain photo first.
function defaultWithFrame() {
    return core.defaultWithFrame(config);
}

function resetPhotoChoice() {
    photoChoiceTemplate = null;
    photoChoiceWithFrame = defaultWithFrame();
    photoChoicePanel.hidden = true;
    photoChoiceOptions.replaceChildren();
    updateFrameSegments();
}

function resetTemplateSelection() {
    renderedTemplateSignature = "";
    closePhotoViewer();
    viewerFrames = [];
    resetPhotoChoice();
    templateOptions.replaceChildren();
    printBasket.clear();
    multiSelectActive = false;
    screens.template.classList.remove("multi-select");
    templateMulti.setAttribute("aria-pressed", "false");
    templateMulti.setAttribute("aria-label", "Включить режим «Несколько копий»");
    templateMulti.hidden = true;
    templatePrint.hidden = true;
    templatePrint.disabled = true;
    templatePrintCount.textContent = "0";
}

function showPhotoChoice(option) {
    photoChoiceTemplate = option;
    photoChoiceWithFrame = defaultWithFrame();
    photoChoicePanel.hidden = false;
    updateFrameSegments();
    renderPhotoChoices();
}

function updateFrameSegments() {
    frameOn.classList.toggle("active", photoChoiceWithFrame);
    frameOff.classList.toggle("active", !photoChoiceWithFrame);
    frameOn.setAttribute("aria-pressed", String(photoChoiceWithFrame));
    frameOff.setAttribute("aria-pressed", String(!photoChoiceWithFrame));
    frameOn.disabled = photoChoiceTemplate === null;
    frameOff.disabled = photoChoiceTemplate === null;
}

function renderPhotoChoices() {
    photoChoiceOptions.replaceChildren();
    if (!photoChoiceTemplate) return;

    photoChoiceTemplate.photo_previews.forEach((choice, position) => {
        const photoNumber = choice.photo_index + 1;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "photo-choice-btn";
        button.setAttribute("aria-label", `Напечатать фото ${photoNumber}`);

        const preview = document.createElement("img");
        preview.src = photoChoiceWithFrame
            ? choice.with_frame_url
            : choice.without_frame_url;
        preview.alt = `Фото ${photoNumber}`;
        preview.draggable = false;

        const number = document.createElement("span");
        number.className = "photo-choice-expand-number";
        number.textContent = photoNumber;
        button.appendChild(preview);

        const expand = document.createElement("button");
        expand.type = "button";
        expand.className = "photo-choice-expand";
        expand.setAttribute("aria-label", `Увеличить фото ${photoNumber}`);
        expand.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"
                 focusable="false">
                <path d="M8 8 4 4m0 0h4M4 4v4M16 8l4-4m0 0h-4m4 0v4M8 16l-4 4m0 0v-4m0 4h4M16 16l4 4m0 0v-4m0 4h-4"
                      stroke="currentColor" stroke-width="1.9"
                      stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`;
        expand.appendChild(number);
        expand.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            openPhotoViewer(position);
        });
        const printItem = {
            template: photoChoiceTemplate.name,
            photo_index: choice.photo_index,
            with_frame: photoChoiceWithFrame,
        };
        button.addEventListener("click", () => {
            if (multiSelectActive) {
                adjustBasket(printItem, 1);
                return;
            }
            const sent = send({
                type: "select_template",
                template: photoChoiceTemplate.name,
                photo_index: choice.photo_index,
                with_frame: photoChoiceWithFrame,
            });
            if (sent) lockTemplateSelection();
        });
        const tile = document.createElement("div");
        tile.className = "photo-choice-tile";
        tile.append(button, expand, createPrintBadge(printItem));
        photoChoiceOptions.appendChild(tile);
    });
    renderBasket();
}

frameOn.addEventListener("click", () => {
    photoChoiceWithFrame = true;
    updateFrameSegments();
    renderPhotoChoices();
});

frameOff.addEventListener("click", () => {
    photoChoiceWithFrame = false;
    updateFrameSegments();
    renderPhotoChoices();
});

// --- Fullscreen photo viewer ---
// Frames come from the photo_choice template: it is the only one that produces
// per-photo previews, and those previews are what makes the viewer open
// instantly. Without such a template the magnifier stays hidden.
let viewerFrames = [];
let viewerIndex = 0;

function showViewerFrame(index) {
    if (!viewerFrames.length) return;
    viewerIndex = core.wrappedIndex(index, viewerFrames.length);
    const frame = viewerFrames[viewerIndex];
    // Every frame starts unzoomed, so a leftover pan cannot hide the new photo.
    resetViewerTransform();

    // Show the cached preview immediately, then swap in the original once it
    // has decoded. Only one full-size bitmap is ever held.
    photoViewerImage.src = frame.previewUrl;
    photoViewerImage.alt = `Кадр ${viewerIndex + 1}`;
    if (frame.originalUrl) {
        const original = new Image();
        original.decoding = "async";
        original.onload = () => {
            if (!photoViewer.hidden && viewerFrames[viewerIndex] === frame) {
                photoViewerImage.src = frame.originalUrl;
            }
        };
        original.src = frame.originalUrl;
    }
    photoViewerThumbs.querySelectorAll("button").forEach((thumb, position) => {
        thumb.classList.toggle("active", position === viewerIndex);
        thumb.setAttribute("aria-current", String(position === viewerIndex));
    });
}

function renderViewerThumbs() {
    photoViewerThumbs.replaceChildren();
    viewerFrames.forEach((frame, position) => {
        const thumb = document.createElement("button");
        thumb.type = "button";
        thumb.className = "photo-viewer-thumb";
        thumb.setAttribute("aria-label", `Кадр ${position + 1}`);
        const image = document.createElement("img");
        image.src = frame.previewUrl;
        image.alt = "";
        image.draggable = false;
        thumb.appendChild(image);
        thumb.addEventListener("click", () => showViewerFrame(position));
        photoViewerThumbs.appendChild(thumb);
    });
}

function openPhotoViewer(index = 0) {
    if (!viewerFrames.length) return;
    photoViewer.hidden = false;
    renderViewerThumbs();
    showViewerFrame(index);
}

// A tap on the photo closes the viewer, so the second tap of a double tap
// would land on the tile underneath and print it. Taps within the system
// double-tap time after closing are dropped.
const VIEWER_CLOSE_GUARD_MS = 500;
let viewerClosedAt = -Infinity;

function closePhotoViewer() {
    if (photoViewer.hidden) return;
    photoViewer.hidden = true;
    viewerClosedAt = performance.now();
    resetViewerTransform();
    // Drop the full-size bitmap instead of keeping it alive behind the screen.
    photoViewerImage.removeAttribute("src");
    photoViewerThumbs.replaceChildren();
}

screens.template.addEventListener("click", (event) => {
    if (performance.now() - viewerClosedAt < VIEWER_CLOSE_GUARD_MS) {
        event.stopPropagation();
    }
}, true);

function configurePhotoViewer(options) {
    viewerFrames = core.buildViewerFrames(options);
}

photoViewerClose.addEventListener("click", closePhotoViewer);
photoViewerPrev.addEventListener("click", () => showViewerFrame(viewerIndex - 1));
photoViewerNext.addEventListener("click", () => showViewerFrame(viewerIndex + 1));

// --- Pinch zoom and swipe ---
// Pointer Events are tracked only inside the viewport, so the rest of the kiosk
// UI keeps its normal single-tap behaviour and never scales.
const VIEWER_MAX_SCALE = 4;
const VIEWER_SWIPE_RATIO = 0.08;
const viewerPointers = new Map();
let viewerScale = 1;
let viewerOffsetX = 0;
let viewerOffsetY = 0;
let gestureStart = null;

function applyViewerTransform() {
    photoViewerImage.style.transform =
        `translate(${viewerOffsetX}px, ${viewerOffsetY}px) scale(${viewerScale})`;
    // Panning only makes sense once the photo is larger than the viewport.
    photoViewerViewport.classList.toggle("zoomed", viewerScale > 1);
}

function resetViewerTransform() {
    viewerScale = 1;
    viewerOffsetX = 0;
    viewerOffsetY = 0;
    gestureStart = null;
    viewerPointers.clear();
    applyViewerTransform();
}

// Keep the photo from being dragged away from the viewport: at scale 1 it stays
// centred, and beyond that it may travel only over its own hidden overflow.
function clampViewerOffset() {
    const frame = photoViewerViewport.getBoundingClientRect();
    const width = photoViewerImage.clientWidth * viewerScale;
    const height = photoViewerImage.clientHeight * viewerScale;
    viewerOffsetX = core.clampAxisOffset(viewerOffsetX, width, frame.width);
    viewerOffsetY = core.clampAxisOffset(viewerOffsetY, height, frame.height);
}

function pointerCentroid() {
    return core.pointCentroid([...viewerPointers.values()]);
}

function pointerSpread() {
    return core.pointSpread([...viewerPointers.values()]);
}

function beginGesture() {
    gestureStart = {
        centroid: pointerCentroid(),
        spread: pointerSpread(),
        scale: viewerScale,
        offsetX: viewerOffsetX,
        offsetY: viewerOffsetY,
        pointers: viewerPointers.size,
    };
}

photoViewerViewport.addEventListener("pointerdown", (event) => {
    photoViewerViewport.setPointerCapture(event.pointerId);
    viewerPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    beginGesture();
});

photoViewerViewport.addEventListener("pointermove", (event) => {
    if (!viewerPointers.has(event.pointerId) || !gestureStart) return;
    viewerPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const centroid = pointerCentroid();
    if (gestureStart.spread > 0 && viewerPointers.size >= 2) {
        // Two fingers: scale around the point between them, so the spot the
        // guest pinched stays under their fingers.
        const ratio = pointerSpread() / gestureStart.spread;
        viewerScale = Math.min(
            VIEWER_MAX_SCALE, Math.max(1, gestureStart.scale * ratio));
        const growth = viewerScale / gestureStart.scale;
        const frame = photoViewerViewport.getBoundingClientRect();
        const anchorX = gestureStart.centroid.x - frame.left - frame.width / 2;
        const anchorY = gestureStart.centroid.y - frame.top - frame.height / 2;
        viewerOffsetX = centroid.x - frame.left - frame.width / 2
            - (anchorX - gestureStart.offsetX) * growth;
        viewerOffsetY = centroid.y - frame.top - frame.height / 2
            - (anchorY - gestureStart.offsetY) * growth;
    } else if (viewerScale > 1) {
        // One finger on a zoomed photo pans it.
        viewerOffsetX = gestureStart.offsetX + centroid.x - gestureStart.centroid.x;
        viewerOffsetY = gestureStart.offsetY + centroid.y - gestureStart.centroid.y;
    } else {
        return;
    }
    clampViewerOffset();
    applyViewerTransform();
});

function endViewerPointer(event) {
    if (!viewerPointers.has(event.pointerId)) return;
    const start = gestureStart;
    const wasSingleTouch = viewerPointers.size === 1 && start?.pointers === 1;
    viewerPointers.delete(event.pointerId);

    if (wasSingleTouch && viewerScale === 1 && event.type === "pointerup") {
        const travel = event.clientX - start.centroid.x;
        const drift = Math.abs(event.clientY - start.centroid.y);
        const action = core.viewerReleaseAction({
            travel,
            drift,
            viewportWidth: window.innerWidth,
            swipeRatio: VIEWER_SWIPE_RATIO,
        });
        if (action === "next" || action === "previous") {
            // A horizontal swipe flips frames, but only while not zoomed in:
            // otherwise the same movement is a pan.
            showViewerFrame(viewerIndex + (action === "next" ? 1 : -1));
        } else if (action === "close") {
            // A plain tap anywhere over the photo area closes the viewer, so
            // the whole dark overlay behaves the same way.
            closePhotoViewer();
            return;
        }
    }

    if (viewerPointers.size === 0) {
        gestureStart = null;
        if (viewerScale === 1) resetViewerTransform();
    } else {
        // Lifting one finger of a pinch continues as a pan without a jump.
        beginGesture();
    }
}

photoViewerViewport.addEventListener("pointerup", endViewerPointer);
photoViewerViewport.addEventListener("pointercancel", endViewerPointer);

// Any tap on the dark backdrop closes the viewer. Taps over the photo are
// handled by the gesture code, which tells a tap apart from a swipe or a pan.
photoViewer.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest(
        ".photo-viewer-viewport, .photo-viewer-nav, .photo-viewer-thumbs, "
        + ".photo-viewer-close",
    )) return;
    closePhotoViewer();
});

function setTemplateTimerText(text) {
    templateTimer.textContent = text;
}

let templateTimerSeconds = 0;

function startTemplateTimer(seconds) {
    templateTimerSeconds = seconds;
    let remaining = seconds;
    const renderRemaining = () => {
        const mod100 = remaining % 100;
        const mod10 = remaining % 10;
        const unit = mod100 >= 11 && mod100 <= 14
            ? "секунд"
            : mod10 === 1
                ? "секунда"
                : mod10 >= 2 && mod10 <= 4
                    ? "секунды"
                    : "секунд";
        setTemplateTimerText(`Осталось ${remaining} ${unit}`);
    };
    renderRemaining();
    clearInterval(templateTimeout);
    templateTimeout = setInterval(() => {
        remaining--;
        if (remaining <= 0) {
            clearInterval(templateTimeout);
            setTemplateTimerText("");
            lockTemplateSelection();
        } else {
            renderRemaining();
        }
    }, 1000);
}

// Any touch anywhere on the template screen restarts the selection timeout.
// There is no button: the backend is told to extend, and the visible countdown
// restarts from the same configured value.
function requestTemplateExtension() {
    if (currentState !== "template_select" || templateSkip.disabled) return;
    if (previewMode) {
        startTemplateTimer(templateTimerSeconds);
        return;
    }
    send({ type: "template_activity" });
}

screens.template.addEventListener("pointerdown", requestTemplateExtension);

// --- Start session ---
function handleIdleAction() {
    if (currentState !== "idle" || idleStartButton.disabled || previewMode) return;
    if (send({ type: "start_session" })) {
        idleStartRequested = true;
        renderIdlePayment();
    }
}

function buyPackage(sessions) {
    if (currentState !== "idle" || previewMode) return;
    if (send({ type: "start_payment", sessions })) {
        paymentState = { ...paymentState, status: "creating", message: "", qr: "" };
        renderIdlePayment();
    }
}

function cancelPayment() {
    if (currentState !== "idle" || previewMode) return;
    if (send({ type: "cancel_payment" })) {
        paymentState = { ...paymentState, status: "idle" };
        renderIdlePayment();
    }
}
idleStartButton.addEventListener("click", handleIdleAction);
paymentStartButton.addEventListener("click", handleIdleAction);
paymentCancelButton.addEventListener("click", cancelPayment);

// --- Config ---
let config = {};

function applyConfig(cfg) {
    config = cfg;
    if (cfg.mirror_live_view) liveView.style.transform = "scaleX(-1)";
    const rootStyle = document.documentElement.style;
    const fit = cfg.live_view_fit === "cover" ? "cover" : "contain";
    const safeMargin = (value, fallback) => {
        const parsed = Number(value);
        return Number.isFinite(parsed)
            ? Math.min(25, Math.max(0, parsed))
            : fallback;
    };
    rootStyle.setProperty("--live-view-fit", fit);
    rootStyle.setProperty(
        "--live-view-margin-top",
        `${safeMargin(cfg.live_view_margin_top_percent, 5)}vh`,
    );
    rootStyle.setProperty(
        "--live-view-margin-bottom",
        `${safeMargin(cfg.live_view_margin_bottom_percent, 12)}vh`,
    );
    configurePoseExamples(cfg);
    rootStyle.setProperty("--warmup", (cfg.live_view_warmup || 0.3) + "s");
    refreshQr();
}

window.addEventListener("hashchange", () => location.reload());

if (previewMode) {
    if (previewController) {
        previewController.render({ applyConfig, switchScreen });
    } else {
        throw new Error("Preview controller failed to load");
    }
} else {
    fetch("/api/config").then(response => response.json()).then(applyConfig);
    connect();
}

// --- Service Menu ---
let toastTimer = null;
let serviceConfig = null;
let serviceConfigPromise = null;
let serviceSection = "application";
let serviceEditedField = null;
let serviceEditedValue = null;
let serviceTemplatePacks = [];
let selectedServiceTemplate = null;
const serviceDraft = { application: {}, camera: {} };

function showServiceToast(text, duration = 3000) {
    if (!serviceToast) return;
    serviceToast.textContent = text;
    serviceToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        serviceToast.hidden = true;
    }, duration);
}

function renderServiceStatusLoading() {
    const loader = document.createElement("div");
    loader.className = "service-loader";
    loader.appendChild(document.createElement("span"));
    loader.appendChild(document.createTextNode("Проверяем будку…"));
    serviceRuntimeStatus.replaceChildren(loader);
}

function createServiceStatusCard(label, value, detail = "", error = false) {
    const card = document.createElement("div");
    card.className = "service-status-card";
    card.classList.toggle("is-error", error);

    const labelElement = document.createElement("span");
    labelElement.className = "service-status-label";
    labelElement.textContent = label;
    const valueElement = document.createElement("strong");
    valueElement.className = "service-status-value";
    valueElement.textContent = value;
    const detailElement = document.createElement("span");
    detailElement.className = "service-status-detail";
    detailElement.textContent = detail;
    card.append(labelElement, valueElement, detailElement);
    return card;
}

function serviceGigabytes(bytes) {
    const value = Number(bytes);
    if (!Number.isFinite(value) || value < 0) return "—";
    return `${(value / (1024 ** 3)).toLocaleString("ru-RU", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    })} ГБ`;
}

function renderServiceStatus(data) {
    const printer = data.printer || {};
    const queue = data.print_queue || {};
    const disk = data.disk || {};

    let printerDetail = "";
    if (printer.enabled !== true) {
        printerDetail = "Печать отключена в конфиге";
    } else if (Number.isInteger(printer.media_remaining)) {
        printerDetail = `Остаток: ${printer.media_remaining} отпечатков`;
        if (Number.isInteger(printer.media_capacity)) {
            printerDetail += ` из ${printer.media_capacity}`;
        }
    } else if (printer.error) {
        printerDetail = printer.error;
    } else {
        printerDetail = "Остаток обновится после завершения печати";
    }

    const applicationJobs = Number.isInteger(queue.application_jobs)
        ? queue.application_jobs
        : null;
    const windowsJobs = Number.isInteger(queue.windows_jobs)
        ? queue.windows_jobs
        : null;
    const queueEmpty = !queue.error && applicationJobs === 0 && windowsJobs === 0;
    const queueValue = queueEmpty
        ? "Пусто"
        : [
            applicationJobs === null ? null : `Приложение: ${applicationJobs}`,
            windowsJobs === null ? null : `Windows: ${windowsJobs}`,
        ].filter(Boolean).join(" · ") || "Недоступна";

    const diskValue = disk.error ? "Недоступно" : `${serviceGigabytes(disk.free_bytes)} свободно`;
    const diskDetail = disk.error
        ? disk.error
        : `Объём диска: ${serviceGigabytes(disk.total_bytes)}`;

    const pendingUploads = Number.isInteger(data.pending_uploads)
        ? data.pending_uploads
        : null;
    const uploadsValue = data.uploads_error
        ? "Недоступно"
        : pendingUploads > 0
            ? `Ожидают: ${pendingUploads}`
            : data.uploads_preparing
                ? "Подготавливается"
                : "Всё загружено";
    const uploadsDetail = data.uploads_error || "Очередь Яндекс.Диска";

    serviceRuntimeStatus.replaceChildren(
        createServiceStatusCard(
            "Принтер",
            printer.status || "Недоступен",
            printerDetail,
            Boolean(printer.error),
        ),
        createServiceStatusCard(
            "Очередь печати",
            queueValue,
            queue.error || "Внутренняя и Windows-очереди",
            Boolean(queue.error),
        ),
        createServiceStatusCard(
            "Свободное место",
            diskValue,
            diskDetail,
            Boolean(disk.error),
        ),
        createServiceStatusCard(
            "Загрузки",
            uploadsValue,
            uploadsDetail,
            Boolean(data.uploads_error),
        ),
    );

    const stress = data.stress || {};
    stressRunning = stress.running === true;
    const shotsMode = stress.mode === "shots";
    if (btnStress) btnStress.textContent = stressRunning && !shotsMode ? "Нагрузка: стоп" : "Нагрузка: старт";
    if (btnStressShots) btnStressShots.textContent = stressRunning && shotsMode ? "Кадры: стоп" : "Кадры: старт";
    if (stressRunning || stress.ran) {
        serviceRuntimeStatus.append(createServiceStatusCard(
            "Нагрузочный тест",
            stressRunning ? "Идёт" : "Остановлен",
            stress.summary || "",
        ));
    }
}

async function refreshServiceStatus() {
    renderServiceStatusLoading();
    try {
        const response = await fetch("/api/service/status");
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error(data.error || "Ошибка статуса");
        renderServiceStatus(data);
    } catch (error) {
        serviceRuntimeStatus.replaceChildren(createServiceStatusCard(
            "Состояние будки",
            "Не загружено",
            error.message || "Ошибка запроса",
            true,
        ));
    }
}

function renderNetworkNotice(text, loading = false) {
    if (!networkAdapters) return;
    const notice = document.createElement("div");
    notice.className = loading ? "service-loader" : "service-adapters-empty";
    if (loading) notice.appendChild(document.createElement("span"));
    notice.append(document.createTextNode(text));
    networkAdapters.replaceChildren(notice);
}

function updateAdapterButton(button, enabled) {
    if (!button) return;
    button.dataset.enabled = enabled ? "true" : "false";
    const status = button.querySelector(".service-btn-status");
    if (!status) return;
    status.textContent = enabled ? "ВКЛ 🟢" : "ВЫКЛ ⚪";
    status.className = "service-btn-status " + (enabled ? "is-on" : "is-off");
}

function renderNetworkAdapters(adapters) {
    if (!networkAdapters) return;
    networkAdapters.replaceChildren();
    if (!adapters.length) {
        renderNetworkNotice("Сетевых адаптеров нет");
        return;
    }
    adapters.forEach(adapter => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "service-btn service-btn-toggle";
        button.dataset.name = adapter.name;
        button.title = adapter.description || adapter.name;

        const label = document.createElement("span");
        label.className = "service-btn-label";
        label.textContent = adapter.name;
        const status = document.createElement("span");
        status.className = "service-btn-status";
        button.append(label, status);
        updateAdapterButton(button, adapter.enabled);
        button.addEventListener("click", () => {
            setNetworkAdapter(adapter.name, button.dataset.enabled !== "true");
        });
        networkAdapters.appendChild(button);
    });
}

async function refreshNetworkStatus() {
    try {
        const res = await fetch("/api/network/status");
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "Ошибка статуса");
        renderNetworkAdapters(data.adapters || []);
    } catch (e) {
        renderNetworkNotice("Адаптеры не загружены");
        showServiceToast(`Сеть: ${e.message || "Ошибка запроса"}`);
    }
}

async function setNetworkAdapter(name, enabled) {
    if (!name) return;
    try {
        const res = await fetch("/api/network/set", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, enabled }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "Ошибка");
        showServiceToast(`${data.name}: ${data.enabled ? "ВКЛ" : "ВЫКЛ"}`);
        for (const button of networkAdapters.querySelectorAll("button[data-name]")) {
            if (button.dataset.name === data.name) {
                updateAdapterButton(button, data.enabled);
                break;
            }
        }
    } catch (e) {
        showServiceToast(`${name}: ${e.message || "Ошибка запроса"}`);
    }
}

async function triggerSystemAction(action, title) {
    try {
        const res = await fetch("/api/system/action", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action }),
        });
        const data = await res.json();
        showServiceToast(data.ok
            ? `${title}: Выполнено`
            : `${title}: ${data.error || "Ошибка"}`);
    } catch (e) {
        showServiceToast(`${title}: Ошибка`);
    }
}

function valueText(value) {
    if (value === true) return "ВКЛ";
    if (value === false) return "ВЫКЛ";
    return String(value);
}

function sameValue(left, right) {
    return left === right;
}

function draftCount() {
    return Object.keys(serviceDraft.application).length
        + Object.keys(serviceDraft.camera).length;
}

function clearDraft() {
    for (const section of ["application", "camera"]) {
        for (const key of Object.keys(serviceDraft[section])) {
            delete serviceDraft[section][key];
        }
    }
}

function updateServiceLabels() {
    const appCount = Object.keys(serviceDraft.application).length;
    const cameraCount = Object.keys(serviceDraft.camera).length;
    btnConfigApp.textContent = appCount
        ? `Конфиг приложения · ${appCount}`
        : "Конфиг приложения";
    btnConfigCamera.textContent = cameraCount
        ? `Конфиг камеры · ${cameraCount}`
        : "Конфиг камеры";
    const currentTemplate = serviceConfig?.application?.template_pack;
    btnTemplatePack.textContent = currentTemplate
        ? `Шаблон: ${currentTemplate}`
        : "Шаблон";
    btnBoothUnblock.textContent = serviceConfig
        ? `Сессии (${serviceConfig.unlock_sessions_remaining})`
        : "Сессии";
}

function showServiceHome() {
    updateServiceLabels();
    serviceHome.hidden = false;
    serviceConfigPage.hidden = true;
    serviceUnlockPage.hidden = true;
    serviceTemplatePage.hidden = true;
    serviceEditorPage.hidden = true;
    serviceBack.hidden = true;
    serviceTitle.textContent = "СЕРВИС";
    serviceModal.querySelector(".service-dialog").scrollTop = 0;
}

function showConfigPage() {
    serviceHome.hidden = true;
    serviceConfigPage.hidden = false;
    serviceUnlockPage.hidden = true;
    serviceEditorPage.hidden = true;
    serviceBack.hidden = false;
    serviceTitle.textContent = serviceSection === "application"
        ? "КОНФИГ ПРИЛОЖЕНИЯ"
        : "КОНФИГ КАМЕРЫ";
    serviceModal.querySelector(".service-dialog").scrollTop = 0;
}

function setUnlockSessions(value, direction = 1) {
    const number = Number(value);
    const rounded = Number.isFinite(number) ? Math.round(number) : direction;
    // Zero belongs to the separate «Обнулить сессии» button, so stepping
    // through it keeps the direction instead of wiping the whole allowance.
    const sessions = Math.min(1000, Math.max(-1000, rounded || direction));
    serviceUnlockInput.value = sessions;
    serviceUnlockSave.textContent = sessions < 0 ? "Списать" : "Добавить";
}

function showUnlockPage() {
    const remaining = serviceConfig?.unlock_sessions_remaining || 0;
    serviceUnlockCurrent.textContent =
        `Текущий остаток разрешённых сессий: ${remaining}`;
    setUnlockSessions(1);
    serviceHome.hidden = true;
    serviceConfigPage.hidden = true;
    serviceEditorPage.hidden = true;
    serviceUnlockPage.hidden = false;
    serviceBack.hidden = false;
    serviceTitle.textContent = "СЕССИИ";
    serviceModal.querySelector(".service-dialog").scrollTop = 0;
}

function showTemplateSelection(pack = null) {
    selectedServiceTemplate = pack;
    serviceTemplateList.hidden = Boolean(pack);
    serviceTemplateConfirm.hidden = !pack;
    if (!pack) return;

    serviceTemplateName.textContent = pack.name;
    serviceTemplateSource.textContent = pack.source === "custom"
        ? "Кастомный шаблон"
        : "Системный шаблон";
    const stamp = Date.now();
    const setPreview = (layout, figure, image) => {
        const available = pack.layouts.includes(layout);
        figure.hidden = !available;
        if (available) {
            image.src = `/api/service/templates/${encodeURIComponent(pack.name)}/${layout}?v=${stamp}`;
        } else {
            image.removeAttribute("src");
        }
    };
    setPreview("grid", serviceTemplateGridPreview, serviceTemplateGridImage);
    setPreview("strips", serviceTemplateStripsPreview, serviceTemplateStripsImage);
}

function renderServiceTemplates() {
    serviceTemplateList.replaceChildren();
    if (!serviceTemplatePacks.length) {
        const empty = document.createElement("div");
        empty.className = "service-adapters-empty";
        empty.textContent = "Доступных шаблонов нет";
        serviceTemplateList.appendChild(empty);
        return;
    }
    serviceTemplatePacks.forEach(pack => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "service-btn service-template-option";
        if (pack.current) button.classList.add("is-current");
        const name = document.createElement("strong");
        name.textContent = pack.name;
        const details = document.createElement("span");
        details.textContent = [
            pack.source === "custom" ? "кастомный" : "системный",
            pack.current ? "выбран сейчас" : "",
        ].filter(Boolean).join(" · ");
        button.append(name, details);
        button.addEventListener("click", () => showTemplateSelection(pack));
        serviceTemplateList.appendChild(button);
    });
}

async function openServiceTemplates() {
    serviceHome.hidden = true;
    serviceConfigPage.hidden = true;
    serviceUnlockPage.hidden = true;
    serviceEditorPage.hidden = true;
    serviceTemplatePage.hidden = false;
    serviceBack.hidden = false;
    serviceTitle.textContent = "ВЫБОР ШАБЛОНА";
    serviceModal.querySelector(".service-dialog").scrollTop = 0;
    showTemplateSelection();
    serviceTemplateList.innerHTML = '<div class="service-loader"><span></span>Загрузка шаблонов…</div>';
    try {
        const res = await fetch("/api/service/templates", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "Шаблоны не загружены");
        serviceTemplatePacks = Array.isArray(data.templates) ? data.templates : [];
        renderServiceTemplates();
    } catch (error) {
        serviceTemplatePacks = [];
        serviceTemplateList.textContent = error.message || "Шаблоны не загружены";
    }
}

async function loadServiceConfig(force = false) {
    if (serviceConfig && !force) return serviceConfig;
    if (!serviceConfigPromise) {
        serviceConfigPromise = fetch("/api/service/config", { cache: "no-store" })
            .then(res => res.json().then(data => ({ res, data })))
            .then(({ res, data }) => {
                if (!res.ok || !data.ok) {
                    throw new Error(data.error || "Конфиги не загружены");
                }
                serviceConfig = data;
                updateServiceLabels();
                return data;
            })
            .finally(() => {
                serviceConfigPromise = null;
            });
    }
    return serviceConfigPromise;
}

function configObject(section) {
    return serviceConfig?.[section] || {};
}

function configFields(section) {
    const config = configObject(section);
    const keys = section === "application"
        ? config._admin_editable_fields
        : Object.keys(config).filter(key => !key.startsWith("_"));
    if (!Array.isArray(keys)) throw new Error("Нет списка редактируемых полей");
    return keys
        .filter(key => ["boolean", "number", "string"].includes(typeof config[key]))
        .map(key => ({
            key,
            value: config[key],
            options: config[`_${key}_options`],
            range: config[`_${key}_range`],
            comment: config[`_${key}_comment`],
        }));
}

function currentFieldValue(section, field) {
    return Object.prototype.hasOwnProperty.call(serviceDraft[section], field.key)
        ? serviceDraft[section][field.key]
        : field.value;
}

function setDraftValue(section, field, value) {
    if (sameValue(field.value, value)) {
        delete serviceDraft[section][field.key];
    } else {
        serviceDraft[section][field.key] = value;
    }
    updateServiceLabels();
    updateConfigFooter();
}

function updateConfigFooter() {
    const count = draftCount();
    serviceConfigApply.disabled = count === 0;
    serviceConfigDiscard.disabled = count === 0;
    serviceConfigApply.textContent = count
        ? `Применить (${count}) и перезапустить`
        : "Применить и перезапустить";
}

function openFieldEditor(field) {
    serviceEditedField = field;
    serviceEditedValue = currentFieldValue(serviceSection, field);
    serviceEditorComment.textContent = field.comment || "";
    serviceEditorComment.hidden = !field.comment;
    serviceEditorOptions.replaceChildren();
    serviceEditorInput.hidden = true;

    let options = field.options;
    if (!Array.isArray(options) && typeof field.value === "boolean") {
        options = [true, false];
    }
    if (Array.isArray(options)) {
        options.forEach(optionValue => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "service-btn service-option";
            button.textContent = valueText(optionValue);
            button.classList.toggle(
                "is-selected", sameValue(optionValue, serviceEditedValue));
            button.addEventListener("click", () => {
                serviceEditedValue = optionValue;
                for (const candidate of serviceEditorOptions.children) {
                    candidate.classList.toggle("is-selected", candidate === button);
                }
            });
            serviceEditorOptions.appendChild(button);
        });
    } else {
        serviceEditorInput.hidden = false;
        serviceEditorInput.type = typeof field.value === "number"
            ? "number"
            : "text";
        serviceEditorInput.value = serviceEditedValue;
        serviceEditorInput.step = Number.isInteger(field.value) ? "1" : "any";
        serviceEditorInput.removeAttribute("min");
        serviceEditorInput.removeAttribute("max");
        if (Array.isArray(field.range)) {
            serviceEditorInput.min = field.range[0];
            serviceEditorInput.max = field.range[1];
            if (field.range.length === 3) {
                serviceEditorInput.step = field.range[2];
            }
        }
    }

    serviceHome.hidden = true;
    serviceConfigPage.hidden = true;
    serviceUnlockPage.hidden = true;
    serviceEditorPage.hidden = false;
    serviceBack.hidden = false;
    serviceTitle.textContent = field.key;
    serviceModal.querySelector(".service-dialog").scrollTop = 0;
}

function saveEditedField() {
    if (!serviceEditedField) return;
    if (!serviceEditorInput.hidden) {
        const raw = serviceEditorInput.value.trim();
        if (!serviceEditorInput.checkValidity()) {
            showServiceToast("Значение вне допустимого диапазона");
            return;
        }
        serviceEditedValue = typeof serviceEditedField.value === "number"
            ? Number(raw)
            : raw;
        if (!raw || (typeof serviceEditedValue === "number"
                && !Number.isFinite(serviceEditedValue))) {
            showServiceToast("Некорректное значение");
            return;
        }
    }
    setDraftValue(serviceSection, serviceEditedField, serviceEditedValue);
    serviceEditedField = null;
    renderConfigTable();
    showConfigPage();
}

function renderConfigTable() {
    serviceConfigFields.replaceChildren();
    configFields(serviceSection).forEach(field => {
        const row = document.createElement("tr");
        row.className = "service-config-row";
        row.classList.toggle("is-changed",
            Object.prototype.hasOwnProperty.call(
                serviceDraft[serviceSection], field.key));
        row.title = field.comment || "";

        const key = document.createElement("td");
        key.className = "service-config-key";
        key.textContent = field.key;
        const valueCell = document.createElement("td");
        const value = document.createElement("button");
        value.type = "button";
        value.className = "service-btn service-config-value";
        value.textContent = valueText(currentFieldValue(serviceSection, field));
        value.addEventListener("click", () => openFieldEditor(field));
        valueCell.appendChild(value);
        row.append(key, valueCell);
        serviceConfigFields.appendChild(row);
    });
    updateConfigFooter();
}

async function openConfig(section) {
    try {
        await loadServiceConfig();
        serviceSection = section;
        renderConfigTable();
        showConfigPage();
    } catch (e) {
        showServiceToast(e.message || "Конфиг не загружен");
    }
}

async function reloadDraftAfterError() {
    const wanted = {
        application: { ...serviceDraft.application },
        camera: { ...serviceDraft.camera },
    };
    serviceConfig = null;
    await loadServiceConfig(true);
    clearDraft();
    for (const section of ["application", "camera"]) {
        for (const [key, value] of Object.entries(wanted[section])) {
            if (!sameValue(configObject(section)[key], value)) {
                serviceDraft[section][key] = value;
            }
        }
    }
    renderConfigTable();
}

async function applyConfigDraft() {
    if (!draftCount()) return;
    serviceConfigApply.disabled = true;
    showServiceToast("Сохранение конфига…", 30000);
    try {
        const res = await fetch("/api/service/config/apply", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(serviceDraft),
        });
        const data = await res.json();
        if (!res.ok || data.status !== "ok") {
            throw new Error(data.message || "Конфиг не изменён");
        }
        closeServiceModal();
        showServiceToast("Конфиг сохранён. Приложение перезапускается…", 10000);
    } catch (e) {
        showServiceToast(e.message || "Конфиг не изменён", 10000);
        try {
            await reloadDraftAfterError();
        } catch (_reloadError) {
            renderConfigTable();
        }
    }
}

async function runLocalServiceAction(command, data = null) {
    showServiceToast("Выполняется…", 30000);
    try {
        const res = await fetch("/api/service/action", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ command, data }),
        });
        const result = await res.json();
        if (!res.ok || result.status !== "ok") {
            throw new Error(result.message || "Ошибка");
        }
        showServiceToast(result.message || "Выполнено", 5000);
        if (serviceConfig && "unlock_sessions_remaining" in result) {
            serviceConfig.unlock_sessions_remaining = result.unlock_sessions_remaining;
            updateServiceLabels();
        }
        return true;
    } catch (e) {
        showServiceToast(e.message || "Ошибка запроса", 8000);
        return false;
    }
}

async function applyServiceTemplate() {
    if (!selectedServiceTemplate) return;
    serviceTemplateApply.disabled = true;
    showServiceToast("Применение шаблона…", 30000);
    try {
        const res = await fetch("/api/service/template", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: selectedServiceTemplate.name }),
        });
        const result = await res.json();
        if (!res.ok || result.status !== "ok") {
            throw new Error(result.message || "Шаблон не изменён");
        }
        await loadServiceConfig(true);
        serviceTemplatePacks.forEach(pack => {
            pack.current = pack.name === result.template_pack;
        });
        showServiceHome();
        showServiceToast(`${result.message}. Перезапуск не требуется`, 7000);
    } catch (error) {
        showServiceToast(error.message || "Шаблон не изменён", 8000);
    } finally {
        serviceTemplateApply.disabled = false;
    }
}

function openServiceModal() {
    if (!serviceModal || !serviceModal.hidden) return;
    serviceConfig = null;
    serviceEditedField = null;
    clearDraft();
    showServiceHome();
    renderNetworkNotice("Загрузка адаптеров…", true);
    renderServiceStatusLoading();
    serviceModal.hidden = false;
    if (!previewMode) {
        fetch("/api/service/opened", { method: "POST", keepalive: true }).catch(() => {});
    }
    refreshNetworkStatus();
    refreshServiceStatus();
    loadServiceConfig().catch(() => {});
}

function closeServiceModal() {
    if (!serviceModal) return;
    clearDraft();
    serviceEditedField = null;
    serviceModal.hidden = true;
}

// Left tap, left tap, right tap, then hold in the right corner. Listening on
// window in capture mode keeps the gesture above every screen without putting
// an element over the real UI.
let secretTapStep = 0;
let secretTapTimer = null;
let secretHoldTimer = null;
let secretHoldPointerId = null;
let serviceOpeningPointerId = null;
const secretCornerSize = 200;
const secretTapTimeout = 3500;
const secretHoldDuration = 1000;

function resetSecretTaps() {
    secretTapStep = 0;
    secretHoldPointerId = null;
    clearTimeout(secretTapTimer);
    clearTimeout(secretHoldTimer);
    secretTapTimer = null;
    secretHoldTimer = null;
}

function secretCorner(e) {
    if (e.clientY > secretCornerSize) return null;
    if (e.clientX <= secretCornerSize) return "left";
    if (e.clientX >= window.innerWidth - secretCornerSize) return "right";
    return null;
}

window.addEventListener("pointerdown", e => {
    if (serviceModal && !serviceModal.hidden) return;

    const corner = secretCorner(e);
    const expectedCorner = secretTapStep < 2 ? "left" : "right";
    if (corner !== expectedCorner) {
        resetSecretTaps();
        if (corner !== "left") return;
    }

    secretTapStep++;
    clearTimeout(secretTapTimer);
    secretTapTimer = setTimeout(resetSecretTaps, secretTapTimeout);
    if (secretTapStep !== 4) return;

    secretHoldPointerId = e.pointerId;
    secretHoldTimer = setTimeout(() => {
        serviceOpeningPointerId = secretHoldPointerId;
        resetSecretTaps();
        openServiceModal();
    }, secretHoldDuration);
}, { capture: true });

window.addEventListener("pointermove", e => {
    if (e.pointerId === secretHoldPointerId && secretCorner(e) !== "right") {
        resetSecretTaps();
    }
}, { capture: true });

function finishSecretPointer(e) {
    if (e.pointerId === serviceOpeningPointerId) {
        const pointerId = e.pointerId;
        setTimeout(() => {
            if (serviceOpeningPointerId === pointerId) {
                serviceOpeningPointerId = null;
            }
        }, 500);
    }
    // A finger drifting a few pixels during the hold makes the browser start
    // a pan and cancel the pointer. Only a real release breaks the hold.
    if (e.pointerId === secretHoldPointerId && e.type === "pointerup") {
        resetSecretTaps();
    }
}

window.addEventListener("pointerup", finishSecretPointer, { capture: true });
window.addEventListener("pointercancel", finishSecretPointer, { capture: true });

// The release which follows the hold belongs to the opening gesture. Do not
// let its synthetic click close the backdrop or activate a newly appeared item.
window.addEventListener("click", e => {
    if (serviceOpeningPointerId === null) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    serviceOpeningPointerId = null;
}, { capture: true });

serviceClose?.addEventListener("click", () => closeServiceModal());
serviceBack?.addEventListener("click", () => {
    if (!serviceEditorPage.hidden) {
        serviceEditedField = null;
        showConfigPage();
    } else if (!serviceTemplatePage.hidden && selectedServiceTemplate) {
        showTemplateSelection();
    } else {
        showServiceHome();
    }
});
serviceModal?.addEventListener("click", e => {
    if (e.target === serviceModal) closeServiceModal();
});
btnConfigApp?.addEventListener("click", () => openConfig("application"));
btnConfigCamera?.addEventListener("click", () => openConfig("camera"));
btnTemplatePack?.addEventListener("click", openServiceTemplates);
btnIdleExplainer?.addEventListener("click", toggleIdleExplainer);
btnRestartSpooler?.addEventListener("click", () => runLocalServiceAction("restart_spooler"));
btnEvfPause?.addEventListener("click", async () => {
    await runLocalServiceAction("evf_pause", !evfPause);
});
btnModelingLight?.addEventListener("click", async () => {
    await runLocalServiceAction("modeling_light", !modelingLight);
});
btnChargerSession?.addEventListener("click", async () => {
    await runLocalServiceAction("charger_session", !chargerOffInSession);
});
btnPhonePrint?.addEventListener("click", async () => {
    btnPhonePrint.disabled = true;
    try {
        await runLocalServiceAction("phone_print", !phonePrint.enabled);
    } finally {
        btnPhonePrint.disabled = false;
    }
});
serviceTemplateChange?.addEventListener("click", () => showTemplateSelection());
serviceTemplateApply?.addEventListener("click", applyServiceTemplate);
serviceConfigApply?.addEventListener("click", applyConfigDraft);
serviceConfigDiscard?.addEventListener("click", () => {
    clearDraft();
    renderConfigTable();
});
serviceEditorCancel?.addEventListener("click", () => {
    serviceEditedField = null;
    showConfigPage();
});
serviceEditorSave?.addEventListener("click", saveEditedField);
serviceEditorInput?.addEventListener("keydown", e => {
    if (e.key === "Enter") {
        e.preventDefault();
        saveEditedField();
    }
});

serviceUnlockMinus?.addEventListener("click", () => {
    setUnlockSessions(Number(serviceUnlockInput.value) - 1, -1);
});
serviceUnlockPlus?.addEventListener("click", () => {
    setUnlockSessions(Number(serviceUnlockInput.value) + 1, 1);
});
serviceUnlockInput?.addEventListener("change", () => {
    setUnlockSessions(serviceUnlockInput.value);
});
serviceUnlockPresets?.addEventListener("click", e => {
    const button = e.target.closest?.("button[data-sessions]");
    if (button) setUnlockSessions(button.dataset.sessions);
});
serviceUnlockCancel?.addEventListener("click", showServiceHome);
serviceUnlockSave?.addEventListener("click", async () => {
    const sessions = Number(serviceUnlockInput.value);
    if (!Number.isInteger(sessions) || !sessions
            || sessions < -1000 || sessions > 1000) {
        showServiceToast("Нужно целое число от -1000 до 1000, кроме нуля");
        return;
    }
    if (await runLocalServiceAction("unblock", { sessions })) {
        showServiceHome();
    }
});
serviceUnlockInput?.addEventListener("keydown", e => {
    if (e.key === "Enter") serviceUnlockSave.click();
});

btnTestSession?.addEventListener("click", () => {
    closeServiceModal();
    send({ type: "start_session", test_session: true });
});
[[btnStress, "stress"], [btnStressShots, "stress_shots"]].forEach(([button, command]) => {
    button?.addEventListener("click", async () => {
        const start = !stressRunning;
        if (!await runLocalServiceAction(command, start)) return;
        if (start) closeServiceModal();
        else refreshServiceStatus();
    });
});
btnBoothUnblock?.addEventListener("click", async () => {
    try {
        await loadServiceConfig();
        showUnlockPage();
    } catch (e) {
        showServiceToast(e.message || "Данные не загружены");
    }
});
btnBoothBlock?.addEventListener("click", () => {
    runLocalServiceAction("unblock", { sessions: 0 });
});

const cleanupActions = [
    [btnClearAll, "clear_all"],
    [btnClearPrintQueue, "clear_print_queue"],
    [btnClearPhotos, "clear_photos"],
    [btnClearPrintJobs, "clear_print_jobs"],
    [btnClearLogs, "clear_logs"],
];
cleanupActions.forEach(([button, command]) => {
    button?.addEventListener("click", () => runLocalServiceAction(command));
});

const relayActions = [
    [btnCameraPowerOn, "camera_power", true],
    [btnCameraPowerOff, "camera_power", false],
    [btnFlashPowerOn, "flash_power", true],
    [btnFlashPowerOff, "flash_power", false],
];
relayActions.forEach(([button, command, on]) => {
    button?.addEventListener("click", () => runLocalServiceAction(command, on));
});

btnSysLock?.addEventListener("click", () => triggerSystemAction("lock", "Блокировка экрана"));
btnSysTaskmgr?.addEventListener("click", () => triggerSystemAction("taskmgr", "Диспетчер задач"));
btnSysKeyboard?.addEventListener("click", () => triggerSystemAction("keyboard", "Экранная клавиатура"));
btnAppRestart?.addEventListener("click", () => {
    closeServiceModal();
    showServiceToast("Приложение перезапускается…", 10000);
    fetch("/api/restart", { method: "POST" }).catch(() => {});
});
btnSysLogoff?.addEventListener("click", () => {
    triggerSystemAction("logoff", "Выход из системы");
});

window.addEventListener("keydown", e => {
    if (e.key !== "Escape" || !serviceModal || serviceModal.hidden) return;
    e.preventDefault();
    if (!serviceEditorPage.hidden) {
        serviceEditedField = null;
        showConfigPage();
    } else if (!serviceTemplatePage.hidden && selectedServiceTemplate) {
        showTemplateSelection();
    } else if (!serviceConfigPage.hidden || !serviceUnlockPage.hidden
            || !serviceTemplatePage.hidden) {
        showServiceHome();
    } else {
        closeServiceModal();
    }
});

// --- Presenter remote ---
// Guests pay whenever they walk up, so the operator credits them from a 2.4 GHz
// presenter on any screen, mid-session included. The sound is the point: a rising
// pair means credited, a falling pair means written off, one low tone means the
// booth refused — the operator hears the result without walking over to look.
let presenterQueue = Promise.resolve();

function presenterBeeps(delta, ok) {
    if (!ok) {
        beep(200, 400);
        return;
    }
    // Clear of the countdown ticks (440-770) and the flash (880), so a credit
    // mid-session never reads as one of them.
    const [first, second] = delta > 0 ? [1046, 1568] : [660, 330];
    beep(first, 90);
    setTimeout(() => beep(second, 120), 110);
}

window.addEventListener("keydown", e => {
    const delta = core.presenterDelta(e.code);
    // e.repeat: a held button must credit once. Inputs keep their own arrows, so
    // editing the config in the service menu never moves the allowance.
    if (!delta || e.repeat || previewMode) return;
    if (e.target.closest?.("input, textarea")) return;
    e.preventDefault();
    // Presses queue instead of racing: a quick +1 +1 +1 credits all three.
    presenterQueue = presenterQueue.then(async () => {
        const ok = await runLocalServiceAction("unblock", { sessions: delta });
        presenterBeeps(delta, ok);
    });
});

// The square sends Tab on a single press and Enter on a double press.
window.addEventListener("keydown", e => {
    if (e.key === "Tab") {
        e.preventDefault();
        if (e.repeat) return;
        presenterQueue = presenterQueue.then(() => send({ type: "start_session" }));
    } else if (e.key === "Enter" && serviceModal.hidden) {
        e.preventDefault();
    }
});
