// ═══════════════════════════════════════════════════════════════════════════
//  GRIDIRON BLITZ — AUDIO MANAGER
//  ─────────────────────────────────────────────────────────────────────────
//
//  HOW TO ADD YOUR OWN AUDIO FILES:
//  1. Drop your .mp3 or .ogg files into:
//       artifacts/football-game/public/audio/
//     (Use the subfolders: crowd/, sfx/, music/, commentary/)
//
//  2. Find the matching key in AUDIO_FILES below.
//
//  3. Replace the empty string "" with the file path.
//     Example:  crowd_touchdown_roar: "audio/crowd/td_roar.mp3"
//     (Paths are relative to the app root — no leading slash needed)
//
//  4. Done. The AudioManager picks it up automatically — no other code changes.
//
//  All calls are SAFE NO-OPS when the path is "". Nothing crashes.
//  Sounds only play once you fill in the path.
// ═══════════════════════════════════════════════════════════════════════════

// ── Every audio key used in the engine ───────────────────────────────────
export type AudioKey =
  // Crowd reactions
  | "crowd_ambient_stadium"       // loops  — soft crowd noise during gameplay
  | "crowd_touchdown_roar"        // 1-shot — stadium erupts on TD
  | "crowd_snap_murmur"           // 1-shot — anticipation murmur before snap
  | "crowd_game_over"             // 1-shot — end-of-game reaction
  | "crowd_mvp_chant"              // 1-shot — featured MVP / Pixel Bowl MVP chant
  | "crowd_big_play_cheer"         // 1-shot — rising reaction after an explosive gain
  | "sack_crowd_roar"             // 1-shot — defensive crowd roar on sack
  | "interception_crowd_gasp"     // 1-shot — gasp/roar on INT
  | "interception_sting"          // 1-shot — broadcast stab on INT
  | "fumble_crowd_gasp"           // 1-shot — gasp on fumble
  | "crowd_third_down_stop"       // 1-shot — defense wins a third down
  | "crowd_red_zone_stand"        // 1-shot — defense holds near the goal line
  | "crowd_turnover_surge"        // 1-shot — possession changes hands
  | "first_down_crowd_cheer"      // 1-shot — cheer on first down
  | "coin_toss_crowd_murmur"      // 1-shot — soft murmur before coin toss
  | "tunnel_entrance_crowd_roar"  // 1-shot — crowd roar during tunnel walk-in
  | "crowd_halftime"              // 1-shot — halftime crowd ambient
  // Gameplay SFX
  | "snap_hut_sound"              // snap thud + QB cadence
  | "hit_thud_heavy"              // heavy collision / sack thud
  | "pass_deflected_thud"         // pass broken up (defender pads)
  | "pass_batted_down"            // ball batted at line
  | "incomplete_whistle"          // short whistle on incomplete pass
  | "referee_whistle"             // sharp whistle (penalty, dead ball)
  | "fumble_whistle"              // whistle on fumble recovery pile
  | "touchdown_horn"              // broadcast airhorn on TD
  | "field_goal_good"             // crowd + ding on made field goal
  | "final_whistle"               // end-of-game long whistle
  | "catch_ball_sound"            // receiver or defender secures the football
  // Playoff / special
  | "playoff_matchup_reveal"      // 1-shot — sting on matchup reveal
  | "playoff_bracket_reveal"      // 1-shot — sting on bracket generate
  | "championship_fanfare"        // 1-shot — big fanfare when champion crowned
  | "playoff_win_fanfare"         // 1-shot — win music after playoff game
  | "playoff_loss_sting"          // 1-shot — loss sting after playoff game
  // Music
  | "menu_music"                  // loops  — background theme on menus
  | "broadcast_intro_music"       // loops  — broadcast opening theme
  | "pregame_hype_music"          // 1-shot — pump-up sting during tunnel
  | "td_celebration_music"        // 1-shot — short TD celebration sting
  // Commentary / voiceover
  | "ref_penalty_call"            // referee announcing penalty
  | "ref_first_down_signal"       // referee calling first down
  | "ref_coin_toss_dialogue"      // referee coin toss speech
  | "announcer_team_intro"        // "And now… your [Team]!"
  // UI sounds
  | "menu_click_soft"             // soft UI tap (navigation)
  | "menu_click_hard"             // harder UI confirm/select
  // Pre-snap / play adjustment
  | "audible_click"               // 1-shot — hot-route assignment
  | "handoff_sound"               // 1-shot — run handoff contact
