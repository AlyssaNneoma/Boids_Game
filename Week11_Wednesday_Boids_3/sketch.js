// Mathematical function to calculate a point on the infinity symbol (lemniscate curve)
// Using polar form: r² = a²cos(2θ)
function getInfinityPoint(t) {
  let a = min(width, height) * 0.25; // Size parameter
  let r = sqrt(pow(a, 2) * cos(2 * t)); // r² = a²cos(2θ)
  
  // Convert from polar to Cartesian coordinates
  let x = width/2 + r * cos(t);
  let y = height/2 + r * sin(t);
  
  return createVector(x, y);
}

const flock = [];

// 6 Potentiometer-controlled variables
let flowSpeed = 0;          // Pot 1: How fast the target moves along the infinity path
let alignmentStrength = 0;  // Pot 2: How much boids align with neighbours
let pathCohesion = 0;       // Pot 3: How strongly boids are pulled to the infinity curve
let separationStrength = 0; // Pot 4: Personal space between boids
let orbitalSpread = 0;      // Pot 5: How far boids can drift from the curve centre
let smoothness = 0;         // Pot 6: How fluid vs jerky the motion is

// Serial bridge variables for Arduino communication
let bridge;
let sensor1Value = 0; // Pot 1
let sensor2Value = 0; // Pot 2
let sensor3Value = 0; // Pot 3
let sensor4Value = 0; // Pot 4
let sensor5Value = 0; // Pot 5
let sensor6Value = 0; // Pot 6

// Goal detection and achievement tracking
let goalAchieved = false;
let achievementTimer = 0;
const ACHIEVEMENT_DURATION = 180; // 3 seconds at 60fps

// Target "sweet spot" ranges for each potentiometer
// Adjust these to change the winning combination
const TARGET_POT1 = { min: 400, max: 600 };  // Flow speed
const TARGET_POT2 = { min: 400, max: 600 };  // Alignment
const TARGET_POT3 = { min: 400, max: 600 };  // Path cohesion
const TARGET_POT4 = { min: 400, max: 600 };  // Separation
const TARGET_POT5 = { min: 400, max: 600 };  // Orbital spread
const TARGET_POT6 = { min: 400, max: 600 };  // Smoothness

function setup() {
  createCanvas(windowWidth, windowHeight);

  // Initialise serial bridge to communicate with Arduino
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

  // Create the initial flock
  for (let i = 0; i < 200; i++) {
    flock.push(new Boid());
  }
}

function draw() {
  background(0);

  // Map Arduino sensor values (0-1023) to appropriate ranges for each parameter
  flowSpeed = map(sensor1Value, 0, 1023, 0, 10);
  alignmentStrength = map(sensor2Value, 0, 1023, 0, 2);
  pathCohesion = map(sensor3Value, 0, 1023, 0.5, 3);
  separationStrength = map(sensor4Value, 0, 1023, 0, 2);
  orbitalSpread = map(sensor5Value, 0, 1023, 0, 3);
  smoothness = map(sensor6Value, 0, 1023, 0, 0.95);

  // Check if ALL SIX sensors are in their target ranges
  let pot1InRange = sensor1Value >= TARGET_POT1.min && sensor1Value <= TARGET_POT1.max;
  let pot2InRange = sensor2Value >= TARGET_POT2.min && sensor2Value <= TARGET_POT2.max;
  let pot3InRange = sensor3Value >= TARGET_POT3.min && sensor3Value <= TARGET_POT3.max;
  let pot4InRange = sensor4Value >= TARGET_POT4.min && sensor4Value <= TARGET_POT4.max;
  let pot5InRange = sensor5Value >= TARGET_POT5.min && sensor5Value <= TARGET_POT5.max;
  let pot6InRange = sensor6Value >= TARGET_POT6.min && sensor6Value <= TARGET_POT6.max;
  
  let allInRange = pot1InRange && pot2InRange && pot3InRange && 
                   pot4InRange && pot5InRange && pot6InRange;

  // Track achievement progress
  if (allInRange) {
    achievementTimer++;
    if (achievementTimer >= ACHIEVEMENT_DURATION && !goalAchieved) {
      goalAchieved = true;
    }
  } else {
    achievementTimer = max(0, achievementTimer - 2);
  }

  // Update and draw all boids
  for (let boid of flock) {
    boid.edges();
    boid.flock(flock);
    boid.update();
    boid.show();
  }

  // Draw minimal UI - only progress bar and victory message
  drawMinimalUI(allInRange);
}

// Minimal UI - shows potentiometer values, progress bar, and victory message
function drawMinimalUI(allInRange) {
  push();
  
  // Display potentiometer values for each player
  fill(255);
  noStroke();
  textSize(16);
  textAlign(LEFT);
  
  let startY = 30;
  let lineHeight = 25;
  
  text("Person 1: " + sensor1Value + ",  " + sensor2Value, 20, startY);
  text("Person 2: " + sensor3Value + ",  " + sensor4Value, 20, startY + lineHeight);
  text("Person 3: " + sensor5Value + ",  " + sensor6Value, 20, startY + lineHeight * 2);
  
  // Progress bar (only visible when all pots are in range)
  if (allInRange && !goalAchieved) {
    let progress = achievementTimer / ACHIEVEMENT_DURATION;
    let barWidth = 300;
    let barHeight = 20;
    let barX = width/2 - barWidth/2;
    let barY = height - 60;
    
    // Background
    fill(50);
    noStroke();
    rect(barX, barY, barWidth, barHeight, 10);
    
    // Progress
    fill(255);
    rect(barX, barY, barWidth * progress, barHeight, 10);
    
    // Text
    fill(255);
    textSize(14);
    textAlign(CENTER);
    text("Hold position: " + floor(progress * 100) + "%", width/2, barY + barHeight + 20);
  }
  
  // Victory message
  if (goalAchieved) {
    fill(255);
    textSize(64);
    textAlign(CENTER, CENTER);
    text("Study Complete", width/2, height/2);
    
    textSize(24);
    text("thank you", width/2, height/2 + 80);
  }
  
  pop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}