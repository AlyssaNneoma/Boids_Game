//after lengthy talk w padre, i found that i would need more than 9 dails to make this work and im not doing that maths right now so sorry.


// Mathematical function to calculate a point on the infinity symbol (lemniscate curve)
// Parameter t ranges from 0 to 2π to trace the full shape
// Uses parametric equations: x = cos(t)/(1+sin²(t)), y = sin(t)cos(t)/(1+sin²(t))
function getInfinityPoint(t) {
  let scale = min(width, height) * 0.25; // Size of the infinity symbol
  let x = width/2 + scale * cos(t) / (1 + sin(t) * sin(t));
  let y = height/2 + scale * sin(t) * cos(t) / (1 + sin(t) * sin(t));
  return createVector(x, y);
}

const flock = []; // Array to hold all the boid objects

// Strength multipliers for each flocking behaviour (controlled by Arduino)
let alignStrength = 1.5;
let cohesionStrength = 1.0;
let separationStrength = 2.0;
let infinityStrength = 0; // NEW: Controls infinity attraction (0 = off, higher = stronger)

// Serial bridge variables for Arduino communication
let bridge;
let sensor1Value = 0; // Potentiometer 1 (controls alignment)
let sensor2Value = 0; // Potentiometer 2 (controls cohesion)
let sensor3Value = 0; // Potentiometer 3 (controls separation)

// NEW: Goal detection and achievement tracking
let goalAchieved = false;       // Has the player won?
let achievementTimer = 0;        // How long have settings been correct?
const ACHIEVEMENT_DURATION = 180; // Frames needed (3 seconds at 60fps)

// Target ranges for each sensor - the "sweet spot" for forming the infinity symbol
// Adjust these values based on how your potentiometers feel physically
const TARGET_ALIGN = { min: 99, max: 159 };      // Middle third of 0-1023 range
const TARGET_COHESION = { min: 629, max: 669 };
const TARGET_SEPARATION = { min: 600, max: 849 };

// P5.js setup function - runs once at the start
function setup() {
  createCanvas(windowWidth, windowHeight);

  // Initialise serial bridge to communicate with Arduino
  bridge = new SerialBridge();
  // Set up callback for when data arrives from Arduino
  bridge.onData('arduino_1', (data) => {
    // Parse the comma-separated values from Arduino
    let values = data.trim().split(",");
    if (values.length >= 3) {
      sensor1Value = int(values[0]); // Convert strings to integers
      sensor2Value = int(values[1]);
      sensor3Value = int(values[2]);
    }
  });

  // Create the initial flock of 300 boids
  for (let i = 0; i < 300; i++) {
    flock.push(new Boid());
  }
}

// P5.js draw function - runs every frame (typically 60 times per second)
function draw() {
  background(0); // Clear the screen with black

  // Map Arduino sensor values (0-1023) to behaviour strengths (0-2)
  // As you twist the potentiometers, these values change in real-time
  alignStrength = map(sensor1Value, 0, 1023, 0, 2);
  cohesionStrength = map(sensor2Value, 0, 1023, 0, 2);
  separationStrength = map(sensor3Value, 0, 1023, 0, 2);

  // NEW: Check if ALL THREE sensors are in their target ranges (the "sweet spot")
  let sensor1InRange = sensor1Value >= TARGET_ALIGN.min && sensor1Value <= TARGET_ALIGN.max;
  let sensor2InRange = sensor2Value >= TARGET_COHESION.min && sensor2Value <= TARGET_COHESION.max;
  let sensor3InRange = sensor3Value >= TARGET_SEPARATION.min && sensor3Value <= TARGET_SEPARATION.max;
  
  let allInRange = sensor1InRange && sensor2InRange && sensor3InRange;

  // Activate infinity attraction when in sweet spot - this is the key game mechanic!
  if (allInRange) {
    // Smoothly increase infinity attraction using lerp (linear interpolation)
    infinityStrength = lerp(infinityStrength, 3.0, 0.05);
    achievementTimer++; // Count frames spent in correct position
    
    // If held for long enough, player wins!
    if (achievementTimer >= ACHIEVEMENT_DURATION && !goalAchieved) {
      goalAchieved = true;
    }
  } else {
    // Smoothly decrease infinity attraction when out of range
    infinityStrength = lerp(infinityStrength, 0, 0.05);
    achievementTimer = max(0, achievementTimer - 2); // Decay timer faster than it builds
  }

  // Draw the infinity symbol guide (visual feedback for player)
  drawInfinityGuide(allInRange);

  // Update and draw all boids
  for (let boid of flock) {
    boid.edges();          // Handle screen wrapping
    boid.flock(flock);     // Calculate all steering forces
    boid.update();         // Update position and velocity
    boid.show();           // Draw the boid
  }

  // Draw UI showing sensor status and progress
  drawUI(allInRange);
}