;

// ── File path map ─────────────────────────────────────────────────────────
//  Replace "" with your actual file path to activate a sound.
//  Example:  crowd_touchdown_roar: "audio/crowd/td_roar.mp3"
//
//  Recommended folder structure inside public/audio/:
//    public/audio/crowd/       — crowd reactions & ambient loops
//    public/audio/sfx/         — gameplay sound effects
//    public/audio/music/       — background music, fanfares, stings
//    public/audio/commentary/  — voiceover & referee lines
// ─────────────────────────────────────────────────────────────────────────
const AUDIO_FILES: Record<AudioKey, string> = {
  // CROWD ─────────────────────────────────────────────────────────────────
  crowd_ambient_stadium:       "audio/crowd/ambient_loop.mp3",
  crowd_touchdown_roar:        "",  // → "audio/crowd/td_roar.mp3"
  crowd_snap_murmur:           "audio/crowd/snap_murmur.mp3",
  crowd_game_over:             "",  // → "audio/crowd/game_over.mp3"
  crowd_mvp_chant:             "audio/crowd/mvp_chant.mp3",
  crowd_big_play_cheer:        "audio/crowd/big_play_cheer.mp3", // uploaded stadium cheer for 15+ yard gains
  sack_crowd_roar:             "",  // → "audio/crowd/sack_roar.mp3"
  interception_crowd_gasp:     "",  // → "audio/crowd/int_gasp.mp3"
  interception_sting:          "",  // → "audio/sfx/interception_sting.mp3"
  fumble_crowd_gasp:           "",  // → "audio/crowd/fumble_gasp.mp3"
  crowd_third_down_stop:       "",  // → "audio/crowd/third_down_stop.mp3"
  crowd_red_zone_stand:        "",  // → "audio/crowd/red_zone_stand.mp3"
  crowd_turnover_surge:        "",  // → "audio/crowd/turnover_surge.mp3"
  first_down_crowd_cheer:      "audio/crowd/first_down.mp3",
  coin_toss_crowd_murmur:      "",  // → "audio/crowd/coin_toss_murmur.mp3"
  tunnel_entrance_crowd_roar:  "",  // → "audio/crowd/tunnel_roar.mp3"
  crowd_halftime:              "",  // → "audio/crowd/halftime.mp3"
  // SFX ───────────────────────────────────────────────────────────────────
  snap_hut_sound:              "",  // → "audio/sfx/snap_hut.mp3"
  hit_thud_heavy:              "",  // → "audio/sfx/hit_heavy.mp3"
  pass_deflected_thud:         "",  // → "audio/sfx/pass_deflected.mp3"
  pass_batted_down:            "",  // → "audio/sfx/pass_batted.mp3"
  incomplete_whistle:          "",  // → "audio/sfx/whistle_incomplete.mp3"
  referee_whistle:             "",  // → "audio/sfx/whistle_short.mp3"
  fumble_whistle:              "",  // → "audio/sfx/whistle_fumble.mp3"
  touchdown_horn:              "",  // → "audio/sfx/horn.mp3"
  field_goal_good:             "",  // → "audio/sfx/fg_good.mp3"
  final_whistle:               "",  // → "audio/sfx/final_whistle.mp3"
  catch_ball_sound:            "audio/sfx/catch_ball.mp3",
  // PLAYOFF ───────────────────────────────────────────────────────────────
  playoff_matchup_reveal:      "",  // → "audio/sfx/playoff_reveal.mp3"
  playoff_bracket_reveal:      "",  // → "audio/sfx/bracket_reveal.mp3"
  championship_fanfare:        "",  // → "audio/music/championship_fanfare.mp3"
  playoff_win_fanfare:         "",  // → "audio/music/playoff_win.mp3"
  playoff_loss_sting:          "",  // → "audio/sfx/playoff_loss.mp3"
  // MUSIC ─────────────────────────────────────────────────────────────────
  menu_music:                  "",  // → "audio/music/menu_theme.mp3"       (loop)
  broadcast_intro_music:       "",  // → "audio/music/broadcast_theme.mp3"  (loop)
  pregame_hype_music:          "",  // → "audio/music/pregame_hype.mp3"
  td_celebration_music:        "",  // → "audio/music/td_sting.mp3"
  // COMMENTARY ────────────────────────────────────────────────────────────
  ref_penalty_call:            "",  // → "audio/commentary/ref_penalty.mp3"
  ref_first_down_signal:       "",  // → "audio/commentary/ref_first_down.mp3"
  ref_coin_toss_dialogue:      "",  // → "audio/commentary/ref_coin_toss.mp3"
  announcer_team_intro:        "",  // → "audio/commentary/team_intro.mp3"
  // UI ────────────────────────────────────────────────────────────────────
  menu_click_soft:             "",  // → "audio/sfx/click_soft.mp3"
  menu_click_hard:             "",  // → "audio/sfx/click_hard.mp3"
  audible_click:               "",  // → "audio/sfx/audible_click.mp3"
  handoff_sound:               "",  // → "audio/sfx/handoff.mp3"
};

