# Feynman Board

[Tiếng Việt](README.vi.md)

Learn by teaching. You draw, point and talk on a chalkboard. Claude plays a student who knows nothing about your topic and reacts when you pause. When you finish, an examiner compares your lesson with the facts and tells you what to teach again.

![The board mid-lesson: the student raises a hand and circles the DNS box it is asking about](docs/board.jpg)

## What it does

- **Follows the order you draw in.** Every stroke, label, arrow and pointing gesture is recorded with its time next to what you were saying, so Claude knows what "this" means.
- **Reacts like a listener.** The student nods, frowns or raises a hand, and circles the part of the drawing it is asking about.
- **Does not cover for you.** The student is told to believe exactly what you taught. The examiner reads the original transcript, not only the student's summary, so mistakes do not get quietly repaired.
- **Tells wrong from unclear.** The report separates what you got wrong, what you left out, and what was right but hard to follow.
- **Replays the lesson.** Watch the board being drawn again with your words, or jump from a mistake to the moment you made it.
- **Makes a video.** Turn the lesson into a captioned video to post. It has no sound, and making it takes a little less time than the lesson did.
- **Closes the gap.** One click starts a short lesson on just the part you got wrong.
- **Remembers.** Teach the same topic again and the examiner says which earlier problems are fixed. Topics come due after 1 day, then after 3, 7, 14 and 30 days as you get them right.
- **Can speak.** If your browser has a voice for the lesson's language, the student can ask its questions aloud, so you can keep your eyes on the board.
- **Uses your sources.** Paste your notes and the examiner checks against them.
- **Fits a phone.** Held upright, the board turns tall so your writing stays readable. On its side, the tools move next to the board.

The interface is in English and Vietnamese. You can teach in any language Claude speaks.

## Try it now

**[Open the board](https://phat-netizen.github.io/feynman-board/)** in your browser. There is nothing to install and no account to make. Press "See an example" to watch a lesson, then teach your own. On this page the student only listens: when you finish, send your words and a picture of the board to Claude, ChatGPT, Gemini or another AI, and it grades you there.

## Get a student who answers back

You need [Node.js](https://nodejs.org) 20 or later and [Claude Code](https://claude.com/claude-code), signed in. Then one command starts the full board:

```sh
npx github:phat-netizen/feynman-board
```

It opens at `http://127.0.0.1:4747`. Use Chrome or Edge for the microphone, or Safari on an iPhone; in other browsers, type instead. From the browser menu you can install the page as an app with its own window.

### In Claude Code, as a plugin

```
/plugin marketplace add phat-netizen/feynman-board
/plugin install feynman-board@feynman-board
```

Then say "let me teach you something" or run `/feynman-board:feynman`. The Claude you are chatting with becomes the student.

### In Claude Desktop or another MCP client

Add this to the client's MCP configuration:

```json
{
  "mcpServers": {
    "feynman-board": { "command": "npx", "args": ["-y", "github:phat-netizen/feynman-board", "--mcp"] }
  }
}
```

Then ask Claude to open the board.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `FEYNMAN_STUDENT` | `haiku` | Model that plays the student (app only) |
| `FEYNMAN_JUDGE` | `opus` | Model that plays the examiner (app only) |
| `FEYNMAN_PORT` | `4747` | First port to try. Lessons are saved per port. |

Over MCP, the model you are chatting with plays both parts.

## Privacy and cost

- Your lesson text and pictures of the board go to Claude under your own account and count toward your usage. While "React on pauses" is on, each pause after new speech sends a request.
- In the app, speech recognition is the browser's own. Chrome and Edge send the audio to Google or Microsoft to transcribe it, and Safari may send it to Apple.
- The web page has no server behind it. Nothing you teach there leaves your browser until you copy or share it, apart from the microphone audio described above.
- Lessons and reports stay in your browser's storage. The server listens on this machine only and refuses requests from other websites.
- The examiner is an AI and can be wrong. Check what matters.

## How it is built

`public/` is one plain page with no build step. It asks for a model, a microphone and a way to save files through `window.claude`, which exists when the page runs as a claude.ai artifact. `public/local.js` supplies the same three things on your machine, and `server.mjs` passes the requests to Claude Code or, with `--mcp`, to the Claude in your chat.

```sh
npm test                       # server, MCP and speech handling
node server.mjs --build site   # the plain web page, for any static host
python -m http.server 8791     # then open http://localhost:8791/test/ui.html for the page
```

## License

[MIT](LICENSE)
