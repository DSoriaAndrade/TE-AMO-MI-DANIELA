const musica = document.getElementById("musica-fondo");
const musicTracks = [
    { src: "assets/audio/musica-juego.mp3", label: "Nuestra música" },
    {
        src: "assets/audio/September — Earth, Wind & Fire Robot Dreams (Traducida al Español + Lyrics).mp3",
        label: "Nuestro trauma"
    }
];

let game = null;
let gameSession = 0;
let powerTextTimer = null;
let farewellVideoTimer = null;
let musicSelectionSession = 0;
let selectedMusicIndex = null;
let selectedGameMode = "normal";
let loginPhotoImages = [];
let loginPhotoCanvas = null;
let loginPhotoCtx = null;
let loginPhotoStartedAt = 0;
let loginPhotoFrame = null;

let keys = {
    left: false,
    right: false,
    jump: false
};

iniciarFondoRecuerdos();

function seleccionarMusica(index) {
    const track = musicTracks[index];
    if (!track || !musica) return;

    selectedMusicIndex = index;
    const selectionSession = ++musicSelectionSession;
    document.querySelectorAll(".music-choice").forEach((button) => {
        const selected = Number(button.dataset.track) === index;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
    const startButton = document.getElementById("start-game-button");
    if (startButton) startButton.disabled = false;

    musica.pause();
    musica.src = track.src;
    musica.currentTime = 0;
    musica.volume = 0.28;
    musica.load();

    const status = document.getElementById("music-choice-status");
    if (status) status.textContent = `Escuchando: ${track.label}. Ya puedes empezar.`;
    const playback = musica.play();
    if (playback && typeof playback.catch === "function") {
        playback.catch((error) => {
            if (selectionSession !== musicSelectionSession) return;
            if (status) status.textContent = "No se pudo reproducir la vista previa. Toca la canción para reintentar.";
            console.warn(`No se pudo reproducir la vista previa de ${track.label}:`, error);
        });
    }
}

function seleccionarModoJuego(mode) {
    if (mode !== "normal" && mode !== "me-odias") return;
    selectedGameMode = mode;
    document.querySelectorAll(".mode-choice").forEach((button) => {
        const selected = button.dataset.mode === mode;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

function iniciarFondoRecuerdos() {
    loginPhotoCanvas = document.getElementById("login-memory-canvas");
    if (!loginPhotoCanvas) return;

    loginPhotoCtx = loginPhotoCanvas.getContext("2d");
    loginPhotoImages = Array.from({ length: 19 }, (_, index) => {
        const image = new Image();
        image.src = `assets/img/foto${index + 1}.jpg`;
        return image;
    });

    resizeLoginPhotoCanvas();
    window.addEventListener("resize", resizeLoginPhotoCanvas);
    loginPhotoStartedAt = performance.now();
    loginPhotoFrame = requestAnimationFrame(drawLoginPhotoTransition);
}

function resizeLoginPhotoCanvas() {
    if (!loginPhotoCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    loginPhotoCanvas.width = Math.floor(window.innerWidth * dpr);
    loginPhotoCanvas.height = Math.floor(window.innerHeight * dpr);
    loginPhotoCanvas.style.width = `${window.innerWidth}px`;
    loginPhotoCanvas.style.height = `${window.innerHeight}px`;
}

function drawLoginPhoto(ctx, image, width, height, alpha) {
    if (!image || !image.complete || !image.naturalWidth) return;
    const imageRatio = image.naturalWidth / image.naturalHeight;
    const canvasRatio = width / height;
    let sx = 0;
    let sy = 0;
    let sw = image.naturalWidth;
    let sh = image.naturalHeight;

    if (imageRatio > canvasRatio) {
        sw = image.naturalHeight * canvasRatio;
        sx = (image.naturalWidth - sw) / 2;
    } else {
        sh = image.naturalWidth / canvasRatio;
        sy = (image.naturalHeight - sh) / 2;
    }

    ctx.globalAlpha = alpha;
    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
    ctx.globalAlpha = 1;
}

function drawLoginPhotoTransition(now) {
    if (!loginPhotoCtx || !loginPhotoCanvas) return;
    const ctx = loginPhotoCtx;
    const width = loginPhotoCanvas.width;
    const height = loginPhotoCanvas.height;
    const cycleLength = 4800;
    const transitionLength = 1200;
    const cycle = Math.floor((now - loginPhotoStartedAt) / cycleLength);
    const elapsed = (now - loginPhotoStartedAt) % cycleLength;
    const imageIndex = cycle % loginPhotoImages.length;
    const currentImage = loginPhotoImages[imageIndex];
    const nextImage = loginPhotoImages[(imageIndex + 1) % loginPhotoImages.length];

    ctx.clearRect(0, 0, width, height);
    if (elapsed < cycleLength - transitionLength) {
        drawLoginPhoto(ctx, currentImage, width, height, 1);
    } else {
        const progress = Math.min(1, (elapsed - (cycleLength - transitionLength)) / transitionLength);
        drawLoginPhoto(ctx, nextImage, width, height, progress);

        if (currentImage?.complete && currentImage.naturalWidth) {
            const tile = Math.max(36, Math.round(width / 28));
            const columns = Math.ceil(width / tile);
            const rows = Math.ceil(height / tile);
            const imageRatio = currentImage.naturalWidth / currentImage.naturalHeight;
            const canvasRatio = width / height;
            let sx = 0;
            let sy = 0;
            let sw = currentImage.naturalWidth;
            let sh = currentImage.naturalHeight;
            if (imageRatio > canvasRatio) {
                sw = currentImage.naturalHeight * canvasRatio;
                sx = (currentImage.naturalWidth - sw) / 2;
            } else {
                sh = currentImage.naturalWidth / canvasRatio;
                sy = (currentImage.naturalHeight - sh) / 2;
            }

            ctx.globalAlpha = 1 - progress;
            for (let row = 0; row < rows; row++) {
                for (let column = 0; column < columns; column++) {
                    const x = column * tile;
                    const y = row * tile;
                    const w = Math.min(tile, width - x);
                    const h = Math.min(tile, height - y);
                    const seed = (row * 73 + column * 37 + imageIndex * 19) % 101;
                    const scatter = progress * progress * (14 + seed * .48);
                    const offsetX = Math.sin(seed * 12.9) * scatter;
                    const offsetY = Math.cos(seed * 5.3) * scatter - progress * (16 + seed * .45);
                    ctx.drawImage(
                        currentImage,
                        sx + (x / width) * sw,
                        sy + (y / height) * sh,
                        (w / width) * sw,
                        (h / height) * sh,
                        x + offsetX,
                        y + offsetY,
                        w,
                        h
                    );
                }
            }
            ctx.globalAlpha = 1;
        }
    }

    loginPhotoFrame = requestAnimationFrame(drawLoginPhotoTransition);
}

function cambiarPantalla(actual, siguiente) {
    const a = document.getElementById(actual);
    const b = document.getElementById(siguiente);
    if (a) a.classList.remove("activa");
    if (b) b.classList.add("activa");
}

function videoSectionId(id) {
    return `sec-${id}`;
}

function reproducirVideoConSonido(id, alTerminar, duracionMaxima = null) {
    const video = document.getElementById(id);
    const soundButton = document.getElementById(`${id}-sound`);
    const section = document.getElementById(videoSectionId(id));
    if (!video) return;

    if (soundButton) {
        if (id === "video1") soundButton.classList.remove("oculto");
        else soundButton.classList.add("oculto");
    }
    if (section) section.classList.add("video-playing");

    video.pause();
    video.onended = null;
    video.ontimeupdate = null;
    video.currentTime = 0;
    video.muted = false;
    video.volume = 1;
    video.load();

    const terminar = () => {
        video.onended = null;
        video.ontimeupdate = null;
        if (soundButton) soundButton.classList.add("oculto");
        if (alTerminar) alTerminar();
    };
    video.onended = terminar;
    if (duracionMaxima !== null) {
        video.ontimeupdate = () => {
            if (video.currentTime >= duracionMaxima) {
                video.pause();
                terminar();
            }
        };
    }

    const playNow = () => {
        const intento = video.play();
        if (intento && typeof intento.catch === "function") {
            intento.then(() => {
                if (!video.muted && soundButton) soundButton.classList.add("oculto");
            }).catch(() => {
                video.muted = true;
                const segundoIntento = video.play();
                if (segundoIntento && typeof segundoIntento.catch === "function") {
                    segundoIntento.catch((error) => {
                        console.warn(`No se pudo iniciar ${id}:`, error);
                    });
                }
                if (soundButton) {
                    soundButton.textContent = "🔊 Toca para activar sonido";
                    soundButton.classList.remove("oculto");
                }
            });
        }
    };

    if (video.readyState >= 2) {
        playNow();
    } else {
        video.addEventListener("canplay", playNow, { once: true });
    }
}

function activarSonido(id) {
    const video = document.getElementById(id);
    const soundButton = document.getElementById(`${id}-sound`);
    if (!video) return;

    video.muted = false;
    video.volume = 1;
    const intento = video.play();
    if (intento && typeof intento.then === "function") {
        intento.then(() => {
            if (soundButton) soundButton.classList.add("oculto");
        }).catch((error) => {
            if (soundButton) {
                soundButton.textContent = "🔊 Toca para reintentar";
                soundButton.classList.remove("oculto");
            }
            console.warn(`No se pudo activar el sonido de ${id}:`, error);
        });
    } else if (soundButton) {
        soundButton.classList.add("oculto");
    }
}

function detenerVideo(id) {
    const video = document.getElementById(id);
    const soundButton = document.getElementById(`${id}-sound`);
    if (!video) return;

    video.pause();
    video.onended = null;
    video.ontimeupdate = null;
    if (soundButton) soundButton.classList.add("oculto");
}

function setPowerText(text) {
    const status = document.getElementById("powerup-status");
    if (!status) return;

    status.textContent = text;
    clearTimeout(powerTextTimer);
    powerTextTimer = setTimeout(() => {
        if (game?.running) {
            if (game.player) updateConstellationHud();
            else if (game.runner) updateHud();
        }
    }, 2200);
}

function validarFecha() {
    const fecha = document.getElementById("fecha-login").value;
    const error = document.getElementById("error-login");

    // Mantiene la fecha del proyecto original.
    if (fecha === "2026-03-01") {
        error.textContent = "";
        cambiarPantalla("sec-login", "sec-cargando");
        iniciarCargando();
    } else {
        error.textContent = "Esa no es nuestra fecha. Inténtalo otra vez ❤️";
    }
}

function iniciarCargando() {
    const texto = document.getElementById("texto-cargando");
    const boton = document.getElementById("btn-broma");
    const progreso = document.getElementById("loading-progress");
    const subtitulo = document.getElementById("loading-subtitle");

    texto.textContent = "Preparando nuestros recuerdos";
    boton.classList.add("oculto");
    progreso.style.width = "0%";
    subtitulo.textContent = "Un momento, estoy juntando nuestra historia.";
    mostrarFotoCarga(0, "Cada foto guarda un pedacito de nosotros. ❤️");

    setTimeout(() => {
        texto.textContent = "Volviendo a nuestros momentos";
        progreso.style.width = "34%";
        mostrarFotoCarga(1, "Pequeños instantes que se volvieron inolvidables.");
    }, 900);
    setTimeout(() => {
        texto.textContent = "Nuestra historia, poquito a poquito";
        progreso.style.width = "68%";
        mostrarFotoCarga(2, "Qué bonito coincidir contigo, Daniela. ✨");
    }, 1900);
    setTimeout(() => {
        texto.textContent = "La coincidencia más bonita: DyD";
        progreso.style.width = "100%";
        subtitulo.textContent = "Todo está listo. ¿Empezamos nuestro recuerdo?";
        mostrarFotoCarga(3, "Y todavía nos quedan muchos momentos por vivir. ❤️");
        boton.classList.remove("oculto");
    }, 3000);
}

function mostrarFotoCarga(index, caption) {
    const image = document.getElementById("loading-photo");
    const number = document.getElementById("loading-number");
    const text = document.getElementById("loading-caption");
    if (!image || !number || !text) return;

    image.classList.remove("loading-photo-reveal");
    image.src = `assets/img/foto${(index % 19) + 1}.jpg`;
    number.textContent = String(index + 1).padStart(2, "0");
    text.textContent = caption;
    void image.offsetWidth;
    image.classList.add("loading-photo-reveal");
}

function irAVideo1() {
    cambiarPantalla("sec-cargando", "sec-video1");

    reproducirVideoConSonido("video1", () => {
        cambiarPantalla("sec-video1", "sec-intro-juego");
    }, 12);
}

function irAIntroJuego() {
    detenerVideo("video1");
    cambiarPantalla("sec-video1", "sec-intro-juego");
}

function iniciarMinijuegoMario() {
    cambiarPantalla("sec-intro-juego", "sec-juego");

    keys.left = false;
    keys.right = false;
    keys.jump = false;

    if (musica) {
        musica.volume = 0.34;
        const p = musica.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
    }

    iniciarJuegoEscape();
}

function iniciarJuegoConstelacion() {
    if (selectedMusicIndex === null) {
        const status = document.getElementById("music-choice-status");
        if (status) status.textContent = "Primero elige una música para poder empezar.";
        const firstTrack = document.querySelector(".music-choice");
        if (firstTrack) firstTrack.focus();
        return;
    }

    cambiarPantalla("sec-intro-juego", "sec-juego");
    keys.left = false;
    keys.right = false;
    keys.jump = false;

    if (musica) {
        musica.volume = 0.28;
        const selectedTrackUrl = new URL(musicTracks[selectedMusicIndex].src, document.baseURI).href;
        if (musica.src !== selectedTrackUrl) {
            musica.src = selectedTrackUrl;
            musica.load();
        }
        const playback = musica.play();
        if (playback && typeof playback.catch === "function") {
            playback.catch((error) => console.warn("No se pudo iniciar la música del juego:", error));
        }
    }

    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    const hearts = [
        [250, 425], [420, 340], [590, 425], [760, 290],
        [930, 390], [1070, 235], [170, 300], [520, 210],
        [690, 130], [900, 165]
    ].map(([x, y], i) => ({
        x, y, r: 13, collected: false, phase: i * 0.72
    }));

    game = {
        id: ++gameSession,
        canvas,
        ctx,
        W: 1180,
        H: 620,
        groundY: 525,
        running: true,
        paused: true,
        mode: selectedGameMode,
        last: performance.now(),
        elapsed: 0,
        collected: 0,
        attempts: 3,
        projectiles: [],
        projectileCooldown: 0,
        chaser: {
            x: 55,
            y: 447,
            w: 54,
            h: 78,
            vx: 0,
            vy: 0,
            grounded: true,
            jumpCooldown: 0,
            facing: 1,
            catchCooldown: 0,
            stunnedUntil: 0,
            fallen: false,
            starsUntil: 0,
            phraseIndex: -1,
            phraseUntil: 0
        },
        phrases: [
            "Te amo, ¿recuerdas nuestro primer entrenamiento juntos?",
            "¿Y si mejor te secuestro? Jeje.",
            "Te necesito un poco más cerca.",
            "Daniela, ¿te vas conmigo?",
            "No corras, mi amor...",
            "Te voy a recuperar, aunque tengas que perdonarme.",
            "Te necesito un poquito más cerca.",
            "Si te atrapo, me das otra oportunidad?",
            "Daniela, tú sabes que te amo.",
            "No me hagas perseguirte más...",
            "Ven conmigo, te prometo cuidarte.",
            "Mi corazón no sabe dejarte ir.",
            "Última oportunidad, preciosa..."
        ],
        player: {
            x: 120,
            y: 447,
            w: 54,
            h: 78,
            vx: 0,
            vy: 0,
            grounded: true,
            facing: 1
        },
        platforms: [
            [330, 390, 170], [500, 305, 180], [720, 350, 170],
            [880, 270, 150], [980, 190, 140], [120, 365, 150],
            [430, 255, 150], [640, 180, 150], [820, 215, 130]
        ],
        hearts,
        particles: [],
        stars: Array.from({ length: 75 }, (_, i) => ({
            x: (i * 193 + 37) % 1180,
            y: (i * 97 + 29) % 430,
            r: i % 7 === 0 ? 1.8 : 1,
            phase: i * 0.31
        })),
        imageElla: null,
        imageEl: null
    };

    resizeConstellationCanvas();
    window.onresize = resizeConstellationCanvas;

    window.onkeydown = (e) => {
        if (!game) return;
        if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
        if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
        if (e.code === "KeyX" || e.code === "KeyZ") golpearDaniel();
        if (e.code === "KeyF") lanzarOsito();
        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
            e.preventDefault();
            if (!keys.jump) {
                keys.jump = true;
                const p = game.player;
                if (p.grounded) {
                    p.vy = -680;
                    p.grounded = false;
                }
            }
        }
        if (e.code === "Escape") toggleConstellationPause();
    };

    window.onkeyup = (e) => {
        if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
        if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") keys.jump = false;
    };

    setupConstellationTouchControls();
    showGameMessage(
        "Daniela y Daniel",
        "Recoge los corazones y salta por las plataformas. Cuando Daniel se acerque, pulsa Golpear para dejarlo en el suelo tres segundos.",
        "Comenzar",
        () => { game.paused = false; },
        false
    );

    requestAnimationFrame((now) => constellationLoop(now, game.id));
}

function resizeConstellationCanvas() {
    if (!game?.canvas) return;
    const rect = game.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    game.canvas.width = Math.floor(rect.width * dpr);
    game.canvas.height = Math.floor(rect.height * dpr);
}

function setupConstellationTouchControls() {
    const joystick = document.getElementById("game-joystick");
    const knob = document.getElementById("joystick-knob");
    const jumpButton = document.getElementById("jump-button");
    const punchButton = document.getElementById("punch-button");
    const throwButton = document.getElementById("throw-button");

    const resetJoystick = () => {
        keys.left = false;
        keys.right = false;
        if (knob) knob.style.transform = "translate(-50%, -50%)";
    };

    if (joystick) {
        const moveJoystick = (event) => {
            event.preventDefault();
            const rect = joystick.getBoundingClientRect();
            const dx = event.clientX - (rect.left + rect.width / 2);
            const dy = event.clientY - (rect.top + rect.height / 2);
            const max = rect.width * .28;
            const length = Math.hypot(dx, dy) || 1;
            const scale = Math.min(1, max / length);
            const x = dx * scale;
            const y = dy * scale;
            if (knob) knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
            keys.left = dx < -18;
            keys.right = dx > 18;

            if (dy < -35 && game?.player?.grounded) {
                game.player.vy = -680;
                game.player.grounded = false;
            }
        };

        joystick.onpointerdown = (event) => {
            joystick.setPointerCapture(event.pointerId);
            moveJoystick(event);
        };
        joystick.onpointermove = (event) => {
            if (joystick.hasPointerCapture(event.pointerId)) moveJoystick(event);
        };
        joystick.onpointerup = resetJoystick;
        joystick.onpointercancel = resetJoystick;
    }

    if (jumpButton) {
        jumpButton.onpointerdown = (event) => {
            event.preventDefault();
            if (game?.player?.grounded) {
                game.player.vy = -680;
                game.player.grounded = false;
            }
        };
    }

    if (punchButton) {
        punchButton.onpointerdown = (event) => {
            event.preventDefault();
            golpearDaniel();
        };
    }
    if (throwButton) {
        throwButton.onpointerdown = (event) => {
            event.preventDefault();
            lanzarOsito();
        };
    }
}

function toggleConstellationPause() {
    if (!game || !game.running) return;
    game.paused = !game.paused;
    const box = document.getElementById("game-message");
    if (game.paused) {
        showGameMessage("Pausa", "Respira un segundo. Nuestros momentos siguen aquí.", "Continuar", () => {
            game.paused = false;
        }, false);
    } else {
        box.classList.add("hidden");
    }
}

function constellationLoop(now, sessionId) {
    if (!game || !game.running || game.id !== sessionId) return;
    const dt = Math.min((now - game.last) / 1000, 0.032);
    game.last = now;
    if (!game.paused) {
        game.elapsed += dt;
        updateConstellation(dt);
    }
    drawConstellation();
    requestAnimationFrame((time) => constellationLoop(time, sessionId));
}

function updateConstellation(dt) {
    const p = game.player;
    const d = game.chaser;
    d.catchCooldown = Math.max(0, d.catchCooldown - dt);
    d.phraseUntil = Math.max(0, d.phraseUntil - dt);
    d.stunnedUntil = Math.max(0, d.stunnedUntil - dt);
    d.starsUntil = Math.max(0, d.starsUntil - dt);

    if (d.stunnedUntil <= 0) d.fallen = false;

    const punchButton = document.getElementById("punch-button");
    const throwButton = document.getElementById("throw-button");
    const distanceForPunch = Math.hypot(p.x - d.x, p.y - d.y);
    if (punchButton) {
        if (distanceForPunch < 115 && d.stunnedUntil <= 0) punchButton.classList.remove("hidden");
        else punchButton.classList.add("hidden");
    }
    if (throwButton) {
        throwButton.classList.toggle("hidden", game.mode !== "me-odias" || d.stunnedUntil > 0);
    }

    const direction = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (direction !== 0) p.facing = direction;
    const targetVx = direction * 300;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * 9);
    p.x += p.vx * dt;
    p.x = Math.max(30, Math.min(game.W - p.w - 30, p.x));

    p.vy += 1650 * dt;
    p.y += p.vy * dt;

    p.grounded = false;
    if (p.y + p.h >= game.groundY) {
        p.y = game.groundY - p.h;
        p.vy = 0;
        p.grounded = true;
    }

    for (const platform of game.platforms) {
        const [px, py, pw] = platform;
        const previousBottom = p.y + p.h - p.vy * dt;
        if (
            p.vy >= 0 &&
            previousBottom <= py + 8 &&
            p.y + p.h >= py &&
            p.x + p.w > px &&
            p.x < px + pw
        ) {
            p.y = py - p.h;
            p.vy = 0;
            p.grounded = true;
        }
    }

    const distanceToDaniel = p.x - d.x;
    const distanceAbs = Math.abs(distanceToDaniel);
    d.facing = distanceToDaniel >= 0 ? 1 : -1;

    const pressure = 125 + game.collected * 9;
    d.jumpCooldown = Math.max(0, d.jumpCooldown - dt);
    if (d.stunnedUntil > 0) {
        d.vx = 0;
    } else if (distanceAbs > 75) {
        const chaseTarget = Math.sign(distanceToDaniel) * Math.min(220, pressure);
        d.vx += (chaseTarget - d.vx) * Math.min(1, dt * 2.5);
    } else {
        d.vx += (0 - d.vx) * Math.min(1, dt * 5);
    }
    d.x += d.vx * dt;
    d.x = Math.max(20, Math.min(game.W - d.w - 20, d.x));

    if (d.stunnedUntil > 0) {
        d.y = game.groundY - d.h;
        d.vy = 0;
        d.grounded = true;
    } else {
        const chaserFeetBefore = d.y + d.h;
        const chaserXBefore = d.x - d.vx * dt;
        const playerFeet = p.y + p.h;
        const playerIsHigher = playerFeet < chaserFeetBefore - 48;

        if (d.grounded && d.jumpCooldown <= 0 && playerIsHigher) {
            const targetPlatform = game.platforms
                .filter(([platformX, platformY, platformWidth]) =>
                    platformY < chaserFeetBefore - 30 &&
                    platformY >= playerFeet - 35 &&
                    platformY > chaserFeetBefore - 185 &&
                    platformX + platformWidth > d.x - 45 &&
                    platformX < d.x + d.w + 205 &&
                    Math.sign((platformX + platformWidth / 2) - d.x) === Math.sign(distanceToDaniel)
                )
                .sort((a, b) => Math.abs((a[1] + p.h) - p.y) - Math.abs((b[1] + p.h) - p.y))[0];

            if (targetPlatform) {
                d.vy = -760;
                d.grounded = false;
                d.jumpCooldown = .8;
            }
        }

        d.vy += 1650 * dt;
        d.y += d.vy * dt;
        d.grounded = false;

        if (d.y + d.h >= game.groundY) {
            d.y = game.groundY - d.h;
            d.vy = 0;
            d.grounded = true;
        }

        for (const [platformX, platformY, platformWidth] of game.platforms) {
            const previousBottom = chaserFeetBefore;
            const crossedPlatform = previousBottom <= platformY + 8 &&
                d.y + d.h >= platformY &&
                d.vy >= 0;
            const crossedHorizontally = chaserXBefore + d.w > platformX &&
                chaserXBefore < platformX + platformWidth &&
                d.x + d.w > platformX &&
                d.x < platformX + platformWidth;

            if (crossedPlatform && crossedHorizontally) {
                d.y = platformY - d.h;
                d.vy = 0;
                d.grounded = true;
                break;
            }
        }
    }

    updateConstellationProjectiles(dt);

    if (distanceAbs < 210 && d.phraseUntil <= 0) {
        d.phraseIndex = (d.phraseIndex + 1) % game.phrases.length;
        d.phraseUntil = 3.2;
    }

    if (
        distanceAbs < 46 &&
        Math.abs((p.y + p.h) - (d.y + d.h)) < 70 &&
        d.catchCooldown <= 0 &&
        d.stunnedUntil <= 0 &&
        game.attempts > 0
    ) {
        d.catchCooldown = 3.5;
        game.attempts -= 1;
        addConstellationBurst(p.x + p.w / 2, p.y + 30, 24);
        game.paused = true;
        const caughtGame = game;
        showCaughtMoment();
        setTimeout(() => {
            if (game !== caughtGame || !game.running) return;
            document.getElementById("game-message").classList.add("hidden");
            p.x = 120;
            p.y = 447;
            p.vx = 0;
            p.vy = 0;
            d.x = 55;
            d.y = game.groundY - d.h;
            d.vx = 0;
            d.vy = 0;
            d.stunnedUntil = 0;
            d.fallen = false;
            d.grounded = true;

            if (game.attempts <= 0) {
                game.attempts = 3;
                game.collected = 0;
                for (const heart of game.hearts) heart.collected = false;
                showGameMessage(
                    "Otra oportunidad ❤️",
                    "Empezamos de nuevo. Esta vez, ¡corre por los corazones!",
                    "Volver a jugar",
                    () => { game.paused = false; },
                    false
                );
            } else {
                game.paused = false;
                setPowerText(`Te quedan ${game.attempts} oportunidades. ¡Sigue por los corazones!`);
            }
            updateConstellationHud();
        }, 2200);
        updateConstellationHud();
        return;
    }

    for (const heart of game.hearts) {
        if (heart.collected) continue;
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        if (Math.hypot(cx - heart.x, cy - heart.y) < 43) {
            heart.collected = true;
            game.collected += 1;
            addConstellationBurst(heart.x, heart.y, 18);
            setPowerText(`♥ ${game.collected} de 10 corazones encontrados`);
            if (game.collected === 10) {
                game.running = false;
                keys.left = false;
                keys.right = false;
                setTimeout(irARecuerdos, 650);
            }
        }
    }

    updateConstellationParticles(dt);
    updateConstellationHud();
}

function addConstellationBurst(x, y, amount) {
    for (let i = 0; i < amount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 150;
        game.particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: .7 + Math.random() * .5,
            max: 1.2,
            size: 2 + Math.random() * 4
        });
    }
}

function updateConstellationParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i--) {
        const particle = game.particles[i];
        particle.life -= dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += 120 * dt;
        if (particle.life <= 0) game.particles.splice(i, 1);
    }
}

