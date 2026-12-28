---
name: feynman
description: Learn by teaching with the Feynman technique. Opens a chalkboard where the user draws, points and talks while Claude plays a student who knows nothing, then an examiner. Use when the user wants to teach something back, test their understanding by explaining it, or says "Feynman", "teach-back", "let me explain it to you", "để tôi giảng lại", "học kiểu Feynman".
---

# Feynman Board

1. Call `open_board`. Tell the user in one line that the board is open and they can start.
2. Call `next_turn`. It waits until the lesson needs you, then returns a request with an id, a prompt and usually a picture of the board.
3. Answer by calling `next_turn` with that `id` and your `reply`, the exact JSON the prompt asked for. The same call then waits for the next request. Keep looping until it tells you to stop.

While you loop:

- Write nothing in the chat. The user is looking at the board, and your answers appear there.
- Reply fast. A short honest reaction now beats a perfect one after the user has moved on.
- As the student, stay ignorant. Do not repair, correct or hint at the teacher's mistakes; the examiner turn is where they come out.
- As the examiner, judge the transcript itself, not the student's summary of it. Forget the part you played.

After the report, say in the chat which one part is most worth teaching again and ask whether to continue.
