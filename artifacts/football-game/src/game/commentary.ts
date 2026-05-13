export type CommentaryCtx =
  | 'touchdown' | 'sack' | 'big_run' | 'interception'
  | 'first_down' | 'incomplete' | 'kickoff' | 'big_pass'
  | 'fumble';

const PHRASES: Record<CommentaryCtx, string[]> = {
  touchdown: [
    'TOUCHDOWN! He found the end zone in SPECTACULAR fashion!',
    'SIX POINTS! Nobody in the stadium can believe what they just saw!',
    'HE\'S IN THE END ZONE! What a drive — from start to finish!',
    'TOUCH. DOWN. The defense had absolutely no answer for that play!',
    'AND HE PUTS IT IN THE HOUSE! The crowd absolutely ERUPTS!',
    'He\'s at the ten, the five — SCORES! Unbelievable!',
    'TAKES IT TO THE HOUSE! You cannot tackle that man today!',
    'THE RECEPTION! He hauled it in and waltzed into the end zone!',
  ],
  sack: [
    'SACK! The quarterback never saw him coming — what a hit!',
    'BURIED BEHIND THE LINE! That\'s a massive loss for the offense!',
    'DOWN GOES THE QB! The defense completely wrecks this drive!',
    'CAUGHT IN THE BACKFIELD! The momentum completely shifts right here!',
    'BLINDSIDED! The pocket collapsed in an instant — that\'s going to sting!',
    'THE POCKET COLLAPSES and there is nowhere to go! SACK!',
    'WRAPPED UP for the sack — the defense is imposing its will!',
  ],
  big_run: [
    'HE\'S GONE! He\'s at the thirty, the twenty — he might go all the way!',
    'BREAKS THE TACKLE! There is NOTHING but open field ahead of him!',
    'Cuts left, cuts right — HUGE GAIN! The crowd is absolutely on its feet!',
    'EXPLOSIVE PLAY! That completely changes the complexion of this game!',
    'LOOK AT HIM GO — nobody is catching that man right now!',
    'THE DEFENSE GOT COOKED! That runner just torched the secondary!',
    'UNBELIEVABLE! He juked two defenders and turned it into a big gain!',
    'HIT THE HOLE and he\'s through it! Great run by the ball carrier!',
  ],
  interception: [
    'PICKED! The cornerback jumps the route and picks it off!',
    'INTERCEPTED! He never should have thrown into that tight coverage!',
    'TURNOVER ON THE FIELD! The momentum shifts in a heartbeat!',
    'IT\'S AN INTERCEPTION! The safety read that play perfectly from the snap!',
    'DEFLECTED AND CAUGHT! What an INCREDIBLE play by the defense!',
    'PICKED OFF! That cornerback was waiting for that throw all afternoon!',
    'THE QB FORCED IT and PAID THE PRICE! Interception — turnover!',
  ],
  big_pass: [
    'WHAT A THROW! Right on the money, downfield!',
    'He LAUNCHED it — and the receiver ran under it beautifully!',
    'Threading the needle! That is an ELITE throw right there!',
    'DIME! Dropped it right in the bucket between two defenders!',
    'A CANNON for an arm! That ball traveled fifty yards in the air!',
    'Lofted perfectly — the receiver never broke stride to make the catch!',
  ],
  first_down: [
    'First down! The chains keep on moving!',
    'Gets the first! Drive is alive and well — they keep rolling!',
    'Picks up the marker — they are moving the ball effectively today!',
    'First and ten! That play moved the sticks nicely!',
    'Enough for the first down — and then some! Great gain!',
    'They convert the first — drive continues, offense finding a rhythm!',
  ],
  incomplete: [
    'Incomplete. The ball falls harmlessly to the turf.',
    'DROPPED! He had both hands on it and let it go!',
    'Broken up brilliantly by the cornerback in coverage — nice play!',
    'Overthrown — the pass falls well out of reach of the receiver.',
    'Can\'t connect on that down — they\'ll need to think about their options.',
    'BATTED AWAY at the line! Excellent read by the linebacker!',
    'The receiver couldn\'t adjust — ball incomplete, clock stops.',
  ],
  kickoff: [
    'And we are officially underway — ball is in the air!',
    'Deep kick — the returner sets up at the twenty-yard line.',
    'Touchback! Ball placed at the twenty — offense takes over.',
    'High and deep — bounces into the end zone. Touchback called.',
  ],
  fumble: [
    'FUMBLE! The ball is on the ground — and the defense recovers!',
    'STRIPPED! He never had control — and the defense pounces on it!',
    'BALL OUT! That hit jarred it loose — TURNOVER!',
    'COUGHED IT UP! What a hit — and the defense recovers the football!',
    'PUNCHED OUT! The defender ripped that ball free — fumble recovered!',
  ],
};

const lastUsed: Partial<Record<CommentaryCtx, number>> = {};

export function getCommentary(ctx: CommentaryCtx): string {
  const list = PHRASES[ctx];
  const last = lastUsed[ctx] ?? -1;
  let idx: number;
  do { idx = Math.floor(Math.random() * list.length); } while (idx === last && list.length > 1);
  lastUsed[ctx] = idx;
  return list[idx];
}
