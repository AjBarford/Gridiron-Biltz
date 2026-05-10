// ─────────────────────────────────────────────────────────────────────────────
//  STADIUM DATA — pro (32) + college (136) + high school (40) + practice (5).
//
//  All names use real schools/cities (no logos used). Capacities/roofs come
//  from a compact RAW table; atmosphere + visualTheme + region are resolved
//  procedurally from city + capacity + signature. This keeps source size
//  manageable while staying data-driven.
// ─────────────────────────────────────────────────────────────────────────────

import type {
  Stadium, RoofType, FieldSurface, Region, VisualTheme, AtmosphereSignature,
} from './stadium';
import { signatureForCity, baseAtmosphereFor } from './atmosphere';

// ── Helpers ─────────────────────────────────────────────────────────────────
function regionForState(st: string): Region {
  const NE  = ['ME','NH','VT','MA','CT','RI','NY','NJ','PA','DE','MD','DC'];
  const SE  = ['VA','NC','SC','GA','FL','TN','KY','AL','MS','LA','AR','WV'];
  const MW  = ['OH','IN','IL','MI','WI','MN','IA','MO','KS','NE','SD','ND'];
  const TX  = ['TX','OK'];
  const SW  = ['AZ','NM','NV'];
  const MTN = ['CO','UT','ID','MT','WY'];
  const NW  = ['WA','OR','AK'];
  const TR  = ['HI','PR'];
  if (NE.includes(st))  return 'NE';
  if (SE.includes(st))  return 'SE';
  if (MW.includes(st))  return 'MW';
  if (TX.includes(st))  return 'TX';
  if (SW.includes(st))  return 'SW';
  if (MTN.includes(st)) return 'MTN';
  if (NW.includes(st))  return 'NW';
  if (TR.includes(st))  return 'TROPIC';
  return 'MW';
}
function themeFromCapAndRoof(cap: number, roof: RoofType, kind: 'pro'|'college'|'highschool'|'practice'): VisualTheme {
  if (kind === 'practice')  return 'practice';
  if (roof === 'closed')    return 'dome';
  if (kind === 'highschool') return 'fieldhouse';
  if (cap > 80000)          return 'modern';
  if (cap > 55000)          return 'classic';
  if (cap > 30000)          return 'open-air';
  return 'retro';
}
/** Pick an atmosphere signature appropriate to the stadium kind. */
function pickSignature(
  kind: 'pro'|'college'|'highschool'|'practice',
  city: string, capacity: number,
  override?: AtmosphereSignature,
): AtmosphereSignature {
  if (override) return override;
  if (kind === 'pro') return signatureForCity(city);
  if (kind === 'practice') return 'modest';
  // College / HS: derive from capacity tier (school name is too noisy for city regex)
  if (kind === 'college') {
    if (capacity > 90000) return 'tradition';   // blue-blood programs (Bama, Penn St, Mich, OSU…)
    if (capacity > 70000) return 'electric';    // big SEC/Big Ten venues
    if (capacity > 45000) return 'aggressive';  // mid-tier P5
    return 'modest';                            // G5 / smaller
  }
  // High school
  return capacity > 10000 ? 'tradition' : 'modest';
}
function build(
  id: string, name: string, kind: 'pro'|'college'|'highschool'|'practice',
  city: string, st: string, capacity: number, roofType: RoofType, surface: FieldSurface,
  affiliation?: string, proTeamAbbr?: string, sigOverride?: AtmosphereSignature,
): Stadium {
  const region = regionForState(st);
  const sig    = pickSignature(kind, city, capacity, sigOverride);
  const visualTheme = themeFromCapAndRoof(capacity, roofType, kind);
  return {
    id, name, kind, city, state: st, region, capacity, roofType, surface, visualTheme,
    atmosphere: baseAtmosphereFor(capacity, sig),
    proTeamAbbr, affiliation,
  };
}