function golpearDaniel() {
    if (!game?.chaser || !game.player) return;
    const d = game.chaser;
    const p = game.player;
    const distance = Math.hypot(p.x - d.x, p.y - d.y);

    if (distance >= 115 || d.stunnedUntil > 0) return;

    d.fallen = true;
    d.stunnedUntil = 3;
    d.starsUntil = 3;
    d.catchCooldown = 3.2;
    d.vx = 0;
    d.vy = 0;
    d.grounded = true;
    d.y = game.groundY - d.h;
    d.phraseIndex = 0;
    d.phraseUntil = 2.5;
    p.facing = d.x > p.x ? 1 : -1;
    addConstellationBurst(d.x + d.w / 2, d.y + d.h / 2, 28);
    setPowerText("¡Daniel cayó! Daniela ganó 3 segundos.");

    const punchButton = document.getElementById("punch-button");
    if (punchButton) punchButton.classList.add("hidden");
}

function lanzarOsito() {
    if (!game?.running || game.paused || game.mode !== "me-odias" || !game.chaser || !game.player) return;
    if (game.projectileCooldown > 0 || game.chaser.stunnedUntil > 0) return;

    const p = game.player;
    const d = game.chaser;
    const startX = p.x + p.w / 2;
    const startY = p.y + p.h / 2;
    const targetX = d.x + d.w / 2 - startX;
    const targetY = d.y + d.h / 2 - startY;
    const distance = Math.hypot(targetX, targetY) || 1;
    const speed = 610;

    p.facing = Math.sign(targetX) || p.facing;
    game.projectiles.push({
        x: startX,
        y: startY,
        vx: targetX / distance * speed,
        vy: targetY / distance * speed,
        speed,
        life: 5
    });
    game.projectileCooldown = .65;
    setPowerText("¡El osito persigue a Daniel hasta alcanzarlo! 🧸");
}