// ── Commentary voice-line variant pools ──────────────────────────────────
//  Add multiple file paths per key — one is picked at random each time.
//  This prevents the same commentary line repeating over and over.
//
//  Example once you have files:
//    touchdown: ["audio/commentary/td_01.mp3","audio/commentary/td_02.mp3","audio/commentary/td_03.mp3"]
//
export const COMMENTARY_LINES: Partial<Record<string, string[]>> = {
  touchdown:       [],  // → ["audio/commentary/td_01.mp3", "audio/commentary/td_02.mp3", ...]
  interception:    [],  // → ["audio/commentary/int_01.mp3", ...]
  sack:            [],  // → ["audio/commentary/sack_01.mp3", ...]
  big_run:         [],  // → ["audio/commentary/bigrun_01.mp3", ...]
  big_pass:        [],  // → ["audio/commentary/bigpass_01.mp3", ...]
  fumble:          [],  // → ["audio/commentary/fumble_01.mp3", ...]
  first_down:      [],  // → ["audio/commentary/firstdown_01.mp3", ...]
  incomplete:      [],  // → ["audio/commentary/incomplete_01.mp3", ...]
  field_goal_good: [],  // → ["audio/commentary/fg_good_01.mp3", ...]
};

export type CrowdReactionKey =
  | "crowd_touchdown_roar"
  | "crowd_snap_murmur"
  | "crowd_game_over"
  | "crowd_mvp_chant"
  | "crowd_big_play_cheer"
  | "sack_crowd_roar"
  | "interception_crowd_gasp"
  | "fumble_crowd_gasp"
  | "crowd_third_down_stop"
  | "crowd_red_zone_stand"
  | "crowd_turnover_surge"
  | "first_down_crowd_cheer"
  | "coin_toss_crowd_murmur"
  | "tunnel_entrance_crowd_roar"
  | "crowd_halftime";

export interface AudioDebugSnapshot {
  acceptedCrowdReactions: Record<string, number>;
  suppressedCrowdReactions: Record<string, number>;
  ambientVolume: number;
  ambientBaseline: number;
  peakAmbientVolume: number;
  audioPlayFailures: number;
  loopPlayFailures: number;
}

const CROWD_REACTION_PRIORITIES: Record<CrowdReactionKey, number> = {
  crowd_snap_murmur: 10,
  coin_toss_crowd_murmur: 15,
  tunnel_entrance_crowd_roar: 70,
  first_down_crowd_cheer: 50,
  crowd_big_play_cheer: 65,
  sack_crowd_roar: 75,
  fumble_crowd_gasp: 82,
  crowd_third_down_stop: 72,
  crowd_red_zone_stand: 84,
  crowd_turnover_surge: 90,
  interception_crowd_gasp: 88,
  crowd_mvp_chant: 92,
  crowd_touchdown_roar: 100,
  crowd_halftime: 60,
  crowd_game_over: 100,
};