// NEW: Draw the infinity symbol as a visual guide for the player
// Colour changes based on whether settings are correct
function drawInfinityGuide(active) {
  push();
  noFill();
  if (active) {
    // Bright cyan when player has correct settings
    stroke(0, 255, 255, 150);
    strokeWeight(3);
  } else {
    // Faint grey when settings are wrong
    stroke(100, 100, 100, 50);
    strokeWeight(2);
  }
  
  // Draw the curve by connecting many points
  beginShape();
  for (let t = 0; t < TWO_PI; t += 0.05) {
    let pt = getInfinityPoint(t);
    vertex(pt.x, pt.y);
  }
  endShape(CLOSE);
  pop();
}

// NEW: Draw the user interface showing sensor status and progress
function drawUI(allInRange) {
  push();
  
  // Positioning variables for the status bars
  let barWidth = 200;
  let barHeight = 20;
  let barX = 20;
  let barY = 20;
  let spacing = 35;
  
  // Draw a status bar for each sensor showing current value and target range
  drawSensorBar(barX, barY, barWidth, barHeight, sensor1Value, TARGET_ALIGN, "Alignment");
  drawSensorBar(barX, barY + spacing, barWidth, barHeight, sensor2Value, TARGET_COHESION, "Cohesion");
  drawSensorBar(barX, barY + spacing * 2, barWidth, barHeight, sensor3Value, TARGET_SEPARATION, "Separation");
  
  // Progress bar showing how close to winning
  if (allInRange) {
    let progress = achievementTimer / ACHIEVEMENT_DURATION; // 0 to 1
    fill(0, 255, 255);
    noStroke();
    rect(barX, barY + spacing * 3 + 10, barWidth * progress, 10, 5);
    
    fill(255);
    textSize(14);
    textAlign(LEFT);
    text("Formation Progress: " + floor(progress * 100) + "%", barX, barY + spacing * 3 + 35);
  }
  
  // Victory message when goal is achieved!
  if (goalAchieved) {
    fill(0, 255, 255);
    textSize(48);
    textAlign(CENTER, CENTER);
    text("∞ INFINITY ACHIEVED! ∞", width/2, height/2);
    
    textSize(24);
    text("The flock has mastered the eternal dance", width/2, height/2 + 60);
  }
  
  pop();
}

// Helper function to draw a single sensor status bar
// Shows current value as a dot, target range as a green zone
function drawSensorBar(x, y, w, h, value, target, label) {
  push();
  
  // Grey background bar
  fill(50);
  noStroke();
  rect(x, y, w, h, 5);
  
  // Green zone showing the target range (the "sweet spot")
  /*let targetStartX = map(target.min, 0, 1023, x, x + w);
  let targetEndX = map(target.max, 0, 1023, x, x + w);
  fill(0, 100, 0); // Dark green
  rect(targetStartX, y, targetEndX - targetStartX, h, 5);*/
  
  // Current value shown as a coloured circle
  let valueX = map(value, 0, 1023, x, x + w);
  let inRange = value >= target.min && value <= target.max;
  fill(color(255, 100, 0)); 
  circle(valueX, y + h/2, h - 4);
  
  // Text label showing sensor name and current value
  fill(255);
  textSize(12);
  textAlign(LEFT, TOP);
  text(label + ": " + value, x, y + h + 2);
  
  pop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}