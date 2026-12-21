// Board lessons: what the coach shows for each lesson. f = position, s = what he says, a = arrows (g yours, r theirs, y square), l = last move, q = accepted answers, y = said after the right answer.
export const DEMOS = {
  t1: [
    {"f":"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1","s":"A pawn is worth one. Knights and bishops are worth three each.","a":["e2y","g1y","f1y"]},
    {"f":"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1","s":"A rook is worth five. The queen is worth nine, so guard her well.","a":["a1y","h1y","d1y"]},
    {"f":"r2r2k1/pp3ppp/2p1b3/6B1/8/2P5/PP3PPP/R3R1K1 w - - 0 20","s":"Your bishop can take this rook. You would give three and get five.","a":["g5d8g","a8d8r"]},
    {"f":"3r2k1/pp3ppp/2p1b3/8/8/2P5/PP3PPP/R3R1K1 w - - 0 21","s":"Black takes back, but you are two points ahead from that trade.","a":["d8y"],"l":"a8d8"},
    {"f":"6k1/pp3ppp/2p5/2n1p2r/8/4B3/P3BPPP/6K1 w - - 0 20","s":"Your turn. Two Black pieces are free. Take the one worth more.","q":["e2h5"],"y":"A free rook is five points. The knight was only three."},
    {"f":"3r1rk1/pp3ppp/2n1p3/3q4/8/2N5/PP3PPP/R2Q1RK1 w - - 0 20","s":"The Black queen is under attack. Take her, and give up as little as you can.","q":["c3d5"],"y":"A knight for a queen is a wonderful trade."}
  ],
  t2: [
    {"f":"4r1k1/ppp2ppp/8/1B6/8/2N5/PPP2PPP/R3K2R w KQ - 0 20","s":"The rook gives check to the White king. White has three kinds of answer.","a":["e8e1r"]},
    {"f":"4r1k1/ppp2ppp/8/1B6/8/2N5/PPP2PPP/R3K2R w KQ - 0 20","s":"First, look at taking the checking piece. Your bishop can do it.","a":["b5e8g"]},
    {"f":"4r1k1/ppp2ppp/8/1B6/8/2N5/PPP2PPP/R3K2R w KQ - 0 20","s":"Second, put a piece in the way. The bishop or the knight can block.","a":["b5e2g","c3e2g"]},
    {"f":"4r1k1/ppp2ppp/8/1B6/8/2N5/PPP2PPP/R3K2R w KQ - 0 20","s":"Third, step away with the king. Here that leaves the rook alive.","a":["e1f1g","e1d1g","e1d2g"]},
    {"f":"4B1k1/ppp2ppp/8/8/8/2N5/PPP2PPP/R3K2R b KQ - 0 20","s":"Taking was best. The check is gone, and you won a whole rook.","a":["e8y"],"l":"b5e8"},
    {"f":"r1b1kb1r/pppp1ppp/5n2/8/3qP3/2N2B2/PPnB1PPP/R2QK2R w KQkq - 0 10","s":"Your turn. You are White and in check. Find the best of the three answers.","l":"b4c2","q":["d1c2"],"y":"The queen takes the knight. The check is over, and you won a piece."}
  ],
  t3: [
    {"f":"rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3","s":"Black just moved the queen to h4. Ask yourself, is she safe there?","a":["h4y"],"l":"d8h4"},
    {"f":"rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3","s":"Your knight attacks her, and nothing protects her. She is hanging.","a":["f3h4g"],"l":"d8h4"},
    {"f":"rnb1kbnr/pppp1ppp/8/4p3/4P2N/8/PPPP1PPP/RNBQKB1R b KQkq - 0 3","s":"You take a queen for free. Many games are decided just like this.","a":["h4y"],"l":"f3h4"},
    {"f":"rnbqkbnr/ppp2ppp/3p4/4p1N1/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 1 3","s":"Check your own moves too. This White knight jumped right in front of the queen.","a":["d8g5r"],"l":"f3g5"},
    {"f":"r1bqkb1r/ppp2ppp/2np1n2/8/3QP3/2N5/PPP2PPP/R1B1KB1R b KQkq - 0 6","s":"Your turn. You are Black. Is anything in the White camp hanging?","q":["c6d4"],"y":"The knight takes a free queen. Look for this on every single move."},
    {"f":"r1bq1rk1/2p1bppp/p2p1n2/np6/4P3/1B1P1N2/PPPB1PPP/R2Q1RK1 w - - 0 12","s":"You are White. One Black piece has no defender. Find it and take it.","q":["d2a5"],"y":"The bishop takes the lonely knight. Pieces on the edge are easy to forget."}
  ],
  t4: [
    {"f":"3r2k1/pp3ppp/8/3n4/8/5B2/PP3PPP/3R2K1 w - - 0 20","s":"Can White win the knight on d5? Count your attackers first. There are two.","a":["f3d5g","d1d5g"]},
    {"f":"3r2k1/pp3ppp/8/3n4/8/5B2/PP3PPP/3R2K1 w - - 0 20","s":"Now count the defenders. Only the rook protects it. Two against one.","a":["d8d5r"]},
    {"f":"3r2k1/pp3ppp/8/3B4/8/8/PP3PPP/3R2K1 b - - 0 20","s":"Take with the cheaper piece first. A bishop is worth less than a rook.","a":["d1d5g","d8d5r"],"l":"f3d5"},
    {"f":"6k1/pp3ppp/8/3R4/8/8/PP3PPP/6K1 b - - 0 21","s":"If Black takes back, your rook takes too. You finish a whole rook ahead.","a":["d5y"],"l":"d1d5"},
    {"f":"3rr1k1/pp3ppp/2p5/3n4/4n3/1N3B2/PP3PPP/3RR1K1 w - - 0 20","s":"Your turn. Two knights are attacked. Count the defenders, then take the one that falls.","q":["f3e4","e1e4"],"y":"Two attackers beat one defender, so the knight on e4 falls."},
    {"f":"r2q1rk1/pp1bbppp/2p5/3n4/4P3/2N2B2/PP3PPP/R1BQ1RK1 w - - 0 20","s":"Several White pieces can capture on d5. Which one should go first?","q":["e4d5"],"y":"The pawn goes first. It risks one point to win three."}
  ],
  t5: [
    {"f":"3r2k1/p4ppp/8/8/8/8/5PPP/R5K1 w - - 0 20","s":"The pawn on a7 looks free. Your rook wants to grab it.","a":["a1a7g"]},
    {"f":"3r2k1/R4ppp/8/8/8/8/5PPP/6K1 b - - 0 20","s":"Before you move, picture the board after. What checks would Black have?","a":["d8d1r"],"l":"a1a7"},
    {"f":"6k1/R4ppp/8/8/8/8/5PPP/3r2K1 w - - 1 21","s":"Rook to d1 is checkmate. One quick look would have saved the game.","a":["d1g1r"],"l":"d8d1"},
    {"f":"3r2k1/p4ppp/8/8/8/7P/5PP1/R5K1 b - - 0 20","s":"So make the safe move first. Now your king has a way out on h2.","a":["h2y"],"l":"h2h3"},
    {"f":"3r2k1/1b3ppp/p7/8/4B3/8/5PPP/1R4K1 w - - 0 20","s":"Your turn. Two pieces can take on b7. Picture what Black does next, then choose.","q":["e4b7"],"y":"The bishop takes, and your rook stays home to guard the back row."}
  ],
  t6: [
    {"f":"r1q2rk1/ppp2ppp/8/b6n/8/2P2N2/PP3PPP/R1BQ1RK1 w - - 0 20","s":"Two Black pieces have no defender, the bishop and the knight. That is your signal.","a":["a5y","h5y"]},
    {"f":"r1q2rk1/ppp2ppp/8/b6n/8/2P2N2/PP3PPP/R1BQ1RK1 w - - 0 20","s":"Look for one move that attacks both. The queen goes to d5.","a":["d1d5g"]},
    {"f":"r1q2rk1/ppp2ppp/8/b2Q3n/8/2P2N2/PP3PPP/R1B2RK1 b - - 1 20","s":"Now she looks left at the bishop and right at the knight.","a":["d5a5g","d5h5g"],"l":"d1d5"},
    {"f":"r1q2rk1/ppp2ppp/5n2/Q7/8/2P2N2/PP3PPP/R1B2RK1 b - - 0 21","s":"The knight ran away, so you take the bishop. Black could not save both.","a":["a5y"],"l":"d5a5"},
    {"f":"rnbqkb1r/pp2pppp/3p4/2p5/4n3/2P2N2/PP1PBPPP/RNBQK2R w KQkq - 0 5","s":"Your turn. Black grabbed a pawn, and that knight has no defender. Punish it.","l":"f6e4","q":["d1a4"],"y":"The queen checks from a4 and also hits the knight. It falls next."},
    {"f":"r2qk2r/pp2bpp1/2n4p/1BP1P3/3pN1b1/5N2/PP3PPP/R2QK2R b KQkq - 1 12","s":"You are Black. A White bishop has no defender. Hit it and something else together.","l":"c3e4","q":["d8a5"],"y":"The queen gives check from a5, and the loose bishop is next."}
  ],
  t7: [
    {"f":"r4rk1/ppb2ppp/2pq4/8/3P4/2N1B3/PPP2PPP/R2Q1RK1 w - - 1 21","s":"Black just moved the queen to d6. Before your own plan, ask what she wants.","a":["d6y"],"l":"d8d6"},
    {"f":"r4rk1/ppb2ppp/2pq4/8/3P4/2N1B3/PPP2PPP/R2Q1RK1 w - - 1 21","s":"She looks straight at h2, and the bishop behind her helps.","a":["d6h2r"],"l":"d8d6"},
    {"f":"r4rk1/ppb2ppp/2p5/8/3P4/P1N1B3/1PP2PPq/R2Q1RK1 w - - 0 22","s":"If White ignores it, queen takes h2 is checkmate.","a":["h2g1r"],"l":"d6h2"},
    {"f":"r4rk1/ppb2ppp/2pq4/8/3P4/2N1B1P1/PPP2P1P/R2Q1RK1 b - - 0 21","s":"But White noticed. The pawn steps to g3 and shuts the line.","a":["g3y"],"l":"g2g3"},
    {"f":"r4rk1/ppp2ppp/8/8/2Q5/5pPq/PP3P1P/3RR1K1 w - - 3 22","s":"Your turn. Black just moved the queen to h3. Find her threat, then stop it.","l":"d7h3","q":["c4f1"],"y":"She wanted mate on g2. Your queen on f1 guards that square just in time."}
  ],
  t8: [
    {"f":"rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","s":"White can give a check with the bishop here. Is it useful?","a":["f1b5g"],"l":"d7d5"},
    {"f":"rnbqkbnr/pp2pppp/2p5/1B1p4/4P3/8/PPPP1PPP/RNBQK1NR w KQkq - 0 3","s":"No. Black blocks with a pawn, and now your bishop must run away.","a":["c6b5r"],"l":"c7c6"},
    {"f":"6k1/pp3p1p/2p3pB/8/4Q3/8/Pq3PPP/6K1 w - - 0 20","s":"Now look here. Queen takes g6 is check, but a pawn just takes her.","a":["e4g6g","h7g6r"]},
    {"f":"4Q1k1/pp3p1p/2p3pB/8/8/8/Pq3PPP/6K1 b - - 1 20","s":"Queen to e8 is the good check. The bishop helps, and it is mate.","a":["e8g8g","h6g7g","h6f8g"],"l":"e4e8"},
    {"f":"3r4/1pp2k1p/p4n1Q/3q1p2/5P2/P7/6RP/4R2K w - - 4 42","s":"Your turn. White has many checks. Only one of them ends the game.","l":"d4d5","q":["h6g7"],"y":"Queen to g7 is mate. Every other check just chases the king around."}
  ],
  t9: [
    {"f":"6k1/pb3ppp/1p6/8/8/8/r4PPP/3R2K1 w - - 0 20","s":"The Black king hides behind three pawns. They look safe, but they are also a wall.","a":["f7y","g7y","h7y"]},
    {"f":"6k1/pb3ppp/1p6/8/8/8/r4PPP/3R2K1 w - - 0 20","s":"Nothing guards the last row, so the rook goes all the way to d8.","a":["d1d8g"]},
    {"f":"3R2k1/pb3ppp/1p6/8/8/8/r4PPP/6K1 b - - 1 20","s":"Check, and the king has nowhere to go. That is the back rank mate.","a":["d8g8g"],"l":"d1d8"},
    {"f":"6k1/pb3pp1/1p5p/8/8/8/r4PPP/3R2K1 w - - 0 21","s":"One small pawn move opens a door. Now the king could step out to h7.","a":["h7y"],"l":"h7h6"},
    {"f":"3r2k1/5ppp/7q/1B2p3/4Pn1P/1bP1N3/1P1R1PP1/2K5 w - - 1 27","s":"Your turn. White to move. Is the last row really protected?","l":"g6f4","q":["d2d8"],"y":"The rook takes on d8 with mate. The pawns lock their own king in."},
    {"f":"1r5k/p5pp/5p2/3Qp3/8/8/1q4PP/3R2K1 w - - 2 28","s":"Black guards the last row once. Break through and mate in two.","l":"g8h8","q":["d5d8"],"y":"Black must take the queen, then your rook takes back with mate."}
  ],
  t10: [
    {"f":"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1","s":"At the start, only the king protects the pawn on f7. That makes it weak.","a":["e8f7r"]},
    {"f":"r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4","s":"So White aims two pieces at it. The bishop and the knight both hit f7.","a":["c4f7g","g5f7g"],"l":"f3g5"},
    {"f":"r1bqkb1r/pppp1Np1/2n2n1p/4p3/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 0 5","s":"If Black is careless, the knight takes and attacks the queen and the rook.","a":["f7d8g","f7h8g"],"l":"g5f7"},
    {"f":"r1bqkb1r/ppp2ppp/2n2n2/3pp1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 0 5","s":"The best defense is pawn to d5. It closes the road to f7.","a":["d5c4g"],"l":"d7d5"},
    {"f":"rn1qkb1r/p4ppp/4p3/1b2N3/4n3/5Q2/3P1PPP/RNB2RK1 w kq - 0 12","s":"Your turn. White has two pieces pointing at the weak pawn. Finish it.","l":"d7b5","q":["f3f7"],"y":"The queen takes on f7, and the knight protects her. Checkmate."},
    {"f":"r1b2rk1/pp1p1ppp/4pq2/8/2PNn3/2PBP3/P4PPP/R2QK2R b KQ - 1 11","s":"Now you are Black. White has the same weak spot on f2.","l":"f1d3","q":["f6f2"],"y":"The queen takes on f2 with mate. The knight stands behind her."}
  ],
  t11: [
    {"f":"rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2","s":"White brings the queen out early. She attacks e5 and looks at f7.","a":["h5e5r","h5f7r"],"l":"d1h5"},
    {"f":"r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3","s":"Stay calm and develop. The knight on c6 protects the pawn.","a":["c6e5g"],"l":"b8c6"},
    {"f":"r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3","s":"The bishop joins in. Now the threat is queen takes f7, checkmate.","a":["h5f7r","c4f7r"],"l":"f1c4"},
    {"f":"r1bqkbnr/pppp1p1p/2n3p1/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4","s":"Pawn to g6 blocks the queen and attacks her. The threat is gone.","a":["g6h5g"],"l":"g7g6"},
    {"f":"r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4","s":"Your turn as White. This time Black forgot about the threat. Finish the game.","l":"g8f6","q":["h5f7"],"y":"Queen takes f7 is mate. That is what you must never allow as Black."},
    {"f":"rnbqk1nr/pppp1ppp/8/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3","s":"Now you are Black. Guard f7, and do not lose the pawn on e5.","l":"d1h5","q":["d8e7","d8f6"],"y":"The queen protects both pawns at once, and White has nothing."}
  ],
  t12: [
    {"f":"5rk1/5p1p/p3pPpQ/1p6/8/8/qP3PPP/6K1 w - - 0 20","s":"White has a queen check on g7. Test it with three questions.","a":["h6g7g"]},
    {"f":"5rk1/5pQp/p3pPp1/1p6/8/8/qP3PPP/6K1 b - - 1 20","s":"Can the king capture her? No, your pawn protects the queen.","a":["f6g7g"],"l":"h6g7"},
    {"f":"5rk1/5pQp/p3pPp1/1p6/8/8/qP3PPP/6K1 b - - 1 20","s":"Can Black block? No, the queen stands right beside the king.","a":["g7g8g"],"l":"h6g7"},
    {"f":"5rk1/5pQp/p3pPp1/1p6/8/8/qP3PPP/6K1 b - - 1 20","s":"Can the king run? No, the queen covers h8 too. So it is mate.","a":["g7h8g"],"l":"h6g7"},
    {"f":"5rk1/5ppp/1Q6/4P3/5q2/8/PPPR3P/3K4 b - - 0 26","s":"Your turn. You are Black. Try each check and ask the three questions.","l":"c1d1","q":["f4f1"],"y":"The queen checks on f1. The king cannot capture, block or run. Mate."},
    {"f":"6k1/pp4rp/2p1P3/3p4/4qQ2/8/PP2N1P1/4R1K1 b - - 0 32","s":"Black again. One capture ends the game at once.","l":"h6f4","q":["e4g2"],"y":"The queen takes on g2, and the rook protects her. Checkmate."}
  ],
  t13: [
    {"f":"4rr1k/1p4pp/p1pp1p2/4pP2/8/1BPP1R1Q/Pq4PK/8 w - - 0 33","s":"To find mate in two, start with every check. The queen can take on h7.","a":["h3h7g"],"l":"c1b2"},
    {"f":"4rr1k/1p4pQ/p1pp1p2/4pP2/8/1BPP1R2/Pq4PK/8 b - - 0 33","s":"You give up the queen, but look. Black has only one legal move.","a":["h8h7r"],"l":"h3h7"},
    {"f":"4rr2/1p4pk/p1pp1p2/4pP2/8/1BPP1R2/Pq4PK/8 w - - 0 34","s":"The king takes. Now your rook has an open road to h3.","a":["f3h3g"],"l":"h8h7"},
    {"f":"4rr2/1p4pk/p1pp1p2/4pP2/8/1BPP3R/Pq4PK/8 b - - 1 34","s":"Check again, and there is no escape. Mate in two.","a":["h3h7g"],"l":"f3h3"},
    {"f":"7k/3p3p/p3p3/1p1n1r1N/5P2/1P3K2/P1R5/8 w - - 4 38","s":"Your turn. White has mate in two. Start with a check.","l":"f8f5","q":["c2c8"],"y":"Black can only block with the rook. You take it, and that is mate."},
    {"f":"8/8/R7/p1r2pkp/8/6P1/5PK1/8 w - - 2 42","s":"Another one for White. Which check drives the king onto a worse square?","l":"b5c5","q":["f2f4"],"y":"The king must go to g4, and then your rook takes on g6 with mate."}
  ],
  t14: [
    {"f":"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1","s":"First, put a pawn in the center. That gives your pieces room.","a":["e2e4g","d2d4g"]},
    {"f":"rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","s":"Next, bring the knights toward the center.","a":["g1f3g","b1c3g"],"l":"e7e5"},
    {"f":"r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3","s":"Then the bishops. Try not to move the same piece twice.","a":["f1c4g","f1b5g"],"l":"b8c6"},
    {"f":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","s":"Now you are ready to castle. After three good moves, everything is easy.","a":["e1g1g"],"l":"f8c5"},
    {"f":"r2qkbnr/ppp1pppp/2npb3/8/3PP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 2 4","s":"Your turn. White owns the center. Use it to win a piece.","l":"c8e6","q":["d4d5"],"y":"The center pawn attacks the knight and the bishop. Black can save only one."}
  ],
  t15: [
    {"f":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","s":"The path between king and rook is empty, so White can castle.","a":["e1g1g"],"l":"f8c5"},
    {"f":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4","s":"One move does two jobs. The king is tucked away, and the rook wakes up.","a":["g1y","f1y"],"l":"e1g1"},
    {"f":"4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16","s":"Here Black never castled. The king is stuck in the middle. Watch what happens.","a":["e8y"]},
    {"f":"1Q2kb1r/p2n1ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 b k - 2 16","s":"White gives up the queen with check. The knight has to take her.","a":["d7b8r"],"l":"b3b8"},
    {"f":"1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17","s":"Now the middle is open, and rook to d8 is mate.","a":["d8e8g","g5d8g"],"l":"d1d8"},
    {"f":"2kr1bnr/pp3ppp/8/8/1P2B1b1/8/1PP2P1P/RNB1K1NR b KQ - 0 11","s":"You are Black, and the White king is still in the middle. Punish it.","l":"a3b4","q":["d8d1"],"y":"The rook drops to d1 with mate. A castled king would have been safer."}
  ],
  t16: [
    {"f":"rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3","s":"Black brought the queen out on move two. She looks strong, but watch.","a":["d5y"],"l":"d8d5"},
    {"f":"rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 3","s":"White develops a knight and attacks her. She has to move again.","a":["c3d5g"],"l":"b1c3"},
    {"f":"rnb1kbnr/ppp1pppp/8/4q3/8/2N5/PPPPBPPP/R1BQK1NR b KQkq - 3 4","s":"She gives a check, and White simply develops a bishop.","a":["e2y"],"l":"f1e2"},
    {"f":"rn2kbnr/ppp1pppp/8/4q3/3P2b1/2N5/PPP1BPPP/R1BQK1NR b KQkq - 0 5","s":"Now a pawn chases her too. White gets free moves while she runs.","a":["d4e5g"],"l":"d2d4"},
    {"f":"rnb1kbnr/ppp1pppp/2q5/8/8/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 4","s":"Your turn. The queen picked a bad square. Develop a piece and win her.","l":"d5c6","q":["f1b5"],"y":"The bishop attacks her, and she cannot escape, because her king is behind her."}
  ],
  t17: [
    {"f":"6k1/pb3ppp/1p6/8/3r4/5N2/PP3PPP/4R1K1 w - - 0 21","s":"Black just took your bishop. In a fast game, your hand takes back at once.","a":["f3d4g"],"l":"d8d4"},
    {"f":"6k1/pb3ppp/1p6/8/3r4/5N2/PP3PPP/4R1K1 w - - 0 21","s":"With time on the clock you stop and look at every check first.","a":["e1e8g"],"l":"d8d4"},
    {"f":"4R1k1/pb3ppp/1p6/8/3r4/5N2/PP3PPP/6K1 b - - 1 21","s":"Rook to e8 is checkmate. A few extra seconds won the game.","a":["e8g8g"],"l":"e1e8"},
    {"f":"6k1/pb3ppp/1p6/8/3r4/5N2/PP3PPP/4R1K1 w - - 0 21","s":"So choose games of fifteen minutes or more, with extra seconds added every move.","l":"d8d4"},
    {"f":"r1b2rk1/pp3pp1/2nbpq1p/8/4Q3/2pB1N2/PP3PPP/R1B2RK1 w - - 0 13","s":"Black just took on c3. Go slowly. Is there something better than taking back?","l":"d4c3","q":["e4h7"],"y":"The queen goes to h7 with mate. A slow look beats a fast hand."}
  ],
  t18: [
    {"f":"r4rk1/ppp2ppp/8/3q1N2/8/8/PPQ2PPP/R4RK1 w - - 0 20","s":"The Black king and queen are both one knight jump away from e7.","a":["g8y","d5y","e7y"]},
    {"f":"r4rk1/ppp2ppp/8/3q1N2/8/8/PPQ2PPP/R4RK1 w - - 0 20","s":"Your knight can land there right now.","a":["f5e7g"]},
    {"f":"r4rk1/ppp1Nppp/8/3q4/8/8/PPQ2PPP/R4RK1 b - - 1 20","s":"It checks the king and attacks the queen. Nobody can block a knight.","a":["e7g8g","e7d5g"],"l":"f5e7"},
    {"f":"r4r1k/ppp2ppp/8/3N4/8/8/PPQ2PPP/R4RK1 b - - 0 21","s":"The king has to move, so the knight takes the queen.","a":["d5y"],"l":"e7d5"},
    {"f":"4k3/8/4b3/p2pQ3/1p1P3n/P7/1P6/6K1 b - - 2 54","s":"Your turn. You are Black. Find the jump that hits the king and the queen.","l":"g7e5","q":["h4f3"],"y":"The knight checks from f3, and the queen on e5 falls next."},
    {"f":"7k/6pb/p1nr4/1p1p1pNP/1Pn5/1R2P1P1/5PK1/7R w - - 12 42","s":"You are White. Look for a jump that hits the king and a rook.","l":"g8h8","q":["g5f7"],"y":"The knight checks from f7, then takes the rook on d6."}
  ],
  t19: [
    {"f":"r1bq1rk1/ppp2ppp/3b1n2/8/3PP3/2N2N2/PP3PPP/R1BQ1RK1 w - - 0 20","s":"The Black bishop and knight stand near your pawn. One step can hit both.","a":["e4e5g"]},
    {"f":"r1bq1rk1/ppp2ppp/3b1n2/4P3/3P4/2N2N2/PP3PPP/R1BQ1RK1 b - - 0 20","s":"The pawn attacks the bishop and the knight. Black can save only one.","a":["e5d6g","e5f6g"],"l":"e4e5"},
    {"f":"r2q1rk1/pp2bppp/4p3/8/b7/3B4/PP2QPPP/2R2RK1 w - - 0 20","s":"A queen can do it too. Here the bishop on a4 has no defender.","a":["e2e4g","a4y"]},
    {"f":"r2q1rk1/pp2bppp/4p3/8/b3Q3/3B4/PP3PPP/2R2RK1 b - - 1 20","s":"From e4 she threatens mate on h7 and also attacks the bishop.","a":["e4h7g","e4a4g"],"l":"e2e4"},
    {"f":"r1bqkb1r/pppp1ppp/2n5/4p3/2B1N3/5N2/PPPP1PPP/R1BQK2R b KQkq - 0 5","s":"Your turn. You are Black. Find one pawn move that attacks two pieces.","l":"c3e4","q":["d7d5"],"y":"The pawn on d5 hits the bishop and the knight. You win your piece back."},
    {"f":"r4r2/pp2ppkp/2p3p1/8/N1P3n1/1P2PKP1/P4P1q/R2Q1R2 w - - 0 17","s":"You are White. Find a queen check that also attacks a loose piece.","l":"g8g7","q":["d1d4"],"y":"The queen checks from d4, and the knight on g4 is lost."}
  ],
  t20: [
    {"f":"r3k2r/ppp2ppp/3p4/4n3/8/8/PPP2PPP/R3R1K1 w kq - 0 14","s":"Your rook, the knight and the Black king stand on one line. The knight is pinned.","a":["e1e8g"]},
    {"f":"r3k2r/ppp2ppp/3p4/4n3/8/8/PPP2PPP/R3R1K1 w kq - 0 14","s":"If the knight moved, its own king would be in check. So it is stuck.","a":["e5y","e8y"]},
    {"f":"r3k2r/ppp2ppp/3p4/4n3/5P2/8/PPP3PP/R3R1K1 b kq - 0 14","s":"When a piece is stuck, attack it again. A pawn is perfect for that.","a":["f4e5g"],"l":"f2f4"},
    {"f":"r4rk1/ppp2ppp/3p4/4P3/8/8/PPP3PP/R3R1K1 b - - 0 15","s":"Black castles, but it is too late. The pawn takes the knight.","a":["e5y"],"l":"f4e5"},
    {"f":"4b3/5k1p/4r1p1/3Qp3/P7/1P4P1/4PPKP/8 b - - 0 35","s":"Your turn. You are Black. The White queen and king share a diagonal. Use it.","l":"a2a4","q":["e8c6"],"y":"The bishop pins the queen to her king. She cannot escape."},
    {"f":"4n1k1/2q2ppp/1pPbp3/pB6/P2QPP2/6P1/1B5P/6K1 b - - 0 27","s":"Black again. Find the move that pins the queen.","l":"e3e4","q":["d6c5"],"y":"The bishop goes to c5, and the queen is stuck in front of her king."}
  ],
  t21: [
    {"f":"rnbqkb1r/ppp2ppp/4pn2/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR b KQkq - 3 4","s":"Your bishop attacks the knight, and the Black queen stands behind it.","a":["g5d8g"],"l":"c1g5"},
    {"f":"rnbBkb1r/ppp2ppp/4p3/3p4/2PPn3/2N5/PP2PPPP/R2QKBNR b KQkq - 0 5","s":"The knight may move. But if it does, your bishop takes the queen.","a":["d8y"],"l":"g5d8"},
    {"f":"rnbqk2r/ppp1bppp/4pn2/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR w KQkq - 4 5","s":"So Black breaks the pin. The bishop steps in front of the queen.","a":["e7y"],"l":"f8e7"},
    {"f":"rnbqkb1r/ppp2pp1/4pn1p/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR w KQkq - 0 5","s":"Another way is to chase the bishop with a pawn.","a":["h6g5r"],"l":"h7h6"},
    {"f":"r4rk1/1ppq1ppp/p1nb4/8/B2P4/5N2/PP3PPP/R2Q1RK1 w - - 0 20","s":"Your turn. The knight on c6 is pinned to the queen. Attack it again.","q":["d4d5"],"y":"The pawn hits the pinned knight. If it runs, the queen is lost."},
    {"f":"rn1q2k1/ppp1r1pp/8/5p2/3P4/2P5/PP3PPP/R1BQ1RK1 w - - 0 20","s":"Find a bishop move that pins the rook to the queen.","q":["c1g5"],"y":"If the rook leaves, you take the queen. So you win a rook for a bishop."}
  ],
  t22: [
    {"f":"r1b1k2r/1p2bppp/p7/8/8/2N5/PPP2PPP/R1B1R1K1 w kq - 0 14","s":"The bishop on e7 is pinned to its king. It cannot run away.","a":["e1e8g"]},
    {"f":"r1b1k2r/1p2bppp/p7/8/8/2N5/PPP2PPP/R1B1R1K1 w kq - 0 14","s":"You have one attacker, and only the king defends. So add another attacker.","a":["e1e7g","e8e7r","c3d5g"]},
    {"f":"r1b1k2r/1p2bppp/p7/3N4/8/8/PPP2PPP/R1B1R1K1 b kq - 1 14","s":"The knight joins in. Now it is two attackers against one defender.","a":["e1e7g","d5e7g"],"l":"c3d5"},
    {"f":"r1b2rk1/1p2Nppp/p7/8/8/8/PPP2PPP/R1B1R1K1 b - - 0 15","s":"Black castles out of the pin, but the bishop still falls.","a":["e7g8g"],"l":"d5e7"},
    {"f":"4k2r/ppp2pp1/4b2p/8/2N2P2/8/PPP3PP/R3R1K1 w k - 0 16","s":"Your turn. The bishop on e6 is pinned. Add the cheapest attacker you have.","q":["f4f5"],"y":"The pawn attacks it, and the bishop cannot move. You win a piece."},
    {"f":"4rr1k/pp5p/2p2n2/8/6P1/1P6/PB3P1P/5RK1 w - - 0 20","s":"This knight is pinned along the long diagonal. Pile up on it.","q":["g4g5"],"y":"The pawn hits the frozen knight, and it cannot step away."}
  ],
  t23: [
    {"f":"7r/pp3p2/4p1p1/4k2p/8/1P5P/P1P2PP1/2B3K1 w - - 0 20","s":"The Black king and rook stand on the same diagonal. That is your signal.","a":["e5y","h8y"]},
    {"f":"7r/pp3p2/4p1p1/4k2p/8/1P5P/P1P2PP1/2B3K1 w - - 0 20","s":"Your bishop can reach that diagonal with check.","a":["c1b2g"]},
    {"f":"7r/pp3p2/4p1p1/4k2p/8/1P5P/PBP2PP1/6K1 b - - 1 20","s":"The king is in front, so he has to step aside.","a":["b2h8g"],"l":"c1b2"},
    {"f":"7B/pp3p2/4p1p1/3k3p/8/1P5P/P1P2PP1/6K1 b - - 0 21","s":"And you take the rook that was hiding behind him.","a":["h8y"],"l":"b2h8"},
    {"f":"7R/5p2/1r3k2/8/5K2/8/8/8 w - - 16 68","s":"Your turn. White to move. Find the king and the piece behind him.","l":"e6b6","q":["h8h6"],"y":"The rook checks on h6. The king steps away, and you take the other rook."},
    {"f":"8/1N3ppk/P1b5/7p/8/1Q2K2P/5r2/8 b - - 2 41","s":"You are Black. Line up the White king and queen.","l":"f4e3","q":["f2f3"],"y":"The rook checks on f3. When the king moves, the queen is yours."}
  ],
  t24: [
    {"f":"r4rk1/ppp2ppp/2n5/3q4/8/3B1N2/PPP2PPP/R2Q1RK1 w - - 0 20","s":"Your bishop stands between your queen and the Black queen.","a":["d1d5g"]},
    {"f":"r4rk1/ppp2ppp/2n5/3q4/8/3B1N2/PPP2PPP/R2Q1RK1 w - - 0 20","s":"If it leaves with check, your queen attacks hers. So take on h7.","a":["d3h7g"]},
    {"f":"r4rk1/ppp2ppB/2n5/3q4/8/5N2/PPP2PPP/R2Q1RK1 b - - 0 20","s":"Black must answer the check. Meanwhile your queen is looking at d5.","a":["h7g8g","d1d5g"],"l":"d3h7"},
    {"f":"r4r2/ppp2ppk/2n5/3Q4/8/5N2/PPP2PPP/R4RK1 b - - 0 21","s":"The king takes the bishop, and you take the queen.","a":["d5y"],"l":"d1d5"},
    {"f":"4r1k1/pp2r1p1/1np4p/8/3PB3/2P5/P3R1P1/4R2K w - - 0 28","s":"Your turn. White to move. Which piece is blocking your own rook?","l":"h7h6","q":["e4h7"],"y":"The bishop leaves with check, and your rook wins the rook on e7."},
    {"f":"r4r2/p4pkp/1p3n2/3q4/3B4/5P2/1P4PP/3Q1RK1 w - - 0 22","s":"White again. Move the bishop with check and open the line for your queen.","l":"g8g7","q":["d4f6"],"y":"The king takes the bishop, and your queen takes hers."}
  ],
  t25: [
    {"f":"rnbqkb1r/pppp1ppp/5n2/4N3/8/8/PPPPQPPP/RNB1KB1R w KQkq - 2 5","s":"Your queen looks at the Black king. Only your own knight is in the way.","a":["e2e8g"],"l":"e4f6"},
    {"f":"rnbqkb1r/pppp1ppp/5n2/4N3/8/8/PPPPQPPP/RNB1KB1R w KQkq - 2 5","s":"Move the knight, and the queen gives check. So the knight can go anywhere.","a":["e5c6g"],"l":"e4f6"},
    {"f":"rnbqkb1r/pppp1ppp/2N2n2/8/8/8/PPPPQPPP/RNB1KB1R b KQkq - 3 5","s":"The queen gives check, and the knight attacks the other queen.","a":["e2e8g","c6d8g"],"l":"e5c6"},
    {"f":"rnbNk2r/ppppbppp/5n2/8/8/8/PPPPQPPP/RNB1KB1R b KQkq - 0 6","s":"Black has to stop the check, so you take the queen.","a":["d8y"],"l":"c6d8"},
    {"f":"8/1b1p4/p5kp/1p1pP3/5P2/2B4P/PPP3K1/8 b - - 2 32","s":"You are Black. Your bishop is aimed at the king through a pawn.","l":"g1g2","q":["d5d4"],"y":"The pawn steps forward with check, and it attacks the bishop on c3 too."},
    {"f":"R7/6pk/1r2pb1p/1p6/2p1P3/2P4P/1PB2KP1/8 w - - 2 41","s":"You are White. Open the line of your bishop, and hit something else.","l":"e5f6","q":["e4e5"],"y":"The pawn opens the check and attacks the bishop on f6. It is lost."}
  ],
  t26: [
    {"f":"rnbk1b1r/pp3ppp/2p5/4q3/4n3/8/PPPB1PPP/2KR1BNR w - - 0 10","s":"Your rook looks at the Black king. Your own bishop is standing in between.","a":["d1d8g"],"l":"e8d8"},
    {"f":"rnbk1b1r/pp3ppp/2p5/4q1B1/4n3/8/PPP2PPP/2KR1BNR b - - 1 10","s":"The bishop jumps to g5. Now the rook and the bishop both give check.","a":["d1d8g","g5d8g"],"l":"d2g5"},
    {"f":"rnbk1b1r/pp3ppp/2p5/4q1B1/4n3/8/PPP2PPP/2KR1BNR b - - 1 10","s":"No single move can stop two checks. The king has to run.","a":["d8c7r","d8e8r"],"l":"d2g5"},
    {"f":"rnbB1b1r/ppk2ppp/2p5/4q3/4n3/8/PPP2PPP/2KR1BNR b - - 3 11","s":"He runs to c7, and bishop to d8 is mate.","a":["d8c7g","d1d8g"],"l":"g5d8"},
    {"f":"8/6k1/4p3/2Bb2pp/1R1P4/3N1P2/6PP/r1b3K1 b - - 5 46","s":"Your turn. You are Black. Find a check from two pieces at once.","l":"f2d3","q":["c1e3"],"y":"The rook and the bishop both give check. It is mate."},
    {"f":"5r1k/1p4pp/1B6/8/1P2Q1N1/P6P/5PP1/3rn1K1 b - - 0 29","s":"Black again. Move the knight so that two pieces give check.","l":"h2h3","q":["e1f3"],"y":"The knight and the rook both check. The king is trapped, so it is mate."}
  ],
  t27: [
    {"f":"r4rk1/ppp2ppp/2n5/1B2b3/8/6P1/PPP2P1P/R1B1R1K1 w - - 0 20","s":"Your rook attacks the bishop on e5. Only the knight protects it.","a":["e1e5g","c6e5r"]},
    {"f":"r4rk1/ppp2ppp/2n5/1B2b3/8/6P1/PPP2P1P/R1B1R1K1 w - - 0 20","s":"So remove the protector. Your bishop can take that knight.","a":["b5c6g"]},
    {"f":"r4rk1/p1p2ppp/2p5/4b3/8/6P1/PPP2P1P/R1B1R1K1 w - - 0 21","s":"Black takes back, but now nobody protects the bishop.","a":["e1e5g"],"l":"b7c6"},
    {"f":"r4rk1/p1p2ppp/2p5/4R3/8/6P1/PPP2P1P/R1B3K1 b - - 0 21","s":"Your rook takes it. You won a whole piece.","a":["e5y"],"l":"e1e5"},
    {"f":"4rrk1/1p1n1ppp/p3b3/2p5/3N4/1PP2N1P/P4KP1/R2R4 w - - 0 21","s":"Your turn. White wants the knight on d7. Take its protector first.","l":"c6c5","q":["d4e6"],"y":"Now the knight on d7 has lost its guard, and your rook takes it."},
    {"f":"r4rk1/3qb1pp/p4p2/1b6/5BQ1/8/PPP2PPP/R3R1K1 w - - 4 18","s":"White to move. What protects the bishop on e7? Remove it.","l":"d8d7","q":["g4d7"],"y":"You trade queens, and then the rook takes the bishop for free."}
  ],
  t28: [
    {"f":"6k1/pb1q1ppp/1p6/8/3P4/5Q2/PP3PPP/4R1K1 w - - 0 20","s":"The Black queen has two jobs. She guards the bishop, and she guards e8.","a":["d7b7r","d7e8r"]},
    {"f":"6k1/pb1q1ppp/1p6/8/3P4/5Q2/PP3PPP/4R1K1 w - - 0 20","s":"Give her one job too many. Take the bishop.","a":["f3b7g"]},
    {"f":"6k1/pQ1q1ppp/1p6/8/3P4/8/PP3PPP/4R1K1 b - - 0 20","s":"If she takes your queen, she has to leave e8 alone.","a":["d7b7r","e1e8g"],"l":"f3b7"},
    {"f":"4R1k1/pq3ppp/1p6/8/3P4/8/PP3PPP/6K1 b - - 1 21","s":"And then rook to e8 is mate. One piece cannot do two jobs.","a":["e8g8g"],"l":"e1e8"},
    {"f":"8/8/8/8/5KPP/4Rpr1/5k2/8 b - - 0 67","s":"You are Black. The White king protects the rook on e3. Pull him away.","l":"h3h4","q":["g3g4"],"y":"If the king takes your rook, he leaves e3, and you take his rook."},
    {"f":"1R2Q3/5pk1/4p1pp/2b5/2Nq4/8/5PPP/5BK1 b - - 2 30","s":"Black to move. The king guards the bishop on f1. Drag him off.","l":"a4e8","q":["d4f2"],"y":"The king goes to the corner, and the queen takes on f1 with mate."}
  ],
  t29: [
    {"f":"6R1/kp4P1/8/3r4/8/p6P/6K1/8 w - - 0 45","s":"Your pawn wants to become a queen, but your own rook is in the way.","a":["g8y","g8a8g"],"l":"a4a3"},
    {"f":"R7/kp4P1/8/3r4/8/p6P/6K1/8 b - - 1 45","s":"So the rook gives itself up with check, and pulls the king to the corner.","a":["a8a7g","a7a8r"],"l":"g8a8"},
    {"f":"k7/1p4P1/8/3r4/8/p6P/6K1/8 w - - 0 46","s":"The king is now on the last row. That is exactly where you want him.","a":["g7g8g"],"l":"a7a8"},
    {"f":"k5Q1/1p6/8/3r4/8/p6P/6K1/8 b - - 0 46","s":"The pawn becomes a queen with check, and she attacks the rook too.","a":["g8a8g","g8d5g"],"l":"g7g8"},
    {"f":"4Rrk1/6pp/p2N4/8/P7/5n2/2r2P2/4R2K w - - 2 35","s":"Your turn. White has mate in two. Drag the king to a worse square.","l":"d2f3","q":["e8f8"],"y":"The king must take on f8, and your other rook mates on e8."},
    {"f":"7k/1p1qbp1p/p3pp2/4p3/4P2R/2P4Q/PP3PPP/3r2NK b - - 10 23","s":"You are Black. Give something up to pull the king onto g1.","l":"g4h4","q":["d1g1"],"y":"The king takes the rook, and the queen mates on d1."}
  ],
  t30: [
    {"f":"2kr3r/ppp2ppp/5n2/8/8/4B3/PPP2PPP/R4RK1 w - - 0 20","s":"The pawn on a7 looks free. Before the bishop takes it, check the way back.","a":["e3a7g"]},
    {"f":"2kr3r/B1p2ppp/1p3n2/8/8/8/PPP2PPP/R4RK1 w - - 0 21","s":"Black pushes the pawn to b6, and the door is closed.","a":["a7y","b6y"],"l":"b7b6"},
    {"f":"3r3r/Bkp2ppp/1p3n2/8/P7/8/1PP2PPP/R4RK1 w - - 1 22","s":"Now the king walks over and attacks the bishop.","a":["b7a7r"],"l":"c8b7"},
    {"f":"3r3r/k1p2ppp/1p3n2/P7/8/8/1PP2PPP/R4RK1 w - - 0 23","s":"The bishop is lost. One little pawn cost a whole piece.","a":["a7y"],"l":"b7a7"},
    {"f":"8/pp2kp1p/2p3b1/8/5PP1/1B2K3/PP6/8 w - - 1 40","s":"Your turn. White to move. The Black bishop has very few squares. Trap it.","l":"f6e7","q":["f4f5"],"y":"The pawn attacks the bishop, and every way out is covered."},
    {"f":"r1bqkbnr/2p2ppp/p2p4/1p6/3QP3/1B6/PPP2PPP/RNB1K2R b KQkq - 0 8","s":"You are Black. The White bishop is boxed in on b3. Start by chasing the queen.","l":"d1d4","q":["c7c5"],"y":"The queen must move, and then a pawn on c4 traps the bishop."}
  ],
  t31: [
    {"f":"3r3k/pp1b1Qbp/6p1/4p1N1/8/1BP5/PP4PK/2q5 w - - 0 32","s":"Black's king is stuck in the corner behind his own pieces.","a":["h7y","g7y"],"l":"e1c1"},
    {"f":"3r3k/pp1b1Qbp/6p1/4p1N1/8/1BP5/PP4PK/2q5 w - - 0 32","s":"First, queen to g8, check. It looks crazy, but watch.","a":["f7g8g"],"l":"e1c1"},
    {"f":"3r2Qk/pp1b2bp/6p1/4p1N1/8/1BP5/PP4PK/2q5 b - - 1 32","s":"The king cannot take, because our bishop guards her. So the rook must take.","a":["b3g8g","d8g8r"],"l":"f7g8"},
    {"f":"6rk/pp1b1Nbp/6p1/4p3/8/1BP5/PP4PK/2q5 b - - 1 33","s":"Now knight to f7 is checkmate. The king has no square left.","a":["f7h8g"],"l":"g5f7"},
    {"f":"6rk/1b4pp/pp5N/3p4/Pq1P4/8/4NP1P/2R3K1 w - - 0 29","s":"Your turn. Black's king has no free squares. Find the mate.","q":["h6f7"],"y":"Knight to f7. His own pieces trap the king.","l":"f8g8"},
    {"f":"8/pp5p/8/k1bQ1p2/P3n3/8/5qPP/2R3RK b - - 7 33","s":"Now you are Black. Find the first move of the same trick.","q":["f2g1"],"y":"Queen takes g1. The rook must take back, then knight to f2 is mate.","l":"e6d5"}
  ],
  t32: [
    {"f":"5rk1/p4pp1/8/5Np1/1p6/2r3P1/5PK1/5R2 w - - 0 30","s":"White has a knight and a rook close to Black's king.","a":["g8y"],"l":"b5b4"},
    {"f":"5rk1/p4pp1/8/5Np1/1p6/2r3P1/5PK1/5R2 w - - 0 30","s":"Knight to e7 is check. From there it also guards g8 and g6.","a":["f5e7g","g8y","g6y"],"l":"b5b4"},
    {"f":"5r2/p3Nppk/8/6p1/1p6/2r3P1/5PK1/5R2 w - - 2 31","s":"The king has to step to the edge. Now look at our rook.","a":["f1h1g"],"l":"g8h7"},
    {"f":"5r2/p3Nppk/8/6p1/1p6/2r3P1/5PK1/7R b - - 3 31","s":"Rook to h1, checkmate. The knight covers both ways out.","a":["h1h7g","e7g8g","e7g6g"],"l":"f1h1"},
    {"f":"5R2/1p6/p3N1pk/4p2p/3bP3/5P1P/r7/5K2 w - - 0 31","s":"Your turn. Black's king is on the edge, and your knight is ready.","q":["f8h8"],"y":"Rook to h8. The knight covers g5 and g7, so it is mate.","l":"b2a2"},
    {"f":"6rk/4R1p1/4N1Qp/3p4/3P4/4n1PK/6P1/3r4 b - - 1 39","s":"Now you are Black. Find the mate.","q":["d1h1"],"y":"Rook to h1. Your knight covers g4, so the king cannot run.","l":"d7e7"}
  ],
  t33: [
    {"f":"r6k/ppR5/5Np1/5b2/P1p5/8/1P5P/6K1 w - - 1 31","s":"Black's king is in the corner. We have a rook and a knight.","a":["h8y"],"l":"g4f5"},
    {"f":"r6k/ppR5/5Np1/5b2/P1p5/8/1P5P/6K1 w - - 1 31","s":"The knight already guards h7 and g8.","a":["f6h7g","f6g8g"],"l":"g4f5"},
    {"f":"r6k/ppR5/5Np1/5b2/P1p5/8/1P5P/6K1 w - - 1 31","s":"So the rook can go right next to the king.","a":["c7h7g"],"l":"g4f5"},
    {"f":"r6k/pp5R/5Np1/5b2/P1p5/8/1P5P/6K1 b - - 2 31","s":"Checkmate. The king cannot take the rook, because the knight protects it.","a":["f6h7g"],"l":"c7h7"},
    {"f":"8/1R3ppk/2p5/2N4p/8/5nP1/1P4r1/5R1K b - - 0 39","s":"Now you are Black. Find the same mate.","q":["g2h2"],"y":"Rook to h2. The knight protects the rook and covers g1.","l":"h2g3"},
    {"f":"3NN1k1/p3R3/1p5b/2p4p/P7/8/2Kp4/6r1 w - - 2 48","s":"Harder one. You are White. Find the first move of a mate in two.","q":["e8f6"],"y":"Knight to f6, check. Wherever the king goes, a mate comes next.","l":"g3g1"}
  ],
  t34: [
    {"f":"2kr1b1r/p2n2pp/1p3p2/2pP4/5B2/3B1P2/PP3P1P/R3K2R w KQ - 2 15","s":"Black castled long, and his own pieces stand around his king.","a":["d8y","d7y"],"l":"e8c8"},
    {"f":"2kr1b1r/p2n2pp/1p3p2/2pP4/5B2/3B1P2/PP3P1P/R3K2R w KQ - 2 15","s":"Our bishop on f4 already covers c7 and b8.","a":["f4b8g","c7y"],"l":"e8c8"},
    {"f":"2kr1b1r/p2n2pp/1p3p2/2pP4/5B2/3B1P2/PP3P1P/R3K2R w KQ - 2 15","s":"The other bishop can come from the other side.","a":["d3a6g"],"l":"e8c8"},
    {"f":"2kr1b1r/p2n2pp/Bp3p2/2pP4/5B2/5P2/PP3P1P/R3K2R b KQ - 3 15","s":"Bishop to a6, checkmate. Two crossing bishops leave no way out.","a":["a6c8g","f4b8g"],"l":"d3a6"},
    {"f":"3r3r/p2k1ppp/b1p5/8/8/b1P2N2/P2B1PPP/RK5R b - - 0 17","s":"Now you are Black. You have two bishops. Find the mate.","q":["a6d3"],"y":"Bishop to d3. Your two bishops cover every square around the king.","l":"c2c3"},
    {"f":"2kr3r/pp3p2/2pbppb1/8/3P2P1/PBP1B3/3NQP2/2KR4 b - - 0 22","s":"You are Black again. White castled long. Find the mate.","q":["d6a3"],"y":"Bishop takes a3. The other bishop covers b1 and c2.","l":"b2c3"}
  ],
  t35: [
    {"f":"2R5/p3rk1p/P3N1p1/3P4/8/3K4/6Pb/8 w - - 2 42","s":"A pawn, a knight and a rook work as a team here.","a":["d5y","e6y","c8y"],"l":"g8f7"},
    {"f":"2R5/p3rk1p/P3N1p1/3P4/8/3K4/6Pb/8 w - - 2 42","s":"The pawn protects the knight, and the knight protects the square f8.","a":["d5e6g","e6f8g"],"l":"g8f7"},
    {"f":"2R5/p3rk1p/P3N1p1/3P4/8/3K4/6Pb/8 w - - 2 42","s":"So the rook can safely go to f8.","a":["c8f8g"],"l":"g8f7"},
    {"f":"5R2/p3rk1p/P3N1p1/3P4/8/3K4/6Pb/8 b - - 3 42","s":"Checkmate. The king cannot take the rook, and he cannot take the knight.","a":["f8f7g","e6f8g","d5e6g"],"l":"c8f8"},
    {"f":"8/R7/4pk2/8/4p3/4Bn2/PP2KP2/7r b - - 2 35","s":"Now you are Black, with the same team. Find the mate.","q":["h1e1"],"y":"Rook to e1. The knight protects the rook, and the pawn protects the knight.","l":"d2e3"},
    {"f":"8/7r/8/5k2/5pR1/1B3Pn1/P5P1/6K1 b - - 6 46","s":"Black again. Find the first move of a mate in two.","q":["h7h1"],"y":"Rook to h1, check. The king goes to f2, and rook to f1 is mate.","l":"h2g1"}
  ],
  t36: [
    {"f":"3r2k1/R4ppp/p7/8/8/P7/5PPP/6K1 w - - 0 1","s":"White wants the pawn on a6. But first, what does Black want?","a":["a7a6g","d8d1r"]},
    {"f":"6k1/5ppp/R7/8/8/P7/5PPP/3r2K1 w - - 1 2","s":"White took the pawn, and rook to d1 is mate. He forgot to defend.","a":["d1g1r"],"l":"d8d1"},
    {"f":"3r2k1/R4ppp/p7/8/8/P7/5PPP/6K1 w - - 0 1","s":"Go back. Moving the h pawn makes a door for the king.","a":["h2h3g","h2y"]},
    {"f":"6k1/R4ppp/p7/8/8/P6P/5PPK/3r4 b - - 2 2","s":"Now the check does nothing. The king is safe, and a6 is still weak.","a":["a7a6g"],"l":"g1h2"},
    {"f":"6k1/4Rppp/p7/8/2B5/P7/5PPP/3r2K1 w - - 0 1","s":"Your turn. Black's rook gives check. Find the best way to save your king.","q":["c4f1"],"y":"Bishop to f1. It blocks the check, and your king protects it."},
    {"f":"2r1nr2/4Q1kp/p4pp1/P7/2Nq4/7P/2P2PP1/R4RK1 b - - 0 23","s":"Now you are Black, and White's queen gives check. Find the best defense.","q":["f8f7"],"y":"Rook to f7. It blocks the check and attacks the queen.","l":"b4e7"}
  ],
  t37: [
    {"f":"6R1/kp4P1/8/3r4/8/p6P/6K1/8 w - - 0 45","s":"White's pawn is one step from queening, but his own rook blocks it.","a":["g8y"],"l":"a4a3"},
    {"f":"6R1/kp4P1/8/3r4/8/p6P/6K1/8 w - - 0 45","s":"So the rook moves away with check. It is a gift.","a":["g8a8g"],"l":"a4a3"},
    {"f":"k7/1p4P1/8/3r4/8/p6P/6K1/8 w - - 0 46","s":"The king took the rook. Now g8 is empty.","a":["g7g8g"],"l":"a7a8"},
    {"f":"k5Q1/1p6/8/3r4/8/p6P/6K1/8 b - - 0 46","s":"The pawn becomes a queen, and it is check too.","a":["g8a8g"],"l":"g7g8q"},
    {"f":"4k3/5N2/3PP1p1/8/4npr1/8/8/5K2 w - - 0 60","s":"Your turn. White has two pawns close to the top. Get a queen.","q":["d6d7"],"y":"Pawn to d7, check. The king moves, and the pawn queens on d8.","l":"f5f4"},
    {"f":"8/kpR5/2p5/5P2/8/8/pr4P1/R5K1 b - - 1 39","s":"Now you are Black. Find a way for your a pawn to get through.","q":["b2b1"],"y":"Rook to b1, check. If White takes, your pawn takes back and queens.","l":"d1a1"}
  ],
  t38: [
    {"f":"3r2k1/3P1pp1/7p/p7/8/6P1/P4PKP/2R5 w - - 0 1","s":"This pawn on d7 is one step from becoming a queen.","a":["d7y"]},
    {"f":"3r2k1/3P1pp1/7p/p7/8/6P1/P4PKP/2R5 w - - 0 1","s":"Black's rook has to stand in front of it. If it leaves, the pawn queens.","a":["d8y"]},
    {"f":"3r2k1/3P1pp1/7p/p7/8/6P1/P4PKP/2R5 w - - 0 1","s":"So we attack the stuck rook.","a":["c1c8g"]},
    {"f":"2Rr2k1/3P1pp1/7p/p7/8/6P1/P4PKP/8 b - - 1 1","s":"If Black takes our rook, our pawn takes back and becomes a queen.","a":["d8c8r","d7c8g"],"l":"c1c8"},
    {"f":"8/2P5/1K6/8/3k4/1R2p3/8/2r5 b - - 2 64","s":"Now you are Black. Your pawn is far up the board. Find the winning move.","q":["e3e2"],"y":"Pawn to e2. White cannot stop it from becoming a queen.","l":"b5b3"},
    {"f":"8/5pk1/3P4/2R1P3/5P2/4B1PK/1p6/1r6 b - - 1 51","s":"Black again. Your own rook stands in front of your pawn. Solve it.","q":["b1h1"],"y":"Rook to h1, check. The king moves, and the pawn queens on b1.","l":"c1e3"}
  ],
  t39: [
    {"f":"5rk1/5q1p/8/3pQ3/8/8/P4PPP/3R2K1 b - - 6 32","s":"You are Black, and there is mate in three. We only look at checks.","a":["f7f2g"],"l":"f1d1"},
    {"f":"5rk1/7p/8/3pQ3/8/8/P4qPP/3R3K b - - 1 33","s":"Queen takes f2, check, and the king has only the corner. Now another check.","a":["f2f1g"],"l":"g1h1"},
    {"f":"5rk1/7p/8/3pQ3/8/8/P5PP/3R1q1K w - - 2 34","s":"Queen to f1. White has only one legal move, rook takes queen.","a":["d1f1r"],"l":"f2f1"},
    {"f":"6k1/7p/8/3pQ3/8/8/P5PP/5r1K w - - 0 35","s":"Rook takes back, checkmate. Every move was a check, so White had no choice.","a":["f1h1g"],"l":"f8f1"},
    {"f":"k7/P1K5/1P6/8/8/8/8/3q4 w - - 0 82","s":"Your turn as White. Mate in three. Start with a check.","q":["b6b7"],"y":"Pawn to b7, check. It queens with check, then the queen mates on b6.","l":"d2d1q"},
    {"f":"5rk1/1Q6/2p3Bp/3r4/8/2b4P/6P1/5R1K b - - 0 33","s":"Now you are Black. Find the first move of a mate in three.","q":["f8f1"],"y":"Rook takes f1, check. Then bishop to e5, check, and rook to d2 mates.","l":"b1f1"}
  ],
  t40: [
    {"f":"6k1/8/3p2p1/3b1pPp/8/4qB2/7P/6BK w - - 0 44","s":"Black's queen just took ours on e3. Most people take back at once.","a":["g1e3g"],"l":"e5e3"},
    {"f":"6k1/8/3p2p1/3b1pPp/8/4qB2/7P/6BK w - - 0 44","s":"Wait. Our other bishop can first take d5 with check.","a":["f3d5g"],"l":"e5e3"},
    {"f":"6k1/8/3p2p1/3B1pPp/8/4q3/7P/6BK b - - 0 44","s":"Black must answer the check, so his queen has no time to run.","a":["d5g8g","e3y"],"l":"f3d5"},
    {"f":"5k2/8/3p2p1/3B1pPp/8/4B3/7P/7K b - - 0 45","s":"Now we take the queen. We won an extra bishop with one check.","a":["d5y"],"l":"g1e3"},
    {"f":"6k1/5p2/1R4p1/p4p1p/2rb4/1P6/P4PPP/5K2 w - - 0 30","s":"Your turn. Black's rook just took on c4. Do not rush.","q":["b6b8"],"y":"Rook to b8, check. Your rook escapes, and then your pawn takes his rook.","l":"c5c4"},
    {"f":"2r3k1/5ppp/8/p1N5/1p6/1q2Q2P/5PP1/5RK1 b - - 0 36","s":"Now you are Black. White's knight just took on c5. Find the best move.","q":["b3e3"],"y":"Queen takes e3 first. After White takes back, you take the knight.","l":"d7c5"}
  ],
  t41: [
    {"f":"R2r2k1/5ppp/2Q5/6q1/3P4/P6P/r4P2/5n1K w - - 0 27","s":"Our rook on a8 looks at Black's rook on d8.","a":["a8d8g"],"l":"e3f1"},
    {"f":"R2r2k1/5ppp/2Q5/6q1/3P4/P6P/r4P2/5n1K w - - 0 27","s":"It also looks through that rook, at the square behind it. Remember e8.","a":["e8y"],"l":"e3f1"},
    {"f":"R2r2k1/5ppp/2Q5/6q1/3P4/P6P/r4P2/5n1K w - - 0 27","s":"So our queen can jump in on e8 with check.","a":["c6e8g"],"l":"e3f1"},
    {"f":"4R1k1/5ppp/8/6q1/3P4/P6P/r4P2/5n1K b - - 0 28","s":"Black takes the queen, our rook takes back, and it is checkmate.","a":["e8g8g"],"l":"a8e8"},
    {"f":"5r1k/1p4pp/8/8/1Q2p1q1/5rN1/6KP/2R2R2 w - - 7 36","s":"Your turn. Count the pieces on the f file, one behind the other.","q":["b4f8"],"y":"Queen takes f8, check. His rook takes back, and your rook takes with mate.","l":"f4f3"},
    {"f":"4r1k1/6r1/p3R2Q/2p5/2Pp4/2q5/6PP/4R2K b - - 0 39","s":"Now you are Black. Look down the e file.","q":["c3e1"],"y":"Queen takes e1, check. The rook takes back, and your rook takes with mate.","l":"e2e6"}
  ],
  t42: [
    {"f":"r4rk1/pq2bppp/1pp1p3/8/8/2PR1Q2/P4PPP/2BR2K1 w - - 1 19","s":"Black's queen on b7 protects his bishop on e7.","a":["b7e7r"],"l":"c5e7"},
    {"f":"r4rk1/pq2bppp/1pp1p3/8/8/2PR1Q2/P4PPP/2BR2K1 w - - 1 19","s":"What if our rook lands right between them?","a":["d3d7g"],"l":"c5e7"},
    {"f":"r4rk1/pq1Rbppp/1pp1p3/8/8/2P2Q2/P4PPP/2BR2K1 b - - 2 19","s":"The line is cut. And the queen cannot take, because our other rook protects.","a":["d7b7g","d7e7g","d1d7g"],"l":"d3d7"},
    {"f":"r4rk1/p3Rppp/qpp1p3/8/8/2P2Q2/P4PPP/2BR2K1 b - - 0 20","s":"The queen runs, and we take the bishop for free.","a":["e7y"],"l":"d7e7"},
    {"f":"2r2rk1/pp3ppp/3p4/4q2b/1PP1P3/P2BP3/2Q3PP/1N3RK1 w - - 5 19","s":"Your turn. Black's queen protects the bishop on h5. Cut the line.","q":["f1f5"],"y":"Rook to f5. It hits the queen and the bishop at the same time.","l":"g4h5"},
    {"f":"r6k/pb4bp/1pnP2p1/2pB4/4qB2/8/P5PP/2RQ1RK1 b - - 3 24","s":"Now you are Black. White's queen protects the bishop on d5.","q":["g7d4"],"y":"Bishop to d4, check. The line is cut, and you take on d5 next.","l":"c4d5"}
  ],
  t43: [
    {"f":"4R3/4P3/p7/1kbp4/1p3r2/8/P2K4/8 w - - 0 55","s":"White's pawn wants to queen, but his own rook is in the way.","a":["e7y","e8y"],"l":"f3f4"},
    {"f":"4R3/4P3/p7/1kbp4/1p3r2/8/P2K4/8 w - - 0 55","s":"Move the rook away with check, so Black gets no time.","a":["e8b8g"],"l":"f3f4"},
    {"f":"1R6/4P3/p7/2bp4/1pk2r2/8/P2K4/8 w - - 2 56","s":"Black had to move his king. The square e8 is free.","a":["e7e8g"],"l":"b5c4"},
    {"f":"1R2Q3/8/p7/2bp4/1pk2r2/8/P2K4/8 b - - 0 56","s":"And the pawn becomes a queen.","a":["e8y"],"l":"e7e8q"},
    {"f":"8/6k1/8/5P2/4P3/5KP1/R6p/7r b - - 1 63","s":"Now you are Black. Your rook blocks your pawn. What do you do?","q":["h1f1"],"y":"Rook to f1, check. Next your pawn becomes a queen on h1.","l":"g4f3"},
    {"f":"4r3/6pk/3Rn1p1/p1PQ1p2/P4P1P/6PK/4r3/8 b - - 2 33","s":"Black again. Your knight blocks your rooks. Move it with a check.","q":["e6f4"],"y":"Knight takes f4, check. Now a rook comes to e3 with a winning attack.","l":"g2h3"}
  ],
  t44: [
    {"f":"8/8/8/r7/2P5/3P2k1/6p1/3R2K1 b - - 1 51","s":"You are Black. White's king has no squares left.","a":["f1y","f2y","h1y","h2y"],"l":"e1d1"},
    {"f":"8/8/8/r7/2P5/3P2k1/6p1/3R2K1 b - - 1 51","s":"There is no good check now, so make a quiet move.","a":["a5h5g"],"l":"e1d1"},
    {"f":"8/8/8/7r/2P5/3P2k1/6p1/3R2K1 w - - 2 52","s":"Rook to h5. The plan is rook to h1, and White cannot stop it.","a":["h5h1g"],"l":"a5h5"},
    {"f":"8/8/8/8/2PP4/6k1/6p1/3R2Kr w - - 1 53","s":"Checkmate. The quiet move did all the work.","a":["h1g1g"],"l":"h5h1"},
    {"f":"rnbq1rk1/ppp1n1p1/4p3/2bpP1N1/7B/8/PPP2PPP/RN1Q1RK1 w - - 2 12","s":"Your turn as White. Find a move that makes an unstoppable threat.","q":["d1h5"],"y":"Queen to h5. Next comes queen to h7, and Black has no good answer.","l":"h7g8"},
    {"f":"rnQ2b1r/p1p1kppp/2q2n2/8/8/2N2N2/PP1PPP1P/R1B1K2R b KQ - 6 11","s":"Now you are Black. White's queen is deep in your camp. Find the quiet move.","q":["b8d7"],"y":"Knight to d7. Now your rook attacks the queen, and she is trapped.","l":"b1c3"}
  ],
  t45: [
    {"f":"r6k/pb1R4/1pn3pp/8/4Q3/2q3P1/K6P/4R3 w - - 2 31","s":"White can give up his queen here. Only do that if you see the payoff.","a":["e4e8g"],"l":"h7h8"},
    {"f":"r3Q2k/pb1R4/1pn3pp/8/8/2q3P1/K6P/4R3 b - - 3 31","s":"Queen to e8, check. Black must take with the rook.","a":["a8e8r"],"l":"e4e8"},
    {"f":"4r2k/pb1R4/1pn3pp/8/8/2q3P1/K6P/4R3 w - - 0 32","s":"We gave the queen. But now our rook has an open road.","a":["e1e8g"],"l":"a8e8"},
    {"f":"4R2k/pb1R4/1pn3pp/8/8/2q3P1/K6P/8 b - - 0 32","s":"Rook takes e8, checkmate. That was the payoff.","a":["e8h8g","d7h7g"],"l":"e1e8"},
    {"f":"8/1k6/1pp2pr1/8/1PR2Q2/5nrP/4R1P1/7K b - - 2 45","s":"Now you are Black. Find a sacrifice that leads to mate.","q":["g3h3"],"y":"Rook takes h3, check. The pawn takes, and your other rook mates on g1.","l":"g1h1"},
    {"f":"6k1/5r1p/6p1/2Q2q2/4N3/4n3/P3N1PP/4R1K1 b - - 0 31","s":"Black again. Give something big and get the king.","q":["f5f1"],"y":"Queen to f1, check. The rook takes, your rook takes back, and it is mate.","l":"c3e2"}
  ],
  t46: [
    {"f":"r2q1rk1/ppp1bppp/8/5Q2/4N3/3B3P/PPP3P1/R5K1 w - - 1 17","s":"White's queen, bishop and knight all point at Black's king.","a":["f5h7g","e4f6g","d3y"],"l":"d6e7"},
    {"f":"r2q1rk1/ppp1bppp/8/5Q2/4N3/3B3P/PPP3P1/R5K1 w - - 1 17","s":"The target is h7. Only the king guards it.","a":["h7y","g8h7r"],"l":"d6e7"},
    {"f":"r2q1rk1/ppp1bppp/5N2/5Q2/8/3B3P/PPP3P1/R5K1 b - - 2 17","s":"Knight to f6, check. The knight also opened the road for our bishop.","a":["f6g8g","d3f5g"],"l":"e4f6"},
    {"f":"r2q1rk1/ppp1bp1Q/5p2/8/8/3B3P/PPP3P1/R5K1 b - - 0 18","s":"Queen takes h7, checkmate. The bishop protects her from far away.","a":["d3h7g"],"l":"f5h7"},
    {"f":"1r3rk1/5ppp/8/1p2q1P1/p1P4P/PP1Qp3/2B3b1/3N2K1 w - - 0 42","s":"Your turn. Find the weak spot next to Black's king.","q":["d3h7"],"y":"Queen takes h7. The bishop behind her makes it mate.","l":"b7g2"},
    {"f":"r5k1/pp3Rp1/2nb2Qp/2p3q1/8/2PP4/P1P3PP/R5K1 w - - 0 21","s":"White again. Start a mate in two.","q":["f7g7"],"y":"Rook takes g7, check. Wherever the king goes, a mate comes next.","l":"d8g5"}
  ],
  t47: [
    {"f":"1k1bb3/pp6/3p2r1/4pQ2/8/2P1P2P/qPKN4/R6R b - - 1 26","s":"You are Black. White's king stands in the open, with little cover.","a":["c2y"],"l":"d1a1"},
    {"f":"1k1bb3/pp6/3p2r1/4pQ2/8/2P1P2P/qPKN4/R6R b - - 1 26","s":"Checks bring your pieces in for free. The bishop goes first.","a":["e8a4g"],"l":"d1a1"},
    {"f":"1k1b4/pp6/3p2r1/4pQ2/b7/2P1P2P/qP1N4/R1K4R b - - 3 27","s":"The king had to run. Now look at the rook in the corner.","a":["a2a1g"],"l":"c2c1"},
    {"f":"1k1b4/pp6/3p2r1/4pQ2/b7/2P1P2P/1P1N4/q1K4R w - - 0 28","s":"The queen takes the rook, and it is check again. The king never rests.","a":["a1c1g"],"l":"a2a1"},
    {"f":"6k1/6r1/5Rp1/3pb3/3q4/8/K7/5R2 w - - 2 45","s":"Your turn as White. Black's king has almost no cover. Use a check.","q":["f6f8"],"y":"Rook to f8, check. Then the other rook joins in with check on h1.","l":"d6e5"},
    {"f":"1R6/5p2/1p3k2/6rp/4p2K/7P/8/8 w - - 0 49","s":"White again. The king is out in the open. Find the winning check.","q":["b8b6"],"y":"Rook takes b6, check. Then a check on b5 wins his rook.","l":"e5e4"}
  ],
  t48: [
    {"f":"3r2k1/pp2bppp/5n2/3p4/8/1BN1P3/PP3PPP/3R2K1 w - - 0 1","s":"Look at the pawn on d5. It has no Black pawns beside it.","a":["d5y"]},
    {"f":"3r2k1/pp2bppp/5n2/3p4/8/1BN1P3/PP3PPP/3R2K1 w - - 0 1","s":"No pawn can protect it, so Black's pieces must babysit it.","a":["d8d5r","f6d5r"]},
    {"f":"3r2k1/pp2bppp/5n2/3p4/8/1BN1P3/PP3PPP/3R2K1 w - - 0 1","s":"White attacks it three times. Black defends it only twice.","a":["d1d5g","c3d5g","b3d5g"]},
    {"f":"3r2k1/pp2bppp/8/3B4/8/4P3/PP3PPP/3R2K1 b - - 0 2","s":"After the trades, White has won the pawn.","a":["d1d5g"],"l":"b3d5"},
    {"f":"5bk1/5p1p/p1p1p1p1/8/P2N4/1P2P1P1/5P1P/6K1 w - - 0 1","s":"Your turn. Your knight attacks two pawns. Take the weak one.","q":["d4c6"],"y":"Knight takes c6. No pawn guards it, but the pawn on e6 has a friend."}
  ],
  t49: [
    {"f":"r4rk1/1p3ppp/p2p1b2/4p3/4P3/2N5/PPP2PPP/R3R1K1 w - - 0 1","s":"Look at the square d5. No Black pawn can ever attack it.","a":["d5y"]},
    {"f":"r4rk1/1p3ppp/p2p1b2/4p3/4P3/2N5/PPP2PPP/R3R1K1 w - - 0 1","s":"Our pawn protects that square, and our knight can jump in.","a":["e4d5g","c3d5g"]},
    {"f":"r4rk1/1p3ppp/p2p1b2/3Np3/4P3/8/PPP2PPP/R3R1K1 b - - 1 1","s":"The knight sits in the middle, and no pawn can chase it away.","a":["d5f6g","d5c7g","d5b6g","d5e7g"],"l":"c3d5"},
    {"f":"2r1r1k1/1p3ppp/p1b1p3/4P3/4N3/1P6/P4PPP/R2R2K1 w - - 0 1","s":"Your turn. Find the best home for your knight.","q":["e4d6"],"y":"Knight to d6. No pawn can chase it, and it attacks both rooks."}
  ],
  t50: [
    {"f":"3r2k1/pp3ppp/8/8/8/1P4P1/P4P1P/R5K1 w - - 0 1","s":"There are no pawns on the c file. For a rook, that is an open road.","a":["c1y","c8y"]},
    {"f":"3r1k2/pp3ppp/8/8/8/1P4P1/P4P1P/2R3K1 w - - 2 2","s":"White puts the rook there first. Now it can drive all the way up.","a":["c1c7g"],"l":"g8f8"},
    {"f":"3r1k2/ppR2ppp/8/8/8/1P4P1/P4P1P/6K1 b - - 3 2","s":"On the seventh row it attacks pawns on both sides.","a":["c7b7g","c7f7g"],"l":"c1c7"},
    {"f":"8/1b2npk1/p3p1pp/8/8/6P1/PP3P1P/3R2K1 w - - 0 1","s":"Your turn. Find the best square for your rook.","q":["d1d7"],"y":"Rook to d7. It attacks the bishop and the knight at the same time."}
  ],
  t51: [
    {"f":"6k1/pp1b2pp/4p3/3pPp2/3P1P2/3B4/PP4PP/6K1 w - - 0 1","s":"Black's bishop lives on light squares. So do his pawns in the middle.","a":["d5y","e6y","f5y"]},
    {"f":"6k1/pp1b2pp/4p3/3pPp2/3P1P2/3B4/PP4PP/6K1 w - - 0 1","s":"His own pawns block him. We call that a bad bishop.","a":["d7y"]},
    {"f":"6k1/pp1b2pp/4p3/3pPp2/3P1P2/3B4/PP4PP/6K1 w - - 0 1","s":"White's middle pawns are on dark squares, so his light bishop moves freely.","a":["d3a6g","d3f1g"]},
    {"f":"6k1/pp1b2pp/4p3/3pPp2/3P1P2/3B4/PP4PP/6K1 w - - 0 1","s":"So put your pawns on the other color from your bishop.","a":["d4y","e5y","f4y"]},
    {"f":"2b5/pp1p1pk1/2p3pp/8/8/6P1/1P3P1P/4R1K1 w - - 0 1","s":"Your turn. This bishop is locked in by his own pawns. Go and get him.","q":["e1e8"],"y":"Rook to e8. The bishop has no moves at all, so he is lost."}
  ],
  t52: [
    {"f":"rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3","s":"White's pawns make a wall on d4 and e5. Black feels squeezed.","a":["d4y","e5y"]},
    {"f":"rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3","s":"Do not sit behind a wall. Hit the bottom of it with a pawn.","a":["c7c5g"]},
    {"f":"rnbqkbnr/pp3ppp/4p3/2ppP3/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 0 4","s":"Pawn to c5 attacks d4. Soon lines will open for Black's pieces.","a":["c5d4g"],"l":"c7c5"},
    {"f":"r1bqkb1r/pp3ppp/2n1p2n/2ppP3/3P4/2PB1N2/PP3PPP/RNBQK2R b KQkq - 4 6","s":"The other hit is pawn to f6. That one attacks the top of the wall.","a":["f7f6g","e5y"],"l":"f1d3"},
    {"f":"8/ppp5/8/PPP5/6k1/8/8/6K1 w - - 0 1","s":"Your turn. Three pawns against three. Break through.","q":["b5b6"],"y":"Pawn to b6. Whichever way Black takes, another pawn runs through and queens."}
  ],
  t53: [
    {"f":"7k/7p/Q7/8/3q4/8/PP3nPP/5RK1 b - - 3 34","s":"You are Black. Do not touch anything yet. Picture three moves in your head.","a":["g1y"],"l":"h1g1"},
    {"f":"7k/7p/Q7/8/3q4/8/PP3nPP/5RK1 b - - 3 34","s":"Start with checks. If the knight jumps to h3, the queen checks too.","a":["f2h3g"],"l":"h1g1"},
    {"f":"7k/7p/Q7/8/3q4/7n/PP4PP/5R1K b - - 5 35","s":"The king must go to the corner. Now picture queen to g1.","a":["d4g1g"],"l":"g1h1"},
    {"f":"7k/7p/Q7/8/8/8/PP3nPP/6RK w - - 1 37","s":"The rook takes, and knight to f2 is mate. You saw it before you moved.","a":["f2h1g"],"l":"h3f2"},
    {"f":"4N3/6R1/7k/1p3P1p/1r6/2n3KP/6P1/q7 w - - 0 43","s":"Your turn as White. See all three moves first, then play the first one.","q":["g7g6"],"y":"Rook to g6, check. Then knight to f6, check, and rook to g8 mates.","l":"a2a1q"}
  ],
  t54: [
    {"f":"4r1k1/5ppp/8/p7/8/1P6/5PPP/R5K1 w - - 0 1","s":"The pawn on a5 looks free. Is it?","a":["a1a5g"]},
    {"f":"4r1k1/5ppp/8/p7/8/1P6/5PPP/R5K1 w - - 0 1","s":"Before you take, ask what Black can do next. Look for checks.","a":["e8e1r"]},
    {"f":"6k1/5ppp/8/R7/8/1P6/5PPP/4r1K1 w - - 1 2","s":"The rook left home, and this is mate. The free pawn cost the game.","a":["e1g1r"],"l":"e8e1"},
    {"f":"4r1k1/5ppp/8/p7/8/1P6/5PPP/R5K1 w - - 0 1","s":"So first make a door for the king. The pawn can wait.","a":["h2h3g"]},
    {"f":"4r1k1/5ppp/p7/2n5/3B4/8/5PPP/2R3K1 w - - 0 1","s":"Your turn. Two pieces can take the knight. Pick the safe one.","q":["d4c5"],"y":"Bishop takes. If the rook takes, Black's rook mates on e1."}
  ],
  t55: [
    {"f":"r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4","s":"Black just lost this game. Do not close it. Walk back a few moves.","a":["f7e8r"],"l":"h5f7"},
    {"f":"r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3","s":"Here it was still fine. White's queen and bishop both look at f7.","a":["h5f7r","c4f7r"],"l":"d1h5"},
    {"f":"r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4","s":"Black played knight to f6. He saw the queen, but not the threat.","a":["f6h5g","f7y"],"l":"g8f6"},
    {"f":"r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4","s":"So write down the reason. He never asked what White wanted.","a":["h5f7r"],"l":"g8f6"},
    {"f":"2kr1bnr/pp3ppp/8/8/1P2B1b1/8/1PP2P1P/RNB1K1NR b KQ - 0 11","s":"Your turn as Black. White just took on b4 without thinking. Show him why that loses.","q":["d8d1"],"y":"Rook to d1, mate. White looked at the free piece and forgot his king.","l":"a3b4"},
    {"f":"r1bqk2r/p1p2ppp/2P1p3/1B6/2Q5/2n5/P4PPP/R1B1K1NR b KQkq - 1 11","s":"Black again. White just moved his queen to c4. What did he miss?","q":["d8d1"],"y":"Queen to d1, mate. He never asked what you wanted.","l":"a4c4"}
  ],
  t56: [
    {"f":"r1bqkbnr/1ppp1ppp/p1B5/4p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 0 4","s":"White just took your knight. Take back. That move needs only a few seconds.","a":["d7c6g"],"l":"b5c6"},
    {"f":"8/5kpp/R1br4/1p6/4B2P/4P1P1/5P2/6K1 b - - 0 31","s":"This one looks the same, but both sides have loose pieces. Slow down here.","a":["c6e4g","d6y"],"l":"g2e4"},
    {"f":"8/5kpp/3R4/1p6/4b2P/4P1P1/5P2/6K1 b - - 0 32","s":"Black took back fast and lost his rook. Ten seconds would have saved it.","a":["d6y"],"l":"a6d6"},
    {"f":"8/5kpp/R1br4/1p6/4B2P/4P1P1/5P2/6K1 b - - 0 31","s":"Go back. First the rook gives check on d1, and then the bishop takes.","a":["d6d1g","c6e4g"],"l":"g2e4"},
    {"f":"5k2/p5pp/2p2r2/2N2R2/2Pr4/8/1P4PP/2K1R3 b - - 0 25","s":"You are Black. White just took on f5. Take your time.","q":["d4c4"],"y":"Rook takes c4, check. Taking on f5 at once runs into a knight fork.","l":"f1f5"}
  ],
  e1: [
    {"f":"8/8/8/3k4/8/2Q5/8/K7 b - - 0 1","s":"The queen is a fence. Here she stands a knight jump from the king.","a":["c3c8g","c3h3g"]},
    {"f":"8/8/3k4/8/2Q5/8/8/K7 b - - 2 2","s":"He steps back, she follows. The box gets smaller.","a":["c4c8g","c4h4g"],"l":"c3c4"},
    {"f":"7k/3Q4/8/8/4K3/8/8/8 w - - 0 1","s":"When he is on the edge, she stays there. Now bring your king.","a":["e4f5g","d7h7g"]},
    {"f":"7k/3Q4/6K1/8/8/8/8/8 w - - 0 1","s":"Your turn. Finish it, and give check when you do.","q":["d7c8","d7d8","d7e8","d7g7","d7h7"],"y":"Checkmate. Your king guards, and your queen finishes."},
    {"f":"8/8/8/8/k1K5/8/8/1Q6 w - - 0 1","s":"Once more, on the side of the board. Give mate.","q":["b1a2","b1b4","b1a1"],"y":"Checkmate. King and queen always finish it together."}
  ],
  e2: [
    {"f":"8/8/8/4k3/R7/8/1R6/6K1 w - - 0 1","s":"One rook makes a wall. The king cannot step down past it.","a":["a4h4g"]},
    {"f":"8/8/8/1R2k3/R7/8/8/6K1 b - - 1 1","s":"The other rook gives check, so the king must go up.","a":["b5e5g"],"l":"b2b5"},
    {"f":"8/8/R2k4/1R6/8/8/8/6K1 b - - 3 2","s":"Now the rooks swap jobs. One more step up the ladder.","a":["a6d6g","b5h5g"],"l":"a4a6"},
    {"f":"8/1R2k3/R7/8/8/8/8/6K1 b - - 5 3","s":"And again. Soon he runs out of board.","a":["b7e7g","a6h6g"],"l":"b5b7"},
    {"f":"3k4/7R/6R1/8/8/8/8/6K1 w - - 0 1","s":"Your turn. He is on the last row. Finish the ladder.","q":["g6g8"],"y":"Rook to g8, mate. The other rook guards the row below."},
    {"f":"8/8/8/8/8/1R6/R7/5k1K w - - 0 1","s":"Once more, at the bottom of the board. Give mate.","q":["b3b1"],"y":"Rook to b1, mate. The other rook keeps him on the edge."}
  ],
  e3: [
    {"f":"8/8/8/4k3/R7/4K3/8/8 w - - 0 1","s":"The rook makes a wall. The kings face each other with one square between.","a":["a4h4g","e4y"]},
    {"f":"8/8/8/R3k3/8/4K3/8/8 b - - 1 1","s":"That is the moment for a check. Our king blocks the front, so he steps back.","a":["a5e5g"],"l":"a4a5"},
    {"f":"8/8/4k3/R7/4K3/8/8/8 b - - 3 2","s":"Now our king walks closer, and we wait for him to face us again.","a":["a5h5g"],"l":"e3e4"},
    {"f":"4k2R/8/4K3/8/8/8/8/8 b - - 1 1","s":"On the last row, the same check is checkmate.","a":["h8e8g","e6y"],"l":"h7h8"},
    {"f":"k7/8/1K6/8/8/8/8/7R w - - 0 1","s":"Your turn. Find the mate.","q":["h1h8"],"y":"Rook to h8. Your king takes away every way out."},
    {"f":"8/8/8/5K1k/8/8/8/R7 w - - 0 1","s":"Once more. This time the king is on the side.","q":["a1h1"],"y":"Rook to h1. The kings face each other, so the check is mate."}
  ],
  e4: [
    {"f":"8/8/8/8/1P4k1/8/8/7K b - - 0 1","s":"Can Black's king catch this pawn? Draw a square from the pawn to the top.","a":["b8y","f8y","f4y"]},
    {"f":"8/8/8/8/1P4k1/8/8/7K b - - 0 1","s":"If the king can step into the square on his move, he catches it.","a":["g4f5g"]},
    {"f":"8/8/8/5k2/1P6/8/8/7K w - - 1 2","s":"He is inside the square. The pawn will not make it.","a":["f5y","b4y"],"l":"g4f5"},
    {"f":"8/8/8/8/1P4k1/8/8/7K w - - 0 1","s":"But if White moves first, the pawn runs, and the king is too late.","a":["b4b5g"]},
    {"f":"8/8/8/1P3k2/8/8/8/7K w - - 0 1","s":"Your turn as White. Find the only winning move.","q":["b5b6"],"y":"Pawn to b6. The square just got smaller, and the king is outside."},
    {"f":"8/8/8/1k6/6P1/8/8/K7 b - - 0 1","s":"Now you are Black. Catch the pawn.","q":["b5c4","b5c5","b5c6"],"y":"Any step to the c file gets you inside the square."}
  ],
  e5: [
    {"f":"8/8/4k3/8/4K3/4P3/8/8 b - - 0 1","s":"The kings face each other, with one square between. It is Black's move.","a":["e5y"]},
    {"f":"8/8/3k4/5K2/8/4P3/8/8 b - - 2 2","s":"Black must step aside, so our king walks forward.","a":["f5y"],"l":"e4f5"},
    {"f":"8/8/4k3/8/4K3/4P3/8/8 w - - 0 1","s":"The same position, but White must move. Now Black's king holds him back.","a":["e5y"]},
    {"f":"8/8/4k3/8/4K3/4P3/8/8 w - - 0 1","s":"So you want the other side to be on move. That is called the opposition.","a":["e4y","e6y"]},
    {"f":"8/8/4k3/8/8/3KP3/8/8 w - - 0 1","s":"Your turn as White. Make Black give way.","q":["d3e4"],"y":"King to e4. The kings face each other, and Black must step aside."},
    {"f":"8/8/3k4/8/4K3/4P3/8/8 b - - 0 1","s":"Now you are Black. Save the draw.","q":["d6e6"],"y":"King to e6. Now White is the one who must give way."}
  ],
  e6: [
    {"f":"3k4/8/8/8/3K4/4P3/8/8 w - - 0 1","s":"These three squares, two rows in front of the pawn, decide the game.","a":["d5y","e5y","f5y"]},
    {"f":"3k4/8/8/8/3K4/4P3/8/8 w - - 0 1","s":"If our king reaches one of them, the pawn will become a queen.","a":["d4e5g"]},
    {"f":"8/4k3/8/4K3/8/4P3/8/8 w - - 2 2","s":"He is in. Black's king blocks, but he can only hold for a moment.","a":["e5y"],"l":"d8e7"},
    {"f":"8/4k3/8/4K3/4P3/8/8/8 b - - 0 2","s":"One small pawn move, and Black must step aside. King first, pawn later.","a":["e7y"],"l":"e3e4"},
    {"f":"8/8/3k4/8/8/3K4/3P4/8 w - - 0 1","s":"Your turn. Put your king where this pawn needs him.","q":["d3c4","d3d4","d3e4"],"y":"Yes. He is two rows in front of the pawn now, so it will queen."}
  ],
  e7: [
    {"f":"8/4k3/8/3KP3/8/8/8/8 w - - 0 1","s":"Black has only a king. His job is to stay in front of the pawn.","a":["e7y"]},
    {"f":"8/4k3/4P3/3K4/8/8/8/8 b - - 0 1","s":"White pushes. Now Black steps straight back, not to the side.","a":["e7e8g"],"l":"e5e6"},
    {"f":"4k3/8/3KP3/8/8/8/8/8 b - - 2 2","s":"White's king comes closer. Black steps right in front of him.","a":["e8d8g"],"l":"d5d6"},
    {"f":"4k3/4P3/4K3/8/8/8/8/8 b - - 2 4","s":"Black has no legal move, and he is not in check. That is a draw.","a":["e8y"],"l":"d6e6"},
    {"f":"8/3k4/3P4/4K3/8/8/8/8 b - - 0 1","s":"Your turn as Black. Only one move draws.","q":["d7d8"],"y":"King to d8, straight back. Now you can face his king when he comes."},
    {"f":"2k5/8/2PK4/8/8/8/8/8 b - - 0 1","s":"Black again. White's king came forward. Hold the draw.","q":["c8d8"],"y":"King to d8. The kings face each other, and White cannot get through."}
  ],
  e8: [
    {"f":"6k1/pp3ppp/8/8/8/8/PP3PPP/6K1 w - - 0 1","s":"The queens are gone. Nobody is hunting the king now.","a":["g1y","g1f1g"]},
    {"f":"8/pp3pk1/7p/6p1/8/3K4/PP3PPP/8 w - - 2 4","s":"So White walks him to the middle. Black moves pawns instead.","a":["d3d4g"],"l":"g8g7"},
    {"f":"8/pp3p2/3K2k1/6pp/8/8/PP3PPP/8 b - - 1 6","s":"The king is a strong piece now. He walks up to the pawns.","a":["d6c7g"],"l":"d5d6"},
    {"f":"8/pK3p2/1p3k2/6pp/8/8/PP3PPP/8 b - - 1 8","s":"Black's king is too far away. The a pawn falls next.","a":["b7a7g","f6y"],"l":"c7b7"},
    {"f":"8/8/4k3/p1p1P3/P2p1K2/3P4/8/8 w - - 1 53","s":"Your turn. Find the strongest king move.","q":["f4e4"],"y":"King to e4. Black's king must step back, and yours walks in.","l":"f6e6"},
    {"f":"8/8/8/2K1kp2/8/4P3/8/8 b - - 5 82","s":"Now you are Black. Use your king.","q":["e5e4"],"y":"King to e4. He walks straight to White's last pawn.","l":"c6c5"}
  ],
  e9: [
    {"f":"3r2k1/5ppp/8/3P4/8/8/5PPP/3R2K1 w - - 0 1","s":"No Black pawn can stop this one. That is a passed pawn.","a":["d5y"]},
    {"f":"3r2k1/5ppp/8/3P4/8/8/5PPP/3R2K1 w - - 0 1","s":"The rook stands behind it, so it can push with support.","a":["d1d5g","d5d6g"]},
    {"f":"3r1k2/3P1ppp/8/8/8/8/5PPP/3R2K1 b - - 0 2","s":"One more step to go. Black's rook must stand in front and wait.","a":["d8y","d1d7g"],"l":"d6d7"},
    {"f":"3r1k2/3P1ppp/8/8/8/8/5PPP/3R2K1 b - - 0 2","s":"Black's rook is busy, so White can bring his king in peace.","a":["g1f1g"],"l":"d6d7"},
    {"f":"8/1p2n3/2p5/2P3KP/3k4/8/8/8 w - - 1 62","s":"Your turn. You have a passed pawn. Make it count.","q":["h5h6"],"y":"Pawn to h6. Black's knight and king are too late to stop it.","l":"d5e7"},
    {"f":"8/8/8/7P/4k1p1/5bK1/8/6B1 w - - 1 102","s":"White again. Look for the pawn that can run.","q":["h5h6"],"y":"Pawn to h6. Two more steps, and nothing can stop it.","l":"d3e4"}
  ],
  e10: [
    {"f":"8/8/4k1p1/P6p/4KP1P/6P1/8/8 w - - 0 1","s":"The pawn on a5 is far from all the others.","a":["a5y"]},
    {"f":"8/8/P2k2p1/7p/4KP1P/6P1/8/8 w - - 1 2","s":"We push it, and Black's king has to chase it.","a":["a6a7g","d6c7r"],"l":"e6d6"},
    {"f":"8/P1k5/6p1/4K2p/5P1P/6P1/8/8 b - - 2 3","s":"While he goes left, our king goes right.","a":["e5f6g","c7b7r"],"l":"e4e5"},
    {"f":"8/k7/6K1/7p/5P1P/6P1/8/8 b - - 0 5","s":"He got one pawn. We eat the rest and make a queen.","a":["g6h5g"],"l":"f6g6"},
    {"f":"8/8/8/1Pk4p/7P/4K3/8/8 w - - 0 1","s":"Your turn. Black's king attacks your far pawn. Where should your king go?","q":["e3f4"],"y":"King to f4. Black takes the b pawn, and you take the h pawn and queen."}
  ],
  e11: [
    {"f":"8/8/6K1/8/1Q6/8/3pk3/8 w - - 0 1","s":"Black's pawn is one step from queening, and our king is far away.","a":["d1y"]},
    {"f":"8/8/6K1/8/8/4Q3/3p4/4k3 b - - 5 3","s":"The queen comes closer with checks and attacks the pawn.","a":["e3e1g","d1y"],"l":"d3e3"},
    {"f":"8/8/6K1/8/8/4Q3/3p4/3k4 w - - 6 4","s":"Now his king stands in front of his own pawn. We have a free move.","a":["g6f5g","d1y"],"l":"e1d1"},
    {"f":"8/8/8/5K2/8/4Q3/3p4/3k4 b - - 7 4","s":"Our king takes one step. Then the queen repeats the same trick.","a":["f5e4g"],"l":"g6f5"},
    {"f":"8/8/8/8/6K1/3Q4/3p4/4k3 w - - 0 1","s":"Your turn. Black wants to queen right now. Stop him with your queen.","q":["d3e3","d3e4","d3c3","d3g3"],"y":"The pawn is stopped. Keep checking until his king blocks it again."},
    {"f":"8/8/8/8/1Q6/3K4/3p4/3k4 w - - 0 1","s":"Your king has arrived. Finish it.","q":["b4d2","b4b1"],"y":"Checkmate. The free moves brought your king close enough."}
  ],
  e12: [
    {"f":"3r2k1/p2q1pp1/1p5p/8/8/1P2N3/P2Q1PPP/2R3K1 w - - 0 1","s":"White is a whole knight ahead. Now make the game simple.","a":["e3y"]},
    {"f":"3r2k1/p2q1pp1/1p5p/8/8/1P2N3/P2Q1PPP/2R3K1 w - - 0 1","s":"Trade queens. Then Black has fewer tricks.","a":["d2d7g"]},
    {"f":"6k1/p2r1pp1/1p5p/8/8/1P2N3/P4PPP/2R3K1 w - - 0 2","s":"The queens are gone. Next, offer the rooks too.","a":["c1d1g","e3d1g"],"l":"d8d7"},
    {"f":"6k1/p4pp1/1p5p/8/8/1P6/P4PPP/3N2K1 b - - 0 3","s":"Only the knight is left, and Black has nothing against it.","a":["d1y"],"l":"e3d1"},
    {"f":"1R6/8/8/8/P3p3/1rk5/8/3K4 w - - 0 60","s":"Your turn. Look at what is left if the rooks come off.","q":["b8b3"],"y":"Rook takes b3. After the trade your a pawn runs, and nobody catches it.","l":"b2b3"},
    {"f":"8/8/4p1k1/4Pp2/5Pr1/8/5K2/6R1 b - - 3 63","s":"Now you are Black. Find the simplest way to win.","q":["g4g1"],"y":"Rook takes g1. After the trade your king walks in and eats the pawns.","l":"h1g1"}
  ],
  e13: [
    {"f":"r7/6k1/6p1/p6p/R6P/6P1/5PK1/8 w - - 0 1","s":"White's rook attacks the pawn. Black's rook can only sit and guard it.","a":["a4a5g","a8a5r"]},
    {"f":"r7/6k1/6p1/p6p/R6P/6P1/5PK1/8 w - - 0 1","s":"So Black's rook is stuck, and White's king is free to walk.","a":["g2f3g"]},
    {"f":"r7/8/4k1p1/p6p/R2K3P/6P1/5P2/8 b - - 5 3","s":"The king comes over to help. Black's rook still cannot leave the pawn.","a":["d4c5g","a5y"],"l":"e4d4"},
    {"f":"r7/8/4k1p1/p6p/R2K3P/6P1/5P2/8 b - - 5 3","s":"An active rook attacks. A passive rook babysits.","a":["a4y","a8y"],"l":"e4d4"},
    {"f":"8/R5p1/5kP1/1K6/8/5r2/8/8 w - - 6 49","s":"Your turn as White. Put your rook to work.","q":["a7f7"],"y":"Rook to f7, check. The king moves, and you win the rook behind him.","l":"e7f6"},
    {"f":"8/1p6/pr2k3/6pp/P3K3/1P3R1P/5PP1/8 b - - 7 45","s":"Now you are Black. Your rook is passive. Make it active.","q":["b6b4"],"y":"Rook to b4, check. Next it takes the pawn on b3.","l":"f5f3"}
  ],
  e14: [
    {"f":"6K1/3k2P1/8/8/8/8/7r/4R3 w - - 0 1","s":"Our king blocks his own pawn. If he steps out, the rook will check him.","a":["g8f7g","h2f2r"]},
    {"f":"6K1/3k2P1/8/8/4R3/8/7r/8 b - - 1 1","s":"So the rook goes up to the fourth row first. Remember it there.","a":["e4h4g"],"l":"e1e4"},
    {"f":"8/3k2P1/8/6K1/4R3/8/8/6r1 w - - 10 6","s":"Now the king walks out, and Black keeps checking.","a":["g1g5r"],"l":"f1g1"},
    {"f":"8/3k2P1/8/6K1/6R1/8/8/6r1 b - - 11 6","s":"The rook blocks the check. That is the bridge, and the pawn will queen.","a":["g4g1g","g7g8g"],"l":"e4g4"},
    {"f":"8/1P2k3/8/1K6/3R4/8/8/1r6 w - - 0 1","s":"Your turn. Black's rook gives check. Finish the job.","q":["d4b4","b5c6","b5a6"],"y":"The cleanest way is rook to b4. That bridge stops the checks for good."}
  ],
  e15: [
    {"f":"4k3/7R/r7/3KP3/8/8/8/8 w - - 0 1","s":"Black has only a rook, but it makes a wall on the sixth row.","a":["a6h6g"]},
    {"f":"4k3/7R/r7/3KP3/8/8/8/8 w - - 0 1","s":"White's king cannot step forward past that wall.","a":["d6y","e6y"]},
    {"f":"4k3/7R/r3P3/3K4/8/8/8/8 b - - 0 1","s":"So White pushes the pawn. Now his king has nowhere to hide.","a":["a6a1g"],"l":"e5e6"},
    {"f":"4k3/7R/3KP3/8/8/8/8/3r4 w - - 3 3","s":"The rook goes to the far end and checks from behind. That is a draw.","a":["d1d6g"],"l":"a1d1"},
    {"f":"3k4/7R/3K4/3P4/8/8/8/1r6 b - - 0 1","s":"Your turn as Black. White threatens mate on h8. Get your wall back.","q":["b1b6"],"y":"Rook to b6, check. The king must leave that row, and your wall stands."}
  ],
  e16: [
    {"f":"8/8/8/3Kp3/4Pk2/8/8/8 w - - 0 1","s":"Each king guards his own pawn and attacks the other one.","a":["d5e5g","f4e4r"]},
    {"f":"8/8/8/3Kp3/4Pk2/8/8/8 w - - 0 1","s":"White would love to pass. But in chess you must move.","a":["d5y"]},
    {"f":"8/8/8/2K1p3/4k3/8/8/8 w - - 0 2","s":"He stepped away and lost his pawn. Every move was bad.","a":["e4y"],"l":"f4e4"},
    {"f":"8/8/8/3Kp3/4Pk2/8/8/8 b - - 0 1","s":"And if Black had to move here, he would lose his pawn instead.","a":["d5e5g","f4y"]},
    {"f":"8/8/8/8/8/6p1/5KPk/8 w - - 0 60","s":"Your turn as White. Leave Black with only bad moves.","q":["f2f3"],"y":"King to f3. Black must step away, and you take his pawn.","l":"g4g3"},
    {"f":"8/8/4p3/8/4PK1p/3k3P/8/8 b - - 0 52","s":"Now you are Black. Attack the pawn and leave White no good move.","q":["d3d4"],"y":"King to d4. White cannot hold the pawn on e4.","l":"e3e4"}
  ],
};