// ═══════════════════════════════════════════════════════════════════════════
//  AudioManager — singleton, handles one-shots, loops, fades, cooldowns
// ═══════════════════════════════════════════════════════════════════════════
class AudioManagerClass {
  private loops     = new Map<AudioKey, HTMLAudioElement>();
  private loopVolumes = new Map<AudioKey, number>();
  /** Preloaded voices keep important one-shots from paying a first-play fetch delay. */
  private oneShotPools = new Map<AudioKey, HTMLAudioElement[]>();
  private oneShotNextVoice = new Map<AudioKey, number>();
  /** Per-key cooldown timestamps (ms) — prevents rapid double-play */
  private cooldowns = new Map<AudioKey, number>();
  /** Shared crowd channel gate prevents different reaction clips stacking in one moment. */
  private crowdGateUntil = 0;
  private crowdGatePriority = 0;
  private acceptedCrowdReactions = new Map<string, number>();
  private suppressedCrowdReactions = new Map<string, number>();
  private ambientVolume = 0.28;
  private ambientBaseline = 0.28;
  private peakAmbientVolume = 0.28;
  private audioPlayFailures = 0;
  private loopPlayFailures = 0;
  private _enabled   = true;
  private _masterVol = 1.0;
  private _musicVol  = 0.45;  // loops (menu music, broadcast theme)
  private _sfxVol    = 0.75;  // one-shot gameplay sounds
  private _crowdVol  = 0.55;  // crowd ambient loop

  // ── Volume controls ─────────────────────────────────────────────────────
  setEnabled(v: boolean)     { this._enabled = v; if (!v) this.stopAllLoops(); }
  setMasterVolume(v: number) {
    this._masterVol = Math.max(0, Math.min(1, v));
    this.loopVolumes.forEach((volume, key) => this.setLoopVolume(key, volume));
  }
  setMusicVolume(v: number)  { this._musicVol  = Math.max(0, Math.min(1, v)); }
  setSfxVolume(v: number)    { this._sfxVol    = Math.max(0, Math.min(1, v)); }
  setCrowdVolume(v: number)  {
    this._crowdVol = Math.max(0, Math.min(1, v));
    const current = this.loopVolumes.get('crowd_ambient_stadium');
    if (current !== undefined) this.setLoopVolume('crowd_ambient_stadium', current);
  }

  /** Fetch and buffer a small voice pool before a time-sensitive sound is needed. */
  preload(key: AudioKey, voiceCount = 2): void {
    const src = AUDIO_FILES[key];
    if (!src || typeof Audio === 'undefined' || this.oneShotPools.has(key)) return;
    const count = Math.max(1, Math.min(4, Math.floor(voiceCount)));
    const voices: HTMLAudioElement[] = [];
    for (let i = 0; i < count; i++) {
      try {
        const audio = new Audio();
        audio.preload = 'auto';
        audio.src = src;
        audio.load();
        voices.push(audio);
      } catch {
        this.audioPlayFailures++;
        break;
      }
    }
    if (voices.length > 0) {
      this.oneShotPools.set(key, voices);
      this.oneShotNextVoice.set(key, 0);
    }
  }