// ── 1. PRO STADIUMS (32) ────────────────────────────────────────────────────
//   Mirrors the existing engine's getStadiumName map (placeholders for visuals).
export const PRO_STADIUMS: Stadium[] = [
  build('pro-buf', 'Highmark Stadium',           'pro', 'Buffalo',       'NY', 71608, 'open',        'turf', undefined, 'BUF', 'chaotic'),
  build('pro-mia', 'Hard Rock Stadium',          'pro', 'Miami',         'FL', 65326, 'open',        'grass', undefined, 'MIA', 'electric'),
  build('pro-nep', 'Gillette Stadium',           'pro', 'Foxborough',    'MA', 64628, 'open',        'turf', undefined, 'NEP'),
  build('pro-nyj', 'MetLife Stadium',            'pro', 'East Rutherford','NJ', 82500, 'open',       'turf', undefined, 'NYJ', 'aggressive'),
  build('pro-bal', 'M&T Bank Stadium',           'pro', 'Baltimore',     'MD', 71008, 'open',        'grass', undefined, 'BAL', 'loud'),
  build('pro-cin', 'Paycor Stadium',             'pro', 'Cincinnati',    'OH', 65515, 'open',        'turf', undefined, 'CIN'),
  build('pro-cle', 'Cleveland Browns Stadium',   'pro', 'Cleveland',     'OH', 67431, 'open',        'grass', undefined, 'CLE', 'aggressive'),
  build('pro-pit', 'Acrisure Stadium',           'pro', 'Pittsburgh',    'PA', 68400, 'open',        'grass', undefined, 'PIT', 'chaotic'),
  build('pro-hou', 'NRG Stadium',                'pro', 'Houston',       'TX', 72220, 'retractable', 'grass', undefined, 'HOU'),
  build('pro-ind', 'Lucas Oil Stadium',          'pro', 'Indianapolis',  'IN', 67000, 'retractable', 'turf',  undefined, 'IND'),
  build('pro-jax', 'EverBank Stadium',           'pro', 'Jacksonville',  'FL', 67814, 'open',        'grass', undefined, 'JAX'),
  build('pro-ten', 'Nissan Stadium',             'pro', 'Nashville',     'TN', 69143, 'open',        'turf',  undefined, 'TEN', 'tradition'),
  build('pro-den', 'Empower Field at Mile High', 'pro', 'Denver',        'CO', 76125, 'open',        'grass', undefined, 'DEN', 'loud'),
  build('pro-kcc', 'Arrowhead Stadium',          'pro', 'Kansas City',   'MO', 76416, 'open',        'grass', undefined, 'KCC', 'chaotic'),
  build('pro-lvr', 'Allegiant Stadium',          'pro', 'Las Vegas',     'NV', 65000, 'closed',      'grass', undefined, 'LVR', 'spotlight'),
  build('pro-lac', 'SoFi Stadium',               'pro', 'Inglewood',     'CA', 70240, 'closed',      'turf',  undefined, 'LAC', 'spotlight'),
  build('pro-dal', 'AT&T Stadium',               'pro', 'Arlington',     'TX', 80000, 'retractable', 'turf',  undefined, 'DAL', 'spotlight'),
  build('pro-nyg', 'MetLife Stadium',            'pro', 'East Rutherford','NJ', 82500, 'open',       'turf',  undefined, 'NYG', 'aggressive'),
  build('pro-phi', 'Lincoln Financial Field',    'pro', 'Philadelphia',  'PA', 69596, 'open',        'grass', undefined, 'PHI', 'chaotic'),
  build('pro-was', 'Northwest Stadium',          'pro', 'Landover',      'MD', 67617, 'open',        'turf',  undefined, 'WAS'),
  build('pro-chi', 'Soldier Field',              'pro', 'Chicago',       'IL', 61500, 'open',        'grass', undefined, 'CHI', 'tradition'),
  build('pro-det', 'Ford Field',                 'pro', 'Detroit',       'MI', 65000, 'closed',      'turf',  undefined, 'DET', 'aggressive'),
  build('pro-gb',  'Lambeau Field',              'pro', 'Green Bay',     'WI', 81441, 'open',        'grass', undefined, 'GB',  'tradition'),
  build('pro-min', 'U.S. Bank Stadium',          'pro', 'Minneapolis',   'MN', 66860, 'closed',      'turf',  undefined, 'MIN'),
  build('pro-atl', 'Mercedes-Benz Stadium',      'pro', 'Atlanta',       'GA', 71000, 'retractable', 'turf',  undefined, 'ATL', 'electric'),
  build('pro-car', 'Bank of America Stadium',    'pro', 'Charlotte',     'NC', 74867, 'open',        'turf',  undefined, 'CAR', 'tradition'),
  build('pro-no',  'Caesars Superdome',          'pro', 'New Orleans',   'LA', 73208, 'closed',      'turf',  undefined, 'NO',  'loud'),
  build('pro-tb',  'Raymond James Stadium',      'pro', 'Tampa',         'FL', 65890, 'open',        'grass', undefined, 'TB',  'electric'),
  build('pro-ari', 'State Farm Stadium',         'pro', 'Glendale',      'AZ', 63400, 'retractable', 'grass', undefined, 'ARI'),
  build('pro-lar', 'SoFi Stadium',               'pro', 'Inglewood',     'CA', 70240, 'closed',      'turf',  undefined, 'LAR', 'spotlight'),
  build('pro-sf',  "Levi's Stadium",             'pro', 'Santa Clara',   'CA', 68500, 'open',        'grass', undefined, 'SF'),
  build('pro-sea', 'Lumen Field',                'pro', 'Seattle',       'WA', 68740, 'open',        'turf',  undefined, 'SEA', 'loud'),
];

