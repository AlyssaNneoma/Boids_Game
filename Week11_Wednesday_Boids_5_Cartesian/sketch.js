// POLAR FORM: r² = a²cos(2θ) converted to Cartesian
function getInfinityPoint(t) {
  let a = min(width, height) * 0.25;
  
  // Calculate r from polar equation r² = a²cos(2θ)
  let cosValue = cos(2 * t);
  
  // Only calculate r when cos(2θ) is positive (otherwise we get imaginary numbers)
  if (cosValue >= 0) {
    let r = sqrt(pow(a, 2) * cosValue);
    
    // Convert polar (r, θ) to Cartesian (x, y)
    let x = width/2 + r * cos(t);
    let y = height/2 + r * sin(t);
    
    return createVector(x, y);
  } else {
    // When cos(2θ) is negative, return center point
    return createVector(width/2, height/2);
  }
}

const flock = [];

let flowSpeed = 0;
let alignmentStrength = 0;
let pathCohesion = 0;
let separationStrength = 0;
let orbitalSpread = 0;
let smoothness = 0;

let bridge;
let sensor1Value = 0;
let sensor2Value = 0;
let sensor3Value = 0;
let sensor4Value = 0;
let sensor5Value = 0;
let sensor6Value = 0;

let goalAchieved = false;
let achievementTimer = 0;
const ACHIEVEMENT_DURATION = 180;

// Proposed better targets for visible infinity
const TARGET_POT1 = { min: 600, max: 800 };  // Flow speed - MEDIUM-HIGH
const TARGET_POT2 = { min: 100, max: 300 };  // Alignment - LOW
const TARGET_POT3 = { min: 700, max: 900 };  // Path cohesion - HIGH
const TARGET_POT4 = { min: 100, max: 300 };  // Separation - LOW
const TARGET_POT5 = { min: 100, max: 300 };  // Orbital spread - LOW
const TARGET_POT6 = { min: 600, max: 800 };  // Smoothness - MEDIUM-HIGH

function setup() {
  createCanvas(windowWidth, windowHeight);

  bridge = new SerialBridge();
  bridge.onData('arduino_1', (data) => {
    let values = data.trim().split(",");
    if (values.length >= 6) {
      sensor1Value = int(values[0]);
      sensor2Value = int(values[1]);
      sensor3Value = int(values[2]);
      sensor4Value = int(values[3]);
      sensor5Value = int(values[4]);
      sensor6Value = int(values[5]);
    }
  });

  for (let i = 0; i < 200; i++) {
    flock.push(new Boid());
  }
}

function draw() {
  background(0);

  flowSpeed = map(sensor1Value, 0, 1023, 0, 10);
  alignmentStrength = map(sensor2Value, 0, 1023, 0, 2);
  pathCohesion = map(sensor3Value, 0, 1023, 0.5, 3);
  separationStrength = map(sensor4Value, 0, 1023, 0, 2);
  orbitalSpread = map(sensor5Value, 0, 1023, 0, 3);
  smoothness = map(sensor6Value, 0, 1023, 0, 0.95);

  let pot1InRange = sensor1Value >= TARGET_POT1.min && sensor1Value <= TARGET_POT1.max;
  let pot2InRange = sensor2Value >= TARGET_POT2.min && sensor2Value <= TARGET_POT2.max;
  let pot3InRange = sensor3Value >= TARGET_POT3.min && sensor3Value <= TARGET_POT3.max;
  let pot4InRange = sensor4Value >= TARGET_POT4.min && sensor4Value <= TARGET_POT4.max;
  let pot5InRange = sensor5Value >= TARGET_POT5.min && sensor5Value <= TARGET_POT5.max;
  let pot6InRange = sensor6Value >= TARGET_POT6.min && sensor6Value <= TARGET_POT6.max;
  
  let allInRange = pot1InRange && pot2InRange && pot3InRange && 
                   pot4InRange && pot5InRange && pot6InRange;

  if (allInRange) {
    achievementTimer++;
    if (achievementTimer >= ACHIEVEMENT_DURATION && !goalAchieved) {
      goalAchieved = true;
    }
  } else {
    achievementTimer = max(0, achievementTimer - 2);
  }

  for (let boid of flock) {
    boid.edges();
    boid.flock(flock);
    boid.update();
    boid.show();
  }

  drawMinimalUI(allInRange);
}

function drawMinimalUI(allInRange) {
  push();
  
  fill(255);
  noStroke();
  textSize(16);
  textAlign(LEFT);
  
  let startY = 30;
  let lineHeight = 25;
  
  text("Person 1:  " + sensor1Value + ",  " + sensor2Value, 20, startY);
  text("Person 2:  " + sensor3Value + ",  " + sensor4Value, 20, startY + lineHeight);
  text("Person 3:  " + sensor5Value + ",  " + sensor6Value, 20, startY + lineHeight * 2);
  
  if (allInRange && !goalAchieved) {
    let progress = achievementTimer / ACHIEVEMENT_DURATION;
    let barWidth = 300;
    let barHeight = 20;
    let barX = width/2 - barWidth/2;
    let barY = height - 60;
    
    fill(50);
    noStroke();
    rect(barX, barY, barWidth, barHeight, 10);
    
    fill(255);
    rect(barX, barY, barWidth * progress, barHeight, 10);
    
    fill(255);
    textSize(14);
    textAlign(CENTER);
    text("Hold position: " + floor(progress * 100) + "%", width/2, barY + barHeight + 20);
  }
  
  if (goalAchieved) {
    fill(255);
    textSize(64);
    textAlign(CENTER, CENTER);
    text("study complete", width/2, height/2);
    
  }
  
  pop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}