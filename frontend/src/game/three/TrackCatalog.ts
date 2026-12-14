export type TrackTheme =
  | 'mountain_peak'
  | 'coastal_ocean'
  | 'desert_dunes'
  | 'autumn_forest'
  | 'cyber_highway'
  | 'neon_city';

export type CameraMode = 'elevated' | 'chase' | 'helicopter' | 'topdown' | 'hood';

export interface TrackThemeMeta {
  id: TrackTheme;
  name: string;
  desc: string;
  badge: string;
  previewImage: string;
  dot: string;
  isNatural: boolean;
}

export interface CameraPresetMeta {
  id: CameraMode;
  name: string;
  shortLabel: string;
  badge: string;
  desc: string;
}

export const TRACK_THEMES: TrackThemeMeta[] = [
  {
    id: 'mountain_peak',
    name: 'Alpine Mountain Pass',
    desc: 'Snow-capped jagged hero peaks, pine valleys & timber verge rails',
    badge: 'Daylight Natural',
    previewImage: '/assets/tracks/mountain_peak.svg',
    dot: 'bg-emerald-400',
    isNatural: true,
  },
  {
    id: 'coastal_ocean',
    name: 'Pacific Coastal Drive',
    desc: 'Curved coconut palms, coastal lighthouse, sea stacks & sunlit ocean',
    badge: 'Ocean Daylight',
    previewImage: '/assets/tracks/coastal_ocean.svg',
    dot: 'bg-sky-400',
    isNatural: true,
  },
  {
    id: 'desert_dunes',
    name: 'Golden Sunset Canyon',
    desc: 'Stratified red-rock mesas, canyon arches, dunes & golden-hour glow',
    badge: 'Sunset Golden Hour',
    previewImage: '/assets/tracks/desert_dunes.svg',
    dot: 'bg-amber-400',
    isNatural: true,
  },
  {
    id: 'autumn_forest',
    name: 'Autumn Forest Valley',
    desc: 'Crimson maples, silver birch groves & rustic stone-timber highway',
    badge: 'Afternoon Natural',
    previewImage: '/assets/tracks/autumn_forest.svg',
    dot: 'bg-orange-400',
    isNatural: true,
  },
  {
    id: 'cyber_highway',
    name: 'Twilight Ocean Skyway',
    desc: 'Cable-stayed A-frame suspension bridge spanning an illuminated harbor',
    badge: 'Twilight Bridge',
    previewImage: '/assets/tracks/cyber_highway.svg',
    dot: 'bg-indigo-400',
    isNatural: false,
  },
  {
    id: 'neon_city',
    name: 'Night City Circuit',
    desc: 'Stepped cyberpunk skyscrapers, rooftop spires & glowing plaza totems',
    badge: 'Night City',
    previewImage: '/assets/tracks/neon_city.svg',
    dot: 'bg-cyan-400',
    isNatural: false,
  },
];

export const CAMERA_PRESETS: CameraPresetMeta[] = [
  {
    id: 'elevated',
    name: 'High Chase (Broadcast)',
    shortLabel: 'High Chase',
    badge: 'Recommended',
    desc: 'Raised angle for clear view of all lanes & banners ahead',
  },
  {
    id: 'helicopter',
    name: 'Helicopter Drone',
    shortLabel: 'Heli Cam',
    badge: 'Aerial View',
    desc: 'High aerial angle ideal for watching overtakes across 10 lanes',
  },
  {
    id: 'topdown',
    name: 'Top-Down Overhead',
    shortLabel: 'Top-Down',
    badge: 'Max Vision',
    desc: 'Near-overhead view for full road spacing & gap awareness',
  },
  {
    id: 'chase',
    name: 'Low Sport Chase',
    shortLabel: 'Low Chase',
    badge: 'Dynamic',
    desc: 'Close behind your supercar for maximum sense of speed',
  },
  {
    id: 'hood',
    name: 'Hood Cockpit',
    shortLabel: 'Hood',
    badge: '1st Person',
    desc: 'Driver-level forward view straight down the highway',
  },
];
