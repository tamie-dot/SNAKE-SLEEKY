const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const customizeModal = document.getElementById("customizeModal");
const homeCanvas = document.getElementById("homeCanvas");
const hCtx = homeCanvas.getContext("2d");

const startBtn = document.getElementById("startBtn");
const customizeBtn = document.getElementById("customizeBtn");
const closeCustomize = document.getElementById("closeCustomize");
const homeBtn = document.getElementById("homeBtn");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");

const scoreElement = document.getElementById("score");
const highScoreElement = document.getElementById("highScore");
const menuHighScore = document.getElementById("menuHighScore");

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const eatSound = document.getElementById("eatSound");
const clickSound = document.getElementById("clickSound");
const gameOverSound = document.getElementById("gameOverSound");
const bgMusic = document.getElementById("bgMusic");

const grid = 20;
let snake = [], dx = 1, dy = 0, food = {}, obstacles = [];
let score = 0, highScore = 0, gameSpeed = 100;
let gameInterval = null, gameOverFlag = false, isPaused = false;
let selectedSpeed = 75;
let snakeColor = "#00d4ff";

// Load high score
highScore = parseInt(localStorage.getItem("snakeHighScore")) || 0;
highScoreElement.textContent = highScore;
menuHighScore.textContent = highScore;

// Home Screen Animation (Glowing Particles)
homeCanvas.width = window.innerWidth;
homeCanvas.height = window.innerHeight;
let particles = [];

class Particle {
    constructor() {
        this.x = Math.random() * homeCanvas.width;
        this.y = Math.random() * homeCanvas.height;
        this.size = Math.random() * 4 + 1;
        this.speedX = Math.random() * 1.5 - 0.75;
        this.speedY = Math.random() * 1.5 - 0.75;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x < 0 || this.x > homeCanvas.width) this.speedX *= -1;
        if (this.y < 0 || this.y > homeCanvas.height) this.speedY *= -1;
    }
    draw() {
        hCtx.fillStyle = "#00d4ff";
        hCtx.shadowBlur = 15;
        hCtx.shadowColor = "#00d4ff";
        hCtx.fillRect(this.x, this.y, this.size, this.size);
    }
}

for (let i = 0; i < 80; i++) particles.push(new Particle());

function animateHome() {
    hCtx.fillStyle = "rgba(10,10,31,0.08)";
    hCtx.fillRect(0, 0, homeCanvas.width, homeCanvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animateHome);
}
animateHome();

// Game Functions
function randomFood() {
    food = { x: Math.floor(Math.random() * (canvas.width/grid)), y: Math.floor(Math.random() * (canvas.height/grid)) };
}

function generateObstacles(count) {
    obstacles = [];
    for (let i = 0; i < count; i++) {
        let obs = { 
            x: Math.floor(Math.random() * (canvas.width/grid - 4)) + 2,
            y: Math.floor(Math.random() * (canvas.height/grid - 4)) + 2 
        };
        // Avoid spawning on snake or food
        if (!snake.some(s => s.x === obs.x && s.y === obs.y)) {
            obstacles.push(obs);
        }
    }
}

function drawBackground() {
    ctx.fillStyle = "#0a0a1f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.strokeStyle = "rgba(0, 212, 255, 0.12)";
    for (let i = 0; i < canvas.width; i += grid) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += grid) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke();
    }

    // Draw obstacles
    ctx.fillStyle = "#ff00aa";
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#ff00aa";
    obstacles.forEach(o => {
        ctx.fillRect(o.x * grid + 2, o.y * grid + 2, grid - 4, grid - 4);
    });
    ctx.shadowBlur = 0;
}

function drawSnake() {
    snake.forEach((segment, i) => {
        ctx.fillStyle = (i === 0) ? "#00f0ff" : snakeColor;
        ctx.fillRect(segment.x * grid + 1, segment.y * grid + 1, grid - 2, grid - 2);

        if (i === 0) {
            ctx.fillStyle = "#000";
            let ex1, ey1, ex2, ey2, mx, my;
            if (dx === 1) { ex1=13; ey1=6; ex2=13; ey2=13; mx=16; my=10; }
            else if (dx === -1) { ex1=6; ey1=6; ex2=6; ey2=13; mx=3; my=10; }
            else if (dy === -1) { ex1=6; ey1=6; ex2=13; ey2=6; mx=10; my=4; }
            else { ex1=6; ey1=13; ex2=13; ey2=13; mx=10; my=16; }

            ctx.fillRect(segment.x*grid + ex1, segment.y*grid + ey1, 4, 4);
            ctx.fillRect(segment.x*grid + ex2, segment.y*grid + ey2, 4, 4);
            ctx.fillStyle = "#fff";
            ctx.fillRect(segment.x*grid + mx, segment.y*grid + my, 3, 2);
        }
    });
}