function updateConstellationProjectiles(dt) {
    game.projectileCooldown = Math.max(0, game.projectileCooldown - dt);
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
        const projectile = game.projectiles[i];
        projectile.life -= dt;
        const d = game.chaser;
        const targetX = d.x + d.w / 2;
        const targetY = d.y + d.h / 2;
        const dx = targetX - projectile.x;
        const dy = targetY - projectile.y;
        const distance = Math.hypot(dx, dy);
        const travel = Math.min(projectile.speed * dt, distance);
        if (distance > 0) {
            projectile.vx = dx / distance * projectile.speed;
            projectile.vy = dy / distance * projectile.speed;
            projectile.x += dx / distance * travel;
            projectile.y += dy / distance * travel;
        }

        const hit = projectile.x >= d.x - 12 &&
            projectile.x <= d.x + d.w + 12 &&
            projectile.y >= d.y - 12 &&
            projectile.y <= d.y + d.h + 12;

        if (hit && d.stunnedUntil <= 0) {
            d.fallen = true;
            d.stunnedUntil = 3;
            d.starsUntil = 3;
            d.catchCooldown = 3.2;
            d.vx = 0;
            d.vy = 0;
            d.grounded = true;
            d.y = game.groundY - d.h;
            addConstellationBurst(d.x + d.w / 2, d.y + d.h / 2, 24);
            setPowerText("¡Osito certero! Daniel cayó por 3 segundos ✨");
            game.projectiles.splice(i, 1);
        } else if (projectile.life <= 0) {
            game.projectiles.splice(i, 1);
        }
    }
}

