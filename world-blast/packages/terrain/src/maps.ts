import { MAT } from './terrain';

export type Style = 'hills' | 'islands' | 'canyon' | 'caves' | 'towers' | 'floating' | 'plateau' | 'bowl' | 'platforms';
export type Stamp =
  | 'bridge' | 'castle' | 'bunker' | 'containers' | 'ship' | 'ziggurat' | 'mushroom' | 'saloon' | 'pipes' | 'ribs' | 'cake' | 'pan' | 'igloo' | 'dome' | 'pillars' | 'grave' | 'watertower' | 'dock' | 'boulder' | 'truss';
export interface MapDef {
  id: string;
  name: string;
  blurb: string;
  top: number;
  body: number;
  deep: number;
  layouts: { name: string; style: Style }[];
  stamps: Stamp[];
  /** Liquid shown at the bottom of the world. */
  liquid: 'water' | 'lava' | 'chocolate' | 'acid' | 'void' | 'soup';
  weather: 'clear' | 'rain' | 'snow' | 'fog' | 'thunderstorm' | 'sandstorm' | 'low_gravity';
  sky: [string, string, string];
  night: [string, string, string];
  /** Far, mid and near parallax tints. */
  layers: [string, string, string];
  scenery: string;
  ambience: 'waves' | 'wind' | 'jungle' | 'city' | 'machines' | 'space' | 'spooky' | 'lava' | 'kitchen';
  /** Special objects: springs, gates, moving platforms. */
  gates?: boolean;
  lifts?: boolean;
  springs?: boolean;
}
const { DIRT, SAND, ROCK, SNOW, ICE, WOOD, METAL, CONCRETE } = MAT;
const L = (...a: [string, Style][]) => a.map(([name, style]) => ({ name, style }));

