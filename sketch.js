let bgImage; // 儲存背景圖片 bg/3.png
let bgOffsetX = 0; // 記錄背景水平捲動偏移量（負值代表背景往左移動）
let characterSprite; // 儲存角色一的精靈圖
let walkSprite; // 儲存角色一的走路精靈圖
let magicSprite; // 儲存角色一的施法精靈圖
let magicEffectSprite; // 儲存角色一的魔法特效精靈圖
let char2Sprite; // 儲存角色二的精靈圖 (2_all.png)

let characterX; // 儲存角色一目前的水平中心位置
let isWalking = false; // 記錄角色是否已切換為走路動畫
let facingDirection = 1; // 記錄角色朝向（1 為右，-1 為左）
let isCasting = false; // 記錄角色是否正在播放施法動畫
let magicStartFrame = 0; // 記錄施法動畫開始時的畫面計數
let magicDirection = 1; // 記錄施法時鎖定的方向
let spaceIsDown = false; // 記錄空白鍵是否已按住以避免重複觸發
let activeEffects = []; // 儲存目前畫面上飛行中的魔法特效

// --- 數學問答互動相關變數 ---
let isNearChar2 = false; // 記錄角色1目前是否接近角色2
let currentQuiz = null; // 儲存目前的數學加法選擇題資料
let selectedOptionIndex = -1; // 記錄玩家選擇的選項索引（-1 代表尚未作答）
let optionBoxes = []; // 儲存四個選項的點擊偵測區域座標

const frameCountInSprite = 10; // 設定角色一精靈圖包含的影格數
const frameWidth = 139.5; // 設定每個影格的寬度（1395 除以 10）
const frameHeight = 196; // 設定每個影格的高度
const walkFrameCount = 9; // 設定走路精靈圖包含的影格數
const walkFrameWidth = 1246 / walkFrameCount; // 計算走路動畫每格的寬度
const walkFrameHeight = 198; // 設定走路動畫每格的高度
const magicFrameCount = 4; // 設定施法精靈圖包含的影格數
const magicFrameWidth = 1039 / magicFrameCount; // 計算施法動畫每格的寬度
const magicFrameHeight = 146; // 設定施法動畫每格的高度
const effectFrameCount = 5; // 設定魔法特效精靈圖包含的影格數
const effectFrameWidth = 740 / effectFrameCount; // 計算魔法特效每格的寬度
const effectFrameHeight = 19; // 設定魔法特效每格的高度

const char2FrameCount = 8; // 設定角色二精靈圖包含的影格數（8張圖片）
const framesPerStep = 8; // 設定動畫每隔幾個畫面更新一格

function preload() { // 在畫布建立前載入圖片資源
  bgImage = loadImage("bg/3.png"); // 載入背景圖片 bg/3.png
  characterSprite = loadImage("1/stop/stop.png"); // 載入角色一的十格精靈圖
  walkSprite = loadImage("1/walk/walk.png"); // 載入角色一的九格走路精靈圖
  magicSprite = loadImage("1/magic/magic.png"); // 載入角色一的四格施法精靈圖
  magicEffectSprite = loadImage("1/magic_effect/magic_effect.png"); // 載入五格魔法特效精靈圖
  char2Sprite = loadImage("2_all.png"); // 載入角色二的八格精靈圖
} // 結束圖片載入函式

function setup() { // 初始化畫布與繪圖模式
  createCanvas(windowWidth, windowHeight); // 建立符合視窗尺寸的畫布
  imageMode(CENTER); // 讓座標代表影格的中心點
  characterX = (width * 2) / 3; // 將角色一初始位置設在畫布寬度的三分之二處
  frameRate(60); // 將動畫更新速率設定為每秒六十格
} // 結束初始化函式