function updateConstellationHud() {
    document.getElementById("hud-distancia").textContent = `${game.collected} / 10`;
    document.getElementById("hud-puntos").textContent = String(game.collected * 100).padStart(4, "0");
    document.getElementById("hud-corazones").textContent =
        "❤️".repeat(game.attempts) + "🖤".repeat(Math.max(0, 3 - game.attempts));
    document.getElementById("power-fill").style.width = `${game.collected * 10}%`;
}

/* =========================================================
   JUEGO DE ESCAPE
   Juego de plataformas lateral original, con:
   - Ella como protagonista.
   - Él como perseguidor.
   - Mundos largos.
   - Obstáculos.
   - Corazones.
   - Monedas.
   - 3 poderes.
   - Perseguidor cambia a propulsor al activar poder.
========================================================= */

function iniciarJuegoEscape() {
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    const imgElla = new Image();
    imgElla.src = "assets/img/foto1.jpg";

    const imgEl = new Image();
    imgEl.src = "assets/img/foto2.jpg";

    const W = 1180;
    const H = 620;
    const groundY = 515;
    const worldWidth = 9000;

    game = {
        id: ++gameSession,
        canvas,
        ctx,
        W,
        H,
        groundY,
        worldWidth,
        running: true,
        paused: false,
        last: performance.now(),
        elapsed: 0,
        cameraX: 0,
        score: 0,
        distance: 0,
        hearts: 3,
        power: 0,
        powerCount: 0,
        runner: {
            x: 180,
            y: groundY - 78,
            w: 54,
            h: 78,
            vx: 0,
            vy: 0,
            autoSpeed: 300,
            jump: 680,
            grounded: true,
            invincible: 0,
            shield: 0,
            boost: 0
        },
        chaser: {
            x: -260,
            y: groundY - 72,
            w: 50,
            h: 72,
            speed: 275,
            state: "run",
            stunUntil: 0,
            impulseUntil: 0,
            impulseCooldown: 0,
            nextImpulseDistance: 240
        },
        obstacles: createObstacles(),
        collectibles: createCollectibles(),
        particles: [],
        imageElla: imgElla,
        imageEl: imgEl
    };

    resizeCanvas();
    window.onresize = resizeCanvas;
    setupGameControls();
    game.paused = true;
    showGameMessage(
        "¿Lista?",
        "Salta los obstáculos, recoge el poder azul y usa las flechas para controlar tu ritmo.",
        "Comenzar",
        () => { game.paused = false; },
        false
    );

    requestAnimationFrame((now) => gameLoop(now, game.id));
}

function resizeCanvas() {
    if (!game?.canvas) return;
    const rect = game.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    game.canvas.width = Math.floor(rect.width * dpr);
    game.canvas.height = Math.floor(rect.height * dpr);
    game.scaleX = rect.width / game.W;
    game.scaleY = rect.height / game.H;
}

function worldToScreenX(x) {
    return x - game.cameraX;
}

function createObstacles() {
    const obs = [];
    // Obstáculos más fáciles: menos cantidad, más separación y sin huecos.
    const types = ["crate", "spike"];
    const positions = [
        780, 1280, 1810, 2360, 2920, 3500, 4100, 4700, 5300, 5900, 6500, 7100, 7700
    ];

    positions.forEach((x, i) => {
        const type = types[i % types.length];
        let width = 54;
        let height = 52;

        if (type === "spike") {
            width = 44;
            height = 24;
        } else {
            width = 46;
            height = 40;
        }

        obs.push({
            x,
            y: type === "arch" ? gameGroundYHack() - height : gameGroundYHack() - height,
            w: width,
            h: height,
            type,
            hit: false
        });


    });

    return obs;

    function gameGroundYHack() {
        return 515;
    }
}

function createCollectibles() {
    const items = [];
    const positions = [460, 760, 1040, 1320, 1650, 1940, 2250, 2540, 2880, 3200, 3530, 3850, 4170, 4480, 4780, 5120, 5420, 5750, 6070, 6400, 6720, 7150];
    positions.forEach((x, i) => {
        items.push({
            x,
            y: 300 + (i % 3) * 52,
            type: i % 5 === 0 ? "power" : "coin",
            r: i % 5 === 0 ? 16 : 9,
            collected: false,
            phase: Math.random() * Math.PI * 2
        });
    });
    return items;
}