// ── 2. COLLEGE STADIUMS (136) ───────────────────────────────────────────────
//   Compact "school|stadium|state|cap|roof(o/c/r)|surface(g/t)" format.
const COLLEGE_RAW = `Alabama|Bryant-Denny Stadium|AL|100077|o|g
Arkansas|Razorback Stadium|AR|76212|o|g
Auburn|Jordan-Hare Stadium|AL|88043|o|g
Florida|Ben Hill Griffin Stadium|FL|88548|o|g
Georgia|Sanford Stadium|GA|92746|o|g
Kentucky|Kroger Field|KY|61000|o|g
LSU|Tiger Stadium|LA|102321|o|g
Mississippi State|Davis Wade Stadium|MS|60311|o|g
Missouri|Faurot Field|MO|62621|o|g
Ole Miss|Vaught-Hemingway Stadium|MS|64038|o|g
South Carolina|Williams-Brice Stadium|SC|77559|o|g
Tennessee|Neyland Stadium|TN|101915|o|g
Texas A&M|Kyle Field|TX|102733|o|g
Vanderbilt|FirstBank Stadium|TN|34000|o|g
Texas|Darrell K Royal Stadium|TX|100119|o|g
Oklahoma|Gaylord Family Stadium|OK|80126|o|g
Illinois|Memorial Stadium|IL|60670|o|t
Indiana|Memorial Stadium|IN|52656|o|g
Iowa|Kinnick Stadium|IA|69250|o|g
Maryland|SECU Stadium|MD|51802|o|t
Michigan|Michigan Stadium|MI|107601|o|g
Michigan State|Spartan Stadium|MI|75005|o|g
Minnesota|Huntington Bank Stadium|MN|50805|o|g
Nebraska|Memorial Stadium|NE|85458|o|t
Northwestern|Ryan Field|IL|47130|o|g
Ohio State|Ohio Stadium|OH|102780|o|g
Penn State|Beaver Stadium|PA|106572|o|g
Purdue|Ross-Ade Stadium|IN|57236|o|g
Rutgers|SHI Stadium|NJ|52454|o|t
Wisconsin|Camp Randall Stadium|WI|76057|o|g
USC|Los Angeles Memorial Coliseum|CA|77500|o|g
UCLA|Rose Bowl|CA|88565|o|g
Oregon|Autzen Stadium|OR|54000|o|t
Washington|Husky Stadium|WA|70083|o|t
Boston College|Alumni Stadium|MA|44500|o|g
Clemson|Memorial Stadium|SC|81500|o|g
Duke|Wallace Wade Stadium|NC|40000|o|g
Florida State|Doak Campbell Stadium|FL|79560|o|g
Georgia Tech|Bobby Dodd Stadium|GA|55000|o|g
Louisville|L&N Federal Credit Union Stadium|KY|60800|o|g
Miami (FL)|Hard Rock Stadium|FL|65326|o|g
NC State|Carter-Finley Stadium|NC|57583|o|g
North Carolina|Kenan Memorial Stadium|NC|50500|o|g
Pitt|Acrisure Stadium|PA|68400|o|g
Syracuse|JMA Wireless Dome|NY|49250|c|t
Virginia|Scott Stadium|VA|61500|o|g
Virginia Tech|Lane Stadium|VA|65632|o|g
Wake Forest|Allegacy Federal Credit Union Stadium|NC|31500|o|g
California|California Memorial Stadium|CA|51900|o|g
Stanford|Stanford Stadium|CA|50000|o|g
SMU|Gerald J. Ford Stadium|TX|32000|o|t
Arizona|Arizona Stadium|AZ|50782|o|g
Arizona State|Mountain America Stadium|AZ|53599|o|g
Baylor|McLane Stadium|TX|45140|o|g
BYU|LaVell Edwards Stadium|UT|63470|o|g
UCF|FBC Mortgage Stadium|FL|44206|o|g
Cincinnati|Nippert Stadium|OH|40000|o|t
Colorado|Folsom Field|CO|50183|o|g
Houston|TDECU Stadium|TX|40000|o|t
Iowa State|Jack Trice Stadium|IA|61500|o|g
Kansas|David Booth Memorial Stadium|KS|47233|o|g
Kansas State|Bill Snyder Family Stadium|KS|50000|o|g
Oklahoma State|Boone Pickens Stadium|OK|55509|o|g
TCU|Amon G. Carter Stadium|TX|46000|o|g
Texas Tech|Jones AT&T Stadium|TX|60454|o|g
Utah|Rice-Eccles Stadium|UT|51444|o|g
West Virginia|Milan Puskar Stadium|WV|60000|o|g
Oregon State|Reser Stadium|OR|35548|o|t
Washington State|Martin Stadium|WA|32952|o|g
Army|Michie Stadium|NY|38000|o|g
Charlotte|Jerry Richardson Stadium|NC|15314|o|g
East Carolina|Dowdy-Ficklen Stadium|NC|50000|o|g
Florida Atlantic|Howard Schnellenberger Field|FL|29419|o|g
Memphis|Simmons Bank Liberty Stadium|TN|58325|o|t
Navy|Navy-Marine Corps Memorial Stadium|MD|34000|o|t
North Texas|DATCU Stadium|TX|30850|o|g
Rice|Rice Stadium|TX|47000|o|g
South Florida|Raymond James Stadium|FL|65890|o|g
Temple|Lincoln Financial Field|PA|69596|o|g
Tulane|Yulman Stadium|LA|30000|o|g
Tulsa|Skelly Field|OK|30000|o|t
UAB|Protective Stadium|AL|45000|o|g
UTSA|Alamodome|TX|64000|c|t
Air Force|Falcon Stadium|CO|46692|o|g
Boise State|Albertsons Stadium|ID|36387|o|t
Colorado State|Canvas Stadium|CO|36500|o|g
Fresno State|Valley Children's Stadium|CA|41031|o|g
Hawaii|Clarence T.C. Ching Field|HI|9000|o|t
Nevada|Mackay Stadium|NV|27000|o|g
New Mexico|University Stadium|NM|39224|o|g
San Diego State|Snapdragon Stadium|CA|35000|o|g
San Jose State|CEFCU Stadium|CA|21100|o|g
UNLV|Allegiant Stadium|NV|65000|c|g
Utah State|Maverik Stadium|UT|25513|o|g
Wyoming|War Memorial Stadium|WY|29181|o|g
Akron|InfoCision Stadium|OH|30000|o|t
Ball State|Scheumann Stadium|IN|22500|o|t
Bowling Green|Doyt Perry Stadium|OH|24000|o|g
Buffalo|UB Stadium|NY|29013|o|t
Central Michigan|Kelly/Shorts Stadium|MI|30255|o|g
Eastern Michigan|Rynearson Stadium|MI|30200|o|t
Kent State|Dix Stadium|OH|25319|o|g
Miami (OH)|Yager Stadium|OH|24286|o|g
Northern Illinois|Huskie Stadium|IL|24000|o|t
Ohio|Peden Stadium|OH|24000|o|g
Toledo|Glass Bowl|OH|26248|o|t
Western Michigan|Waldo Stadium|MI|30200|o|t
UMass|McGuirk Alumni Stadium|MA|17000|o|g
App State|Kidd Brewer Stadium|NC|30000|o|t
Arkansas State|Centennial Bank Stadium|AR|30406|o|g
Coastal Carolina|Brooks Stadium|SC|21000|o|g
Georgia Southern|Allen E. Paulson Stadium|GA|25000|o|g
Georgia State|Center Parc Stadium|GA|24333|o|t
James Madison|Bridgeforth Stadium|VA|25000|o|g
Louisiana|Cajun Field|LA|41426|o|g
Louisiana-Monroe|JPS Field|LA|30427|o|g
Marshall|Joan C. Edwards Stadium|WV|38016|o|g
Old Dominion|S.B. Ballard Stadium|VA|22130|o|t
South Alabama|Hancock Whitney Stadium|AL|25450|o|g
Southern Miss|M.M. Roberts Stadium|MS|36000|o|g
Texas State|UFCU Stadium|TX|30000|o|g
Troy|Veterans Memorial Stadium|AL|30200|o|g
FIU|Pitbull Stadium|FL|23500|o|g
Jacksonville State|Burgess-Snow Field|AL|24000|o|g
Kennesaw State|Fifth Third Bank Stadium|GA|10200|o|g
Liberty|Williams Stadium|VA|25000|o|t
Louisiana Tech|Joe Aillet Stadium|LA|28019|o|g
Middle Tennessee|Floyd Stadium|TN|30788|o|g
New Mexico State|Aggie Memorial Stadium|NM|28853|o|g
Sam Houston|Bowers Stadium|TX|14000|o|g
UTEP|Sun Bowl|TX|46670|o|g
Western Kentucky|Houchens Industries Stadium|KY|22113|o|g
Notre Dame|Notre Dame Stadium|IN|77622|o|g
UConn|Pratt & Whitney Stadium|CT|40000|o|g
Delaware|Delaware Stadium|DE|18500|o|g
Jacksonville|D. B. Milne Field|FL|7500|o|g
Stetson|Spec Martin Stadium|FL|6000|o|g
Stony Brook|Kenneth P. LaValle Stadium|NY|12300|o|t`;

