// 弾：作る・入れる・動かす・描く（足すものの形）（１０-５）

// 持つもの：createBullet・bullets・shootTimer・resetBullets・sparks
// 毎回どう変えるか：shoot・updateBullets・collideBullets・updateSparks
// どう描くか：drawBullets・drawSparks

const BULLET_SPEED = 500;     // 弾の速さ（px/秒）
const BULLET_SIZE = 8;
const SHOOT_TIME = 0.25;      // 次に撃てるまでの時間（秒）
const BOUNCE_COLOR = "#72efdd";   // 跳ね返り済みの弾の色
const SPARK_COUNT = 12;         // 1回に出る火花の粒の数
const SPARK_COLORS = ["#ffd166", "#ff9f1c", "#ff595e"];

// ① 作る：中心の位置と、向き（角度）から弾を作る
function createBullet(cx, cy, angle) {
  return {
    x: cx - BULLET_SIZE / 2,
    y: cy - BULLET_SIZE / 2,
    w: BULLET_SIZE,
    h: BULLET_SIZE,
    vx: Math.cos(angle) * BULLET_SPEED,   // 向き（長さ1）× 速さ
    vy: Math.sin(angle) * BULLET_SPEED,
    bouncesLeft: 1,                       // 壁に跳ね返れる残り回数（1回だけ）
    alive: true
  };
}

// 火花の粒を作る
function createSpark(cx, cy) {
  const angle = Math.random() * Math.PI * 2;
  const speed = 90 + Math.random() * 180;
  const life = 0.2 + Math.random() * 0.2;
  return {
    x: cx,
    y: cy,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size: 3 + Math.random() * 3,
    life: life,
    maxLife: life,
    color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)]
  };
}

// 指定した中心座標に火花を発生させる（敵を踏んだ時にも呼べる）
function spawnSparks(cx, cy, count = SPARK_COUNT) {
  for (let i = 0; i < count; i++) {
    sparks.push(createSpark(cx, cy));
  }
}

// ② 入れる
let bullets = [];
let sparks = [];
let shootTimer = 0;   // 次に撃てるまでの残り時間（タイマーの形・続ける）

// 最初の値（★ main.js の resetGame から呼ばれる）
function resetBullets() {
  bullets = [];
  sparks = [];
  shootTimer = 0;
}

// 撃つ：砲身の先から、照準の向きに1発
function shoot() {
  if (shootTimer > 0) {
    return;
  }
  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;
  const tipX = pcx + Math.cos(player.aim) * 28;   // 砲身の先（９-６の長さ 28）
  const tipY = pcy + Math.sin(player.aim) * 28;
  bullets.push(createBullet(tipX, tipY, player.aim));
  shootTimer = SHOOT_TIME;
}

// プレイ中にクリックしたら撃つ
canvas.addEventListener("pointerdown", () => {
  if (gameState === "play") {
    shoot();
  }
});

// 火花の移動と残り時間の更新
function updateSparks(dt) {
  for (const s of sparks) {
    s.x = s.x + s.vx * dt;
    s.y = s.y + s.vy * dt;
    s.vx = s.vx * 0.92;     // 少し減速させる
    s.vy = s.vy * 0.92;
    s.life = s.life - dt;
  }
  sparks = sparks.filter((s) => s.life > 0);
}

// ③ 動かす：全部の弾を進め、画面の外に出た弾は外す
function updateBullets(dt) {
  if (shootTimer > 0) {
    shootTimer = shootTimer - dt;
  }
  for (const b of bullets) {
    b.x = b.x + b.vx * dt;
    b.y = b.y + b.vy * dt;

    // 左右の壁との判定
    if (b.x < 0) {
      if (b.bouncesLeft > 0) {
        b.x = 0;
        b.vx = -b.vx;
        b.bouncesLeft = b.bouncesLeft - 1;
      } else if (b.x < -20) {
        b.alive = false;
      }
    } else if (b.x + b.w > canvas.width) {
      if (b.bouncesLeft > 0) {
        b.x = canvas.width - b.w;
        b.vx = -b.vx;
        b.bouncesLeft = b.bouncesLeft - 1;
      } else if (b.x > canvas.width + 20) {
        b.alive = false;
      }
    }

    // 上下の壁との判定
    if (b.y < 0) {
      if (b.bouncesLeft > 0) {
        b.y = 0;
        b.vy = -b.vy;
        b.bouncesLeft = b.bouncesLeft - 1;
      } else if (b.y < -20) {
        b.alive = false;
      }
    } else if (b.y + b.h > canvas.height) {
      if (b.bouncesLeft > 0) {
        b.y = canvas.height - b.h;
        b.vy = -b.vy;
        b.bouncesLeft = b.bouncesLeft - 1;
      } else if (b.y > canvas.height + 20) {
        b.alive = false;
      }
    }
  }
  bullets = bullets.filter((b) => b.alive);
  updateSparks(dt);
}

// 弾が敵に当たったら、両方を消して点数＋火花を出す
function collideBullets() {
  for (const b of bullets) {
    for (const enemy of enemies) {
      if (b.alive && enemy.alive && aabb(b, enemy)) {
        const ecx = enemy.x + enemy.w / 2;
        const ecy = enemy.y + enemy.h / 2;
        spawnSparks(ecx, ecy);
        b.alive = false;
        enemy.alive = false;     // ★ enemy.js の敵を書き換える
        score = score + 1;       // ★ main.js の値を書き換える
      }
    }
  }
  enemies = enemies.filter((enemy) => enemy.alive);   // ★ enemy.js の配列を書き換える（消えた弾は、次の updateBullets で外れる）
}

// 火花の描画
function drawSparks() {
  for (const s of sparks) {
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    ctx.restore();
  }
}

// ④ 描く
function drawBullets() {
  for (const b of bullets) {
    ctx.fillStyle = b.bouncesLeft > 0 ? "#ffd166" : BOUNCE_COLOR;
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }
  drawSparks();
  ctx.fillStyle = "#e8eeff";
  ctx.fillText("弾 = " + bullets.length, 10, 60);
}