function setupGameControls() {
    window.onkeydown = (e) => {
        if (!game) return;

        if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
        if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;

        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
            e.preventDefault();
            if (!keys.jump) {
                keys.jump = true;
                tryJump();
            }
        }

        if (e.code === "Escape") {
            togglePause();
        }
    };

    window.onkeyup = (e) => {
        if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
        if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") keys.jump = false;
    };

    const bindHold = (selector, prop) => {
        const btn = document.querySelector(selector);
        if (!btn) return;
        const down = (e) => {
            e.preventDefault();
            if (prop === "jump") {
                tryJump();
            } else {
                keys[prop] = true;
            }
        };
        const up = (e) => {
            e.preventDefault();
            if (prop !== "jump") keys[prop] = false;
        };
        btn.addEventListener("pointerdown", down);
        btn.addEventListener("pointerup", up);
        btn.addEventListener("pointercancel", up);
        btn.addEventListener("pointerleave", up);
    };

    bindHold(".control-left", "left");
    bindHold(".control-right", "right");
    bindHold(".control-jump", "jump");
}

function tryJump() {
    if (!game || !game.running || game.paused) return;
    const r = game.runner;
    if (r.grounded) {
        r.vy = -r.jump;
        r.grounded = false;
        addDust(r.x, r.y + r.h);
    }
}

function togglePause() {
    if (!game || !game.running) return;
    game.paused = !game.paused;
    const msg = document.getElementById("game-message");

    if (game.paused) {
        showGameMessage("Pausa", "Tómate un segundo. Cuando estés lista, sigue corriendo. ❤️", "Continuar", () => {
            game.paused = false;
        }, false);
    } else {
        msg.classList.add("hidden");
    }
}

function gameLoop(now, sessionId) {
    if (!game || !game.running || game.id !== sessionId) return;

    const dt = Math.min((now - game.last) / 1000, 0.032);
    game.last = now;

    if (!game.paused) {
        game.elapsed += dt;
        updateGame(dt);
    }

    drawGame();
    requestAnimationFrame((time) => gameLoop(time, sessionId));
}

function updateGame(dt) {
    const g = game;
    const r = g.runner;
    const c = g.chaser;

    if (r.invincible > 0) r.invincible -= dt;
    if (r.shield > 0) r.shield -= dt;
    if (r.boost > 0) r.boost -= dt;
    if (c.stunUntil > 0) c.stunUntil -= dt;
    if (c.impulseUntil > 0) c.impulseUntil -= dt;
    if (c.impulseCooldown > 0) c.impulseCooldown -= dt;

    // Ella siempre corre hacia adelante.
    // ← la hace más lenta, → la acelera y SPACE permite saltar.
    const input = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    let targetSpeed = r.autoSpeed + input * 150;

    // Cada vez que ella intenta correr más rápido, yo recibo un impulso. 😈
    if (input > 0 && c.impulseCooldown <= 0) {
        activarImpulsoPerseguidor();
    }

    if (r.boost > 0) {
        targetSpeed *= 1.42;
    }

    targetSpeed = Math.max(115, targetSpeed);
    r.vx += (targetSpeed - r.vx) * Math.min(1, dt * 7);

    r.x += Math.max(70, r.vx) * dt;
    r.x = Math.min(g.worldWidth - 120, r.x);

    r.vy += 1900 * dt;
    r.y += r.vy * dt;

    if (r.y + r.h >= g.groundY) {
        r.y = g.groundY - r.h;
        r.vy = 0;
        r.grounded = true;
    }

    updateObstacles(dt);
    updateCollectibles(dt);

    // Cada cierto tramo también recibo un impulso automático para que la persecución nunca se vuelva fácil.
    const currentDistance = Math.floor(r.x / 7);
    if (currentDistance >= c.nextImpulseDistance && c.impulseCooldown <= 0) {
        activarImpulsoPerseguidor();
        c.nextImpulseDistance += 240;
    }

    // Yo siempre la persigo y, cuando tengo impulso, acelero bastante.
    let chaseSpeed = c.speed + Math.min(85, g.distance * 0.03);

    if (c.stunUntil > 0) {
        chaseSpeed = 90;
        c.state = "stunned";
    } else if (c.impulseUntil > 0) {
        chaseSpeed += 245;
        c.state = "rocket";
    } else {
        c.state = "run";
    }

    const maxStep = chaseSpeed * dt;
    c.x += Math.min(maxStep, Math.max(0, r.x - c.x - 18));

    // Cuando me acerco lo suficiente, queda atrapada y comienza el VIDEO 2.
    const verticalOverlap = r.y < c.y + c.h && r.y + r.h > c.y;
    const caught = c.x + c.w >= r.x + 8 && verticalOverlap;

    if (caught) {
        atraparRunner();
        return;
    }

    // Al acercarse al final, yo acelero poco a poco para asegurar la captura.
    if (r.x >= g.worldWidth - 2200) {
        const progreso = (r.x - (g.worldWidth - 2200)) / 2200;
        c.speed = 275 + progreso * 260;
    } else {
        c.speed = 275 + Math.min(45, g.distance * 0.015);
    }

    const targetCam = Math.max(0, r.x - 290);
    g.cameraX += (targetCam - g.cameraX) * Math.min(1, dt * 5);
    g.cameraX = Math.max(0, Math.min(g.worldWidth - g.W, g.cameraX));

    g.distance = Math.max(g.distance, Math.floor(r.x / 7));
    g.score += Math.max(0, Math.floor(Math.abs(r.vx) * dt * 0.25));

    updateHud();
    updateParticles(dt);
}

function updateObstacles(dt) {
    const r = game.runner;

    for (const o of game.obstacles) {
        if (o.hit) continue;

        if (rectsOverlap(
            r.x + 8, r.y + 8, r.w - 16, r.h - 10,
            o.x, o.y, o.w, o.h
        )) {
            if (r.invincible > 0 || r.shield > 0) {
                o.hit = true;
                addBurst(o.x + o.w / 2, o.y + o.h / 2, "#ff7aa9", 14);
                game.score += 70;
            } else {
                loseHeart();
                o.hit = true;
            }
        }
    }
}

function updateCollectibles(dt) {
    const r = game.runner;

    for (const item of game.collectibles) {
        if (item.collected) continue;

        if (rectsOverlap(
            r.x, r.y, r.w, r.h,
            item.x - item.r, item.y - item.r, item.r * 2, item.r * 2
        )) {
            item.collected = true;

            if (item.type === "coin") {
                game.score += 150;
                addBurst(item.x, item.y, "#ffd95e", 10);
            } else {
                game.powerCount += 1;
                game.power = 100;

                // EL PODER AZUL AYUDA A ELLA A CORRER; no toca el bucle
                // ni llama funciones inexistentes, que era lo que detenía
                // la animación al recogerlo.
                r.boost = 3.8;
                r.shield = 2.0;

                addBurst(item.x, item.y, "#76e0ff", 30);
                setPowerText(`🔵 PODER AZUL ${game.powerCount} — ¡CORRE!`);

                // Pequeño salto automático al recogerlo para que se note.
                r.vy = -760;
                r.grounded = false;
            }
        }
    }

    const decay = game.powerCount ? 18 : 30;
    game.power = Math.max(0, game.power - decay * dt);
}

function powerMessage(n) {
    return `🔵 PODER AZUL ${n} — ¡CORRE!`;
}

function activarImpulsoPerseguidor() {
    if (!game) return;
    const c = game.chaser;
    c.impulseUntil = 1.05;
    c.impulseCooldown = 2.5;
    c.state = "rocket";
    addBurst(c.x + c.w / 2, c.y + c.h / 2, "#ff7aa9", 12);
    setPowerText("🔥 ¡ME DISTE UN IMPULSO! JEJE, AHORA VOY MÁS RÁPIDO 😈");
}

function atraparRunner() {
    if (!game || !game.running) return;

    game.running = false;
    keys.left = false;
    keys.right = false;
    keys.jump = false;

    if (musica) musica.pause();

    // La captura termina el minijuego y lleva directamente al segundo video.
    irARecuerdos();
}

function loseHeart() {
    if (!game || game.runner.invincible > 0) return;

    game.hearts -= 1;
    game.runner.invincible = 1.2;
    game.runner.shield = 0;
    game.runner.x = Math.max(90, game.runner.x - 90);
    game.chaser.x = Math.max(0, game.runner.x - 230);
    addBurst(game.runner.x, game.runner.y + 30, "#ff4f8b", 22);

    // Los obstáculos no cortan la historia; la persecución continúa
    // hasta que yo consiga atraparla.
    if (game.hearts <= 0) {
        game.hearts = 1;
    }
}


function showGameMessage(title, text, buttonText, callback, allowClose = true) {
    const box = document.getElementById("game-message");
    box.classList.remove("hidden");
    box.innerHTML = `
        <div class="message-card">
            <div class="eyebrow">MODO AVENTURA</div>
            <h3>${title}</h3>
            <p>${text}</p>
            <button class="btn btn-primary" id="game-message-btn">${buttonText}</button>
        </div>
    `;

    document.getElementById("game-message-btn").onclick = () => {
        box.classList.add("hidden");
        if (callback) callback();
    };
}