function drawFood() {
    ctx.fillStyle = "#ff0044";
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#ff0044";
    ctx.fillRect(food.x * grid + 3, food.y * grid + 3, grid - 6, grid - 6);
    ctx.shadowBlur = 0;
}

let popupScore = null;
function showScorePopup(x, y) {
    popupScore = { x: x*grid + 10, y: y*grid - 15, alpha: 1 };
}

function drawPopup() {
    if (!popupScore) return;
    ctx.globalAlpha = popupScore.alpha;
    ctx.fillStyle = "#00ffcc";
    ctx.font = "bold 20px Arial";
    ctx.fillText("+10", popupScore.x, popupScore.y);
    ctx.globalAlpha = 1;
    popupScore.y -= 1.5;
    popupScore.alpha -= 0.04;
    if (popupScore.alpha <= 0) popupScore = null;
}

function gameLoop() {
    if (gameOverFlag || isPaused) return;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Collisions
    if (head.x < 0 || head.x >= canvas.width/grid || head.y < 0 || head.y >= canvas.height/grid) {
        endGame(); return;
    }
    for (let s of snake) if (head.x === s.x && head.y === s.y) { endGame(); return; }
    for (let o of obstacles) if (head.x === o.x && head.y === o.y) { endGame(); return; }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreElement.textContent = score;
        eatSound.currentTime = 0;
        eatSound.play().catch(() => {});

        showScorePopup(food.x, food.y);

        // Increase difficulty
        if (score % 50 === 0) {
            gameSpeed = Math.max(40, gameSpeed - 8);
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
            generateObstacles(Math.floor(score / 100) + 2); // more obstacles as you play
        }

        randomFood();
    } else {
        snake.pop();
    }

    drawBackground();
    drawSnake();
    drawFood();
    drawPopup();
}

function endGame() {
    gameOverFlag = true;
    clearInterval(gameInterval);
    bgMusic.pause();
    gameOverSound.play().catch(() => {});

    if (score > highScore) {
        highScore = score;
        localStorage.setItem("snakeHighScore", highScore);
        highScoreElement.textContent = highScore;
        menuHighScore.textContent = highScore;
    }
    restartBtn.style.display = "block";
    alert(`Game Over!\nScore: ${score}\nHigh Score: ${highScore}`);
}

function startNewGame(speed) {
    snake = [{ x: 15, y: 15 }];
    dx = 1; dy = 0;
    score = 0;
    gameSpeed = speed;
    gameOverFlag = false;
    isPaused = false;
    obstacles = [];

    scoreElement.textContent = "0";
    restartBtn.style.display = "none";
    pauseBtn.textContent = "⏸ Pause";

    randomFood();
    generateObstacles(2);
    drawBackground();
    drawSnake();
    drawFood();

    clearInterval(gameInterval);
    gameInterval = setInterval(gameLoop, gameSpeed);

    bgMusic.volume = 0.35;
    bgMusic.play().catch(() => {});
}

// Button Click Sound
function playClick() {
    clickSound.currentTime = 0;
    clickSound.play().catch(() => {});
}

// ==================== Keyboard ====================
document.addEventListener("keydown", e => {
    if (startScreen.classList.contains('active')) {
        if (e.key === "Enter") {
            playClick();
            startScreen.classList.remove('active');
            gameScreen.classList.add('active');
            startNewGame(selectedSpeed);
        }
        return;
    }

    if (gameScreen.classList.contains('active')) {
        switch (e.key) {
            case "Enter":
                playClick();
                clearInterval(gameInterval);
                bgMusic.pause();
                gameScreen.classList.remove('active');
                startScreen.classList.add('active');
                break;

            case " ":
                e.preventDefault();
                isPaused = !isPaused;
                pauseBtn.textContent = isPaused ? "▶ Resume" : "⏸ Pause";
                if (isPaused) bgMusic.pause();
                else if (!gameOverFlag) bgMusic.play().catch(() => {});
                break;

            case "ArrowUp":    if (dy !== 1 && !isPaused && !gameOverFlag) { dx = 0; dy = -1; } break;
            case "ArrowDown":  if (dy !== -1 && !isPaused && !gameOverFlag) { dx = 0; dy = 1; } break;
            case "ArrowLeft":  if (dx !== 1 && !isPaused && !gameOverFlag) { dx = -1; dy = 0; } break;
            case "ArrowRight": if (dx !== -1 && !isPaused && !gameOverFlag) { dx = 1; dy = 0; } break;
        }
    }
});

