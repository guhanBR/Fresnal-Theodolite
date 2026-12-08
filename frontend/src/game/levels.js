export const LEVEL_CONFIGS = {
  1: {
    levelNumber: 1,
    name: 'Beacon Fundamentals',
    difficulty: 'Beginner',
    requiresCalibration: false,
    timeLimitSec: 0, // No strict countdown in tutorial level
    maxMistakes: 5,
    origin: { x: 115, y: 270 },
    initialHzAngle: -6,
    initialVtAngle: 2,
    targetBeacon: { id: 'DEST-1', name: 'Harbor Destination Beacon', x: 835, y: 310, r: 22 },
    prisms: [
      { id: 'P1', name: 'Cliff Prism A', x: 480, y: 150, r: 24, angleDeg: 76 }
    ],
    obstacles: [
      { x: 445, y: 265, w: 72, h: 275, label: 'Sea Stack' }
    ],
    fogBands: [],
    spotlight: null,
    hints: [
      'Use A/D (or drag) to aim the Ghost Beam at Cliff Prism P1 (~ -18.2°).',
      'Click Prism P1 (or press E when selected) to rotate it toward ~93° so the reflected beam hits DEST-1.',
      'When the laser viaduct turns cyan/green and connects DEST-1, press Space to lock and Enter to confirm!'
    ],
    formulaInfo: {
      title: 'Law of Reflection',
      formula: 'θᵢ = θᵣ   |   r = d − 2(d · n)n',
      explanation:
        'The incident laser vector d reflects across the prism surface normal n so the angle of incidence equals the angle of reflection.'
    }
  },
  2: {
    levelNumber: 2,
    name: 'Advanced Fog Navigation',
    difficulty: 'Medium-Hard',
    requiresCalibration: true,
    initialCalibrationOffset: 3.0,
    timeLimitSec: 180,
    maxMistakes: 6,
    origin: { x: 105, y: 340 },
    initialHzAngle: -20,
    initialVtAngle: 4,
    targetBeacon: { id: 'DEST-2', name: 'Outer Reef Beacon', x: 855, y: 165, r: 22 },
    prisms: [
      { id: 'P1', name: 'North Cliff Prism', x: 350, y: 145, r: 24, angleDeg: 78 },
      { id: 'P2', name: 'Chasm Pier Prism', x: 630, y: 360, r: 24, angleDeg: -120 }
    ],
    obstacles: [
      { x: 295, y: 255, w: 62, h: 285, label: 'West Reef' },
      { x: 585, y: 0, w: 60, h: 245, label: 'East Spire' }
    ],
    fogBands: [
      {
        id: 'FOG-1',
        x: 215,
        y: 90,
        w: 130,
        h: 210,
        minY: 50,
        maxY: 260,
        speedY: 22,
        refractionDeg: 0,
        label: 'Sea Fog (Obscures View)'
      },
      {
        id: 'FOG-2',
        x: 505,
        y: 170,
        w: 125,
        h: 195,
        minY: 70,
        maxY: 290,
        speedY: -24,
        refractionDeg: 4.5,
        label: 'Refraction Band (Δθ +4.5°)'
      }
    ],
    spotlight: {
      x: 105,
      y: 120,
      angleDeg: 10,
      speedDegPerSec: 22,
      coneHalfAngleDeg: 22
    },
    hints: [
      'First click "Calibrate Zero" to remove the +3.0° instrument zero-reference offset.',
      'Aim the theodolite at P1 (~ -38.5°), then rotate P1 (~102°) to bounce down to P2.',
      'Notice FOG-2 physically refracts the beam (+4.5°), while FOG-1 only dims visibility. Rotate P2 (~ -100°) to hit DEST-2!'
    ],
    formulaInfo: {
      title: 'Optical Refraction & Multi-Node Reflection',
      formula: 'n₁ sin(θ₁) = n₂ sin(θ₂)   |   Δθ_fog = +4.5°',
      explanation:
        'Dense sea-fog refraction bands physically bend the laser trajectory by Δθ, whereas standard fog only attenuates beam visibility.'
    }
  }
};

export function getLevelConfig(levelNumber) {
  return LEVEL_CONFIGS[Number(levelNumber)] || LEVEL_CONFIGS[1];
}
