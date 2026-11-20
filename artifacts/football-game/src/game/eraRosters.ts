// ─────────────────────────────────────────────────────────────────────────────
//  ERA ROSTER GENERATOR
//  Procedurally builds a full TeamRoster2026-shaped roster (players + coaching
//  staff) plus a stadium profile for every team, for any (era, calendar year)
//  pair. Deterministic (seeded RNG keyed by era|year|team) so the same
//  franchise always sees the same generated league across a session, and
//  results are cached so in-place roster mutations (signings, cuts, draft
//  picks) made through the normal sim engine persist for that franchise.
// ─────────────────────────────────────────────────────────────────────────────

import { TEAMS } from './teams';
import { SHARED_FIRST_NAMES, SHARED_LAST_NAMES } from './identityCatalog';
import {
  defaultGear,
  defaultTeamDefensiveIdentity,
  TEAM_DEFENSIVE_IDENTITIES,
  type Archetype,
  type CoachingStaff,
  type DefensiveStyle,
  type HeadCoachType,
  type OffensiveStyle,
  type Position,
  type RatedPlayer,
  type Tempo,
  type TeamRoster2026,
  type TeamDefensiveIdentity,
} from './roster2026';
import {
  ERAS,
  EXPANSION_YEAR,
  getEraYearProfile,
  getEra,
  type EraDefensiveBias,
  type EraConfig,
  type EraId,
} from './eras';
import type { StadiumOverride } from './stadiumOverrides';
import type { FacialHair } from './staffProfile';
import {
  _registerEraCacheInvalidator,
  getEraGlobalOverride,
  getEraTeamOverride,
  isEraTeamActiveOverride,
} from './eraOverrides';

// ── Seeded RNG ────────────────────────────────────────────────────────────────

interface DefensiveIdentityProbeInput {
  teamAbbr: string;
  eraId: EraId;
  eraLabel: string;
  eraBias: EraDefensiveBias;
  rosterIdentity?: TeamDefensiveIdentity;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRng(seedKey: string): () => number {
  return mulberry32(hashStr(seedKey));
}

function ri(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)] as T;
}

