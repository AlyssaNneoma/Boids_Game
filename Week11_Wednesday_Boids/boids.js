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
  // This makes them fly in the same direction as their flockmates
  align(boids) {
    let perceptionRadius = 20; // How far this boid can "see" other boids
    let steering = createVector();
    let total = 0;
    // Loop through all other boids to find neighbours
    for (let other of boids) {
      let d = dist(this.position.x, this.position.y, other.position.x, other.position.y);
      if (other != this && d < perceptionRadius) {
        // Add their velocity to our average
        steering.add(other.velocity);
        total++;
      }
    }
    if (total > 0) {
      // Calculate the average heading
      steering.div(total);
      steering.setMag(this.maxSpeed);
      // Calculate steering force needed to match that heading
      steering.sub(this.velocity);
      steering.limit(this.maxForce);
    }
    return steering;
  }

  // SEPARATION: Boids avoid crowding their neighbours (short-range repulsion)
  // This prevents them from colliding and maintains personal space
  separation(boids) {
    let perceptionRadius = 25;
    let steering = createVector();
    let total = 0;
    for (let other of boids) {
      let d = dist(this.position.x, this.position.y, other.position.x, other.position.y);
      if (other != this && d < perceptionRadius) {
        // Create a vector pointing away from the neighbour
        let diff = p5.Vector.sub(this.position, other.position);
        // Closer neighbours have stronger influence (inverse square law)
        diff.div(d * d);
        steering.add(diff);
        total++;
      }
    }
    if (total > 0) {
      // Average all the "away" vectors
      steering.div(total);
      steering.setMag(this.maxSpeed);
      steering.sub(this.velocity);
      steering.limit(this.maxForce);
    }
    return steering;
  }

  // COHESION: Boids steer towards the average position of nearby neighbours
  // This keeps the flock together as a group
  cohesion(boids) {
    let perceptionRadius = 60; // Larger radius than separation - long-range attraction
    let steering = createVector();
    let total = 0;
    for (let other of boids) {
      let d = dist(this.position.x, this.position.y, other.position.x, other.position.y);
      if (other != this && d < perceptionRadius) {
        // Add the neighbour's position to find the centre of mass
        steering.add(other.position);
        total++;
      }
    }
    if (total > 0) {
      // Calculate average position (centre of mass)
      steering.div(total);
      // Steer towards that centre
      steering.sub(this.position);
      steering.setMag(this.maxSpeed);
      steering.sub(this.velocity);
      steering.limit(this.maxForce);
    }
    return steering;
  }

  //NEW: INFINITY ATTRACTION - pulls boids towards the infinity symbol path
  // This is the key mechanic for achieving the goal!
  infinityAttraction() {
    // Find closest point on infinity curve
    let closestPoint = this.getClosestInfinityPoint();
    
    // Calculate desired velocity towards that point
    let desired = p5.Vector.sub(closestPoint, this.position);
    let d = desired.mag();
    
    if (d > 0) {
      desired.setMag(this.maxSpeed);
      // Steering force = desired velocity - current velocity
      let steer = p5.Vector.sub(desired, this.velocity);
      steer.limit(this.maxForce * 2); // Stronger force than normal flocking behaviours
      return steer;
    }
    return createVector();
  }

  // Helper method: finds the nearest point on the infinity curve to this boid
  // Works by sampling many points along the curve and measuring distances
  getClosestInfinityPoint() {
    let minDist = Infinity;
    let closest = createVector();
    
    // Check multiple points along the infinity curve (parameter t goes from 0 to 2π)
    for (let t = 0; t < TWO_PI; t += 0.1) {
      let pt = getInfinityPoint(t); // Get a point on the curve
      let d = p5.Vector.dist(this.position, pt);
      // Keep track of the closest point we've found
      if (d < minDist) {
        minDist = d;
        closest = pt;
      }
    }
    return closest;
  }

  // FLOCKING BEHAVIOUR - combines all the steering forces
  // This is where the Arduino potentiometers control the behaviour!
  flock(boids) {
    // Calculate each steering force
    let alignment = this.align(boids);
    let cohesion = this.cohesion(boids);
    let separation = this.separation(boids);
    let infinity = this.infinityAttraction();

    // Multiply each force by its strength (controlled by potentiometers)
    alignment.mult(alignStrength);      // Potentiometer 1
    cohesion.mult(cohesionStrength);    // Potentiometer 2
    separation.mult(separationStrength); // Potentiometer 3
   infinity.mult(infinityStrength);     // Activated when pots are in sweet spot

    // Add all forces together to get final acceleration
    this.acceleration.add(alignment);
    this.acceleration.add(cohesion);
    this.acceleration.add(separation);
    this.acceleration.add(infinity);
  }

  // Physics update: apply velocity and acceleration
  update() {
    this.position.add(this.velocity);      // Move the boid
    this.velocity.add(this.acceleration);  // Change velocity based on steering forces
    this.velocity.limit(this.maxSpeed);    // Don't go too fast
    this.acceleration.mult(0);             // Reset acceleration for next frame
  }

  // Draw the boid as a white dot
  show() {
    strokeWeight(14);
    stroke(255);
    point(this.position.x, this.position.y);
  }
}