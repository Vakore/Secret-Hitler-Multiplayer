# Secret Hitler — dark-room table demo (index.html)
Dark room with a headlight, the physical boards, and 2–10 players (you + bots; choose on the start screen or `?n=5`).
Each round: everyone votes with JA/NEIN cards (click the cards, or J/N; both cards go face-down so the vote is ambiguous), a majority elects the government, the President draws 3 policies from the deck, discards one, passes two to the Chancellor, who discards one and enacts the other onto the board. Then the President and Chancellor placards (upright tent cards) are tossed to the next government.
Mouse position looks around · hold M to make bots vote NO 80% (default: YES 80%) · F3 debug.


---

# Secret Hitler — 3D Table Prototype

Open `index.html` in a desktop browser (Chrome / Edge / Firefox). No server, build step or libraries — plain HTML5 + raw WebGL.

## What's in it
- **Playable game vs bots** (5–10 players): roles, elections, term limits, legislative session, veto, election tracker/chaos,
  all four executive powers, Hitler-chancellor and Hitler-execution wins.
- **3D room + rectangular table**, first-person seat, **Space = overhead board view**, drag to look, scroll to zoom.
- **Official Secret Hitler artwork** from the free print-and-play PDF: the Liberal board and the three Fascist boards (matched to
  player count), role / party / policy / Ja / Nein cards, President & Chancellor placards, logo. Colour-mapped from the greyscale originals.
- **Mii-style players** (procedural, no model files). Cards are held in players' hands: the legislative hand, policy peek and investigation card.
- **Character customizer** (C): build, skin, hair style & colour, face, clothes, hats, glasses, neckwear, height, name.
- **Voice chat controls** (S → Voice chat): mic enable, device picker, push-to-talk (V) / open mic / muted, gain, noise gate, level meter,
  hear-myself, per-player mute + volume, deafen, optional text-to-speech for bot chat. *No WebRTC transport — bots are the only other players.*
- **Text chat** with quick phrases, bubbles over heads. Minimal soft SFX (paper, wood, room tone); no music, no beeps.

Controls: drag look · wheel zoom · Space overhead · C character · S settings · H rules · T chat · V push-to-talk · M mute mic · right-click a nameplate to mute a bot.


## Controls (first-person)
Click the table to capture the mouse (move right = look right, up = look up; Esc releases it, Esc again opens the menu).
Space/O overhead board view · T or Enter chat · V push-to-talk · M mute · R hold to see your role · C customize · S settings · H rules · F3 debug panel · J/N vote · 1-9 pick cards/targets · B veto.


## Controls (duel / table demo)
- **Look** (up to ~230 degrees): mouse position, A/D/W/S or arrow keys, gamepad right stick, or touch-drag.
- **Select** (votes, policies, nominating a chancellor): click, Tab / arrow keys + Enter or Space, gamepad D-pad/bumpers/left stick + A, or tap. J / N / 1-3 still work.
- Policies need a confirmation: the chosen card is held out (to enact) or set aside (to discard); select it again / press Enter to confirm, or pick another.
- **T** (or the Chat button / gamepad X) opens the chat box, bottom-left. Hover a player to see their name; nominating outlines the hovered player.
- Hold **M** (gamepad LT) to make bots vote NO; **F3** debug.

## Menus
Title screen: Play (Singleplayer / Multiplayer preview / Spectate Bots), Settings, Customize Character (preview). Esc pauses in game. G = debug gun, R = role card.

## Multiplayer (early)
Lobby server in `server/` (see HOSTING.md for free hosting). Right-click a player (V / B / long-press) for their voice volume. M toggles the microphone, hold 0 to make bots vote NO, C changes view.
