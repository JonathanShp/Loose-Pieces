// Everything the coach says. Short, spoken lines: every one is recorded (voice/), so they work offline and sound natural.
// After changing a line, run tools/voice.mjs to record it.
export const L = {
  knowing: ['I am still getting to know your game. Let us start here.'],
  connect: ['Connect Chess.com and I will build this around your own games.'],
  doneToday: ['That is today done. See you tomorrow.'],
  // Today, when your games show the reason
  why: {
    hang: 'Loose pieces are costing you the most. Today we fix that.', free: 'You are leaving free pieces on the board. Let us go get them.', threat: 'Their threats keep surprising you. Today we look for them first.',
    fork: 'Forks keep deciding your games. Today they work for you.', pin: 'Pins are costing you points. Let us clean that up.', disc: 'Discovered attacks are slipping past you. Let us spot them.',
    remove: 'You are missing chances to knock out a defender. Let us practice.', mate: 'You are missing checkmates. Let us finish games.', calc: 'You stop one move too early. Today we look a little further.',
    king: 'You can go after the king more. Let us practice attacking.', pawnE: 'Pawn endings are costing you points. A little work goes far.', rookE: 'Rook endings are slipping. Let us hold them together.',
    conv: 'You reach winning positions and let them go. Today we finish them.', open: 'You are leaving your openings early. Let us sharpen one.',
  },
  // Today, when it is simply this topic's turn
  focus: {
    hang: 'Today is about keeping your pieces safe.', free: 'Today we hunt for free pieces.', threat: 'Today we look at what they want before we move.', fork: 'Today is forks. One move, two targets.', pin: 'Today is pins and skewers.',
    disc: 'Today is discovered attacks. The piece behind does the work.', remove: 'Today we take away their defenders.', mate: 'Today we finish games. Checkmates.', calc: 'Today we look a few moves ahead.', king: 'Today we go after the king.',
    pawnE: 'Today is pawn endings.', rookE: 'Today is rook endings.', conv: 'Today we turn winning positions into wins.', open: 'Today is openings. One line, done properly.', games: 'Today we look at your own games.',
  },
  // Session steps
  warm: ['Warm up first. Eyes on the whole board.'],
  teach: ['Watch this.'],
  practice: ['Your turn. This idea is hiding in some of these.'],
  sparWin: ['You are winning here. Now finish it against the computer.'],
  sparEven: ['Now play it out. I will watch.'],
  easier: ['Let us take an easier one.'], harder: ['You are on fire. Here is a harder one.'],
  recap: ['Good work. That is your session.'], recapHard: ['That was a tough one. Those will come back until they are easy.'],
  // Answers
  right: ['Yes.', 'That is it.', 'Good eye.', 'Exactly.', 'Nice.', 'You saw it.'], keep: ['Right. Keep going.'], solvedLate: ['There it is.'],
  wrong: ['Not that one. Look again.'], again: ['Not quite. Try again.'], shown: ['Here is the move. We will see it again soon.'],
  nudge: {
    hang: 'Is every piece of yours defended?', free: 'Look for a piece nobody is guarding.', threat: 'What are they threatening? Deal with that first.', fork: 'Look for one move that hits two things.', pin: 'Two of their pieces are on one line. Use it.',
    disc: 'Move one piece, and another one behind it wakes up.', remove: 'Which piece is holding everything together? Hit that one.', mate: 'Try every check. One of them ends it.', calc: 'Start with the most forcing move, and keep looking.', king: 'Their king is short of help. Bring pieces.',
    pawnE: 'Think about squares, not pieces. Where must the king be?', rookE: 'Keep the rook active and check from far away.', conv: 'Simple and safe wins. Trade when you are ahead.', open: 'Develop, castle, and fight for the middle.',
  },
  hintPiece: ['This is the piece that moves.'],
  toMove: { w: 'White to move.', b: 'Black to move.' },
  // Board vision drills
  loose: ['Tap every enemy piece that nobody defends.'], looseDone: ['That is all of them.'], looseNo: ['That one is defended.'],
  hit: ['One of your pieces is in danger. Tap it.'], hitNo: ['That one is fine.'], hitDone: ['Right. That is the one they want.'],
  safeQ: ['You want to play this move. Is it safe?'], safeYes: ['Safe. Nothing bad happens.'], safeNo: ['Not safe. Look at their reply.'],
  // Your games: one line per kind of mistake
  game: {
    'hang:moved': 'That square was not safe. They can just take it.', 'hang:unguarded': 'This move left another piece with no defender.', 'threat:ignored': 'That piece was already under attack. This move did not help it.', 'threat:mated': 'This lets them go for checkmate.',
    'free:free': 'There was a free piece here.', 'mate:nomate': 'You had a forced checkmate.', 'calc:nomate': 'There was a forced checkmate, a few moves deep.', 'mate:missed': 'There was a quick checkmate here.',
    'fork:missed': 'You had a fork here. One move, two targets.', 'fork:allowed': 'This walks into a fork.', 'pin:missed': 'You could have used a pin here.', 'pin:allowed': 'This walks into a pin.', 'disc:missed': 'There was a discovered attack here.', 'disc:allowed': 'This opens the door to a discovered attack.',
    'remove:missed': 'You could take away the defender here.', 'open:line': 'This is where you left your opening.', 'pawnE:ending': 'The pawn ending turned here.', 'rookE:ending': 'The ending slipped here.', 'conv:ending': 'You were winning. There was a simpler way.', 'calc:deep': 'This one is hard to see. Watch their reply.',
  },
  cls: { b: ['Brilliant. You gave something up, and it works.'], g: ['Great move. It was the only good one.'], t: ['Best move.'] }, clsThem: { b: ['They found a brilliant sacrifice.'], x: ['They slipped here. This is your chance.'], m: ['They gave you a chance here.'] },
  sumB: ['You played a brilliant move. Let us look at it.'], sumGood: ['Clean game. Here are the moments that mattered.'], sumBad: ['Let us see where this one turned.'], scanGame: ['Give me a moment. I am going through your game.'],
  learned: ['Here is what I take from this game into your training.'], similar: ['Now some new ones with the same idea.'], ownGame: ['First, positions from your own games.'],
  rushed: ['You moved very fast here. Count to five first.'], better: ['This was the move.'],
  gameW: ['You won this one. Here is where it could have been easier.'], gameL: ['Let us see where this one turned.'], gameD: ['A draw. Here is where you could have had more.'], gameClean: ['A clean game. No big mistakes.'], gameEnd: ['Now you find the better moves.'],
  review: ['This is from your own game. Find a better move.'], reviewOk: ['Much better.'], reviewNo: ['That is not better. What do they do next?'],
  checking: ['Give me a second to check that.'],
  // Playing against the coach
  playStart: ['Let us play. I will stop you if something goes wrong.'], playGood: ['Good move.'], playBest: ['That is the best move.'], playOops: ['Careful. Want to take that back?'], playWon: ['Checkmate. Well played.'], playLost: ['I got you this time. Let us look at it later.'], playDraw: ['A draw. Fair enough.'], playBetter: ['You came out ahead. Well played.'], playWorse: ['You ended up worse here. Try it once more.'], playEven: ['Even position. That is fine.'],
  // Openings and endgames
  undone: ['Taken back. Try something else.'], follow: ['Follow the arrow for now.'],
  drill: ['Play your side from memory.'], drillNo: ['Not in this line. Try again.'], drillHelp: ['The lit piece moves.'], drillClean: ['Clean run. Three of those on different days and you own it.'], drillKnown: ['You know this line.'], drillDone: ['You got there. One more time without help.'], lineDone: ['That is the whole line. Now try it from memory.'], use: ['When they leave the line, follow the plan.'],
  goal: { mate: 'Checkmate them.', promote: 'Make a new queen.', promoteSafe: 'Make a queen and keep it.', hold: 'Do not lose. Hold the draw.' }, endWon: ['Done. That is how it goes.'], endLost: ['Not this time. Try again.'],
  // Habits seen in your games
  rush: 'You lose points on fast moves. Slow down when something can be taken.', late: 'You run short of time. Spend it earlier, on the big moments.', thrown: 'You reach winning positions and let them go. Trade pieces when ahead.', trendUp: { hang: 'You are leaving far fewer pieces loose. That is the biggest step there is.' },
  noGames: ['Play a rapid game on Chess.com and I will look at it for you.'], analyzing: ['I am looking through your games.'],
  hello: ['I am your coach. First, what is your goal?'], place: ['Ten quick puzzles, so I know where you are. Skip what you do not see.'], ready: ['Good. I know where to start.'],
};
// One spoken line per opening: what it is for.
export const IDEAS = {
  italian: 'Develop fast, point the bishop at f7, and castle early.', friedliver: 'If they take back with the knight, you break through on f7.', london: 'The same solid setup in almost every game.', qg: 'Offer a side pawn to pull their center pawn away.', caro: 'Challenge the center and stay solid.', scandi: 'Hit their center pawn on move one.', e5black: 'Develop like they do, castle, and watch f7.', scholar: 'Stop the early queen attack, and win time by chasing her.', qgd: 'A solid wall that works against almost anything.', vienna: 'Knight first, then push the f pawn.', twoknightsb: 'When the knight jumps at f7, block with the d pawn.', ruy: 'Press the knight that guards their center pawn.', ruyb: 'Question the bishop, hold your center, and castle.', scotch: 'Open the center right away.', scotchb: 'Develop with tempo and hit their center pawn.', alapin: 'Build a full center with two pawns side by side.', frenchadv: 'Take space, then guard your d pawn.', caroadv: 'Take space and develop quietly behind it.', philidorw: 'They play passively, so take the whole center.', londonkid: 'The same London setup against their corner bishop.', viennab: 'When they push the f pawn, strike back in the center.', londonb: 'Hit their center and bring the queen to b6.', englishb: 'Take the center yourself, then push the d pawn.', qgdexch: 'Trade in the center, castle, then push on the queenside.', italian2: 'Guard your center pawn, castle, and build slowly.',
};
// One line per puzzle idea, said after you solve it.
export const TIPS = {
  fork: 'That is a fork. One piece hits two things, and they can save only one.', pin: 'That is a pin. The piece cannot move without losing something bigger.', skewer: 'That is a skewer. The big piece moves, and you take what was behind it.', discoveredAttack: 'A discovered attack. One piece moves and the one behind it strikes.', discoveredCheck: 'A discovered check. The piece that moved gets a free hit.', doubleCheck: 'Double check. Only the king can move.', hangingPiece: 'Nobody was guarding it. Free piece.', backRankMate: 'Back rank mate. The king was stuck behind its own pawns.', mateIn1: 'Checkmate. Always look at every check.', mateIn2: 'A check, then mate. The king never got out.', mateIn3: 'Every move was forcing. That is how long mates work.', smotheredMate: 'Smothered mate. The king was boxed in by its own pieces.', capturingDefender: 'You took the guard, so what it guarded fell.', deflection: 'You pulled a defender off its job.', attraction: 'You dragged a piece onto a bad square.', trappedPiece: 'That piece had nowhere to go.', intermezzo: 'A stronger move first, then the recapture.', xRayAttack: 'Your piece worked right through another one.', interference: 'You cut the line between two of their pieces.', clearance: 'You moved out of the way so another piece could strike.', quietMove: 'No check, no capture, and still no answer to it.', promotion: 'A new queen decides the game.', advancedPawn: 'A pawn that far up ties everything down.', sacrifice: 'You gave something up to get more back.', attackingF2F7: 'That square is guarded only by the king.', exposedKing: 'No cover for the king means free checks for you.', kingsideAttack: 'More attackers than defenders. That is an attack.', defensiveMove: 'You stopped their threat first. Good.', zugzwang: 'Any move they make loses.',
};