function clampN(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

function weightedPick<K extends string | number>(weights: Partial<Record<K, number>>, rng: () => number): K {
  const entries = Object.entries(weights) as [K, number][];
  const total = entries.reduce((s, [, w]) => s + w, 0);
  if (total <= 0) return entries[0]![0];
  let r = rng() * total;
  for (const [k, w] of entries) {
    r -= w;
    if (r <= 0) return k;
  }
  return entries[entries.length - 1]![0];
}

// ── Name pools (era-flavored, fictional) ─────────────────────────────────────

const FIRST_NAMES_CLASSIC = [
  'Hank', 'Walt', 'Gus', 'Earl', 'Chuck', 'Mel', 'Roy', 'Lenny', 'Sal', 'Frank',
  'Bud', 'Duke', 'Rusty', 'Ray', 'Gene', 'Don', 'Bob', 'Pete', 'Jack', 'Dick',
  'Larry', 'Sonny', 'Merle', 'Woody', 'Clyde', 'Alden', 'Basil', 'Clive',
  'Della', 'Eldon', 'Floyd', 'Gilda', 'Harlan', 'Ira', 'Mavis', 'Nell',
];
const FIRST_NAMES_MID = [
  'Mike', 'Steve', 'Dan', 'Kevin', 'Greg', 'Ronnie', 'Marcus', 'Terry', 'Andre',
  'Curtis', 'Vince', 'Todd', 'Brian', 'Jeff', 'Eric', 'Darryl', 'Anthony',
  'Reggie', 'Kenny', 'Craig', 'Tony', 'Darnell', 'Avery', 'Bennett', 'Dorian',
  'Emery', 'Jules', 'Kendall', 'Marlowe', 'Quincy', 'Remy', 'Soren', 'Tatum',
];
const FIRST_NAMES_MODERN = [
  'Tyrese', 'Jalen', 'Devin', 'Xavier', 'Jaxon', 'Trey', 'Malik', 'Cam', 'Zion',
  'Khalil', 'Amari', 'Jayden', 'Tyler', 'Caleb', 'Bryce', 'Jermaine', 'Marquise',
  'Dashawn', 'Isaiah', 'Kaden', 'Deshawn', 'Mekhi', 'Arden', 'Cameron', 'Ellis',
  'Gideon', 'Hollis', 'Lennox', 'Merritt', 'Parker', 'Reese', 'Rylan', 'Vaughn',
];
const COLLEGE_POOL = [
  'Riverdale State', 'Eastern Plains', 'Grand Harbor U', 'Cascade Tech',
  'Lakeshore', 'Summit Valley', 'Old Dominion Poly', 'Blue Ridge State',
  'Ironwood A&M', 'Prairie Central', 'Coastal Union', 'Northgate',
  'Whitfield College', 'Redwood State', 'Millbrook Tech',
];
const HC_LAST_NAMES = [
  'Callahan', 'Brennan', 'Meecham', 'Corrigan', 'Vasquez', 'Osborne', 'Duquette',
  'Falkner', 'Whitmore', 'Rourke', 'Standish', 'Kessler', 'Halloran', 'Prentice',
  'Ashford', 'Bellamy', 'Caldwell', 'Dunmore', 'Everett', 'Fairchild', 'Graves',
  'Halloway', 'Langford', 'Marston', 'Pemberton', 'Quill', 'Rains', 'Sable',
  'Tolliver', 'Underwood', 'Vale', 'Westbrook', 'Yarrow', 'Zeller',
  ...SHARED_LAST_NAMES,
];

// ── Alliterative team-identity name themes ───────────────────────────────────
// Old-school pro-sports rosters often read like a wall of matching-initial
// names per position room ("Sterling, Stone, Sloane" at QB; "Tate, Trent,
// Trask" at RB, etc). Each era roster picks 12 distinct themes (one per
// position group, shuffled per team so no two teams feel identical) and every
// player in that group gets a first+last name drawn from the same theme.
interface NameTheme { key: string; first: readonly string[]; last: readonly string[]; }

const NAME_THEMES: readonly NameTheme[] = [
  { key: 'A',  first: ['Alan','Adam','Andre','Aaron','Anthony','Arnold','Avery','Axel','Ashton','Alden','Amos','Ashe','Alvin','Augustus','Alaric'],
              last: ['Ashby','Ambrose','Alden','Ashworth','Anders','Aldridge','Aguirre','Atwood','Archer','Ainsley','Asher','Ames','Aldous','Aldrich','Avalos'] },
  { key: 'B',  first: ['Barrett','Bennett','Braxton','Brock','Byron','Boyd','Bruce','Blaine','Baxter','Beau','Bo','Buford','Booker','Boone','Bram'],
              last: ['Briggs','Brogan','Blair','Bryant','Bishop','Barlow','Bowman','Beckett','Burke','Burroughs','Blythe','Boswell','Bartow','Buckley','Barrow'] },
  { key: 'C',  first: ['Clint','Craig','Clayton','Colt','Casey','Chase','Cord','Chance','Cole','Carter','Curtis','Callum','Colby','Cyril','Corwin'],
              last: ['Carson','Conner','Corbin','Crosby','Conlan','Caldwell','Channing','Cassidy','Colton','Cutler','Cobb','Chandler','Coker','Cotton','Carrow'] },
  { key: 'D',  first: ['Dorian','Douglas','Desmond','Derek','Dale','Dean','Duane','Dexter','Dutch','Denny','Dane','Dashiell','Dermot','Delano','Doyle'],
              last: ['Donovan','Dalton','Drake','Dane','Dawson','Doyle','Dempsey','Delaney','Draper','Dunbar','Dorsey','Dresden','Duffy','Dutton','Dyer'] },
  { key: 'E',  first: ['Earl','Elliot','Ezra','Emmett','Eugene','Evan','Elton','Enzo','Ellis','Edison','Ezekiel','Elden','Emory','Erasmus','Eldon'],
              last: ['Easton','Ellison','Emerson','Eastman','Edmonds','Ellery','Everhart','Eldridge','Estrada','Ebersole','Echols','Elrod','Eaves','Ebbert','Ellingsworth'] },
  { key: 'F',  first: ['Frank','Floyd','Ford','Finn','Fletcher','Felix','Foster','Fergus','Farrell','Franklin','Flint','Fitzgerald','Farley','Fabian','Ferris'],
              last: ['Fenwick','Farrow','Fontaine','Falkner','Fields','Foley','Fairbanks','Fry','Frost','Farris','Faulk','Finch','Fowler','Farley','Foxworth'] },
  { key: 'G',  first: ['Garrison','Gavin','Grayson','Gentry','Grant','Gus','Griffin','Gordon','Glen','Garrett','Gale','Guy','Gunnar','Gideon','Graydon'],
              last: ['Gale','Gaines','Gray','Gentry','Gideon','Garrity','Granger','Gallagher','Griswold','Goodwin','Gantry','Gomez','Gunther','Gower','Greer'] },
  { key: 'H',  first: ['Hank','Hugh','Holt','Hollis','Harlan','Hayes','Huxley','Hunter','Hobbs','Harvey','Homer','Heath','Hartwell','Hollister','Huey'],
              last: ['Hollis','Hartley','Hastings','Hutton','Harmon','Hendricks','Holloway','Hargrove','Hale','Huff','Hobart','Hutchins','Hargis','Holbrook','Hyde'] },
  { key: 'J',  first: ['Jack','Jarrod','Jasper','Judd','Jonas','Jett','Jed','Jules','Jerome','Jarrett','Jonah','Jethro','Jared','Jamison','Jorge'],
              last: ['Jarvis','Jennings','Jessup','Jacoby','Jenner','Judson','Jansen','Justice','Jarrett','Jorgensen','Jasper','Jencks','Jerrell','Jessop','Judah'] },
  { key: 'K',  first: ['Kurt','Karl','Keith','Knox','Kane','Kirk','Kellen','Keegan','Kellan','Kip','Kingston','Kobe','Kade','Kermit','Konrad'],
              last: ['Kessler','Kingston','Kowalski','Keane','Kellerman','Kirby','Kinsey','Kavanaugh','Kirkland','Knapp','Keel','Keeling','Kirchner','Kinnear','Knowles'] },
  { key: 'L',  first: ['Lance','Landon','Lucas','Leland','Lonnie','Lowell','Lyle','Lamar','Leo','Levon','Lorenzo','Lindell','Layton','Lucian','Lonzo'],
              last: ['Larkin','Lawson','Lockhart','Lambert','Lassiter','Lawton','Lindqvist','Lassen','Ledger','Lowry','Lofton','Lund','Locke','Ludlow','Lindgren'] },
  { key: 'M',  first: ['Marshall','Mitch','Murphy','Mickey','Mason','Miles','Monroe','Marvin','Maddox','Malcolm','Milo','Merle','Maximo','Merrick','Maddox'],
              last: ['Manning','Miller','Morgan','Malone','Mercer','Mahoney','Marsh','Merritt','Monroe','Maddox','Mabry','Medina','Massey','Marsden','Maloney'] },
  { key: 'N',  first: ['Nate','Noel','Nolan','Norris','Neil','Nash','Nico','Newt','Nigel','Norm','Neville','Nesbit','Nash','Nicodemus','Norwood'],
              last: ['Norwood','Nash','Newkirk','Norcross','Newell','Nickerson','Nesbitt','Novak','Norbury','Naylor','Nunez','Nixon','Newby','Napier','Norrell'] },
  { key: 'O',  first: ['Otis','Owen','Oscar','Orville','Omar','Odell','Oakley','Orion','Otto','Osgood','Ozzie','Ollie','Ossian','Orson','Osborn'],
              last: ['Osborne','Oswald','Ogden','Orton','Oakes','Osmond','Ostrander','Odom','Oxley','Overton','Ochoa','Oglesby','Orozco','Oberlin','Ott'] },
  { key: 'P',  first: ['Pete','Perry','Preston','Porter','Percy','Pablo','Palmer','Parrish','Phil','Pryor','Powell','Pierson','Presley','Paxton','Poe'],
              last: ['Prescott','Pendleton','Pryor','Prentice','Peters','Pruitt','Putnam','Pearson','Paxton','Presley','Poole','Pratt','Pemberton','Purcell','Paulsen'] },
  { key: 'R',  first: ['Raymond','Reginald','Ronald','Roderick','Richard','Reed','Rory','Rusty','Ray','Roy','Roscoe','Roland','Rex','Rio','Rowan'],
              last: ['Rhodes','Rowe','Ramsay','Riggs','Reid','Ridley','Rourke','Ramsey','Rawlins','Redmond','Ryder','Rooney','Rutledge','Rush','Renner'] },
  { key: 'S',  first: ['Sterling','Sloane','Silas','Sonny','Sal','Stan','Shane','Seth','Spencer','Sylvester','Simon','Solomon','Sawyer','Slade','Sammy'],
              last: ['Slater','Stanton','Sharpe','Sinclair','Sawyer','Sargent','Sherwood','Sorrell','Stroud','Sumner','Sloan','Sandoval','Salvo','Sledge','Sheffield'] },
  { key: 'T',  first: ['Tate','Trent','Tyler','Tanner','Travis','Tucker','Tony','Terrence','Troy','Tobias','Toby','Tucker','Trevor','Titus','Tobin'],
              last: ['Trask','Tobin','Thorne','Talbot','Turnbull','Thatcher','Tolliver','Tremaine','Tillman','Tarwater','Tuttle','Tinsley','Tarrant','Tabor','Tolman'] },
  { key: 'V',  first: ['Victor','Vincent','Vance','Virgil','Vernon','Vaughn','Vito','Vaden','Val','Vaughan','Van','Vernell','Verne','Vidal','Valentino'],
              last: ['Vance','Valen','Vane','Vaughn','Vandergriff','Voss','Ventura','Vickers','Vail','Vogel','Valdez','Vetter','Vinson','Vollmer','Vasco'] },
  { key: 'W',  first: ['Wesley','Walt','Woody','Wade','Wyatt','Wallace','Warren','Wendell','Winston','Wilbur','Whit','Wilfred','Wilder','Waylon','Weston'],
              last: ['Whitfield','Winslow','Winters','Ward','Whitmore','Wentworth','Wolcott','Weatherby','Wren','Wexler','Walton','Wagoner','Wrenfield','Wickham','Woolsey'] },
  { key: 'Sh', first: ['Shay','Shane','Sheldon','Sherman','Shawn','Shepard','Shelby','Shad','Shea','Shepley'],
              last: ['Shaw','Sheridan','Shiloh','Sherwood','Sharkey','Shelton','Shaughnessy','Shepherd','Shafer','Shackleford'] },
  { key: 'Ch', first: ['Chase','Chad','Charlie','Chance','Chester','Channing','Chip','Chauncey','Chet','Chandler'],
              last: ['Chandler','Chapman','Chalmers','Chesley','Chappell','Chatham','Church','Chesterfield','Chace','Chevalier'] },
  { key: 'Br', first: ['Brock','Bryce','Brant','Broderick','Brody','Brendan','Brady','Braylon','Briar','Brantley'],
              last: ['Bradshaw','Brantley','Brennan','Bramwell','Brewster','Brickley','Brimley','Brownlow','Brixton','Bramblett'] },
  { key: 'Cr', first: ['Cruz','Creed','Crew','Crockett','Cree','Crispin','Curt','Cyrus','Creighton','Crandall'],
              last: ['Crane','Crawford','Crenshaw','Crockett','Cromwell','Crosby','Cruise','Currier','Cross','Crumley'] },
  { key: 'Th', first: ['Thane','Theo','Thurman','Thaddeus','Thatcher','Thorpe','Thomas','Thurston','Theron','Thorvald'],
              last: ['Thorne','Thatcher','Thorpe','Thurman','Threlkeld','Thackeray','Thibault','Thistle','Thomson','Thurber'] },
  { key: 'St', first: ['Stu','Stanley','Sully','Stefan','Stockton','Storm','Stellan','Sterling','Sten','Sturgis'],
              last: ['Stark','Sterling','Stallworth','Stanfield','Stockdale','Strand','Sutter','Stavros','Stackhouse','Strickland'] },
  { key: 'Mc', first: ['Mack','Marlon','Milton','Merv','Maynard','Mort','Morrie','Murray','Mervin','Monty'],
              last: ['McAllister','McBride','McCready','McDaniel','McGrath','McKenna','McNally','McQuade','McShane','McTiernan'] },
  { key: 'Fitz', first: ['Fitzhugh','Finnegan','Fitz','Fenton','Ferrell','Farland','Farnham','Fenner','Fielder','Faron'],
              last: ['Fitzgerald','Fitzsimmons','Fitzpatrick','Fitzhenry','Fitzroy','Farnsworth','Fielding','Fenwick','Ferro','Fenley'] },
  // ── Broader cultural-flavor pools — fictional, generic names (never real
  //    athletes) that widen the roster's diversity beyond Anglo alliteration.
  { key: 'Lat1', first: ['Mateo','Diego','Rafael','Emilio','Andres','Joaquin','Luis','Mario','Hector','Nico','Santiago','Alejandro','Gael','Ruben','Ezequiel'],
              last: ['Herrera','Delgado','Reyes','Salinas','Cabrera','Fuentes','Marquez','Ibarra','Serrano','Vidal','Aguilar','Cordova','Navarro','Sandoval','Zamora'] },
  { key: 'Lat2', first: ['Bruno','Thiago','Rico','Marco','Enzo','Cesar','Dario','Renzo','Nando','Tomas','Adrian','Felipe','Ignacio','Salvador','Amaro'],
              last: ['Alcaraz','Guerrero','Montoya','Escobar','Rivera','Tejada','Bautista','Carrasco','Peralta','Villanueva','Contreras','Espinoza','Barajas','Quintero','Solano'] },
  { key: 'Nor',  first: ['Sven','Lars','Bjorn','Anders','Erik','Nils','Magnus','Henrik','Gunnar','Torsten','Karsten','Halvor','Soren','Viggo','Rune'],
              last: ['Solberg','Haugen','Aasen','Berg','Dahl','Fjeld','Gunderson','Halvorsen','Isaksen','Kristiansen','Lindberg','Moen','Nystrom','Olsen','Sandvik'] },
  { key: 'Isl',  first: ['Kimo','Malo','Sione','Tavita','Vili','Fetu','Amani','Kai','Manu','Toa','Lani','Niko','Sefa','Talo','Uili'],
              last: ['Faleolo','Tuilagi','Manutai','Kalani','Vaifale','Fifita','Taumalolo','Havili','Moala','Uhatafe','Paea','Faavae','Lomu','Tuitama','Sakalia'] },
  { key: 'Afr1', first: ['Kwame','Jabari','Tobias','Malik','Amare','Darnell','Elijah','Isaiah','Tyrell','Marquis','Emeka','Chidi','Obi','Sekou','Femi'],
              last: ['Adeyemi','Okafor','Mensah','Diallo','Osei','Kamau','Nnamdi','Bakari','Sowande','Achebe','Kone','Sankara','Traore','Nkosi','Diouf'] },
  { key: 'Afr2', first: ['Darius','Jamal','Terrell','Cedric','Marlin','Rashad','Andre','Corey','Deshawn','Xavier','Antoine','Jerrell','Reggie','Trevon','Lamont'],
              last: ['Freeman','Reddick','Sampson','Boykins','Chavis','Deloach','Frazier','Gadson','Hargress','Ivory','Jerideau','Kilgore','Ledet','Mosby','Nettles'] },
];

function firstNamePoolForYear(era: EraConfig): readonly string[] {
  switch (era.id) {
    case '70s': return [...FIRST_NAMES_CLASSIC, ...SHARED_FIRST_NAMES.slice(0, 36)];
    case '80s': return [...FIRST_NAMES_CLASSIC, ...FIRST_NAMES_MID, ...SHARED_FIRST_NAMES.slice(0, 54)];
    case '90s': return [...FIRST_NAMES_MID, ...SHARED_FIRST_NAMES.slice(24, 84)];
    case '00s': return [...FIRST_NAMES_MID, ...FIRST_NAMES_MODERN, ...SHARED_FIRST_NAMES];
    case '10s': return [...FIRST_NAMES_MODERN, ...SHARED_FIRST_NAMES];
    default: return [...FIRST_NAMES_MODERN, ...SHARED_FIRST_NAMES];
  }
}

// ── Roster composition template ──────────────────────────────────────────────

const ROSTER_TEMPLATE: Array<{ pos: Position; count: number }> = [
  { pos: 'QB', count: 3 }, { pos: 'RB', count: 4 }, { pos: 'FB', count: 1 },
  { pos: 'WR', count: 6 }, { pos: 'TE', count: 3 },
  { pos: 'LT', count: 2 }, { pos: 'LG', count: 2 }, { pos: 'C', count: 2 },
  { pos: 'RG', count: 2 }, { pos: 'RT', count: 2 },
  { pos: 'LE', count: 3 }, { pos: 'DT', count: 3 }, { pos: 'RE', count: 3 },
  { pos: 'EDGE', count: 3 },
  { pos: 'MLB', count: 3 }, { pos: 'OLB', count: 3 }, { pos: 'LB', count: 3 },
  { pos: 'CB', count: 5 }, { pos: 'FS', count: 2 }, { pos: 'SS', count: 2 },
  { pos: 'K', count: 1 }, { pos: 'P', count: 1 },
];

const POSITION_ARCHETYPES: Record<Position, Archetype[]> = {
  QB: ['Scrambler', 'Field General', 'Gunslinger', 'Mobile Passer', 'Veteran', 'Game_Manager'],
  RB: ['Power', 'Elusive', 'Receiving', 'Elusive Speedster', 'Workhorse'],
  FB: ['Power', 'Receiving'],
  WR: ['Deep Threat', 'Route Technician', 'Slot', 'Possession', 'YAC Specialist'],
  TE: ['Vertical', 'Blocking', 'Receiving'],
  LT: ['Pass Protector', 'Run Blocker', 'Athletic'],
  LG: ['Pass Protector', 'Run Blocker', 'Athletic'],
  C: ['Pass Protector', 'Run Blocker', 'Athletic'],
  RG: ['Pass Protector', 'Run Blocker', 'Athletic'],
  RT: ['Pass Protector', 'Run Blocker', 'Athletic'],
  LE: ['Pass Rusher', 'Run Stopper', 'Hybrid'],
  DT: ['Run Stopper', 'Pass Rusher', 'Nose Tackle', 'Hybrid'],
  RE: ['Pass Rusher', 'Run Stopper', 'Hybrid'],
  EDGE: ['Pass Rusher', 'Hybrid', 'Run Stopper'],
  MLB: ['Run-Stuffing LB', 'Coverage LB', 'Hybrid'],
  OLB: ['Pass-Rushing LB', 'Versatile Coverage LB', 'Hybrid'],
  LB: ['Run-Stuffing LB', 'Coverage LB', 'Pass-Rushing LB'],
  CB: ['Shutdown Corner', 'Man Coverage Corner', 'Zone Specialist'],
  FS: ['Playmaking Safety', 'Coverage Safety', 'Ball Hawk'],
  SS: ['Run-Stuffing Safety', 'Hybrid Safety', 'Blitzing Safety'],
  K: ['Power Leg', 'Accuracy', 'Directional'],
  P: ['Power Leg', 'Directional', 'Accuracy'],
};

function posSpeedBias(pos: Position): number {
  if (['WR', 'CB', 'RB', 'FS'].includes(pos)) return 8;
  if (['SS', 'OLB', 'TE'].includes(pos)) return 2;
  if (['LT', 'LG', 'C', 'RG', 'RT', 'DT'].includes(pos)) return -18;
  return 0;
}
function posStrengthBias(pos: Position): number {
  if (['LT', 'LG', 'C', 'RG', 'RT', 'DT', 'LE', 'RE', 'EDGE'].includes(pos)) return 15;
  if (['MLB', 'OLB', 'FB', 'LB'].includes(pos)) return 6;
  if (['WR', 'CB', 'FS', 'SS'].includes(pos)) return -10;
  return 0;
}

/** Era-appropriate rating shift by position group — earlier eras lean run/defense heavy. */
function eraPositionAdjust(pos: Position, era: EraConfig): number {
  const { passBonus, rushMult, defenseBonus } = era.ratingMods;
  if (pos === 'QB') return Math.round(passBonus * 0.5);
  if (pos === 'WR' || pos === 'TE') return Math.round(passBonus * 0.35);
  if (['RB', 'FB', 'LT', 'LG', 'C', 'RG', 'RT'].includes(pos)) return Math.round((rushMult - 1) * 40);
  if (['LE', 'DT', 'RE', 'EDGE', 'MLB', 'OLB', 'LB'].includes(pos)) return Math.round(defenseBonus * 0.4);
  if (['CB', 'FS', 'SS'].includes(pos)) return Math.round(defenseBonus * 0.25 - passBonus * 0.15);
  return 0;
}

// ── "Legend-inspired" players ─────────────────────────────────────────────────
// A handful of slots per era are modeled loosely on real-world icons' role and
// statistical profile (never their real name — the player still gets a
// generic fictional name from the normal alliterative theme system, and
// nothing here reproduces a real person's biographical details). This gives
// each era a couple of instantly-recognizable "you know who this is supposed
// to be" superstars without infringing on real names/likenesses.
interface LegendTemplate {
  pos: Position;
  arch: Archetype;
  ovr: number;
  role: string;             // generic in-fiction role label, e.g. "Blitzing Edge Terror"
  boosts: Partial<RatedPlayer>;
}

const LEGEND_TEMPLATES: Record<EraId, LegendTemplate[]> = {
  '70s': [
    { pos: 'MLB', arch: 'Run Stopper', ovr: 99, role: 'Middle Linebacker Enforcer',
      boosts: { tak: 99, hitPower: 99, playRecognition: 97, awr: 96, str: 95, spd: 88 } },
    { pos: 'RB', arch: 'Power', ovr: 97, role: 'Workhorse Power Back',
      boosts: { breakTackle: 97, str: 95, stiffArm: 94, ballCarrying: 96, spd: 90 } },
    { pos: 'DT', arch: 'Run Stopper', ovr: 96, role: 'Immovable Defensive Tackle',
      boosts: { str: 99, tak: 95, psr: 90, awr: 93 } },
  ],
  '80s': [
    // Explicitly requested: a Lawrence-Taylor-style OLB — dominant sideline-to-sideline
    // edge rusher who redefined the position, given a wholly fictional name.
    { pos: 'OLB', arch: 'Pass Rusher', ovr: 99, role: 'Revolutionary Blitzing Outside Linebacker',
      boosts: { psr: 99, hitPower: 97, spd: 93, awr: 96, tak: 95, breakSack: 96 } },
    { pos: 'RB', arch: 'Elusive', ovr: 98, role: 'All-Purpose Elusive Back',
      boosts: { juke: 98, elusiveness: 97, cat: 90, breakTackle: 92, spd: 95 } },
    { pos: 'QB', arch: 'Field General', ovr: 97, role: 'Cool-Handed Field General',
      boosts: { tha: 97, awr: 98, throwUnderPressure: 96, playAction: 94 } },
    { pos: 'WR', arch: 'Route Technician', ovr: 96, role: 'Precision Route Technician',
      boosts: { rte: 98, cat: 96, release: 95, spectacularCatch: 92 } },
  ],
  '90s': [
    { pos: 'CB', arch: 'Ball Hawk', ovr: 99, role: 'Shutdown Shadow Corner',
      boosts: { manCoverage: 99, press: 97, spd: 97, awr: 95, cov: 98 } },
    { pos: 'RB', arch: 'Power', ovr: 98, role: 'Bell-Cow Power Back',
      boosts: { breakTackle: 96, ballCarrying: 98, str: 92, stiffArm: 90 } },
    { pos: 'RB', arch: 'Elusive', ovr: 97, role: 'Ankle-Breaking Home-Run Threat',
      boosts: { juke: 99, changeOfDirection: 98, spd: 97, elusiveness: 98 } },
    { pos: 'DT', arch: 'Pass Rusher', ovr: 98, role: 'Interior Pass-Rush Force',
      boosts: { psr: 98, powerMoves: 96, str: 97, hitPower: 92 } },
    { pos: 'QB', arch: 'Gunslinger', ovr: 96, role: 'Gunslinging Riverboat Gambler',
      boosts: { thp: 98, tha: 90, throwOnRun: 94, awr: 88 } },
  ],
  '00s': [
    { pos: 'WR', arch: 'Deep Threat', ovr: 99, role: 'Unstoppable Deep-Ball Terror',
      boosts: { spd: 99, jump: 97, spectacularCatch: 96, rte: 90, cat: 93 } },
    { pos: 'QB', arch: 'Field General', ovr: 98, role: 'Cerebral Pre-Snap Field General',
      boosts: { awr: 99, tha: 97, playAction: 95, throwUnderPressure: 94 } },
    { pos: 'MLB', arch: 'Run Stopper', ovr: 98, role: 'Vocal Defensive Enforcer',
      boosts: { tak: 98, hitPower: 97, playRecognition: 97, awr: 96 } },
    { pos: 'RB', arch: 'Power', ovr: 96, role: 'Bruising Breakaway Back',
      boosts: { str: 96, spd: 96, breakTackle: 95, ballCarrying: 94 } },
  ],
  '10s': [
    { pos: 'QB', arch: 'Field General', ovr: 99, role: 'Clutch Championship Field General',
      boosts: { awr: 99, tha: 96, throwUnderPressure: 98, playAction: 93 } },
    { pos: 'DT', arch: 'Pass Rusher', ovr: 99, role: 'Gap-Shooting Interior Wrecking Ball',
      boosts: { psr: 99, powerMoves: 97, finesseMoves: 95, str: 94, awr: 96 } },
    { pos: 'DT', arch: 'Pass Rusher', ovr: 97, role: 'Disruptive Two-Way Lineman',
      boosts: { psr: 96, str: 95, tak: 92, hitPower: 93 } },
    { pos: 'WR', arch: 'Possession', ovr: 96, role: 'Acrobatic Sideline Artist',
      boosts: { spectacularCatch: 99, cat: 95, release: 92, rte: 90 } },
  ],
  modern: [],
};

/** Deterministic per-era assignment of which team "hosts" each legend slot,
 *  restricted to teams already founded (active) in the given year. Stable
 *  within an era as long as the active-team set doesn't change. */
function legendHomesForEra(eraId: EraId, year: number): string[] {
  const templates = LEGEND_TEMPLATES[eraId] ?? [];
  if (templates.length === 0) return [];
  const eligible = TEAMS.filter(t => isTeamActiveForEra(eraId, t.abbr, year)).map(t => t.abbr);
  const rng = makeRng(`${eraId}|legendhomes`);
  const shuffled = eligible.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return templates.map((_, i) => shuffled[i % Math.max(1, shuffled.length)] ?? '');
}

/** If this team hosts a legend slot for the era, elevate its top player at
 *  that position into a boosted "icon" version — same fictional name, but an
 *  elite rating profile and role label evoking a real-world great. */
function applyLegendsToRoster(eraId: EraId, abbr: string, year: number, players: RatedPlayer[]): void {
  const templates = LEGEND_TEMPLATES[eraId] ?? [];
  if (templates.length === 0) return;
  const homes = legendHomesForEra(eraId, year);
  templates.forEach((tmpl, i) => {
    if (homes[i] !== abbr) return;
    const candidates = players.filter(p => p.pos === tmpl.pos).sort((a, b) => b.ovr - a.ovr);
    const target = candidates[0];
    if (!target) return;
    target.ovr = tmpl.ovr;
    target.arch = tmpl.arch;
    target.role = tmpl.role;
    target.potential = Math.max(target.potential ?? 0, tmpl.ovr);
    for (const [k, v] of Object.entries(tmpl.boosts)) {
      (target as unknown as Record<string, unknown>)[k] = typeof v === 'number' ? clampN(v, 0, 99) : v;
    }
  });
}

type HistoricalPlayerRecord = {
  stableId: string;
  displayName: string;
  eraId: EraId;
  minYear: number;
  maxYear: number;
  teamAbbr: string;
  pos: Position;
  num: number;
  arch: Archetype;
  role: string;
  boosts: Partial<RatedPlayer>;
  contract: NonNullable<RatedPlayer['contract']>;
  sourceNote: string;
  contractNote: string;
};

/**
 * Authored historical identities are intentionally scoped to generated era
 * rosters. Modern ROSTER_DB_2026 remains the fictional current league canon.
 * Contract figures are nominal dollars from the player's era; they are not
 * silently converted into the modern franchise cap.
 */
const HISTORICAL_PLAYER_RECORDS: HistoricalPlayerRecord[] = [
  {
    stableId: 'lawrence-taylor',
    displayName: 'Lawrence Taylor',
    eraId: '80s',
    minYear: 1981,
    maxYear: 1993,
    teamAbbr: 'NYE',
    pos: 'OLB',
    num: 56,
    arch: 'Pass Rusher',
    role: 'Hall of Fame Edge Force',
    boosts: { psr: 99, tak: 96, spd: 94, awr: 97, hitPower: 98, breakSack: 97 },
    contract: { totalValue: 6.2, incentiveCap: 6.2, yearsRemaining: 6, expiryYear: 1988, noTradeClause: false, annualBreakdown: [{ year: 1983, cash: 1.03 }] },
    sourceNote: 'Authored era identity: New York edge rusher, #56.',
    contractNote: 'Nominal 1983 six-year deal snapshot; not modern cap-adjusted.',
  },
  {
    stableId: 'joe-montana',
    displayName: 'Joe Montana',
    eraId: '80s',
    minYear: 1979,
    maxYear: 1992,
    teamAbbr: 'SF4',
    pos: 'QB',
    num: 16,
    arch: 'Field General',
    role: 'Clutch Pocket General',
    boosts: { tha: 98, awr: 99, throwUnderPressure: 98, playAction: 96, thp: 91 },
    contract: { totalValue: 13, incentiveCap: 13, yearsRemaining: 5, expiryYear: 1995, noTradeClause: false, annualBreakdown: [{ year: 1990, cash: 2.6 }] },
    sourceNote: 'Authored era identity: San Francisco championship quarterback, #16.',
    contractNote: 'Nominal 1990 five-year extension snapshot; not modern cap-adjusted.',
  },
  {
    stableId: 'jerry-rice',
    displayName: 'Jerry Rice',
    eraId: '80s',
    minYear: 1985,
    maxYear: 2000,
    teamAbbr: 'SF4',
    pos: 'WR',
    num: 80,
    arch: 'Route Technician',
    role: 'All-Time Route Technician',
    boosts: { rte: 99, cat: 98, release: 97, awr: 98, spectacularCatch: 96, spd: 94 },
    contract: { totalValue: 2.5, incentiveCap: 2.5, yearsRemaining: 6, expiryYear: 1994, noTradeClause: false, annualBreakdown: [{ year: 1988, cash: 0.42 }] },
    sourceNote: 'Authored era identity: San Francisco receiver, #80.',
    contractNote: 'Nominal 1988 six-year contract snapshot; not modern cap-adjusted.',
  },
  {
    stableId: 'steve-young',
    displayName: 'Steve Young',
    eraId: '80s',
    minYear: 1985,
    maxYear: 1999,
    teamAbbr: 'SF4',
    pos: 'QB',
    num: 8,
    arch: 'Mobile Passer',
    role: 'Left-Handed Dual Threat',
    boosts: { tha: 96, thp: 94, throwOnRun: 98, spd: 88, awr: 96, breakSack: 94 },
    contract: { totalValue: 15.5, incentiveCap: 15.5, yearsRemaining: 5, expiryYear: 1997, noTradeClause: false, annualBreakdown: [{ year: 1992, cash: 3.1 }] },
    sourceNote: 'Authored era identity: San Francisco dual-threat quarterback, #8.',
    contractNote: 'Nominal early-1990s extension snapshot; not modern cap-adjusted.',
  },
  {
    stableId: 'eli-manning',
    displayName: 'Eli Manning',
    eraId: '00s',
    minYear: 2004,
    maxYear: 2019,
    teamAbbr: 'NYE',
    pos: 'QB',
    num: 10,
    arch: 'Field General',
    role: 'Two-Time Championship Quarterback',
    boosts: { tha: 94, awr: 96, throwUnderPressure: 95, thp: 93, playAction: 91 },
    contract: { totalValue: 97.5, incentiveCap: 97.5, yearsRemaining: 6, expiryYear: 2015, noTradeClause: false, annualBreakdown: [{ year: 2009, cash: 16.25 }] },
    sourceNote: 'Authored era identity: New York championship quarterback, #10.',
    contractNote: 'Nominal 2009 six-year extension snapshot; not modern cap-adjusted.',
  },
  {
    stableId: 'tom-brady',
    displayName: 'Tom Brady',
    eraId: '00s',
    minYear: 2000,
    maxYear: 2019,
    teamAbbr: 'NEP',
    pos: 'QB',
    num: 12,
    arch: 'Field General',
    role: 'Clutch Championship Field General',
    boosts: { tha: 98, awr: 99, throwUnderPressure: 98, playAction: 97, thp: 91 },
    contract: { totalValue: 60, incentiveCap: 60, yearsRemaining: 6, expiryYear: 2011, noTradeClause: false, annualBreakdown: [{ year: 2005, cash: 10 }] },
    sourceNote: 'Authored era identity: New England championship quarterback, #12.',
    contractNote: 'Nominal 2005 six-year extension snapshot; not modern cap-adjusted.',
  },
];

function applyHistoricalPlayers(eraId: EraId, abbr: string, year: number, players: RatedPlayer[]): void {
  for (const record of HISTORICAL_PLAYER_RECORDS) {
    if (record.eraId !== eraId || record.teamAbbr !== abbr || year < record.minYear || year > record.maxYear) continue;
    const candidates = players
      .filter(player => player.pos === record.pos && !player.historicalIdentity)
      .sort((a, b) => b.ovr - a.ovr);
    const target = candidates[0];
    if (!target) continue;
    target.name = record.displayName;
    target.num = record.num;
    target.arch = record.arch;
    target.role = record.role;
    target.contract = { ...record.contract, annualBreakdown: record.contract.annualBreakdown.map(line => ({ ...line })) };
    target.historicalIdentity = {
      stableId: record.stableId,
      eraId: record.eraId,
      sourceNote: record.sourceNote,
      contractNote: record.contractNote,
    };
    target.ovr = Math.max(target.ovr, 96);
    for (const [key, value] of Object.entries(record.boosts)) {
      (target as unknown as Record<string, unknown>)[key] = typeof value === 'number' ? clampN(value, 0, 99) : value;
    }
  }
}

// ── Era-appropriate hair / facial-hair flavor ────────────────────────────────
// hairIdx indices reference the named styles in staffPortrait.ts drawHair();
// weighting them (instead of uniform-random 0-25) makes eras actually look
// distinct — mullets and afros for the 70s/80s, fades and cornrows later.
const ERA_HAIR_WEIGHTS: Record<EraId, Partial<Record<number, number>>> = {
  '70s':    { 0: 6, 1: 3, 3: 6, 4: 6, 5: 8, 6: 8, 7: 14, 9: 3, 24: 10, 19: 3 },
  '80s':    { 19: 16, 14: 8, 2: 6, 3: 6, 4: 5, 7: 8, 24: 6, 8: 4, 0: 4, 1: 4, 5: 4, 6: 4 },
  '90s':    { 1: 10, 17: 8, 14: 8, 10: 8, 15: 6, 16: 4, 5: 8, 9: 6, 19: 4, 2: 4, 7: 4, 24: 4 },
  '00s':    { 15: 8, 16: 6, 10: 8, 11: 6, 12: 4, 13: 4, 18: 6, 1: 8, 9: 8, 17: 8, 21: 4, 22: 4 },
  '10s':    { 17: 10, 20: 8, 21: 8, 22: 8, 9: 8, 1: 8, 23: 6, 11: 4, 15: 4, 10: 4 },
  'modern': {}, // unused — modern era reads ROSTER_DB_2026 directly
};
const ERA_FACIAL_WEIGHTS: Record<EraId, Partial<Record<FacialHair, number>>> = {
  '70s':    { mustache: 10, fu_manchu: 8, anchor_beard: 8, beard: 6, goatee: 4, none: 6, stubble: 4 },
  '80s':    { mustache: 10, pencil_stache: 6, goatee: 6, stubble: 6, none: 8, fu_manchu: 4, anchor_beard: 4 },
  '90s':    { goatee: 10, stubble: 8, none: 10, boxed_beard: 6, mustache: 4, chinstrap: 4 },
  '00s':    { chinstrap: 10, goatee: 8, stubble: 8, none: 8, boxed_beard: 4, light_stubble: 4 },
  '10s':    { beard: 10, veteran_beard: 8, boxed_beard: 8, stubble: 8, none: 8, light_stubble: 4 },
  'modern': {},
};
const DEFAULT_HAIR_WEIGHTS: Partial<Record<number, number>> = Object.fromEntries(Array.from({ length: 26 }, (_, i) => [i, 1]));
const DEFAULT_FACIAL_WEIGHTS: Partial<Record<FacialHair, number>> = { none: 3, stubble: 2, mustache: 1, goatee: 1, beard: 1 };

function pickEraHairIdx(era: EraConfig, rng: () => number): number {
  const w = ERA_HAIR_WEIGHTS[era.id];
  return Number(weightedPick(w && Object.keys(w).length ? w : DEFAULT_HAIR_WEIGHTS, rng));
}
function pickEraFacialHair(era: EraConfig, rng: () => number): FacialHair {
  const w = ERA_FACIAL_WEIGHTS[era.id];
  return weightedPick(w && Object.keys(w).length ? w : DEFAULT_FACIAL_WEIGHTS, rng);
}

function baseOvrForRank(rank: number, rng: () => number): number {
  if (rank === 0) return ri(rng, 74, 92);
  if (rank === 1) return ri(rng, 66, 80);
  if (rank === 2) return ri(rng, 58, 72);
  return ri(rng, 48, 64);
}

/** Pick a per-player name: a random theme supplies the first name, and
 *  (usually) the same theme supplies the last name too — so a single player
 *  can still be "Sterling Slater" — but ~1/3 of the time the last name comes
 *  from a *different* random theme, which breaks up the old "every player in
 *  a position room shares one letter" pattern while keeping some alliterative
 *  flavor alive. First/last names are tracked and de-duped independently
 *  across the whole 53-man roster (not just full-name collisions), so no two
 *  players share a first name OR a last name on the same team. */
function pickEraPlayerName(
  rng: () => number,
  usedFirstNames: Set<string>,
  usedLastNames: Set<string>,
  usedFullNames: Set<string>,
): string {
  let first = '', last = '', name = '';
  for (let tries = 0; tries < 30; tries++) {
    const firstTheme = pick(rng, NAME_THEMES);
    const lastTheme = rng() < 0.67 ? firstTheme : pick(rng, NAME_THEMES);
    first = pick(rng, firstTheme.first);
    last = pick(rng, lastTheme.last);
    name = `${first} ${last}`;
    if (!usedFirstNames.has(first) && !usedLastNames.has(last) && !usedFullNames.has(name)) break;
  }
  // Fallback: relax to "just the full name must be unique" if the strict
  // first+last uniqueness search ran out of tries (rare on huge rosters).
  for (let tries = 0; tries < 15 && usedFullNames.has(name); tries++) {
    const firstTheme = pick(rng, NAME_THEMES);
    const lastTheme = rng() < 0.67 ? firstTheme : pick(rng, NAME_THEMES);
    first = pick(rng, firstTheme.first);
    last = pick(rng, lastTheme.last);
    name = `${first} ${last}`;
  }
  usedFirstNames.add(first);
  usedLastNames.add(last);
  usedFullNames.add(name);
  return name;
}

// Position-based jersey number bands (loosely mirrors real-world numbering
// conventions so eras feel authentic — e.g. QBs never wear 80s-style numbers)
// while keeping everything else about the identity fictional. QBs are capped
// at 20 per era convention. Multiple bands per position (e.g. WR/TE) give
// enough spread that a team's numbers don't cluster on the same few digits.
function positionNumberBands(pos: Position): Array<[number, number]> {
  switch (pos) {
    case 'QB': return [[1, 20]];
    case 'K': case 'P': return [[1, 19]];
    case 'RB': case 'FB': return [[20, 49]];
    case 'CB': case 'FS': case 'SS': return [[20, 49]];
    case 'WR': return [[10, 19], [80, 89]];
    case 'TE': return [[40, 49], [80, 89]];
    case 'LT': case 'LG': case 'C': case 'RG': case 'RT': return [[50, 79]];
    case 'LE': case 'DT': case 'RE': case 'EDGE': return [[50, 79], [90, 99]];
    case 'MLB': case 'OLB': case 'LB': return [[40, 59], [90, 99]];
    default: return [[1, 99]];
  }
}

// Picks a jersey number that's era/position-plausible, unique within the
// team (usedNums is shared across the whole roster build), and spread out
// rather than clustering on the same handful of numbers.
function pickJerseyNumber(pos: Position, rng: () => number, usedNums: Set<number>): number {
  const bands = positionNumberBands(pos);
  for (let tries = 0; tries < 60; tries++) {
    const [lo, hi] = pick(rng, bands);
    const num = ri(rng, lo, hi);
    if (!usedNums.has(num)) {
      usedNums.add(num);
      return num;
    }
  }
  // Band exhausted (crowded position group) — fall back to any open number
  // in ascending scan order so we still avoid a collision.
  for (let num = 1; num <= 99; num++) {
    if (!usedNums.has(num)) {
      usedNums.add(num);
      return num;
    }
  }
  // All 99 numbers taken (shouldn't happen with <99 players/team) — reuse.
  const num = ri(rng, 1, 99);
  usedNums.add(num);
  return num;
}

function generateEraPlayer(
  pos: Position,
  rank: number,
  era: EraConfig,
  active: boolean,
  rng: () => number,
  usedNums: Set<number>,
  usedFirstNames: Set<string>,
  usedLastNames: Set<string>,
  usedFullNames: Set<string>,
  year: number,
  abbr: string,
): RatedPlayer {
  const archPool = POSITION_ARCHETYPES[pos] ?? (['Hybrid'] as Archetype[]);
  const arch = pick(rng, archPool);

  let ovr = baseOvrForRank(rank, rng) + eraPositionAdjust(pos, era) + ri(rng, -3, 3);
  if (!active) ovr -= 10; // expansion-caliber placeholder squad for not-yet-founded teams
  ovr = clampN(ovr, 38, 99);

  const name = pickEraPlayerName(rng, usedFirstNames, usedLastNames, usedFullNames);

  const num = pickJerseyNumber(pos, rng, usedNums);

  const spd = clampN(ovr + ri(rng, -10, 10) + posSpeedBias(pos), 30, 99);
  const str = clampN(ovr + ri(rng, -10, 10) + posStrengthBias(pos), 30, 99);
  const agi = clampN(ovr + ri(rng, -8, 8), 30, 99);
  const awr = clampN(ovr + ri(rng, -12, 8), 30, 99);

  const age = ri(rng, 22, 34);
  // Real draft-slot metadata (era-appropriate year, not a hardcoded modern
  // default) — every era player is "drafted" by their own team in the
  // fictional history rather than showing modern-day placeholder values.
  const experience_years = clampN(age - 22 + ri(rng, -1, 1), 0, 18);
  const draftYear = clampN(year - experience_years, era.startYear - 3, year);
  const draftRound = ovr >= 88 ? 1 : ovr >= 80 ? ri(rng, 1, 2) : ovr >= 72 ? ri(rng, 2, 4)
    : ovr >= 64 ? ri(rng, 3, 6) : ri(rng, 5, 7);
  const draftPick = clampN((draftRound - 1) * 32 + ri(rng, 1, 32), 1, 262);

  const player: RatedPlayer = {
    num,
    name,
    pos,
    ovr,
    arch,
    age,
    experience_years,
    draftYear,
    draftRound,
    draftPick,
    draftTeam: abbr,
    college: pick(rng, COLLEGE_POOL),
    height: ri(rng, 69, 79),
    weight: ri(rng, 180, 320),
    spd,
    acc: clampN(spd + ri(rng, -4, 4), 30, 99),
    agi,
    str,
    awr,
    sta: clampN(ovr + ri(rng, -6, 6), 40, 99),
    potential: clampN(ovr + ri(rng, -5, 15), 40, 99),
    gear: defaultGear(),
    skinTone: ri(rng, 0, 7),
    faceIdx: ri(rng, 0, 7),
    hairIdx: pickEraHairIdx(era, rng),
    hairColor: pick(rng, ['black', 'light_brown', 'dark_brown', 'brown', 'blonde', 'red', 'auburn', 'gray'] as const),
    facialHair: pickEraFacialHair(era, rng),
  };

  if (pos === 'QB') {
    player.thp = clampN(ovr + era.ratingMods.passBonus * 0.6 + ri(rng, -6, 6), 30, 99);
    player.tha = clampN(ovr + era.ratingMods.passBonus * 0.8 + ri(rng, -6, 6), 30, 99);
  }
  if (['WR', 'TE', 'RB', 'FB'].includes(pos)) {
    player.cat = clampN(ovr + ri(rng, -6, 6), 30, 99);
    player.rte = clampN(ovr + ri(rng, -6, 6), 30, 99);
  }
  if (['LT', 'LG', 'C', 'RG', 'RT'].includes(pos)) {
    player.pbp = clampN(ovr + ri(rng, -6, 6), 30, 99);
    player.rbp = clampN(ovr + ri(rng, -6, 6), 30, 99);
  }
  if (['LE', 'DT', 'RE', 'EDGE', 'MLB', 'OLB', 'LB'].includes(pos)) {
    player.tak = clampN(ovr + ri(rng, -6, 6), 30, 99);
    player.psr = clampN(ovr + ri(rng, -8, 8), 30, 99);
    player.cov = clampN(ovr + ri(rng, -10, 8), 30, 99);
  }
  if (['CB', 'FS', 'SS'].includes(pos)) {
    player.cov = clampN(ovr + ri(rng, -6, 6), 30, 99);
    player.tak = clampN(ovr + ri(rng, -8, 4), 30, 99);
    if (pos === 'FS' || pos === 'SS') {
      player.psr = clampN(ovr + ri(rng, -12, 6), 30, 99);
    }
  }

  return player;
}

// ── Coaching staff generation ─────────────────────────────────────────────────

function generateEraCoachingStaff(era: EraConfig, rng: () => number): CoachingStaff {
  const off = weightedPick<OffensiveStyle>(era.styleBias.off, rng);
  const def = weightedPick<DefensiveStyle>(era.styleBias.def, rng);
  const tempo = weightedPick<Tempo>(era.styleBias.tempo, rng);
  const hcType = pick(rng, ['Offensive-minded', 'Defensive-minded', 'Balanced', 'Aggressive', 'Conservative'] as const) as HeadCoachType;

  const nameOf = () => `${pick(rng, firstNamePoolForYear(era))} ${pick(rng, HC_LAST_NAMES)}`;

  return {
    hc: nameOf(),
    hcType,
    hcAggressiveness: ri(rng, 45, 90),
    clockMgmt: ri(rng, 45, 90),
    riskTolerance: ri(rng, 35, 90),
    playerDevelopment: ri(rng, 45, 90),
    gameAdjustment: ri(rng, 45, 90),
    off,
    def,
    tempo,
    fourthDownAggression: ri(rng, 20, 80),
    ocName: nameOf(),
    ocAggressiveness: ri(rng, 40, 90),
    dcName: nameOf(),
    dcAggressiveness: ri(rng, 40, 90),
    stcName: nameOf(),
    stcAggressiveness: ri(rng, 40, 90),
    hcSkinTone: ri(rng, 0, 7),
    hcFaceIdx: ri(rng, 0, 7),
    hcHairIdx: ri(rng, 0, 25),
    hcHairColor: pick(rng, ['black', 'brown', 'blonde', 'red', 'auburn', 'gray', 'white', 'bald'] as const),
    notes: `${era.label} staff — ${off} offense, ${def} defense, ${tempo.toLowerCase()} tempo.`,
  };
}

const DEFENSIVE_IDENTITY_SHELLS = ['single_high', 'two_high', 'quarters', 'zero'] as const;

type EraDefensiveIdentityOverride = NonNullable<ReturnType<typeof getEraTeamOverride>['defensiveIdentity']>;

/**
 * Clone and constrain identity data at the roster boundary.  Era overrides
 * are persisted user data, so they must not be allowed to introduce NaN,
 * unbounded weights, or invalid numeric personality values into a historical
 * probe or live resolver.
 */
function generatedTeamDefensiveIdentity(
  abbr: string,
  active: boolean,
  override?: EraDefensiveIdentityOverride,
): TeamDefensiveIdentity {
  // A team that did not exist in this season must not inherit its modern
  // identity. Unknown/custom teams use the same stable neutral fallback.
  const source = active && TEAM_DEFENSIVE_IDENTITIES[abbr]
    ? TEAM_DEFENSIVE_IDENTITIES[abbr]
    : defaultTeamDefensiveIdentity(abbr);
  const preferredShells = { ...source.preferredShells, ...(override?.preferredShells ?? {}) };
  const preferredCalls = { ...(source.preferredCalls ?? {}), ...(override?.preferredCalls ?? {}) };
  const numberInRange = (value: unknown, fallback: number, lo: number, hi: number): number => {
    const numeric = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
    return Math.max(lo, Math.min(hi, numeric));
  };

  return {
    ...source,
    ...override,
    preferredShells: Object.fromEntries(
      DEFENSIVE_IDENTITY_SHELLS.map(shell => [
        shell,
        numberInRange(preferredShells[shell], source.preferredShells[shell] ?? 1, 0.25, 2.2),
      ]),
    ) as TeamDefensiveIdentity['preferredShells'],
    pressureBias: numberInRange(override?.pressureBias, source.pressureBias, -1, 1),
    runCommitment: numberInRange(override?.runCommitment, source.runCommitment, -1, 1),
    disguise: numberInRange(override?.disguise, source.disguise, 0, 1),
    adjustmentSpeed: numberInRange(override?.adjustmentSpeed, source.adjustmentSpeed, 0, 1),
    preferredCalls: Object.fromEntries(
      Object.entries(preferredCalls).map(([call, weight]) => [
        call,
        numberInRange(weight, 1, 0.25, 2.2),
      ]),
    ),
  };
}

// ── Stadium generation ────────────────────────────────────────────────────────

const STADIUM_SUFFIXES = ['Memorial Stadium', 'Municipal Field', 'Coliseum', 'Community Stadium', 'Civic Arena', 'County Stadium', 'Gridiron Park'];
const STADIUM_ICONIC_WORDS = ['Colosseum', 'Coliseum', 'Dome', 'Arena', 'Fieldhouse', 'Yard', 'Bowl', 'Grounds', 'Complex', 'Palace'];
const STADIUM_QUALIFIERS = ['State', 'Metro', 'Central', 'Downtown', 'Riverside', 'Harbor', 'National'];

function generateEraStadiumBase(abbr: string, year: number, era: EraConfig, rng: () => number): StadiumOverride {
  const team = TEAMS.find(t => t.abbr === abbr);
  const teamOv = era.teamOverrides[abbr];
  const city = teamOv?.city ?? team?.city ?? abbr;
  const teamName = teamOv?.name ?? team?.name ?? abbr;
  const domed = rng() < era.stadiumBias.domeChance;
  const roofType: StadiumOverride['roofType'] = domed ? (rng() < 0.5 ? 'closed' : 'retractable') : 'open';
  const surface: StadiumOverride['surface'] = domed ? 'turf' : (rng() < era.stadiumBias.turfChance ? 'turf' : 'grass');
  const capacity = clampN(era.stadiumBias.avgCapacityBase + ri(rng, -6000, 8000), 40000, 90000);
  const founded = Math.max(1920, year - ri(rng, 0, 40));
  const championships = ri(rng, 0, 3);
  // Half the time, build a more evocative "<Team Name> <Qualifier> <Iconic Word>"
  // name (e.g. "Empire State Colosseum") instead of the plain city+suffix form.
  const name = rng() < 0.5
    ? `${city} ${pick(rng, STADIUM_SUFFIXES)}`
    : `${teamName} ${pick(rng, STADIUM_QUALIFIERS)} ${pick(rng, STADIUM_ICONIC_WORDS)}`;
  return { name, capacity, surface, roofType, founded, championships };
}

// ── Active-team resolution (real-history-shaped timeline + manual overrides) ──

/** All 32 abbrs ordered earliest-founded-first (charter teams first, in TEAMS
 *  declaration order, then the 6 expansion slots by their EXPANSION_YEAR). */
function foundingOrder(): string[] {
  return TEAMS
    .map((t, idx) => ({ abbr: t.abbr, idx, year: EXPANSION_YEAR[t.abbr] ?? 0 }))
    .sort((a, b) => (a.year - b.year) || (a.idx - b.idx))
    .map(x => x.abbr);
}

/** Given a manually-forced league size, resolve which specific teams are
 *  active: start from the natural historical set for the year, then either
 *  trim the most-recently-founded teams (shrinking) or add the next teams in
 *  founding order (growing toward 32 early). */
function countAdjustedActiveAbbrs(year: number, targetCount: number): Set<string> {
  const order = foundingOrder();
  const naturalSet = new Set(getEraYearProfile('modern', year).historicalTeamAbbrs);
  const natural = order.filter(a => naturalSet.has(a));
  const clamped = Math.max(1, Math.min(32, Math.round(targetCount)));
  if (clamped === natural.length) return new Set(natural);
  if (clamped < natural.length) return new Set(natural.slice(0, clamped));
  const extra = order.filter(a => !naturalSet.has(a)).slice(0, clamped - natural.length);
  return new Set([...natural, ...extra]);
}

export function isTeamActiveForEra(eraId: EraId, abbr: string, year: number): boolean {
  const ov = isEraTeamActiveOverride(eraId, abbr);
  if (ov !== undefined) return ov;
  const g = getEraGlobalOverride(eraId).teamCount;
  if (g === undefined) {
    return getEraYearProfile(eraId, year).historicalTeamAbbrs.includes(abbr);
  }
  return countAdjustedActiveAbbrs(year, g).has(abbr);
}

export function activeTeamCountForEra(eraId: EraId, year: number): number {
  return TEAMS.filter(t => isTeamActiveForEra(eraId, t.abbr, year)).length;
}

// ── Caches + public generation API ────────────────────────────────────────────

const _rosterCache = new Map<string, TeamRoster2026>();
const _leagueCache = new Map<string, Record<string, TeamRoster2026>>();
const _stadiumCache = new Map<string, StadiumOverride>();

function applyEraOverridesToRoster(eraId: EraId, abbr: string, roster: TeamRoster2026): void {
  const ov = getEraTeamOverride(eraId, abbr);
  if (ov.coaching) Object.assign(roster.coaching, ov.coaching);
  if (ov.players) {
    for (const [pk, patch] of Object.entries(ov.players)) {
      const [numStr, pos] = pk.split('|');
      const num = Number(numStr);
      const baseNum = ov.playerBaseNums?.[pk];
      const p = roster.players.find(pl =>
        pl.pos === pos && (baseNum !== undefined ? pl.num === baseNum : pl.num === num));
      if (p) {
        // Broad merge covers name/pos/ovr plus any rating, archetype, draft
        // slot, or tendency field the editor's attribute/draft panels touch.
        Object.assign(p, patch, { num });
      }
    }
  }
}

/** Generate (or fetch cached) the full roster for one team, in one era/year. */
export function generateEraTeamRoster(abbr: string, year: number, eraId: EraId): TeamRoster2026 {
  const key = `${eraId}|${year}|${abbr}`;
  const cached = _rosterCache.get(key);
  if (cached) return cached;

  const era = getEra(eraId);
  const team = TEAMS.find(t => t.abbr === abbr);
  const active = isTeamActiveForEra(eraId, abbr, year);
  const rng = makeRng(key);
  const usedNums = new Set<number>();
  const usedFirstNames = new Set<string>();
  const usedLastNames = new Set<string>();
  const usedFullNames = new Set<string>();

  const players: RatedPlayer[] = [];
  for (const { pos, count } of ROSTER_TEMPLATE) {
    for (let rank = 0; rank < count; rank++) {
      players.push(generateEraPlayer(pos, rank, era, active, rng, usedNums, usedFirstNames, usedLastNames, usedFullNames, year, abbr));
    }
  }

  if (active) {
    applyLegendsToRoster(eraId, abbr, year, players);
    applyHistoricalPlayers(eraId, abbr, year, players);
  }

  const coaching = generateEraCoachingStaff(era, rng);
  const teamOv = era.teamOverrides[abbr];
  const roster: TeamRoster2026 = {
    abbr,
    team: `${teamOv?.city ?? team?.city ?? abbr} ${teamOv?.name ?? team?.name ?? abbr}`,
    coaching,
    players,
    // Store only the team layer here.  The probe/live resolver applies the
    // era bias once, preventing historical generation from double-counting it.
    defensiveIdentity: generatedTeamDefensiveIdentity(
      abbr,
      active,
      getEraTeamOverride(eraId, abbr).defensiveIdentity,
    ),
  };

  applyEraOverridesToRoster(eraId, abbr, roster);
  _rosterCache.set(key, roster);
  return roster;
}

/** Generate (or fetch cached) the full 32-team roster DB for one era/year. */
export function getEraLeagueRosters(eraId: EraId, year: number): Record<string, TeamRoster2026> {
  const key = `${eraId}|${year}`;
  const cached = _leagueCache.get(key);
  if (cached) return cached;
  const db: Record<string, TeamRoster2026> = {};
  for (const t of TEAMS) db[t.abbr] = generateEraTeamRoster(t.abbr, year, eraId);
  _leagueCache.set(key, db);
  return db;
}

export interface EraDefensiveIdentityProbeMatrixOptions {
  /** Defaults to every configured era, in the stable ERAS declaration order. */
  eraIds?: readonly EraId[];
  /** Defaults to every fictional team, in the stable TEAMS declaration order. */
  teamAbbrs?: readonly string[];
  /** Defaults to each era's first valid season. */
  yearByEra?: Partial<Record<EraId, number>>;
}

/**
 * Build probe inputs from generated historical rosters.  This keeps tests and
 * developer diagnostics on the same roster-generation path as franchise mode.
 */
export function getEraDefensiveIdentityProbeMatrix(
  options: EraDefensiveIdentityProbeMatrixOptions = {},
): DefensiveIdentityProbeInput[] {
  const eraIds = options.eraIds ?? ERAS.map(era => era.id);
  const teamAbbrs = options.teamAbbrs ?? TEAMS.map(team => team.abbr);
  const rows: DefensiveIdentityProbeInput[] = [];

  for (const eraId of eraIds) {
    const era = getEra(eraId);
    const year = options.yearByEra?.[eraId] ?? era.startYear;
    const league = getEraLeagueRosters(eraId, year);
    for (const teamAbbr of teamAbbrs) {
      const roster = league[teamAbbr] ?? generateEraTeamRoster(teamAbbr, year, eraId);
      rows.push({
        teamAbbr,
        eraId,
        eraLabel: era.label,
        eraBias: era.defenseBias,
        rosterIdentity: roster.defensiveIdentity,
      });
    }
  }
  return rows;
}

/** Generate (or fetch cached) a stadium profile for one team, in one era/year. */
export function getEraStadium(abbr: string, year: number, eraId: EraId): StadiumOverride {
  const key = `${eraId}|${year}|${abbr}`;
  const cached = _stadiumCache.get(key);
  if (cached) return cached;
  const era = getEra(eraId);
  const rng = makeRng(`stadium|${key}`);
  const base = generateEraStadiumBase(abbr, year, era, rng);
  const ov = getEraTeamOverride(eraId, abbr).stadium;
  const merged = { ...base, ...(ov ?? {}) };
  _stadiumCache.set(key, merged);
  return merged;
}

/** Bust generated-data caches (called automatically after editor overrides change). */
export function invalidateEraDataCache(eraId?: EraId): void {
  if (!eraId) {
    _rosterCache.clear();
    _leagueCache.clear();
    _stadiumCache.clear();
    return;
  }
  const prefix = `${eraId}|`;
  for (const k of Array.from(_rosterCache.keys())) if (k.startsWith(prefix)) _rosterCache.delete(k);
  for (const k of Array.from(_leagueCache.keys())) if (k.startsWith(prefix)) _leagueCache.delete(k);
  for (const k of Array.from(_stadiumCache.keys())) if (k.startsWith(`stadium|${prefix}`) || k.startsWith(prefix)) _stadiumCache.delete(k);
}

_registerEraCacheInvalidator(invalidateEraDataCache);

// Re-export so callers only need one import for era-driven league data.
export { ERAS, getEra };
export type { EraConfig, EraId };
