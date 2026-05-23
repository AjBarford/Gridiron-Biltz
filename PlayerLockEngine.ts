export class PlayerLockEngine {
  state: any; // 👈 Fixes the 'property does not exist' error

  constructor(state: any) {
    this.state = state;
  }

  /** Main entry point called every frame from GameEngine */
  update(gameState: any, input: any) {
    const lock = gameState.playerLock;
    if (!lock || !lock.enabled) return;

    const player = gameState.players.find((p: any) => p.id === lock.lockedPlayerId);
    if (!player) return;

    // 1. Enforce that you ONLY control this specific player
    this.applyInputFilter(player, input, gameState);

    // 2. Decide if the game should skip forward (if you're on the bench)
    this.handleAutoSim(gameState, player);

    // 3. Keep the camera locked on your player
    this.applyCameraLock(gameState, player);
  }

  private applyInputFilter(lockedPlayer: any, input: any, gameState: any) {
    // RESET all permissions initially
    input.canThrow = false;
    input.canRun = false;
    input.canCatch = false;
    input.canBlock = false;
    input.canPlayDefense = false;

    // FORCE CONTROL: Loop through every player and strip control if they aren't 'you'
    gameState.players.forEach((p: any) => {
      p.isUserControlled = (p.id === lockedPlayer.id);
    });

    // WHITELIST permissions based on your specific position
    const pos = lockedPlayer.position;
    if (pos === "QB") { 
      input.canThrow = true; 
      input.canRun = true; 
    } else if (["WR", "RB", "TE"].includes(pos)) { 
      input.canCatch = true; 
      input.canRun = true; 
      input.canBlock = true; 
    } else if (pos === "OL") { 
      input.canBlock = true; 
    } else { 
      // All defensive positions (CB, LB, DL, S)
      input.canPlayDefense = true; 
    }
  }

  private handleAutoSim(gameState: any, player: any) {
    // Determine if your position should be on the field right now
    const isOffensePos = ["QB", "WR", "RB", "TE", "OL"].includes(player.position);

    const unitIsOnField = (isOffensePos && gameState.possession === player.team) || 
                          (!isOffensePos && gameState.possession !== player.team);

    // Verify if your specific player ID is in the active personnel group
    const isIndividualOnField = gameState.activeUnitPlayers?.some((p: any) => p.id === player.id);

    // If your side isn't up OR you're benched, trigger high-speed sim
    if (!unitIsOnField || !isIndividualOnField) {
      this.state.careerSimulating = true; 
    } else {
      this.state.careerSimulating = false;
    }
  }

  private applyCameraLock(gameState: any, player: any) {
    // Don't move camera if we are currently fast-forwarding/simulating
    if (this.state.careerSimulating) return;

    gameState.camera.targetX = player.x;
    gameState.camera.targetY = player.y;
    gameState.camera.zoom = 1.2; // Slightly zoomed in for the "Star" perspective
  }
}
