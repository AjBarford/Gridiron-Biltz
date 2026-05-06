export type CommentaryCtx = 'touchdown' | 'sack' | 'big_run' | 'interception' | 'first_down' | 'incomplete' | 'kickoff';

const PHRASES: Record<CommentaryCtx, string[]> = {
  touchdown: [
    'WHAT A SCORE! The crowd goes absolutely wild!',
    'TOUCHDOWN! He found the end zone in spectacular fashion!',
    'SIX POINTS! Nobody was stopping that play!',
    'HE\'S IN! What an incredible effort by the offense!',
    'TOUCH. DOWN. The defense had no answer for that one!',
    'PUTS IT IN THE HOUSE! Electrifying play from start to finish!',
  ],
  sack: [
    'SACK! The quarterback never saw him coming!',
    'BURIED BEHIND THE LINE! Big loss for the offense!',
    'DOWN GOES THE QB! The defense gets their man!',
    'CAUGHT IN THE BACKFIELD! Momentum shifts right here!',
    'BLINDSIDED! That\'s going to hurt the drive!',
  ],
  big_run: [
    'HE\'S GONE! What a burst through the defense!',
    'BREAKS THE TACKLE! There\'s nothing but open field ahead!',
    'HUGE GAIN! The crowd is on their feet right now!',
    'EXPLOSIVE PLAY! That changes the complexion of this game!',
    'TAKES IT THE DISTANCE — can anyone stop this man?',
  ],
  interception: [
    'PICKED! The defense reads it perfectly!',
    'INTERCEPTION! He never should have thrown that ball!',
    'TURNOVER! The momentum completely shifts here!',
    'IT\'S INTERCEPTED! The defense saves the day!',
    'DEFLECTED AND CAUGHT! What an incredible play by the defense!',
  ],
  first_down: [
    'First down! The chains keep moving!',
    'Gets the first! Drive alive and well!',
    'Picks up the marker — they\'re moving the ball!',
    'First and ten again! Keep it rolling!',
  ],
  incomplete: [
    'Incomplete. Off target by the quarterback.',
    'Dropped! He had his hands on it!',
    'Broken up nicely by the defense.',
    'Overthrown — the pass falls incomplete.',
    'Can\'t connect. Back to the huddle.',
  ],
  kickoff: [
    'And here we go — ball is in the air!',
    'Deep kick — returner sets up at the twenty.',
    'Touchback. Ball placed at the twenty-yard line.',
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