export const MAPS: MapDef[] = [
  { id: 'tropical', name: 'Tropical Paradise', blurb: 'Palm trees, beaches and turquoise trouble.', top: SAND, body: DIRT, deep: ROCK, layouts: L(['Long Beach', 'hills'], ['Coral Chain', 'islands'], ['Lagoon', 'bowl']), stamps: ['dock', 'bridge', 'boulder'], liquid: 'water', weather: 'clear', sky: ['#2f9df4', '#8fdcff', '#fff3cf'], night: ['#0b1c4a', '#2d4a8a', '#f2a86f'], layers: ['#7cc7e8', '#3fa7a0', '#1f7d6b'], scenery: 'palm', ambience: 'waves', springs: true },
  { id: 'desert', name: 'Desert Outpost', blurb: 'Dunes, bones and an abandoned base.', top: SAND, body: SAND, deep: ROCK, layouts: L(['Dune Sea', 'hills'], ['Dry Gulch', 'canyon'], ['Mesa', 'plateau']), stamps: ['bunker', 'pillars', 'boulder'], liquid: 'water', weather: 'sandstorm', sky: ['#f08a3c', '#ffc978', '#ffeebb'], night: ['#1c1440', '#5a3560', '#e08a5a'], layers: ['#e8a860', '#cf8242', '#a35a2c'], scenery: 'cactus', ambience: 'wind' },
  { id: 'frozen', name: 'Frozen Kingdom', blurb: 'Glaciers, slick ice and cold feet.', top: SNOW, body: ICE, deep: ROCK, layouts: L(['Glacier', 'hills'], ['Ice Shelves', 'platforms'], ['Crevasse', 'canyon']), stamps: ['igloo', 'bridge', 'boulder'], liquid: 'water', weather: 'snow', sky: ['#5a9fe0', '#b8e2ff', '#f4fbff'], night: ['#0a1538', '#264a7a', '#7fe0c8'], layers: ['#bcdcf2', '#86b8de', '#5a90c0'], scenery: 'pine', ambience: 'wind' },
  { id: 'volcano', name: 'Volcanic Island', blurb: 'Lava below, ash above, you between.', top: ROCK, body: ROCK, deep: ROCK, layouts: L(['Caldera', 'bowl'], ['Magma Caves', 'caves'], ['Cinder Isles', 'islands']), stamps: ['pillars', 'bridge', 'boulder'], liquid: 'lava', weather: 'clear', sky: ['#3a1420', '#a03424', '#ff9a3c'], night: ['#120610', '#4a1218', '#d8461c'], layers: ['#6a2a2a', '#4a1c22', '#2c1018'], scenery: 'vent', ambience: 'lava', springs: true },
  { id: 'neon', name: 'Neon Metropolis', blurb: 'Cyber towers and flying traffic.', top: CONCRETE, body: METAL, deep: CONCRETE, layouts: L(['Downtown', 'towers'], ['Skyways', 'platforms'], ['Megablock', 'plateau']), stamps: ['truss', 'pipes', 'containers'], liquid: 'acid', weather: 'rain', sky: ['#1a0d3d', '#5a1f8a', '#ff4fa0'], night: ['#0a0620', '#2a1058', '#c02a90'], layers: ['#3a2070', '#2a1658', '#180c3a'], scenery: 'neon', ambience: 'city', gates: true, lifts: true },
  { id: 'pirate', name: 'Pirate Bay', blurb: 'Ships, treasure caves, creaky planks.', top: DIRT, body: ROCK, deep: ROCK, layouts: L(['Smuggler Cove', 'bowl'], ['Treasure Caves', 'caves'], ['The Fleet', 'islands']), stamps: ['ship', 'dock', 'bridge'], liquid: 'water', weather: 'clear', sky: ['#2a7fb8', '#8fd0d8', '#ffe0a8'], night: ['#0a1a34', '#23466a', '#c88a58'], layers: ['#6fa8b0', '#4a8088', '#2c5a60'], scenery: 'palm', ambience: 'waves' },
  { id: 'jungle', name: 'Jungle Temple', blurb: 'Ruins, waterfalls, suspicious vines.', top: DIRT, body: DIRT, deep: ROCK, layouts: L(['Lost Steps', 'hills'], ['Overgrown Halls', 'caves'], ['Sun Terrace', 'plateau']), stamps: ['ziggurat', 'pillars', 'bridge'], liquid: 'water', weather: 'rain', sky: ['#3aa88a', '#a8e0a0', '#f8f4b8'], night: ['#08241f', '#1f5a48', '#a8b860'], layers: ['#6fb888', '#3f8a5c', '#1f5c3c'], scenery: 'jungle', ambience: 'jungle', springs: true },
  { id: 'orbital', name: 'Orbital Station', blurb: 'Low gravity. High insurance premiums.', top: METAL, body: METAL, deep: METAL, layouts: L(['Docking Ring', 'platforms'], ['Debris Field', 'floating'], ['Core Module', 'plateau']), stamps: ['truss', 'dome', 'pipes'], liquid: 'void', weather: 'low_gravity', sky: ['#05060f', '#141a3c', '#3a2a6a'], night: ['#020208', '#0c1028', '#28184a'], layers: ['#3a4470', '#2a3258', '#1a2040'], scenery: 'antenna', ambience: 'space', gates: true, lifts: true },
  { id: 'medieval', name: 'Medieval Fortress', blurb: 'Castles, towers, very short moats.', top: DIRT, body: DIRT, deep: ROCK, layouts: L(['Twin Keeps', 'hills'], ['Undercroft', 'caves'], ['Siege Line', 'canyon']), stamps: ['castle', 'bridge', 'castle'], liquid: 'water', weather: 'clear', sky: ['#5a9ad0', '#bfe0e8', '#fff0c8'], night: ['#101a3a', '#38507a', '#d89868'], layers: ['#8ab0b8', '#5f8a78', '#3f6448'], scenery: 'oak', ambience: 'wind' },
  { id: 'wildwest', name: 'Wild West', blurb: 'Canyons, saloons and lost luggage.', top: SAND, body: ROCK, deep: ROCK, layouts: L(['Main Street', 'plateau'], ['Red Canyon', 'canyon'], ['Old Mine', 'caves']), stamps: ['saloon', 'bridge', 'watertower'], liquid: 'water', weather: 'clear', sky: ['#4aa0d8', '#ffd8a0', '#ffb070'], night: ['#1a1238', '#58305a', '#f08848'], layers: ['#e09868', '#c06a40', '#8a4028'], scenery: 'cactus', ambience: 'wind' },
  { id: 'candy', name: 'Candy Factory', blurb: 'Structurally unsound. Delicious.', top: SNOW, body: DIRT, deep: WOOD, layouts: L(['Frosting Hills', 'hills'], ['Conveyor Hall', 'platforms'], ['Gumdrop Isles', 'floating']), stamps: ['cake', 'pipes', 'cake'], liquid: 'chocolate', weather: 'clear', sky: ['#ff8ac8', '#ffc8e8', '#fff4d8'], night: ['#3a1050', '#8a2a80', '#ff90b8'], layers: ['#ffb0d8', '#e080c0', '#a858a8'], scenery: 'lollipop', ambience: 'machines', springs: true, lifts: true },
  { id: 'outpost', name: 'Military Outpost', blurb: 'Bunkers, watchtowers, containers.', top: DIRT, body: DIRT, deep: CONCRETE, layouts: L(['Front Line', 'hills'], ['Supply Yard', 'plateau'], ['Tunnels', 'caves']), stamps: ['bunker', 'containers', 'watertower'], liquid: 'water', weather: 'rain', sky: ['#6a8a9a', '#b8c8b8', '#f0e4b8'], night: ['#121c28', '#34485a', '#a89060'], layers: ['#8a9a88', '#66785c', '#465638'], scenery: 'pine', ambience: 'machines' },
  { id: 'haunted', name: 'Haunted Valley', blurb: 'Mist, graves and judgemental ghosts.', top: DIRT, body: DIRT, deep: ROCK, layouts: L(['Graveyard', 'hills'], ['Catacombs', 'caves'], ['The Gap', 'canyon']), stamps: ['grave', 'castle', 'bridge'], liquid: 'acid', weather: 'fog', sky: ['#2a2050', '#6a4a80', '#c8a080'], night: ['#0a0818', '#281c44', '#6a7a58'], layers: ['#54447a', '#3a2c5a', '#221a3c'], scenery: 'deadtree', ambience: 'spooky', gates: true },
  { id: 'rooftop', name: 'Rooftop Madness', blurb: 'Antennas, water towers, long drops.', top: CONCRETE, body: CONCRETE, deep: METAL, layouts: L(['Skyline', 'towers'], ['Old Quarter', 'plateau'], ['Fire Escapes', 'platforms']), stamps: ['watertower', 'truss', 'pipes'], liquid: 'void', weather: 'clear', sky: ['#ff7a5a', '#ffb878', '#ffe8b0'], night: ['#0c1434', '#2c3468', '#e07858'], layers: ['#c07880', '#8a5470', '#543a58'], scenery: 'antenna', ambience: 'city', lifts: true },
  { id: 'arctic', name: 'Arctic Laboratory', blurb: 'Science, but freezing.', top: ICE, body: SNOW, deep: METAL, layouts: L(['Field Station', 'plateau'], ['Cryo Tunnels', 'caves'], ['Drift Floes', 'islands']), stamps: ['dome', 'containers', 'pipes'], liquid: 'water', weather: 'snow', sky: ['#7ab8d8', '#c8e8f0', '#ffffff'], night: ['#08182e', '#1c4858', '#58d8a0'], layers: ['#a8d0e0', '#78a8c0', '#507c98'], scenery: 'antenna', ambience: 'machines', gates: true },
  { id: 'dino', name: 'Dinosaur Valley', blurb: 'Giant fossils. Mostly fossils.', top: DIRT, body: DIRT, deep: ROCK, layouts: L(['Bone Fields', 'hills'], ['Fern Gorge', 'canyon'], ['Tar Bowls', 'bowl']), stamps: ['ribs', 'boulder', 'ribs'], liquid: 'acid', weather: 'clear', sky: ['#e8a050', '#f8d890', '#f8f8c8'], night: ['#1c1830', '#584060', '#e88850'], layers: ['#c8b070', '#8a9850', '#587038'], scenery: 'fern', ambience: 'jungle', springs: true },
  { id: 'ocean', name: 'Ocean Laboratory', blurb: 'Glass ceilings and wet floors.', top: METAL, body: ROCK, deep: ROCK, layouts: L(['Pump Deck', 'platforms'], ['Pressure Hull', 'plateau'], ['Reef Base', 'hills']), stamps: ['dome', 'pipes', 'truss'], liquid: 'water', weather: 'clear', sky: ['#04304c', '#0a688c', '#40c0c0'], night: ['#021424', '#063c58', '#208890'], layers: ['#1a7898', '#105878', '#083c58'], scenery: 'coral', ambience: 'waves', lifts: true },
  { id: 'islands', name: 'Floating Islands', blurb: 'Above the clouds, below the safety code.', top: DIRT, body: DIRT, deep: ROCK, layouts: L(['Archipelago', 'floating'], ['Sky Bridges', 'floating'], ['Highlands', 'plateau']), stamps: ['bridge', 'pillars', 'bridge'], liquid: 'void', weather: 'clear', sky: ['#4a8ae8', '#a8d8ff', '#ffe8f0'], night: ['#141a50', '#4a4a98', '#f0a0c0'], layers: ['#d8ecff', '#b0d0f4', '#88b0e0'], scenery: 'oak', ambience: 'wind', gates: true, springs: true },
  { id: 'alien', name: 'Alien Planet', blurb: 'Glowing mushrooms, no return policy.', top: DIRT, body: ROCK, deep: ROCK, layouts: L(['Spore Plains', 'hills'], ['Hive', 'caves'], ['Shard Isles', 'floating']), stamps: ['mushroom', 'mushroom', 'boulder'], liquid: 'acid', weather: 'low_gravity', sky: ['#1a4a5a', '#5a3a9a', '#e070c0'], night: ['#0a1420', '#2a1a58', '#8a3a90'], layers: ['#6a58b8', '#483a90', '#2c2264'], scenery: 'glowshroom', ambience: 'space', gates: true, springs: true },
  { id: 'kitchen', name: 'Giant Kitchen', blurb: 'Oversized snacks, undersized soldiers.', top: WOOD, body: WOOD, deep: CONCRETE, layouts: L(['Countertop', 'plateau'], ['Shelf Life', 'platforms'], ['Dinner Table', 'hills']), stamps: ['pan', 'cake', 'pan'], liquid: 'soup', weather: 'clear', sky: ['#f8d8a0', '#fcecc8', '#fff8e8'], night: ['#2a1c30', '#604048', '#e0a070'], layers: ['#e8c890', '#c89c68', '#a07048'], scenery: 'utensil', ambience: 'kitchen', springs: true, lifts: true },
];
export const MAP: Record<string, MapDef> = Object.fromEntries(MAPS.map((m) => [m.id, m]));
export const mapDef = (id: string): MapDef => MAP[id] ?? MAPS[0];
