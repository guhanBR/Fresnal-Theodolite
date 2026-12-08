/* ============================================================
   FRESNAL THEODOLITE - 4 Complete Playable Levels
   ============================================================ */
window.Fresnal = window.Fresnal || {};

window.Fresnal.Levels = (function () {
  const LEVELS = [
    {
      id: 1,
      title: 'Theodolite Setup & Levelling',
      difficulty: 'Beginner',
      diffClass: 'diff-beginner',
      description:
        'Select the proper survey station, position the tripod, mount the theodolite, center the plumb bob, level the bubble with the 3 foot screws, and focus the optics.',
      timeBonusLimit: 150,
      stations: [
        { id: 'BM-A', name: 'BM-A (Stable Benchmark)', x: 0.48, y: 0.68, valid: true },
        { id: 'STN-TREE', name: 'STN-X (Tree Obstruction)', x: 0.22, y: 0.64, valid: false, reason: 'Line of sight blocked by dense trees.' },
        { id: 'STN-SLOPE', name: 'STN-Y (Unstable Slope)', x: 0.78, y: 0.72, valid: false, reason: 'Soft sloped ground is unstable for tripod setup.' }
      ],
      targets: [
        { id: 'REF-1', name: 'Reference Prism', hz: 0.0, vt: 0.0, distance: 45, focusDist: 65, type: 'prism' }
      ],
      hints: [
        'Start by clicking the valid benchmark station BM-A in the center of the field.',
        'Drag the tripod icon onto BM-A (or click Place Tripod), then mount the theodolite and adjust the tripod legs.',
        'Center the plumb bob (X and Y near 0), then turn Foot Screws A, B, and C until the green bubble sits inside the center ring.',
        'Finally, set Eyepiece Focus near 50 and Objective Focus near 65, then click Complete Setup.'
      ]
    },
    {
      id: 2,
      title: 'Horizontal Angle Measurement',
      difficulty: 'Intermediate',
      diffClass: 'diff-intermediate',
      description:
        'Aim at two field targets, lock and record both horizontal circle readings (crossing 0°/360°), and calculate the exact horizontal angle between them.',
      timeBonusLimit: 180,
      stations: [
        { id: 'STN-1', name: 'STN-1 (Main Control)', x: 0.5, y: 0.7, valid: true }
      ],
      targets: [
        { id: 'T1', name: 'Target 1 (Prism Pole)', hz: 332.5, vt: 0.0, distance: 48.0, focusDist: 60, type: 'prism' },
        { id: 'T2', name: 'Target 2 (Ranging Rod)', hz: 41.25, vt: 0.0, distance: 62.5, focusDist: 70, type: 'rod' }
      ],
      toleranceDeg: 0.9,
      hints: [
        'Use A/D or Arrow keys (or drag the field) to rotate horizontally toward Target 1 (~332.5°). Hold Shift for fine control.',
        'When the crosshair aligns with Target 1, press Spacebar (or LOCK) and click Record R₁.',
        'Rotate clockwise past 0°/360° to Target 2 (~41.25°), lock it, and click Record R₂.',
        'Because you crossed 0°/360°, compute: Horizontal Angle = (R₂ - R₁ + 360) mod 360.'
      ]
    },
    {
      id: 3,
      title: 'Vertical Angle & Elevation',
      difficulty: 'Advanced',
      diffClass: 'diff-advanced',
      description:
        'Tilt the telescope vertically to lock onto an elevated tower beacon, record the vertical angle, and compute the elevation difference using D, HI, and HT.',
      timeBonusLimit: 200,
      stations: [
        { id: 'STN-2', name: 'STN-2 (Tower Baseline)', x: 0.5, y: 0.72, valid: true }
      ],
      targets: [
        {
          id: 'TOWER-1',
          name: 'Radio Tower Prism',
          hz: 28.0,
          vt: 18.5,
          distance: 80.0,
          hi: 1.55,
          ht: 1.25,
          focusDist: 75,
          type: 'tower'
        }
      ],
      toleranceMeters: 0.65,
      hints: [
        'Rotate horizontally to ~28° and tilt vertically up (W or ↑) to ~18.5° to find the Radio Tower Prism.',
        'Align the crosshair with the prism, press Spacebar to lock, and click Record Vertical Angle.',
        'Use the Scientific Calculator: ΔH = D × tan(α) + HI - HT. Make sure tan() is in degrees (the built-in calculator uses degrees!).',
        'For D = 80 m, HI = 1.55 m, HT = 1.25 m, and α ≈ 18.5°, ΔH is around 27.07 m.'
      ]
    },
    {
      id: 4,
      title: 'Professional Field Survey Mission',
      difficulty: 'Expert',
      diffClass: 'diff-expert',
      description:
        'Execute a complete multi-station field survey: set up and level at STN-A and STN-B, measure horizontal & vertical angles, log all calculations in the Field Book, and submit your Survey Report.',
      timeBonusLimit: 260,
      stations: [
        { id: 'STN-A', name: 'STN-A (West Baseline)', x: 0.35, y: 0.72, valid: true },
        { id: 'STN-B', name: 'STN-B (East Baseline)', x: 0.68, y: 0.70, valid: true }
      ],
      targetsByStation: {
        'STN-A': [
          { id: 'BM-1', name: 'Benchmark BM-1', hz: 345.0, vt: 0.0, distance: 50.0, focusDist: 62, type: 'prism' },
          { id: 'TP-1', name: 'Turning Point TP-1', hz: 52.5, vt: 6.2, distance: 60.0, hi: 1.5, ht: 1.5, focusDist: 68, type: 'rod' }
        ],
        'STN-B': [
          { id: 'TOWER-N', name: 'North Observation Tower', hz: 118.4, vt: 21.0, distance: 90.0, hi: 1.6, ht: 1.4, focusDist: 78, type: 'tower' }
        ]
      },
      toleranceDeg: 1.0,
      toleranceMeters: 0.85,
      hints: [
        'Phase 1 (STN-A): Select STN-A, place tripod, mount & level the bubble (Foot Screws A/B/C), then lock BM-1 (345°) for R₁ and TP-1 (52.5°, +6.2°) for R₂ & α₁.',
        'Compute ∠BM1-STNA-TP1 = (R₂ - R₁ + 360) mod 360 (~67.5°) and ΔH₁ = 60 × tan(α₁) (~6.52 m).',
        'Phase 2 (STN-B): Switch to STN-B, place & level the instrument, then lock North Observation Tower (118.4°, +21.0°).',
        'Compute ΔH₂ = 90 × tan(α₂) + 1.60 - 1.40 (~34.75 m), then submit your Final Survey Report!'
      ]
    }
  ];

  function getLevel(id) {
    return LEVELS.find((l) => l.id === Number(id)) || LEVELS[0];
  }

  function getAllLevels() {
    return LEVELS;
  }

  return {
    getLevel,
    getAllLevels
  };
})();