// 產生隨機數學加法選擇題
function generateMathQuiz() {
  const num1 = floor(random(10, 50));
  const num2 = floor(random(10, 50));
  const answer = num1 + num2;

  const choices = [answer];
  while (choices.length < 4) {
    const offset = floor(random(-15, 16));
    const wrongAns = answer + offset;
    if (offset !== 0 && wrongAns > 0 && !choices.includes(wrongAns)) {
      choices.push(wrongAns);
    }
  }

  for (let i = choices.length - 1; i > 0; i--) {
    const j = floor(random(i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }

  return {
    question: `${num1} + ${num2} = ?`,
    choices: choices,
    answerIndex: choices.indexOf(answer)
  };
}

function draw() { // 每個畫面更新一次背景與角色
  background("#87CEEB"); // 預設底色避免圖片載入前空白

  // 計算單張背景圖片依畫布高度等比例縮放後的寬度（確保至少與畫布同寬以完整覆蓋畫面）
  const bgAspect = bgImage && bgImage.height > 0 ? bgImage.width / bgImage.height : 1;
  const singleBgWidth = max(width, height * bgAspect);
  const singleBgHeight = height;

  // 計算三張背景串接後的可捲動範圍
  const minBgOffset = width - singleBgWidth * 2;
  const maxBgOffset = singleBgWidth;
  const anchorX = (width * 2) / 3; // 角色在捲動模式下的基準水平位置

  const movingRight = keyIsDown(RIGHT_ARROW); // 檢查右方向鍵目前是否按住
  const movingLeft = keyIsDown(LEFT_ARROW); // 檢查左方向鍵目前是否按住
  isWalking = movingRight || movingLeft; // 沒有按住左右鍵時切回站立動畫
  const movementStep = constrain(width * 0.004, 2, 8); // 依畫布寬度計算適合不同裝置的移動速度

  // 維持角色高度為畫布高度的 1/3，寬度依原圖寬高比等比例縮放
  const characterScale = (height / 3) / frameHeight;
  const characterWidth = frameWidth * characterScale; // 計算角色基本顯示寬度
  const characterHeight = height / 3;

  if (movingRight) { // 按住右方向鍵
    isWalking = true; // 切換至走路動畫
    facingDirection = 1; // 設定角色朝向右方
    if (characterX < anchorX) {
      characterX = min(anchorX, characterX + movementStep);
    } else if (bgOffsetX > minBgOffset) {
      bgOffsetX = max(minBgOffset, bgOffsetX - movementStep);
    } else {
      characterX += movementStep;
    }
  } else if (movingLeft) { // 按住左方向鍵
    isWalking = true; // 切換至走路動畫
    facingDirection = -1; // 設定角色朝向左方
    if (characterX > anchorX) {
      characterX = max(anchorX, characterX - movementStep);
    } else if (bgOffsetX < maxBgOffset) {
      bgOffsetX = min(maxBgOffset, bgOffsetX + movementStep);
    } else {
      characterX -= movementStep;
    }
  }

  // 限制角色中心避免超出畫布左右邊界
  characterX = constrain(characterX, characterWidth / 2, width - characterWidth / 2);

  // 繪製三張左右串接的背景圖片（左、中、右）
  if (bgImage) {
    push();
    imageMode(CORNER);
    for (let i = -1; i <= 1; i++) {
      const drawX = bgOffsetX + i * singleBgWidth;
      image(bgImage, drawX, 0, singleBgWidth, singleBgHeight);
    }
    pop();
  }

  // --- 繪製角色二（位於最左邊背景圖的中間，在角色一的左邊） ---
  const char2X = bgOffsetX - singleBgWidth + singleBgWidth / 2;
  let char2DisplayWidth = characterWidth;

  if (char2Sprite && char2Sprite.width > 0) {
    const char2FrameWidth = char2Sprite.width / char2FrameCount;
    const char2FrameHeight = char2Sprite.height;
    const char2Scale = (height / 3) / char2FrameHeight;
    char2DisplayWidth = char2FrameWidth * char2Scale;
    const char2DisplayHeight = char2FrameHeight * char2Scale;
    const char2Y = height - char2DisplayHeight / 2;

    const char2FrameIndex = floor(frameCount / framesPerStep) % char2FrameCount;
    const char2SourceX = char2FrameIndex * char2FrameWidth;

    push();
    translate(char2X, char2Y);
    image(char2Sprite, 0, 0, char2DisplayWidth, char2DisplayHeight, char2SourceX, 0, char2FrameWidth, char2FrameHeight);
    pop();
  }

  // --- 偵測角色1是否接近角色2 ---
  const triggerDistance = (characterWidth + char2DisplayWidth) * 0.6;
  const currentlyNear = abs(characterX - char2X) <= triggerDistance;

  if (currentlyNear && !isNearChar2) {
    currentQuiz = generateMathQuiz();
    selectedOptionIndex = -1;
  }
  isNearChar2 = currentlyNear;

  // --- 繪製角色一 ---
  if (isCasting && frameCount - magicStartFrame >= magicFrameCount * framesPerStep) {
    isCasting = false;
    activeEffects.push({
      x: characterX + (magicDirection * characterWidth) / 2,
      y: height - characterHeight * 0.58,
      direction: magicDirection
    });
  }

  const activeSprite = isCasting ? magicSprite : isWalking ? walkSprite : characterSprite;
  const activeFrameCount = isCasting ? magicFrameCount : isWalking ? walkFrameCount : frameCountInSprite;
  const activeFrameWidth = isCasting ? magicFrameWidth : isWalking ? walkFrameWidth : frameWidth;
  const activeFrameHeight = isCasting ? magicFrameHeight : isWalking ? walkFrameHeight : frameHeight;
  const elapsedMagicFrames = frameCount - magicStartFrame;
  const frameIndex = isCasting
    ? floor(elapsedMagicFrames / framesPerStep)
    : floor(frameCount / framesPerStep) % activeFrameCount;
  const sourceX = frameIndex * activeFrameWidth;
  const activeWidth = activeFrameWidth * characterScale;
  const activeHeight = activeFrameHeight * characterScale;
  const characterY = height - activeHeight / 2;

  push();
  translate(characterX, characterY);
  scale(isCasting ? magicDirection : facingDirection, 1);
  image(activeSprite, 0, 0, activeWidth, activeHeight, sourceX, 0, activeFrameWidth, activeFrameHeight);
  pop();

  // --- 繪製飛行中的魔法特效 ---
  const effectScale = characterScale;
  const effectWidth = effectFrameWidth * effectScale;
  const effectHeight = effectFrameHeight * effectScale;
  const effectSpeed = max(6, width * 0.008);
  for (let effectIndex = activeEffects.length - 1; effectIndex >= 0; effectIndex--) {
    const effect = activeEffects[effectIndex];
    effect.x += effect.direction * effectSpeed;
    if (effect.x > width || effect.x < 0) {
      activeEffects.splice(effectIndex, 1);
      continue;
    }
    const effectFrameIndex = floor(frameCount / framesPerStep) % effectFrameCount;
    push();
    translate(effect.x, effect.y);
    scale(effect.direction, 1);
    image(
      magicEffectSprite,
      0,
      0,
      effectWidth,
      effectHeight,
      effectFrameIndex * effectFrameWidth,
      0,
      effectFrameWidth,
      effectFrameHeight
    );
    pop();
  }

  // --- 當角色1接近角色2時，顯示上方透明度90的黃色數學選擇題方框 ---
  if (isNearChar2 && currentQuiz) {
    drawQuizBox();
  }
}

// 繪製數學加法選擇題方框
function drawQuizBox() {
  const boxW = width / 3; // 寬為整個畫布寬的 1/3
  const boxH = height / 2; // 高為整個畫布的 1/2
  const boxX = width / 2 - boxW / 2; // 方框的中間對準畫布的中間
  const boxY = 20; // 方框靠近畫布上方

  push();
  rectMode(CORNER);
  fill(255, 255, 0, 90); // 黃色方框，透明度為 90
  stroke(200, 160, 0, 180);
  strokeWeight(2);
  rect(boxX, boxY, boxW, boxH, 12);

  noStroke();
  fill(20);
  textAlign(CENTER, CENTER);
  const titleSize = constrain(boxW * 0.075, 16, 28);
  textSize(titleSize);
  textStyle(BOLD);
  text(`數學加法挑戰：${currentQuiz.question}`, width / 2, boxY + boxH * 0.16);

  optionBoxes = [];
  const optW = boxW * 0.78;
  const optH = boxH * 0.13;
  const optX = width / 2 - optW / 2;
  const startY = boxY + boxH * 0.28;
  const gapY = boxH * 0.155;
  const optTextSize = constrain(boxW * 0.055, 14, 22);

  for (let i = 0; i < currentQuiz.choices.length; i++) {
    const optY = startY + i * gapY;
    optionBoxes.push({ x: optX, y: optY, w: optW, h: optH, index: i });

    const isHover = mouseX >= optX && mouseX <= optX + optW && mouseY >= optY && mouseY <= optY + optH;

    if (selectedOptionIndex !== -1) {
      if (i === currentQuiz.answerIndex) {
        fill(100, 220, 120, 210);
      } else if (i === selectedOptionIndex) {
        fill(240, 100, 100, 210);
      } else {
        fill(255, 255, 255, 160);
      }
    } else {
      fill(isHover ? color(255, 255, 255, 230) : color(255, 255, 255, 170));
    }

    stroke(80, 80, 80, 120);
    strokeWeight(1.5);
    rect(optX, optY, optW, optH, 8);

    noStroke();
    fill(20);
    textSize(optTextSize);
    textStyle(NORMAL);
    text(`(${i + 1})  ${currentQuiz.choices[i]}`, width / 2, optY + optH / 2);
  }

  if (selectedOptionIndex !== -1) {
    const isCorrect = selectedOptionIndex === currentQuiz.answerIndex;
    fill(isCorrect ? color(0, 120, 0) : color(180, 0, 0));
    textSize(constrain(boxW * 0.05, 13, 20));
    textStyle(BOLD);
    const feedbackMsg = isCorrect
      ? "答對了！太棒了！"
      : `答錯囉！正確答案是 ${currentQuiz.choices[currentQuiz.answerIndex]}`;
    text(feedbackMsg, width / 2, boxY + boxH * 0.93);
  }
  pop();
}

function mousePressed() {
  if (isNearChar2 && currentQuiz && selectedOptionIndex === -1) {
    for (let box of optionBoxes) {
      if (mouseX >= box.x && mouseX <= box.x + box.w && mouseY >= box.y && mouseY <= box.y + box.h) {
        selectedOptionIndex = box.index;
        break;
      }
    }
  }
}

function keyPressed() {
  if (keyCode === RIGHT_ARROW) {
    isWalking = true;
    facingDirection = 1;
    return false;
  }
  if (keyCode === LEFT_ARROW) {
    isWalking = true;
    facingDirection = -1;
    return false;
  }
  if (keyCode === 32) {
    if (!spaceIsDown && !isCasting) {
      isCasting = true;
      magicStartFrame = frameCount;
      magicDirection = facingDirection;
    }
    spaceIsDown = true;
    return false;
  }
  if (isNearChar2 && currentQuiz && selectedOptionIndex === -1) {
    if (key >= "1" && key <= "4") {
      selectedOptionIndex = int(key) - 1;
    }
  }
}

function keyReleased() {
  if (keyCode === 32) {
    spaceIsDown = false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  characterX = constrain(characterX, 1, width - 1);
}