// Get the canvas and its 2D rendering context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const gunElement = document.getElementById('gun');
const mainMenu = document.getElementById('mainMenu');
const startButton = document.getElementById('startButton');

// --- Canvas Dimensions ---
canvas.width = 400;
canvas.height = 600;

// Game variables
let player = {
    x: canvas.width / 2,
    y: 0,
    radius: 10,
    color: 'red',
    speed: 5,
    velocityY: 0,
    onGround: false
};

// --- Game Objects ---
let platforms = [];
let enemies = [];
let bullets = [];

const gravity = 0.5;
const jumpStrength = -12;
const bulletSpeed = 8;

// --- Game State Variables ---
const scrollThreshold = canvas.height * 0.4;
let scrollSpeed = 0;
let gameMode = 'menu';
let score = 0;
let maxHeightReached = canvas.height;
let isGameStarting = true;

// --- Mouse position tracking and shooting ---
const mouse = { x: 0, y: 0 };
window.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
});

window.addEventListener('mousedown', (e) => {
    if (gameMode !== 'playing') return;

    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    const velocityX = Math.cos(angle) * bulletSpeed;
    const velocityY = Math.sin(angle) * bulletSpeed;

    bullets.push({
        x: player.x,
        y: player.y,
        radius: 3,
        color: 'yellow',
        velocityX: velocityX,
        velocityY: velocityY
    });
});

// Handle keyboard input
let keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
});
window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
    if (e.key === 'r' && gameMode === 'gameOver') {
        resetGame();
    }
});

// --- Menu Button Event Listener ---
startButton.addEventListener('click', () => {
    startGame();
});

// --- Game Functions ---
function generateInitialPlatforms() {
    platforms = [
        { x: 100, y: 500, width: 60, height: 10, color: 'blue' },
        { x: 250, y: 400, width: 60, height: 10, color: 'blue' },
        { x: 50, y: 300, width: 60, height: 10, color: 'blue' },
        { x: 200, y: 200, width: 60, height: 10, color: 'blue' },
    ];
}

function generateNewPlatform() {
    const minWidth = 40;
    const maxWidth = 80;
    const platformWidth = Math.floor(Math.random() * (maxWidth - minWidth + 1)) + minWidth;
    const platformX = Math.random() * (canvas.width - platformWidth);
    
    const minVerticalGap = 60;
    const maxVerticalGap = 120;
    const verticalGap = Math.random() * (maxVerticalGap - minVerticalGap) + minVerticalGap;
    
    const highestPlatformY = platforms.reduce((minY, p) => Math.min(minY, p.y), Infinity);
    const platformY = highestPlatformY - verticalGap;

    const newPlatform = {
        x: platformX,
        y: platformY,
        width: platformWidth,
        height: 10,
        color: 'blue'
    };

    platforms.push(newPlatform);

    if (Math.random() < 0.2) {
        const enemyRadius = 8;
        const enemyX = newPlatform.x + (newPlatform.width / 2);
        const enemyY = newPlatform.y - enemyRadius;

        enemies.push({
            x: enemyX,
            y: enemyY,
            radius: enemyRadius,
            color: 'purple'
        });
    }
}

function startGame() {
    mainMenu.style.display = 'none';
    gameMode = 'playing';
    resetGame();
}

function resetGame() {
    player.x = canvas.width / 2;
    player.velocityY = 0;
    platforms = [];
    enemies = [];
    bullets = [];
    score = 0;
    maxHeightReached = canvas.height;
    isGameStarting = true;
    generateInitialPlatforms();
    player.y = platforms[0].y - player.radius;
    gameMode = 'playing';
}

function drawGameOver() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.font = '30px sans-serif';
    ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 40);
    ctx.font = '20px sans-serif';
    ctx.fillText(`Final Score: ${score}`, canvas.width / 2, canvas.height / 2);
    ctx.font = '15px sans-serif';
    ctx.fillText('Press \'R\' to Restart', canvas.width / 2, canvas.height / 2 + 40);
}