// ── 3. HIGH SCHOOL STADIUMS (40) ────────────────────────────────────────────
//   Mix of nationally-known programs (IMG, Bosco, Mater Dei, DeSoto, Allen…)
//   plus regional powerhouses. All open-air, mostly turf.
const HS_RAW = `IMG Academy|IMG Stadium|FL|6000|o|t
St. John Bosco|Panish Family Stadium|CA|3500|o|t
Mater Dei|Santa Ana Bowl|CA|6000|o|t
DeSoto|Eagle Stadium|TX|13000|o|t
Allen|Eagle Stadium|TX|18000|o|t
Duncanville|Panther Stadium|TX|11000|o|g
North Shore|Galena Park ISD Stadium|TX|11000|o|t
Katy|Legacy Stadium|TX|12000|o|t
Westlake|Chaparral Stadium|TX|9000|o|g
Highland Park|Highlander Stadium|TX|11000|o|g
Aledo|Bearcat Stadium|TX|6000|o|t
Lakota West|Firebird Field|OH|10000|o|t
St. Edward|Saturday Stadium|OH|8000|o|t
St. Frances Academy|Curley Field|MD|3000|o|t
McKinley|Fawcett Stadium|OH|22000|o|g
St. Xavier|Ballaban Field|OH|6500|o|g
Trinity|Marshall Stadium|KY|14000|o|g
Male|Vince Hancock Stadium|KY|6000|o|g
Lowndes|Martin Stadium|GA|11000|o|t
Buford|Phillip Beard Stadium|GA|10000|o|t
Grayson|Hank Crisp Stadium|GA|10000|o|t
Mill Creek|Hawk Stadium|GA|9500|o|t
Bishop Gorman|Fertitta Field|NV|6000|o|t
Liberty|Bill Carrico Field|NV|5000|o|g
Centennial|Patriot Field|AZ|6000|o|g
Saguaro|Sabercat Stadium|AZ|7500|o|g
Folsom|Bulldog Stadium|CA|7500|o|g
De La Salle|Owen Owens Field|CA|3000|o|g
Bellevue|Memorial Stadium|WA|5500|o|t
Eastside Catholic|Crusader Field|WA|3000|o|t
Bergen Catholic|Bergen Catholic Field|NJ|5000|o|t
Don Bosco Prep|Daly Stadium|NJ|3000|o|t
St. Joseph (Mont)|Green Knights Field|NJ|3500|o|t
Cathedral Prep|Veterans Memorial Stadium|PA|10000|o|t
Pine-Richland|Wexford Field|PA|6000|o|g
North Penn|Crawford Stadium|PA|7500|o|g
Erasmus Hall|Erasmus Field|NY|4000|o|t
Don Bosco Prep|Cardinals Stadium|NJ|3000|o|t
Manvel|Mavericks Stadium|TX|9000|o|t
Bellaire|Tully Stadium|TX|10000|o|t`;