function showCaughtMoment() {
    const box = document.getElementById("game-message");
    box.classList.remove("hidden");
    box.innerHTML = `
        <div class="message-card catch-message-card">
            <div class="catch-embrace" aria-hidden="true">🫂💋</div>
            <div class="eyebrow">UN MOMENTITO DE AMOR</div>
            <h3>¡Te alcancé!</h3>
            <p>Daniel abraza a Daniela y le da un beso ❤️</p>
            <div class="catch-hearts" aria-hidden="true">♡　♥　♡</div>
        </div>
    `;
}

function updateHud() {
    if (!game) return;

    document.getElementById("hud-distancia").textContent = `${game.distance} m`;
    document.getElementById("hud-puntos").textContent = String(game.score).padStart(4, "0");
    document.getElementById("hud-corazones").textContent =
        "❤️".repeat(Math.max(0, game.hearts)) +
        "🖤".repeat(Math.max(0, 3 - game.hearts));

    document.getElementById("power-fill").style.width = `${game.power}%`;

    if (game.runner.boost > 0) {
        document.getElementById("powerup-status").textContent =
            "🔵 Poder azul activo — ¡corre!";
    } else if (game.runner.shield > 0) {
        document.getElementById("powerup-status").textContent =
            "🛡️ Escudo activo.";
    } else {
        document.getElementById("powerup-status").textContent =
            "Yo voy detrás de ti... ¡corre!";
    }
}

function drawGame() {
    if (!game) return;

    const ctx = game.ctx;
    const canvas = game.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sx = cssWidth / game.W;
    const sy = cssHeight / game.H;

    ctx.clearRect(0, 0, cssWidth, cssHeight);
    ctx.save();
    ctx.scale(sx, sy);

    drawBackground(ctx);

    // World.
    ctx.save();
    ctx.translate(-game.cameraX, 0);

    drawWorld(ctx);
    drawCollectibles(ctx);
    drawObstacles(ctx);

    drawCharacter(ctx, game.chaser, game.imageEl, false);
    drawCharacter(ctx, game.runner, game.imageElla, true);

    drawParticles(ctx);

    ctx.restore();

    drawVignette(ctx);

    ctx.restore();
}

function drawBackground(ctx) {
    const g = game;

    const grad = ctx.createLinearGradient(0, 0, 0, g.H);
    grad.addColorStop(0, "#19172b");
    grad.addColorStop(.56, "#101022");
    grad.addColorStop(1, "#08070e");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, g.W, g.H);

    // Fondo parallax 1.
    ctx.fillStyle = "rgba(118, 224, 255, .05)";
    for (let i = 0; i < 9; i++) {
        const x = ((i * 180) - (g.cameraX * .18)) % (g.W + 180);
        ctx.beginPath();
        ctx.arc(x, 95 + (i % 3) * 58, 42 + (i % 2) * 16, 0, Math.PI * 2);
        ctx.fill();
    }

    // Lunas/luces.
    ctx.fillStyle = "rgba(255, 255, 255, .8)";
    for (let i = 0; i < 28; i++) {
        const x = ((i * 127) - game.cameraX * .08) % (g.W + 127);
        const y = 34 + ((i * 57) % 250);
        const r = i % 4 === 0 ? 2 : 1;
        ctx.globalAlpha = .45 + ((i % 3) * .12);
        ctx.beginPath();
        ctx.arc(x < 0 ? x + g.W + 127 : x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Silueta de ciudad.
    ctx.fillStyle = "#0b0a13";
    const offset = -(game.cameraX * .25);
    for (let i = -2; i < 15; i++) {
        const x = i * 95 + offset;
        const h = 70 + (i % 4) * 26;
        ctx.fillRect(x, g.groundY - 140 - h, 74, h + 140);
    }
}

function drawWorld(ctx) {
    const g = game;
    const floor = g.groundY;

    // Plataforma superior.
    ctx.fillStyle = "#242034";
    ctx.fillRect(0, floor, g.worldWidth, 105);

    // Piso luminoso.
    ctx.fillStyle = "#3d3650";
    ctx.fillRect(0, floor, g.worldWidth, 10);

    // Líneas del piso.
    ctx.strokeStyle = "rgba(255,255,255,.07)";
    ctx.lineWidth = 1;
    for (let x = 0; x < g.worldWidth; x += 56) {
        ctx.beginPath();
        ctx.moveTo(x, floor + 10);
        ctx.lineTo(x, g.H);
        ctx.stroke();
    }

    // Meta.
    const finishX = g.worldWidth - 180;
    ctx.fillStyle = "#ff4f8b";
    ctx.fillRect(finishX, floor - 145, 7, 145);
    ctx.fillStyle = "#ff7aa9";
    ctx.beginPath();
    ctx.moveTo(finishX + 7, floor - 140);
    ctx.lineTo(finishX + 94, floor - 116);
    ctx.lineTo(finishX + 7, floor - 91);
    ctx.closePath();
    ctx.fill();

    ctx.font = "700 12px 'DM Sans'";
    ctx.fillStyle = "#fff";
    ctx.fillText("META", finishX - 2, floor - 158);
}

function drawObstacles(ctx) {
    for (const o of game.obstacles) {
        if (o.x + o.w < game.cameraX - 100 || o.x > game.cameraX + game.W + 100) continue;

        if (o.type === "crate") {
            drawCrate(ctx, o.x, o.y, o.w, o.h);
        } else if (o.type === "spike") {
            ctx.fillStyle = "#ff5d7b";
            const spikes = 4;
            const sw = o.w / spikes;
            for (let i = 0; i < spikes; i++) {
                ctx.beginPath();
                ctx.moveTo(o.x + i * sw, o.y + o.h);
                ctx.lineTo(o.x + i * sw + sw / 2, o.y);
                ctx.lineTo(o.x + (i + 1) * sw, o.y + o.h);
                ctx.closePath();
                ctx.fill();
            }
        } else if (o.type === "gap") {
            ctx.fillStyle = "#05050a";
            ctx.fillRect(o.x, game.groundY - 2, o.w, 28);
            ctx.strokeStyle = "#ff4f8b";
            ctx.beginPath();
            ctx.moveTo(o.x, game.groundY);
            ctx.lineTo(o.x + o.w, game.groundY);
            ctx.stroke();
        } else if (o.type === "arch") {
            ctx.fillStyle = "#40384f";
            ctx.fillRect(o.x, o.y, o.w, o.h);
            ctx.fillStyle = "#ff4f8b";
            ctx.fillRect(o.x + 10, o.y + 12, o.w - 20, 6);
            ctx.clearRect(o.x + 16, o.y + 35, o.w - 32, o.h - 35);
        }
    }
}

function drawCrate(ctx, x, y, w, h) {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, "#5a536a");
    grad.addColorStop(1, "#302b3e");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = "rgba(255,255,255,.15)";
    ctx.strokeRect(x, y, w, h);

    ctx.strokeStyle = "#ff7aa9";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8);
    ctx.lineTo(x + w - 8, y + h - 8);
    ctx.moveTo(x + w - 8, y + 8);
    ctx.lineTo(x + 8, y + h - 8);
    ctx.stroke();
}