  // ── One-shot play with per-key cooldown deduplication ───────────────────
  //  cooldownMs (default 200) prevents the same sound firing multiple times
  //  in a single frame. Increase for sounds that should never overlap.
  play(key: AudioKey, opts: { volume?: number; cooldownMs?: number } = {}): boolean {
    if (!this._enabled) return false;
    const now = Date.now();
    const cd  = opts.cooldownMs ?? 200;
    if (now - (this.cooldowns.get(key) ?? 0) < cd) return false;
    this.cooldowns.set(key, now);
    const src = AUDIO_FILES[key];
    if (!src) {
      // No file mapped — use procedural synthesis fallback
      WebSynth.play(key, (opts.volume ?? this._sfxVol) * this._masterVol);
      return true;
    }
    try {
      const pool = this.oneShotPools.get(key);
      let a: HTMLAudioElement;
      if (pool?.length) {
        const startAt = this.oneShotNextVoice.get(key) ?? 0;
        let voiceIndex = -1;
        for (let offset = 0; offset < pool.length; offset++) {
          const candidateIndex = (startAt + offset) % pool.length;
          const candidate = pool[candidateIndex]!;
          if (candidate.paused || candidate.ended) {
            voiceIndex = candidateIndex;
            break;
          }
        }
        if (voiceIndex < 0) voiceIndex = startAt % pool.length;
        a = pool[voiceIndex]!;
        this.oneShotNextVoice.set(key, (voiceIndex + 1) % pool.length);
        if (!a.paused && !a.ended) a.pause();
        if (a.currentTime > 0) {
          try { a.currentTime = 0; } catch { /* metadata may still be loading */ }
        }
      } else {
        a = new Audio(src);
      }
      a.volume = Math.min(1, (opts.volume ?? this._sfxVol) * this._masterVol);
      a.play().catch(() => { this.audioPlayFailures++; }); // Browser autoplay policy — silent fail OK
      return true;
    } catch {
      this.audioPlayFailures++;
      return true;
    }
  }

  /**
   * Play a crowd reaction through one shared channel. The key cooldown handles
   * duplicate callbacks; the priority gate keeps a lower-value reaction from
   * stacking on top of a major moment in the same short window.
   */
  playCrowdReaction(
    key: CrowdReactionKey,
    opts: { volume?: number; cooldownMs?: number; groupCooldownMs?: number; priority?: number } = {},
  ): boolean {
    if (!this._enabled) return false;
    const now = Date.now();
    const priority = opts.priority ?? CROWD_REACTION_PRIORITIES[key];
    if (now < this.crowdGateUntil && priority <= this.crowdGatePriority) {
      this.suppressedCrowdReactions.set(
        key,
        (this.suppressedCrowdReactions.get(key) ?? 0) + 1,
      );
      return false;
    }
    const accepted = this.play(key, {
      ...opts,
      // Crowd reactions need a meaningful quiet window even when callers omit
      // an explicit cooldown. Major callers can still request longer cooldowns.
      cooldownMs: opts.cooldownMs ?? 900,
      volume: Math.min(0.82, opts.volume ?? this._sfxVol),
    });
    if (!accepted) {
      this.suppressedCrowdReactions.set(
        key,
        (this.suppressedCrowdReactions.get(key) ?? 0) + 1,
      );
      return false;
    }
    this.crowdGateUntil = now + (opts.groupCooldownMs ?? 450);
    this.crowdGatePriority = priority;
    this.acceptedCrowdReactions.set(
      key,
      (this.acceptedCrowdReactions.get(key) ?? 0) + 1,
    );
    return true;
  }

  // ── Commentary variants: picks random file from pool ────────────────────
  playCommentaryVariant(contextKey: string) {
    if (!this._enabled) return;
    const pool = COMMENTARY_LINES[contextKey];
    if (!pool || pool.length === 0) return;
    const src = pool[Math.floor(Math.random() * pool.length)]!;
    try {
      const a = new Audio(src);
      a.volume = Math.min(1, this._sfxVol * this._masterVol);
      a.play().catch(() => { this.audioPlayFailures++; });
    } catch {
      this.audioPlayFailures++;
    }
  }

  // ── Looping sounds (crowd ambient, menu music, broadcast theme) ──────────
  startLoop(key: AudioKey, volume?: number) {
    if (!this._enabled) return;
    if (this.loops.has(key)) return; // already running
    const src = AUDIO_FILES[key];
    const requestedVolume = volume ?? (key === 'crowd_ambient_stadium' ? this._crowdVol : this._musicVol);
    this.loopVolumes.set(key, requestedVolume);
    if (key === 'crowd_ambient_stadium') {
      this.ambientBaseline = requestedVolume;
      this.ambientVolume = requestedVolume;
      this.peakAmbientVolume = Math.max(this.peakAmbientVolume, requestedVolume);
    }
    if (!src) {
      // Procedural crowd ambient loop fallback
      if (key === 'crowd_ambient_stadium' && !WebSynth.isCrowdRunning()) {
        WebSynth.startCrowd(requestedVolume * this._masterVol);
      }
      return;
    }
    try {
      const a = new Audio(src);
      a.loop   = true;
      a.volume = Math.min(1, requestedVolume * this._masterVol);
      // Register key BEFORE play() so duplicate startLoop calls are blocked
      // during the async browser autoplay approval.  On failure (policy block)
      // remove the key so the slot never strands with dead audio.
      this.loops.set(key, a);
      a.play().catch(() => {
        this.loops.delete(key);
        this.loopVolumes.delete(key);
        this.loopPlayFailures++;
        a.src = ''; // release file handle / object-URL
      });
    } catch {
      this.loopVolumes.delete(key);
      this.loopPlayFailures++;
    }
  }

