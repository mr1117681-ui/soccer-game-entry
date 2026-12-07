// match.js — the match itself: clock, score, halves, the Tide Meter,
// goals, kickoffs and full time. One match lasts two real minutes,
// shown as a 90-minute match clock.

const Match = (() => {
  const MATCH_SECONDS = 120; // real seconds of play
  const MATCH_MINUTES = 90; // minutes shown on the clock
  const HALF_MINUTES = 45;
  const KICKOFF_PAUSE = 2.0; // seconds the game waits after a goal
  const TIDE_PER_PASS = 20; // meter points per completed pass
  const TIDE_MAX = 100;

  function makeMatch() {
    return {
      state: 'kickoff', // kickoff | playing | goal | fulltime
      clock: 0, // real seconds elapsed
      scoreHome: 0,
      scoreAway: 0,
      tide: 0, // 0..100; full meter arms the next Tide Shot
      tideReady: false,
      pauseTimer: 0,
      goalScorer: null,
      message: '',
      messageTimer: 0,
      lastPasser: null,
    };
  }

  function startKickoff(match, homeSquad, awaySquad, ball) {
    Teams.placeForKickoff(homeSquad, true);
    Teams.placeForKickoff(awaySquad, false);
    Physics.resetBall(ball);
    match.state = 'kickoff';
    match.pauseTimer = 1.2;
    match.message = 'KICK OFF — NEON TIDE CUP';
    match.messageTimer = 1.2;
  }

  function minuteOf(match) {
    return Math.min(MATCH_MINUTES, Math.floor((match.clock / MATCH_SECONDS) * MATCH_MINUTES));
  }

  function halfLabel(match) {
    return minuteOf(match) < HALF_MINUTES ? '1ST HALF' : '2ND HALF';
  }

  function clockText(match) {
    const m = minuteOf(match);
    const secs = Math.floor(((match.clock / MATCH_SECONDS) * MATCH_MINUTES - m) * 60);
    const mm = String(m).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    return mm + ':' + ss;
  }

  // A completed pass: the ball arrived at a team-mate. Fills the Tide Meter.
  function registerPass(match, passer, receiver) {
    if (!passer || !receiver || passer.team !== receiver.team) return;
    if (match.lastPasser === passer) return;
    match.lastPasser = passer;
    match.tide = Math.min(TIDE_MAX, match.tide + TIDE_PER_PASS);
    if (match.tide >= TIDE_MAX) match.tideReady = true;
  }

  function useTideShot(match) {
    match.tide = 0;
    match.tideReady = false;
  }

  function scoreGoal(match, side, homeSquad, awaySquad, ball) {
    // Home (Neon Tide) attacks the right goal; away (Coral Surge) attacks
    // the left goal. A ball crossing the right line is a home goal, and
    // a ball crossing the left line is an away goal.
    if (side === 'right') {
      match.scoreHome += 1;
      match.goalScorer = Teams.HOME;
    } else {
      match.scoreAway += 1;
      match.goalScorer = Teams.AWAY;
    }
    match.state = 'goal';
    match.pauseTimer = KICKOFF_PAUSE;
    match.message = 'GOAL! ' + match.goalScorer.name + ' SCORE';
    match.messageTimer = KICKOFF_PAUSE;
    match.tide = 0;
    match.tideReady = false;
    AudioFX.cheer();
    AudioFX.whistle(1);
  }

  function endMatch(match) {
    match.state = 'fulltime';
    let result;
    if (match.scoreHome > match.scoreAway) {
      result = 'NEON TIDE LIFT THE TIDE CUP!';
    } else if (match.scoreAway > match.scoreHome) {
      result = 'CORAL SURGE LIFT THE TIDE CUP!';
    } else {
      result = 'A DRAW — THE TIDE CUP IS SHARED!';
    }
    match.message = 'FULL TIME — ' + result;
    match.messageTimer = 999;
    AudioFX.whistle(3);
  }

  function update(match, dt, homeSquad, awaySquad, ball) {
    if (match.messageTimer > 0) match.messageTimer -= dt;

    if (match.state === 'kickoff' || match.state === 'goal') {
      match.pauseTimer -= dt;
      if (match.pauseTimer <= 0) {
        if (match.state === 'goal') {
          startKickoff(match, homeSquad, awaySquad, ball);
        } else {
          match.state = 'playing';
          match.message = '';
        }
      }
      return;
    }

    if (match.state !== 'playing') return;

    match.clock += dt;
    if (match.clock >= MATCH_SECONDS) {
      endMatch(match);
    }
  }

  return {
    MATCH_SECONDS, MATCH_MINUTES, TIDE_MAX,
    makeMatch, startKickoff, minuteOf, halfLabel, clockText,
    registerPass, useTideShot, scoreGoal, endMatch, update,
  };
})();