function drawCollectibles(ctx) {
    for (const item of game.collectibles) {
        if (item.collected) continue;
        if (item.x < game.cameraX - 70 || item.x > game.cameraX + game.W + 70) continue;

        const bounce = Math.sin(game.elapsed * 4 + item.phase) * 4;
        const y = item.y + bounce;

        if (item.type === "coin") {
            ctx.fillStyle = "#ffd95e";
            ctx.beginPath();
            ctx.arc(item.x, y, item.r, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#fff2aa";
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = "#5c4810";
            ctx.font = "700 12px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("★", item.x, y + 1);
            ctx.textAlign = "left";
        } else {
            ctx.shadowColor = "#76e0ff";
            ctx.shadowBlur = 20;
            ctx.fillStyle = "#76e0ff";
            ctx.beginPath();
            ctx.arc(item.x, y, item.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            ctx.fillStyle = "#0d2440";
            ctx.font = "700 14px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("⚡", item.x, y);
            ctx.textAlign = "left";
        }
    }
}

function drawCharacter(ctx, actor, image, isRunner) {
    const x = actor.x;
    const y = actor.y;

    // Sombra.
    ctx.fillStyle = "rgba(0,0,0,.28)";
    ctx.beginPath();
    ctx.ellipse(x + actor.w/2, game.groundY + 3, actor.w * .62, 8, 0, 0, Math.PI*2);
    ctx.fill();

    if (isRunner && actor.shield > 0) {
        ctx.strokeStyle = "rgba(118,224,255,.92)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + actor.w/2, y + actor.h/2, 43 + Math.sin(game.elapsed*8)*2, 0, Math.PI*2);
        ctx.stroke();

        ctx.fillStyle = "rgba(118,224,255,.08)";
        ctx.fill();
    }

    if (!isRunner && game.chaser.state === "rocket") {
        // Efecto visual del impulso.
        ctx.fillStyle = "#ffbe55";
        ctx.beginPath();
        ctx.moveTo(x + actor.w + 2, y + actor.h - 22);
        ctx.lineTo(x + actor.w + 30, y + actor.h - 12);
        ctx.lineTo(x + actor.w + 2, y + actor.h - 2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#ff4f8b";
        ctx.beginPath();
        ctx.moveTo(x + actor.w + 10, y + actor.h - 18);
        ctx.lineTo(x + actor.w + 24, y + actor.h - 12);
        ctx.lineTo(x + actor.w + 10, y + actor.h - 7);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "700 11px 'DM Sans'";
        ctx.fillText("¡IMPULSO!", x - 2, y - 12);
    } else if (!isRunner && game.chaser.state === "run") {
        const distanceToRunner = game.runner.x - game.chaser.x;
        if (distanceToRunner < 210) {
            ctx.fillStyle = "#ff7aa9";
            ctx.font = "700 11px 'DM Sans'";
            ctx.fillText("TE ALCANZO", x - 3, y - 12);
        }
    }

    if (image && image.complete && image.naturalWidth > 0) {
        ctx.save();
        if (isRunner && actor.invincible > 0 && Math.floor(game.elapsed*14)%2===0) {
            ctx.globalAlpha = .35;
        }
        ctx.drawImage(image, x, y, actor.w, actor.h);
        ctx.restore();
    } else {
        drawFallbackCharacter(ctx, actor, isRunner);
    }

}

function drawFallbackCharacter(ctx, actor, isRunner) {
    const x = actor.x;
    const y = actor.y;

    ctx.fillStyle = isRunner ? "#ff8cb3" : "#8c7dff";
    ctx.beginPath();
    ctx.arc(x + actor.w/2, y + 17, 16, 0, Math.PI*2);
    ctx.fill();

    ctx.fillStyle = isRunner ? "#f4e4ea" : "#dedaf7";
    ctx.fillRect(x + 8, y + 31, actor.w - 16, 35);

    ctx.fillStyle = "#19131a";
    ctx.fillRect(x + 10, y + 61, 13, 17);
    ctx.fillRect(x + actor.w - 23, y + 61, 13, 17);
}

function addDust(x, y) {
    for (let i = 0; i < 7; i++) {
        game.particles.push({
            x,
            y,
            vx: -50 - Math.random()*90,
            vy: -50 - Math.random()*60,
            life: .45 + Math.random()*.2,
            max: .6,
            color: "rgba(255,255,255,.34)",
            size: 2 + Math.random()*3
        });
    }
}

function addBurst(x, y, color, amount) {
    for (let i = 0; i < amount; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random()*190;
        game.particles.push({
            x, y,
            vx: Math.cos(a)*speed,
            vy: Math.sin(a)*speed,
            life: .35 + Math.random()*.55,
            max: .9,
            color,
            size: 2 + Math.random()*4
        });
    }
}

function updateParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i--) {
        const p = game.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        if (p.life <= 0) game.particles.splice(i, 1);
    }
}

function drawParticles(ctx) {
    for (const p of game.particles) {
        const alpha = Math.max(0, p.life / p.max);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function drawVignette(ctx) {
    const grad = ctx.createRadialGradient(
        game.W/2, game.H/2, 160,
        game.W/2, game.H/2, 680
    );
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,.42)");
    ctx.fillStyle = grad;
    ctx.fillRect(0,0,game.W,game.H);
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return (
        ax < bx + bw &&
        ax + aw > bx &&
        ay < by + bh &&
        ay + ah > by
    );
}

function drawConstellation() {
    if (!game) return;
    const ctx = game.ctx;
    const canvas = game.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    ctx.scale(cssWidth / game.W, cssHeight / game.H);

    const sky = ctx.createLinearGradient(0, 0, 0, game.H);
    sky.addColorStop(0, "#66a5bd");
    sky.addColorStop(.55, "#a9cbbb");
    sky.addColorStop(1, "#f3c7a8");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, game.W, game.H);

    for (const star of game.stars) {
        const alpha = .35 + Math.sin(game.elapsed * 2 + star.phase) * .25;
        ctx.globalAlpha = Math.max(.12, alpha);
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    const moonGlow = ctx.createRadialGradient(970, 100, 5, 970, 100, 150);
    moonGlow.addColorStop(0, "rgba(255, 244, 199, .55)");
    moonGlow.addColorStop(1, "rgba(255, 244, 199, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(820, -50, 300, 300);
    ctx.fillStyle = "#fff4c7";
    ctx.beginPath();
    ctx.arc(970, 100, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#66a5bd";
    ctx.beginPath();
    ctx.arc(990, 82, 45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(73, 126, 112, .22)";
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.quadraticCurveTo(180, 390, 360, 470);
    ctx.quadraticCurveTo(570, 350, 760, 470);
    ctx.quadraticCurveTo(930, 390, 1180, 460);
    ctx.lineTo(1180, 525);
    ctx.lineTo(0, 525);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#314d4a";
    ctx.fillRect(0, game.groundY, game.W, game.H - game.groundY);
    ctx.fillStyle = "rgba(255, 244, 199, .35)";
    ctx.fillRect(0, game.groundY, game.W, 2);

    for (const [x, y, w] of game.platforms) {
        const platformGradient = ctx.createLinearGradient(x, y, x, y + 18);
        platformGradient.addColorStop(0, "#d9b58f");
        platformGradient.addColorStop(1, "#7e9b82");
        ctx.fillStyle = platformGradient;
        ctx.beginPath();
        ctx.roundRect(x, y, w, 18, 9);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 154, 185, .28)";
        ctx.fillRect(x + 8, y + 2, w - 16, 2);
    }

    for (const heart of game.hearts) {
        if (heart.collected) continue;
        const bob = Math.sin(game.elapsed * 3 + heart.phase) * 6;
        const y = heart.y + bob;
        ctx.save();
        ctx.shadowColor = "#ff73a4";
        ctx.shadowBlur = 22;
        drawHeart(ctx, heart.x, y, heart.r);
        ctx.restore();
    }

    for (const projectile of game.projectiles) {
        ctx.save();
        ctx.translate(projectile.x, projectile.y);
        ctx.rotate(Math.atan2(projectile.vy, projectile.vx) * .35);
        ctx.fillStyle = "#f4d6aa";
        ctx.strokeStyle = "#fff4d8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-13, -10, 26, 20, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#d87a82";
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    drawConstellationDaniel(ctx);
    drawConstellationRunner(ctx);

    for (const particle of game.particles) {
        const alpha = Math.max(0, particle.life / particle.max);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#ff9ab9";
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
}

function drawHeart(ctx, x, y, size) {
    ctx.fillStyle = "#ff74a3";
    ctx.beginPath();
    ctx.moveTo(x, y + size * .75);
    ctx.bezierCurveTo(x - size * 1.25, y + size * .05, x - size, y - size, x - size * .25, y - size);
    ctx.bezierCurveTo(x, y - size, x, y - size * .65, x, y - size * .5);
    ctx.bezierCurveTo(x, y - size * .65, x + size * .15, y - size, x + size * .55, y - size);
    ctx.bezierCurveTo(x + size * 1.15, y - size, x + size * 1.25, y + size * .05, x, y + size * .75);
    ctx.closePath();
    ctx.fill();
}

function drawConstellationDaniel(ctx) {
    const d = game.chaser;
    const step = Math.sin(game.elapsed * 9) * 3;

    ctx.save();
    ctx.translate(d.x + d.w / 2, d.y);
    if (d.fallen) {
        ctx.translate(0, d.h * .55);
        ctx.rotate(d.facing * 1.42);
        ctx.translate(0, d.h * -.55);
    }
    ctx.scale(d.facing, 1);

    ctx.fillStyle = "rgba(0, 0, 0, .34)";
    ctx.beginPath();
    ctx.ellipse(0, d.h + 4, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f1d2be";
    ctx.beginPath();
    ctx.arc(0, 17, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#17131d";
    ctx.beginPath();
    ctx.arc(-2, 12, 17, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#4e4a73";
    ctx.beginPath();
    ctx.moveTo(-18, 31);
    ctx.quadraticCurveTo(0, 27, 18, 31);
    ctx.lineTo(20, 64);
    ctx.quadraticCurveTo(0, 69, -20, 64);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#171522";
    ctx.fillRect(-17, 61 + step, 12, 17 - step * .2);
    ctx.fillRect(5, 61 - step, 12, 17 + step * .2);

    ctx.restore();

    if (d.starsUntil > 0) {
        ctx.save();
        ctx.translate(d.x + d.w / 2, d.y - 8);
        ctx.fillStyle = "#ffd45a";
        ctx.shadowColor = "#ffd45a";
        ctx.shadowBlur = 12;
        for (let i = 0; i < 5; i++) {
            const angle = i * Math.PI * 2 / 5 + game.elapsed * 2;
            const sx = Math.cos(angle) * 25;
            const sy = Math.sin(angle) * 12;
            ctx.beginPath();
            for (let point = 0; point < 10; point++) {
                const radius = point % 2 === 0 ? 7 : 3;
                const starAngle = point * Math.PI / 5 - Math.PI / 2;
                const x = sx + Math.cos(starAngle) * radius;
                const y = sy + Math.sin(starAngle) * radius;
                if (point === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    ctx.fillStyle = "rgba(255, 255, 255, .92)";
    ctx.font = "800 10px 'DM Sans'";
    ctx.textAlign = "center";
    ctx.fillText("Daniel", d.x + d.w / 2, d.y - 22);
    ctx.textAlign = "left";

    if (d.phraseIndex >= 0 && d.phraseUntil > 0) {
        const text = game.phrases[d.phraseIndex];
        ctx.font = "700 12px 'DM Sans'";
        const maxTextWidth = 238;
        const lines = [];
        let line = "";
        for (const word of text.split(" ")) {
            const candidate = line ? `${line} ${word}` : word;
            if (line && ctx.measureText(candidate).width > maxTextWidth) {
                lines.push(line);
                line = word;
            } else {
                line = candidate;
            }
        }
        if (line) lines.push(line);
        const width = Math.min(270, Math.max(...lines.map((phraseLine) => ctx.measureText(phraseLine).width)) + 24);
        const height = lines.length * 15 + 14;
        const bubbleX = Math.max(8, Math.min(game.W - width - 8, d.x + d.w / 2 - width / 2));
        const bubbleY = Math.max(44, d.y - height - 12);

        ctx.fillStyle = "rgba(20, 17, 31, .94)";
        ctx.beginPath();
        ctx.roundRect(bubbleX, bubbleY, width, height, 12);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 154, 185, .28)";
        ctx.stroke();

        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        lines.forEach((phraseLine, index) => {
            ctx.fillText(phraseLine, bubbleX + width / 2, bubbleY + 19 + index * 15);
        });
        ctx.textAlign = "left";
    }

    ctx.fillStyle = "rgba(255, 255, 255, .92)";
    ctx.font = "800 10px 'DM Sans'";
    ctx.textAlign = "center";
    ctx.fillText("Daniela", game.player.x + game.player.w / 2, game.player.y - 10);
    ctx.textAlign = "left";
}

function drawConstellationRunner(ctx) {
    const p = game.player;
    const step = p.grounded ? Math.sin(game.elapsed * 9) * 3 : 0;

    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y);
    ctx.scale(p.facing, 1);

    ctx.fillStyle = "rgba(0, 0, 0, .28)";
    ctx.beginPath();
    ctx.ellipse(0, p.h + 4, 27, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#38251f";
    ctx.beginPath();
    ctx.moveTo(-14, 11);
    ctx.quadraticCurveTo(-22, 23, -18, 48);
    ctx.quadraticCurveTo(-17, 58, -10, 55);
    ctx.lineTo(-8, 31);
    ctx.lineTo(9, 31);
    ctx.lineTo(11, 55);
    ctx.quadraticCurveTo(20, 59, 20, 47);
    ctx.quadraticCurveTo(22, 22, 13, 10);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#795044";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 27);
    ctx.quadraticCurveTo(-11, 39, -13, 51);
    ctx.moveTo(13, 25);
    ctx.quadraticCurveTo(10, 38, 13, 50);
    ctx.stroke();

    ctx.fillStyle = "#ffd7e5";
    ctx.beginPath();
    ctx.arc(0, 18, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#38251f";
    ctx.beginPath();
    ctx.moveTo(-15, 17);
    ctx.quadraticCurveTo(-13, -3, 5, 1);
    ctx.quadraticCurveTo(18, 3, 16, 19);
    ctx.quadraticCurveTo(8, 9, 2, 8);
    ctx.quadraticCurveTo(-6, 8, -15, 17);
    ctx.closePath();
    ctx.fill();

    const dress = ctx.createLinearGradient(0, 30, 0, 65);
    dress.addColorStop(0, "#ff82a9");
    dress.addColorStop(1, "#ae4d78");
    ctx.fillStyle = dress;
    ctx.beginPath();
    ctx.moveTo(-16, 32);
    ctx.quadraticCurveTo(0, 28, 16, 32);
    ctx.lineTo(23, 62);
    ctx.quadraticCurveTo(0, 70, -23, 62);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#171522";
    ctx.fillRect(-17, 61 + step, 12, 17 - step * .2);
    ctx.fillRect(5, 61 - step, 12, 17 + step * .2);

    ctx.restore();
}

function irARecuerdos() {
    if (musica) musica.pause();
    cambiarPantalla("sec-juego", "sec-recuerdos");
    generarRecuerdos();

    if (musica) {
        musica.volume = 0.24;
        const p = musica.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
    }
}

function generarRecuerdos() {
    const contenedor = document.getElementById("contenedor-recuerdos");
    if (!contenedor) return;

    contenedor.innerHTML = "";
    const newPhotos = [
        "assets/img/images.jpg",
        "assets/img/images (1).jpg",
        "assets/img/jejeje.jpeg",
        "assets/img/robot.jpg",
        "assets/img/WhatsApp Image 2026-12-13 at 11.32.52 AM.jpeg",
        "assets/img/WhatsApp Image 2026-12-13 at 11.32.53 AM.jpeg",
        "assets/img/WhatsApp Image 2026-12-13 at 11.32.53 AM.jpegotro .jpeg",
        "assets/img/WhatsApp Image 2026-12-13 at 11.32.53 otro.jpeg"
    ];
    const photoSources = [
        ...Array.from({ length: 19 }, (_, index) => `assets/img/foto${index + 1}.jpg`),
        ...newPhotos
    ];

    const total = photoSources.length;
    const columnCount = Math.ceil(total / 3);
    const rowY = [48, 63, 78];

    for (let i = 0; i < total; i++) {
        const card = document.createElement("article");
        card.className = "recuerdo";
        card.style.animationDelay = `${i * 32}ms, ${-(i % 13) * 310}ms`;
        card.style.setProperty("--float-x", `${Math.sin(i * 1.7) * 18}px`);
        card.style.setProperty("--float-y", `${-(18 + (i % 4) * 5)}px`);
        card.style.setProperty("--float-rotation", `${Math.sin(i * 1.3) * 5}deg`);

        const row = i % 3;
        const column = Math.floor(i / 3);
        const progress = columnCount > 1 ? column / (columnCount - 1) : 0;
        const x = 7 + progress * 86 + Math.sin(column * .8 + row) * 1.6;
        const y = rowY[row] + Math.sin(column * .9 + row * 1.4) * 2.4;

        card.style.left = `${x}%`;
        card.style.top = `${y}%`;
        card.style.zIndex = String(4 + row);
        card.style.setProperty("--rot", `${Math.sin(i * 1.3) * 4}deg`);
        card.style.setProperty("--scale", ".94");

        const img = document.createElement("img");
        img.src = photoSources[i];
        img.alt = `Recuerdo ${i + 1}`;
        img.loading = "lazy";
        card.appendChild(img);
        contenedor.appendChild(card);
    }
}

function irAFinal() {
    if (musica) {
        musica.volume = 0.16;
        if (musica.paused) {
            const playback = musica.play();
            if (playback && typeof playback.catch === "function") {
                playback.catch((error) => console.warn("No se pudo mantener la música durante la despedida:", error));
            }
        }
    }

    cambiarPantalla("sec-recuerdos", "sec-despedida");
    clearTimeout(farewellVideoTimer);
    farewellVideoTimer = setTimeout(reproducirVideoDespedida, 4200);
}

function reproducirVideoDespedida() {
    clearTimeout(farewellVideoTimer);
    farewellVideoTimer = null;

    const video = document.getElementById("video-final");
    const error = document.getElementById("final-video-error");
    const retry = document.getElementById("final-video-retry");
    const continueButton = document.getElementById("final-video-next");
    if (!video || !continueButton || !error || !retry) {
        console.error("No se encontró el video de despedida o su control para continuar.");
        return;
    }

    error.classList.add("oculto");
    error.textContent = "";
    retry.classList.add("oculto");
    continueButton.classList.add("oculto");
    video.onerror = () => {
        error.textContent = "No se pudo cargar el video. Puedes intentarlo otra vez o continuar.";
        error.classList.remove("oculto");
        retry.classList.remove("oculto");
        continueButton.classList.remove("oculto");
        console.error("No se pudo cargar el video de despedida.");
    };

    cambiarPantalla("sec-despedida", "sec-video-final");
    reproducirVideoConSonido("video-final", () => {
        continueButton.classList.remove("oculto");
    });
}

function irANavidad() {
    detenerVideo("video-final");
    const finalScreen = document.getElementById("sec-final");
    if (finalScreen) finalScreen.scrollTop = 0;
    cambiarPantalla("sec-video-final", "sec-final");
}