// ── 4. PRACTICE FIELDS (5) ──────────────────────────────────────────────────
const PRACTICE_RAW = `Indoor Practice Facility|Team Bubble|US|0|c|t
Outdoor Practice Field|Team Practice Complex|US|0|o|g
Walk-Through Field|Walk-Through Field|US|0|o|g
Junior Combine Field|Combine Stadium|US|0|o|t
Backyard Sandlot|Sandlot|US|0|o|g`;

// ── Parsers ─────────────────────────────────────────────────────────────────
function parseRaw(
  raw: string,
  kind: 'college'|'highschool'|'practice',
  idPrefix: string,
): Stadium[] {
  return raw.trim().split(/\n+/).map((line, i) => {
    const [school, stadium, st, capStr, roofChar, surfChar] = line.split('|');
    const cap = parseInt(capStr ?? '0', 10) || 5000;
    const roof: RoofType  = roofChar === 'c' ? 'closed' : roofChar === 'r' ? 'retractable' : 'open';
    const surf: FieldSurface = surfChar === 't' ? 'turf' : 'grass';
    return build(
      `${idPrefix}-${i}-${(school ?? '').toLowerCase().replace(/[^a-z]+/g, '')}`,
      stadium ?? 'Unknown Stadium',
      kind,
      school ?? 'Unknown',  // city = school name for college/HS (close enough for region lookup heuristics)
      st ?? 'US',
      cap,
      roof,
      surf,
      school ?? undefined,
    );
  });
}