  stopLoop(key: AudioKey) {
    if (key === 'crowd_ambient_stadium') WebSynth.stopCrowd();
    const a = this.loops.get(key);
    if (!a) {
      this.loopVolumes.delete(key);
      return;
    }
    a.pause();
    a.currentTime = 0;
    this.loops.delete(key);
    this.loopVolumes.delete(key);
  }

  /** Adjust a live loop without restarting it (used by stadium crowd energy). */
  setLoopVolume(key: AudioKey, volume: number) {
    const bounded = Math.min(1, Math.max(0, volume));
    this.loopVolumes.set(key, bounded);
    if (key === 'crowd_ambient_stadium') {
      this.ambientVolume = bounded;
      this.peakAmbientVolume = Math.max(this.peakAmbientVolume, bounded);
      WebSynth.setCrowdVolume(bounded * this._masterVol);
    }
    const a = this.loops.get(key);
    if (!a) return;
    a.volume = Math.min(1, bounded * this._masterVol);
  }

  stopAllLoops() {
    this.loops.forEach((a) => { a.pause(); a.currentTime = 0; });
    this.loops.clear();
    this.loopVolumes.clear();
    WebSynth.stopCrowd();
  }

  // ── Smooth fade-out (e.g. menu music when game starts) ──────────────────
  fadeOut(key: AudioKey, durationMs = 800) {
    const a = this.loops.get(key);
    if (!a) return;
    const startVol = a.volume;
    const steps    = 20;
    let   step     = 0;
    const iv = setInterval(() => {
      step++;
      a.volume = Math.max(0, startVol * (1 - step / steps));
      if (step >= steps) {
        clearInterval(iv);
        a.pause();
        a.currentTime = 0;
        this.loops.delete(key);
      }
    }, durationMs / steps);
  }

  /** Fade out menu music. Call when game broadcast starts. */
  stopMenuMusic() { this.fadeOut("menu_music", 800); }

  /** True if a loop is currently active. */
  isPlaying(key: AudioKey) { return this.loops.has(key); }

  /** Reset only development telemetry and the crowd channel gate. */
  resetDebugState() {
    this.crowdGateUntil = 0;
    this.crowdGatePriority = 0;
    this.cooldowns.clear();
    this.acceptedCrowdReactions.clear();
    this.suppressedCrowdReactions.clear();
    this.ambientVolume = this.ambientBaseline;
    this.peakAmbientVolume = this.ambientBaseline;
    this.audioPlayFailures = 0;
    this.loopPlayFailures = 0;
  }

  getDebugSnapshot(): AudioDebugSnapshot {
    return {
      acceptedCrowdReactions: Object.fromEntries(this.acceptedCrowdReactions),
      suppressedCrowdReactions: Object.fromEntries(this.suppressedCrowdReactions),
      ambientVolume: this.ambientVolume,
      ambientBaseline: this.ambientBaseline,
      peakAmbientVolume: this.peakAmbientVolume,
      audioPlayFailures: this.audioPlayFailures,
      loopPlayFailures: this.loopPlayFailures,
    };
  }
}

/** Global singleton — import this anywhere in the engine. */
export const AudioManager = new AudioManagerClass();