function update() {
    if (gameMode !== 'playing') {
        return;
    }
    
    // --- STEP 1: Process Movement and Collision First ---
    // Apply gravity
    player.velocityY += gravity;
    player.y += player.velocityY;

    // Handle horizontal movement
    if (keys['a']) {
        player.x -= player.speed;
    }
    if (keys['d']) {
        player.x += player.speed;
    }

    // Handle screen scrolling
    if (player.y < scrollThreshold) {
        scrollSpeed = scrollThreshold - player.y;
        player.y = scrollThreshold;
        if (isGameStarting) {
            isGameStarting = false;
        }
    } else {
        scrollSpeed = 0;
    }

    // Process bullet movement
    bullets = bullets.filter(bullet =>
        bullet.x > 0 && bullet.x < canvas.width && bullet.y > 0 && bullet.y < canvas.height
    );
    for (const bullet of bullets) {
        bullet.x += bullet.velocityX;
        bullet.y += bullet.velocityY;
    }

    // Scroll all objects
    for (const platform of platforms) {
        platform.y += scrollSpeed;
    }
    for (const enemy of enemies) {
        enemy.y += scrollSpeed;
    }
    for (const bullet of bullets) {
        bullet.y += scrollSpeed;
    }

    // Remove off-screen objects
    while (platforms.length > 0 && platforms[0].y > canvas.height + 10) {
        platforms.shift();
    }
    while (enemies.length > 0 && enemies[0].y > canvas.height + 10) {
        enemies.shift();
    }

    if (platforms.length > 0 && platforms[platforms.length - 1].y > 50) {
        generateNewPlatform();
    }

    // Collision detection
    let playerOnAnySurface = false;
    for (const platform of platforms) {
        if (player.x + player.radius > platform.x &&
            player.x - player.radius < platform.x + platform.width &&
            player.velocityY >= 0 &&
            player.y + player.radius >= platform.y &&
            player.y + player.radius <= platform.y + platform.height) {

            player.y = platform.y - player.radius;
            player.velocityY = 0;
            playerOnAnySurface = true;
            break;
        }
    }
    player.onGround = playerOnAnySurface;

    // Bullet-enemy collision
    bullets.forEach((bullet, bIndex) => {
        enemies.forEach((enemy, eIndex) => {
            const dx = bullet.x - enemy.x;
            const dy = bullet.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < bullet.radius + enemy.radius) {
                bullets.splice(bIndex, 1);
                enemies.splice(eIndex, 1);
                return;
            }
        });
    });

    // Player-enemy collision
    for (const enemy of enemies) {
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < player.radius + enemy.radius) {
            gameMode = 'gameOver';
            return;
        }
    }
    
    // --- STEP 2: Check for Death/Safe-zone conditions (AFTER all movement and collisions) ---
    // Safe starting area: the player is "teleported" back up if they fall, and can jump
    if (isGameStarting && player.y + player.radius > canvas.height) {
        player.y = canvas.height - player.radius;
        player.velocityY = 0;
        player.onGround = true; // Ensure the player can jump while in the safe zone
    }
    // Normal game over condition
    else if (!isGameStarting && player.y > canvas.height) {
        gameMode = 'gameOver';
        return;
    }
    
    // --- Other Logic ---
    // Update score
    if (player.y < maxHeightReached) {
        maxHeightReached = player.y;
        score = Math.floor((canvas.height - player.y) / 10);
    }
    
    // Handle player jump
    if (keys[' '] && player.onGround) {
        player.velocityY = jumpStrength;
        player.onGround = false;
    }
    
    // --- FIX: Teleport player from side to side ---
    if (player.x + player.radius < 0) {
        player.x = canvas.width + player.radius;
    } else if (player.x - player.radius > canvas.width) {
        player.x = 0 - player.radius;
    }

    // Gun rotation
    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    gunElement.style.left = `${player.x}px`;
    gunElement.style.top = `${player.y}px`;
    gunElement.style.transform = `rotate(${angle}rad)`;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (gameMode === 'playing' || gameMode === 'gameOver') {
        for (const platform of platforms) {
            ctx.fillStyle = platform.color;
            ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        }
        for (const enemy of enemies) {
            ctx.beginPath();
            ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
            ctx.fillStyle = enemy.color;
            ctx.fill();
            ctx.closePath();
        }
        for (const bullet of bullets) {
            ctx.beginPath();
            ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
            ctx.fillStyle = bullet.color;
            ctx.fill();
            ctx.closePath();
        }

        ctx.beginPath();
        ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
        ctx.fillStyle = player.color;
        ctx.fill();
        ctx.closePath();

        ctx.fillStyle = 'white';
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`Score: ${score}`, canvas.width - 10, 30);
    }

    if (gameMode === 'gameOver') {
        drawGameOver();
    }
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Start the game loop
generateInitialPlatforms();
gameLoop();