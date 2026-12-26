# Shared gravity and physical motion

Scene units are metres, seconds and kilograms; forces are newtons. `gravity.ts` supplies Newton's universal gravitation, `F = G m1 m2 / r²`, with centre-to-centre distance and `G = 6.67430e-11 m³ kg⁻¹ s⁻²`. Its magnitude is attractive; callers supply the direction. Invalid masses/separations are rejected.

`earthPhysics.ts` derives a spherical inverse-square Earth field from that force. It uses NASA's mean radius 6,371,000 m and mass 5.9722e24 kg, normalizing the surface force to the user's requested local approximation **9.81 m/s²**. Thus `g(h) = 9.81 [R/(R+h)]²` and `g(0)` is exactly 9.81. This is a local scene model, not a measurement of Halle's gravity. The defined standard acceleration is 9.80665 m/s²; the requested 9.81 is its familiar rounded approximation. Height means above local ground, not the source terrain's absolute elevation.

Current consumers:

- Clawd's quarter-turn jumps use the near-ground constant-field ballistic solution, with launch speed `gT/2` and apex `gT²/8` for equal endpoint heights. On the uneven courtyard, fixed launch/landing support heights add a linear endpoint correction; the world-space second derivative remains `-g`. Terrain is not followed while airborne. Drum impacts still determine takeoff times, and the turn finishes before the next hop.
- Tibik's swing uses the shared height-dependent field in its damped nonlinear pendulum. Its small authored body pump and fixed 1/240 s RK4 trajectory remain deterministic. Existing palm, seat, chain and foot contact checks still run across all 240 frames.
- The existing rigid-body demonstration uses the same Earth field in its 120 Hz fixed-step integration, retaining its editable surface-g parameter, restitution, friction and collision impulses. Its literal Studio default remains 9.81 so Remotion can continue saving props.

Authored walking foot anchors, drum hand IK, breathing, shader wind and camera paths are constrained/kinematic animation, not free-fall simulations. They do not gain a second gravity integrator. Voyager's authored flight path likewise is not reinterpreted as a physically scaled orbital simulation. The universal force helper is reusable when adding an actual attracting mass; the school scene uses the local downward Earth field, without insignificant mutual attraction between classroom props.

Regression coverage includes inverse-square/mass scaling, zero/invalid inputs, calibrated surface gravity, ballistic launch/apex/landing/acceleration, the actual Clawd world trajectory and rendered foot corners, rigid-body replay and identical trajectories at 30/60 fps, plus the existing swing/drum/rig contact suites. No wall clock, unseeded randomness or playback-dependent integration is introduced.

References:

- [NIST CODATA 2022 constants](https://physics.nist.gov/cuu/pdf/wall_2022.pdf): Newtonian gravitational constant.
- [NASA Glenn: weight and gravitational force](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/weight-gravitational-force/): universal gravitation and altitude dependence.
- [NASA Earth Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html): mass, mean radius and standard acceleration.