// Button Events with Click Sound
[startBtn, customizeBtn, closeCustomize, homeBtn, pauseBtn, restartBtn].forEach(btn => {
    if (btn) btn.addEventListener('click', playClick);
});

startBtn.addEventListener('click', () => {
    startScreen.classList.remove('active');
    gameScreen.classList.add('active');
    startNewGame(selectedSpeed);
});

homeBtn.addEventListener('click', () => {
    clearInterval(gameInterval);
    bgMusic.pause();
    gameScreen.classList.remove('active');
    startScreen.classList.add('active');
});

pauseBtn.addEventListener('click', () => {
    isPaused = !isPaused;
    pauseBtn.textContent = isPaused ? "▶ Resume" : "⏸ Pause";
    if (isPaused) bgMusic.pause();
    else if (!gameOverFlag) bgMusic.play().catch(() => {});
});

restartBtn.addEventListener('click', () => startNewGame(gameSpeed));

customizeBtn.addEventListener('click', () => customizeModal.style.display = "flex");
closeCustomize.addEventListener('click', () => customizeModal.style.display = "none");

document.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        snakeColor = btn.dataset.color;
    });
});

document.querySelectorAll('.level-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSpeed = parseInt(btn.dataset.speed);
    });
});

// Touch swipe
let tsX = 0, tsY = 0;
canvas.addEventListener("touchstart", e => { tsX = e.changedTouches[0].screenX; tsY = e.changedTouches[0].screenY; });
canvas.addEventListener("touchend", e => {
    if (gameOverFlag || isPaused) return;
    const diffX = e.changedTouches[0].screenX - tsX;
    const diffY = e.changedTouches[0].screenY - tsY;
    if (Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX > 40 && dx !== -1) { dx = 1; dy = 0; }
        else if (diffX < -40 && dx !== 1) { dx = -1; dy = 0; }
    } else {
        if (diffY > 40 && dy !== -1) { dx = 0; dy = 1; }
        else if (diffY < -40 && dy !== 1) { dx = 0; dy = -1; }
    }
});

// Initialize
selectedSpeed = 75;
startScreen.classList.add('active');
drawBackground(); // initial draw for game canvas
// ... (keep all your previous code until the functions)

// Add this improved sound playing function
function playSound(audioElement) {
    if (!audioElement) return;
    audioElement.currentTime = 0;
    audioElement.play().catch(err => {
        console.log("Sound play blocked:", err.message);
        // This is normal on first load until user clicks
    });
}

// In gameLoop, when eating food:
if (head.x === food.x && head.y === food.y) {
    score += 10;
    scoreElement.textContent = score;
    playSound(eatSound);           // ← Improved
    showScorePopup(food.x, food.y);

    if (score % 50 === 0) {
        gameSpeed = Math.max(40, gameSpeed - 8);
        clearInterval(gameInterval);
        gameInterval = setInterval(gameLoop, gameSpeed);
        generateObstacles(Math.floor(score / 100) + 2);
    }
    randomFood();
}

// In endGame():
function endGame() {
    gameOverFlag = true;
    clearInterval(gameInterval);
    bgMusic.pause();
    playSound(gameOverSound);      // ← Improved

    if (score > highScore) {
        highScore = score;
        localStorage.setItem("snakeHighScore", highScore);
        highScoreElement.textContent = highScore;
        menuHighScore.textContent = highScore;
    }
    restartBtn.style.display = "block";
    alert(`Game Over!\nScore: ${score}\nHigh Score: ${highScore}`);
}

// In startNewGame():
bgMusic.volume = 0.35;
playSound(bgMusic);                // ← Improved

// Button click sound
function playClick() {
    playSound(clickSound);
}

// Add this to all buttons
[startBtn, customizeBtn, closeCustomize, homeBtn, pauseBtn, restartBtn].forEach(btn => {
    if (btn) btn.addEventListener('click', playClick);
});