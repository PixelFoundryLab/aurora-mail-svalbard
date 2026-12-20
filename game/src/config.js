// Aurora Mail route data: five Svalbard outposts flown before dawn.
// Coordinates are metres in world space (x east, z south, y up).
export const STOPS = [
  { name: 'LONGYEARBYEN', short: 'LYR', x: 0, z: 0, kind: 'depot' },
  { name: 'BARENTSBURG', short: 'BAR', x: -520, z: -1500, kind: 'village' },
  { name: 'PYRAMIDEN', short: 'PYR', x: 430, z: -3050, kind: 'ghosttown' },
  { name: 'NY-ÅLESUND', short: 'NYA', x: -380, z: -4650, kind: 'research' },
  { name: 'KAPP LINNÉ LIGHT', short: 'LIN', x: 260, z: -6250, kind: 'lighthouse' },
];

// Each leg: gate rings to thread, then a mail drop over the outpost.
// windX pushes the plane sideways; gust adds a sine wobble on top.
export const LEGS = [
  { rings: 3, ringAlt: [150, 190, 140], sway: [0, -90, 70], windX: 0, gust: 0,
    weather: 'CLEAR POLAR NIGHT', brief: 'Thread the gates, drop the mail over Barentsburg' },
  { rings: 4, ringAlt: [210, 150, 240, 160], sway: [120, -140, 90, -60], windX: 6, gust: 3,
    weather: 'FJORD CROSSWIND', brief: 'Crosswind rising — crab into it, drop over Pyramiden' },
  { rings: 4, ringAlt: [260, 190, 300, 180], sway: [-160, 130, -110, 80], windX: -9, gust: 6,
    weather: 'SNOW SQUALL', brief: 'Squall over the ice cap — drop over Ny-Ålesund' },
  { rings: 5, ringAlt: [220, 320, 200, 280, 150], sway: [150, -170, 120, -90, 40], windX: 11, gust: 8,
    weather: 'AURORA STORM', brief: 'Last mail to the lighthouse, then land on the ice strip' },
];

export const TUNING = {
  startAlt: 170,
  startSpeed: 52,        // m/s, shown as knots x1.94
  minSpeed: 26,
  maxSpeed: 92,
  stallSpeed: 30,
  turnRate: 0.62,        // rad/s at full bank
  pitchRate: 0.55,
  maxPitch: 0.52,
  maxBank: 0.95,
  fuelBurn: 0.55,        // per second at full throttle, scaled
  dawnSeconds: 300,
  ringRadius: 34,
  dropRadius: 95,
};

export const UPGRADES = [
  { id: 'tank', name: 'LONG-RANGE TANK', desc: '+45 fuel now and a bigger tank for the rest of the run' },
  { id: 'hull', name: 'ICE-CLAD HULL', desc: 'Repair 40 hull and shrug off the next hard knock' },
  { id: 'engine', name: 'AURORA ENGINE', desc: '+18% top speed and crisper throttle response' },
];

export const SCORE = { ring: 250, ringCenter: 150, drop: 600, dropBullseye: 400, fuelCan: 100, landing: 1000, timeBonusPerSec: 4 };