export const COLLEGE_STADIUMS:    Stadium[] = parseRaw(COLLEGE_RAW,   'college',    'col');
export const HIGHSCHOOL_STADIUMS: Stadium[] = parseRaw(HS_RAW,        'highschool', 'hs');
export const PRACTICE_STADIUMS:   Stadium[] = parseRaw(PRACTICE_RAW,  'practice',   'prac');

export const ALL_STADIUMS: Stadium[] = [
  ...PRO_STADIUMS, ...COLLEGE_STADIUMS, ...HIGHSCHOOL_STADIUMS, ...PRACTICE_STADIUMS,
];

/** Lookup by abbr for pro teams (NFL). Falls back to a generic city stadium. */
export function getProStadiumByAbbr(abbr: string): Stadium {
  const hit = PRO_STADIUMS.find(s => s.proTeamAbbr === abbr);
  if (hit) return hit;
  return PRO_STADIUMS[0]!;
}

/** Quick counts (sanity for tests/diagnostics). */
export const STADIUM_COUNTS = {
  pro:        PRO_STADIUMS.length,
  college:    COLLEGE_STADIUMS.length,
  highschool: HIGHSCHOOL_STADIUMS.length,
  practice:   PRACTICE_STADIUMS.length,
  total:      ALL_STADIUMS.length,
};