// ═══════════════════════════════════════════════════════════════════════════
//  WebAudioSynth — procedural sound synthesis fallback
//  Generates crowd noise, whistles, thuds, etc. via Web Audio API so the
//  game has audio even before real .mp3 files are provided.
// ═══════════════════════════════════════════════════════════════════════════
class WebAudioSynthClass {
  private ctx: AudioContext | null = null;
  private crowdSrc:  AudioBufferSourceNode | null = null;
  private crowdGain: GainNode | null = null;

  private getCtx(): AudioContext | null {
    if (this.ctx?.state === 'closed') this.ctx = null;
    if (this.ctx) return this.ctx;
    try {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx() as AudioContext;
    } catch { return null; }
    return this.ctx;
  }

  play(key: AudioKey, masterVol: number) {
    const c = this.getCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    switch (key) {
      case 'referee_whistle':       this._whistle(c, 0.55, masterVol * 0.30); break;
      case 'incomplete_whistle':    this._whistle(c, 0.30, masterVol * 0.22); break;
      case 'fumble_whistle':        this._whistle(c, 0.45, masterVol * 0.28); break;
      case 'final_whistle':         this._whistle(c, 1.10, masterVol * 0.32); break;
      case 'hit_thud_heavy':        this._thud(c, masterVol * 0.45); break;
      case 'crowd_touchdown_roar':  this._crowdBurst(c, masterVol * 0.38, 1.8); break;
      case 'crowd_mvp_chant':       this._crowdBurst(c, masterVol * 0.34, 1.8); break;
      case 'sack_crowd_roar':       this._crowdBurst(c, masterVol * 0.30, 1.2); break;
      case 'first_down_crowd_cheer':this._crowdBurst(c, masterVol * 0.25, 1.0); break;
      case 'interception_crowd_gasp':this._crowdBurst(c, masterVol * 0.28, 0.9); break;
      case 'fumble_crowd_gasp':     this._crowdBurst(c, masterVol * 0.22, 0.8); break;
      case 'crowd_third_down_stop': this._crowdBurst(c, masterVol * 0.28, 1.1); break;
      case 'crowd_red_zone_stand':  this._crowdBurst(c, masterVol * 0.31, 1.25); break;
      case 'crowd_turnover_surge':  this._crowdBurst(c, masterVol * 0.34, 1.35); break;
      case 'crowd_snap_murmur':     this._murmur(c, masterVol * 0.14); break;
      case 'crowd_big_play_cheer':  this._crowdBurst(c, masterVol * 0.32, 1.35); break;
      case 'crowd_game_over':       this._crowdBurst(c, masterVol * 0.36, 2.0); break;
      case 'coin_toss_crowd_murmur':this._murmur(c, masterVol * 0.16); break;
      case 'tunnel_entrance_crowd_roar': this._crowdBurst(c, masterVol * 0.34, 1.6); break;
      case 'crowd_halftime':        this._murmur(c, masterVol * 0.18); break;
      case 'catch_ball_sound':      this._handoff(c, masterVol * 0.22); break;
      case 'snap_hut_sound':        this._handoff(c, masterVol * 0.18); break;
      case 'handoff_sound':         this._handoff(c, masterVol * 0.20); break;
      default: break;
    }
  }

