// Boid class represents each individual bird/agent in the flock
class Boid {
  constructor() {
    // Initialise each boid with a random position on the canvas
    this.position = createVector(random(width), random(height));
    // Give it a random starting direction and speed
    this.velocity = p5.Vector.random2D();
    this.velocity.setMag(random(2, 4));
    // Acceleration controls how the boid changes direction
    this.acceleration = createVector();
    this.maxForce = 0.3; // How sharply it can turn
    this.maxSpeed = 5; // Top speed limit
    
    // Each boid gets a position parameter along the infinity curve (0 to 2π)
    this.pathParameter = random(TWO_PI);
  }

  // Wrap-around behaviour: when a boid goes off one edge, it appears on the opposite side
  edges() {
    if (this.position.x > width) {
      this.position.x = 0;
    } else if (this.position.x < 0) {
      this.position.x = width;
    }
    if (this.position.y > height) {
      this.position.y = 0;
    } else if (this.position.y < 0) {
      this.position.y = height;
    }
  }

  // ALIGNMENT: Boids steer towards the average heading of nearby neighbours
  align(boids) {
    let perceptionRadius = 25;
    let steering = createVector();
    let total = 0;
    for (let other of boids) {
      let d = dist(this.position.x, this.position.y, other.position.x, other.position.y);
      if (other != this && d < perceptionRadius) {
        steering.add(other.velocity);
        total++;
      }
    }
    if (total > 0) {
      steering.div(total);
      steering.setMag(this.maxSpeed);
      steering.sub(this.velocity);
      steering.limit(this.maxForce);
    }
    return steering;
  }

  // SEPARATION: Boids avoid crowding their neighbours
  separation(boids) {
    let perceptionRadius = 25;
    let steering = createVector();
    let total = 0;
    for (let other of boids) {
      let d = dist(this.position.x, this.position.y, other.position.x, other.position.y);
      if (other != this && d < perceptionRadius) {
        let diff = p5.Vector.sub(this.position, other.position);
        diff.div(d * d);
        steering.add(diff);
        total++;
      }
    }
    if (total > 0) {
      steering.div(total);
      steering.setMag(this.maxSpeed);
      steering.sub(this.velocity);
      steering.limit(this.maxForce);
    }
    return steering;
  }

  // COHESION: Boids steer towards the average position of nearby neighbours
  cohesion(boids) {
    let perceptionRadius = 60;
    let steering = createVector();
    let total = 0;
    for (let other of boids) {
      let d = dist(this.position.x, this.position.y, other.position.x, other.position.y);
      if (other != this && d < perceptionRadius) {
        steering.add(other.position);
        total++;
      }
    }
    if (total > 0) {
      steering.div(total);
      steering.sub(this.position);
      steering.setMag(this.maxSpeed);
      steering.sub(this.velocity);
      steering.limit(this.maxForce);
    }
    return steering;
  }

  // INFINITY PATH FOLLOWING: Guide the boid along the infinity curve
  followInfinityPath() {
    // Move this boid's position along the path based on flow speed
    this.pathParameter += flowSpeed * 0.001;
    if (this.pathParameter > TWO_PI) this.pathParameter -= TWO_PI;
    
    // Get the target point on the infinity curve
    let target = getInfinityPoint(this.pathParameter);
    
    // Add orbital spread - allow boids to drift around the curve
    let spreadOffset = p5.Vector.random2D().mult(orbitalSpread * 10);
    target.add(spreadOffset);
    
    // Calculate steering toward the target
    let desired = p5.Vector.sub(target, this.position);
    let d = desired.mag();
    
    if (d > 0) {
      // Scale force based on distance (stronger when far from path)
      let speed = map(d, 0, 100, this.maxSpeed * 0.5, this.maxSpeed);
      desired.setMag(speed);
      
      let steer = p5.Vector.sub(desired, this.velocity);
      steer.limit(this.maxForce * pathCohesion); // Path cohesion controls attraction strength
      return steer;
    }
    return createVector();
  }

  // FLOCKING BEHAVIOUR - combines all steering forces
  flock(boids) {
    let alignment = this.align(boids);
    let cohesion = this.cohesion(boids);
    let separation = this.separation(boids);
    let pathFollow = this.followInfinityPath();

    // Apply strengths controlled by potentiometers
    alignment.mult(alignmentStrength);
    separation.mult(separationStrength);
    pathFollow.mult(1.5); // Path following is always relatively strong
    
    // Add smoothness by blending with previous velocity
    this.velocity.lerp(this.velocity, smoothness);

    this.acceleration.add(alignment);
    this.acceleration.add(cohesion);
    this.acceleration.add(separation);
    this.acceleration.add(pathFollow);
  }

  // Physics update: apply velocity and acceleration
  update() {
    this.position.add(this.velocity);
    this.velocity.add(this.acceleration);
    this.velocity.limit(this.maxSpeed);
    this.acceleration.mult(0);
  }

  // Draw the boid as a white dot
  show() {
    strokeWeight(12);
    stroke(255);
    point(this.position.x, this.position.y);
  }
}