  startCrowd(vol: number) {
    const c = this.getCtx();
    if (!c || this.crowdSrc) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    this.crowdGain = c.createGain();
    this.crowdGain.gain.value = vol * 0.16;
    this.crowdGain.connect(c.destination);
    const srate = c.sampleRate;
    const len = srate * 4;
    const buf = c.createBuffer(1, len, srate);
    const d = buf.getChannelData(0);
    let v = 0;
    let chatter = 0;
    for (let i = 0; i < len; i++) {
      v = (v + 0.018 * (Math.random() * 2 - 1)) / 1.018;
      chatter = (chatter + 0.06 * (Math.random() * 2 - 1)) / 1.06;
      const swell = 0.72 + 0.28 * Math.sin((i / srate) * Math.PI * 2 * 0.35);
      d[i] = (v * 3.6 + chatter * 0.55) * swell;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lpf = c.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 700;
    src.connect(lpf).connect(this.crowdGain);
    src.start();
    this.crowdSrc = src;
  }

  stopCrowd() {
    try { this.crowdSrc?.stop(); } catch {}
    this.crowdSrc = null;
    this.crowdGain?.disconnect();
    this.crowdGain = null;
  }

  setCrowdVolume(vol: number) {
    if (this.crowdGain) {
      const next = Math.max(0, Math.min(1, vol)) * 0.18;
      const t = this.ctx?.currentTime ?? 0;
      this.crowdGain.gain.cancelScheduledValues(t);
      this.crowdGain.gain.linearRampToValueAtTime(next, t + 0.12);
    }
  }

  isCrowdRunning() { return !!this.crowdSrc; }

  private _whistle(c: AudioContext, dur: number, vol: number) {
    const g = c.createGain();
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(vol, c.currentTime + 0.015);
    g.gain.setValueAtTime(vol, c.currentTime + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    g.connect(c.destination);
    for (const hz of [2750, 3100, 3500]) {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(hz, c.currentTime);
      o.frequency.linearRampToValueAtTime(hz * 1.03, c.currentTime + dur * 0.4);
      o.frequency.linearRampToValueAtTime(hz * 0.99, c.currentTime + dur);
      o.connect(g); o.start(); o.stop(c.currentTime + dur);
    }
  }

  private _thud(c: AudioContext, vol: number) {
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.20);
    g.connect(c.destination);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(85, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(28, c.currentTime + 0.18);
    o.connect(g); o.start(); o.stop(c.currentTime + 0.20);
    // noise crunch
    const nbuf = c.createBuffer(1, ~~(c.sampleRate * 0.06), c.sampleRate);
    const nd = nbuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
    const ns = c.createBufferSource(); ns.buffer = nbuf;
    const ng = c.createGain(); ng.gain.value = vol * 0.35;
    ns.connect(ng).connect(c.destination); ns.start();
  }

  private _crowdBurst(c: AudioContext, vol: number, dur: number) {
    const buf = c.createBuffer(1, ~~(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / c.sampleRate;
      const env = t < 0.08 ? t / 0.08 : Math.exp(-(t - 0.08) * 1.4);
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = c.createBufferSource(); src.buffer = buf;
    const bpf = c.createBiquadFilter();
    bpf.type = 'bandpass'; bpf.frequency.value = 650; bpf.Q.value = 0.6;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(bpf).connect(g).connect(c.destination); src.start();
  }

  private _murmur(c: AudioContext, vol: number) {
    const dur = 0.45;
    const buf = c.createBuffer(1, ~~(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / c.sampleRate;
      d[i] = (Math.random() * 2 - 1) * Math.sin((t / dur) * Math.PI);
    }
    const src = c.createBufferSource(); src.buffer = buf;
    const lpf = c.createBiquadFilter();
    lpf.type = 'lowpass'; lpf.frequency.value = 500;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(lpf).connect(g).connect(c.destination); src.start();
  }

  private _handoff(c: AudioContext, vol: number) {
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.14);
    g.connect(c.destination);
    const o = c.createOscillator();
    o.type = 'triangle'; o.frequency.value = 190;
    o.connect(g); o.start(); o.stop(c.currentTime + 0.14);
  }
}

export const WebSynth = new WebAudioSynthClass();// ═══════════════════════════════════════════════════════════════════════════
//  GRIDIRON BLITZ — AUDIO MANAGER
//  ─────────────────────────────────────────────────────────────────────────
//
//  HOW TO ADD YOUR OWN AUDIO FILES:
//  1. Drop your .mp3 or .ogg files into:
//       artifacts/football-game/public/audio/
//     (Use the subfolders: crowd/, sfx/, music/, commentary/)
//
//  2. Find the matching key in AUDIO_FILES below.
//
//  3. Replace the empty string "" with the file path.
//     Example:  crowd_touchdown_roar: "audio/crowd/td_roar.mp3"
//     (Paths are relative to the app root — no leading slash needed)
//
//  4. Done. The AudioManager picks it up automatically — no other code changes.
//
//  All calls are SAFE NO-OPS when the path is "". Nothing crashes.
//  Sounds only play once you fill in the path.
// ═══════════════════════════════════════════════════════════════════════════

// ── Every audio key used in the engine ───────────────────────────────────
