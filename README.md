<div align="center">

<img src="docs/icon.png" width="96" alt="TuneClimber icon">

# TuneClimber

**Music practice timer for kids that listens to the instrument and stops when you stop playing**

The climber only moves while you play, so 20 minutes means 20 minutes of real playing.

**[Open TuneClimber](https://priyanshugetrekt.github.io/music-practice-timer-kids-listens-to-instrument/)** · [How to use it](#quick-start) · [FAQ](#faq) · [Report a bug](https://github.com/PriyanshuGeTRekT/music-practice-timer-kids-listens-to-instrument/issues)

[![Tests](https://img.shields.io/github/actions/workflow/status/PriyanshuGeTRekT/music-practice-timer-kids-listens-to-instrument/test.yml?branch=main&style=flat-square&label=tests)](https://github.com/PriyanshuGeTRekT/music-practice-timer-kids-listens-to-instrument/actions/workflows/test.yml)
[![Stars](https://img.shields.io/github/stars/PriyanshuGeTRekT/music-practice-timer-kids-listens-to-instrument?style=flat-square&color=c43636)](https://github.com/PriyanshuGeTRekT/music-practice-timer-kids-listens-to-instrument/stargazers)
[![License: MIT](https://img.shields.io/github/license/PriyanshuGeTRekT/music-practice-timer-kids-listens-to-instrument?style=flat-square&color=c43636)](LICENSE)
![runs in the browser](https://img.shields.io/badge/-runs%20in%20the%20browser-c43636?style=flat-square)
![no account](https://img.shields.io/badge/-no%20account-c43636?style=flat-square)
![nothing recorded](https://img.shields.io/badge/-nothing%20recorded-c43636?style=flat-square)

<a href="https://priyanshugetrekt.github.io/music-practice-timer-kids-listens-to-instrument/"><img src="docs/banner.png" width="100%" alt="TuneClimber: the practice timer that stops when you stop playing"></a>

</div>

## Why

A normal 20 minute practice timer also counts chatting, looking for the page and staring out of the window. TuneClimber listens through the microphone. Music makes a small climber walk up a felt mountain. When the music stops, the climber sits down and says why: "That is talking. Play and I climb."

## What you get

- **A clock that counts playing** - playing time and total time side by side, so everybody sees the difference.
- **It mostly ignores talking** - a played note holds its pitch, a voice slides. The timer looks for steady notes.
- **A child sees at once why it stopped** - talking brings speech bubbles, silence brings rain and an umbrella.
- **Time for page turns** - a short break (5 seconds, you can change it) still counts if the music comes back.
- **A mountain to climb** - goals from 5 to 60 minutes, camps on the way, notes that turn into birds, dawn to starlight, a flag at the top.
- **A log for the teacher** - calendar of climbed mountains, a printable practice log and a CSV file.
- **Drum mode** - listens for sharp hits instead of notes.
- **A demo without a microphone** - a generated melody, chatter and silence that you can switch by hand.

## Open it

| Where | How |
|---|---|
| Laptop, Chromebook, tablet or phone | **[Open TuneClimber](https://priyanshugetrekt.github.io/music-practice-timer-kids-listens-to-instrument/)** in a current browser. Nothing to install, no account |
| Your own copy | Download this repo and open `index.html` |

## Screenshots

| | |
|---|---|
| <img src="docs/home.png" alt="First screen with the example climb" width="420"> | <img src="docs/talking.png" alt="The clock stands still while somebody talks" width="420"> |
| Choose instrument, time and mountain | Talking: the climber sits, the clock waits |
| <img src="docs/summit.png" alt="At the top with flag and birds" width="420"> | <img src="docs/log.png" alt="The practice log" width="420"> |
| At the top | The practice log for the teacher (example data) |
| <img src="docs/phone.png" alt="Climbing in a phone-sized window" width="220"> | <img src="docs/setup.png" alt="The quick set-up in a phone-sized window" width="220"> |
| In a phone-sized window | The quick set-up |

## Quick start

1. Choose the instrument, the time and a mountain.
2. Press **Set up and climb** and allow the microphone. Put the device near the instrument.
3. Be quiet for 4 seconds, then play for a few seconds. Now it knows your room.
4. Press **Start climbing** and play.
5. At the end write down what you played and press **Save to my log**. Print the log for the lesson.

Keys while climbing: `Space` break · `F` full screen · in the demo `1` melody, `2` talking, `3` silence

## How it works

Every 40 milliseconds the page looks at the spectrum of the sound ([js/engine.js](js/engine.js), no dependencies) and finds the strongest tones. If most of them have stayed at the same pitch for about 0.16 seconds, that moment counts as a played note. A speaking voice glides, so its tones do not stand still. A held note with vibrato counts too: it swings, but it keeps coming back to the same pitch. The set-up measures the noise of your room and puts the listening line between room and instrument. In drum mode the page looks for sounds that are at their loudest within about a hundredth of a second.

It is a **sound-activated timer**. It cannot tell who is playing, what is played, or how well.

## FAQ

**Can singing or the TV fool it?**
Yes. Singing holds its pitch like an instrument, and a TV with music is music. Switch the TV off.

**Can I practise with a digital piano and headphones?**
No, the microphone has to hear the instrument. Use the piano's speakers.

**Does a metronome count?**
Not in note mode: generated clicks and beeps at 80 and 160 beats per minute counted 0 seconds in a test. In drum mode a beeping metronome does count.

**Does vibrato count?**
Yes, on held notes. In a test with generated tones, strong vibrato (up to 3 percent up and down) counted at 40 to 90 notes per minute. Fast notes that all have strong vibrato can still be missed. Then choose *Any sound* in the listening settings.

**What if the page is closed in the middle?**
The climb is kept. The next time the page offers to carry on, save it or forget it.

**Why does the clock stop about a second after the last note?**
It waits a moment, so that short rests in the music do not stop it.

**Where is the log?**
In this browser on this device. Clearing the browser data deletes it. Print it or save the CSV file to keep it.

## Troubleshooting

| Problem | What to do |
|---|---|
| The clock does not move although you play | Move the device closer and run the set-up again, or move the listening line to the left in the listening settings |
| Talking counts | Check that *Notes* is chosen in the listening settings and not *Any sound* |
| "The microphone is blocked" | Click the lock or microphone symbol next to the page address and allow it |
| The screen switches off | Not every browser lets a page keep the screen on. Change the screen timeout for the practice time |

## What has been tested

- **The engine**, with generated sound: piano, violin and recorder tones at slow to fast speed, drums, chatter, humming room noise. A 5 minute test sound with 3 minutes of playing counts 182 seconds.
- **More realistic sound**, on one PC: 18 clips of sampled instruments and music counted 96 to 98 percent of their length. 32 clips of computer voices (3.5 minutes) counted 0 seconds in note mode and about 5 percent in drum mode. The same with added echo gave nearly the same result. In a second test with other texts, 22 computer voice clips (7 minutes) counted 0 seconds in note mode, with and without echo.
- **The page**, in Chrome on Windows with a fake microphone: set-up, climbing, talking, breaks, saving, reload, undo, print view, double clicks, two open tabs and very long notes, at 1440x900 and in a 390x844 phone-sized window. A 5 minute recording with 3 minutes of generated music, computer voices and silence, played through the browser's microphone path, counted 182 of 180 seconds.

Not tested yet: real children, real rooms with real instruments, real phones and tablets, Chromebooks, Safari and Firefox.

## Privacy

The sound is measured in the page and thrown away at once. Nothing is recorded or sent, and the page loads nothing from other servers. Times, notes, the names for the printed page and the set-up are saved in this browser only. *Delete everything saved here* at the bottom of the page removes them.

## Run it yourself

It is plain HTML, CSS and JavaScript with no build step.

```bash
git clone https://github.com/PriyanshuGeTRekT/music-practice-timer-kids-listens-to-instrument.git
cd music-practice-timer-kids-listens-to-instrument
npx serve .
```

Tests:

```bash
node test/engine.test.js
npm i --no-save playwright-core && node test/browser.test.js
```

Fonts: [Grandstander](fonts/OFL-Grandstander.txt) and [Andika](fonts/OFL-Andika.txt), both under the SIL Open Font License. All pictures and sounds are made by the code.

## More free tools by PriyanshuGeTRekT

| Tool | What it does |
|---|---|
| [SofaShuffle](https://github.com/PriyanshuGeTRekT/furniture-arrangement-generator-room-layout) | Furniture arrangement generator |
| [LateMirror](https://github.com/PriyanshuGeTRekT/delayed-mirror-video-delay-app) | Free video delay app |
| [NegaPeek](https://github.com/PriyanshuGeTRekT/view-old-film-negatives-with-phone) | View old film negatives with your phone |
| [SoundFlip](https://github.com/PriyanshuGeTRekT/SoundFlip) | Switch audio output (headset ↔ speakers) with one hotkey (Windows) |
| [PingPulse](https://github.com/PriyanshuGeTRekT/PingPulse) | Live ping, jitter & packet-loss monitor: is it your Wi-Fi or your ISP? (Windows) |
| [ShortsCut](https://github.com/PriyanshuGeTRekT/ShortsCut) | Turn horizontal videos into 9:16 Shorts, TikToks & Reels (Windows) |
| [MonitorPin](https://github.com/PriyanshuGeTRekT/open-app-on-specific-monitor-windows) | Make any app always open on the monitor you choose (Windows) |
| [DingDetective](https://github.com/PriyanshuGeTRekT/find-usb-device-disconnect-sound-windows) | Find the device behind the random USB disconnect sound (Windows) |
| [SleepWhenDone](https://github.com/PriyanshuGeTRekT/shutdown-pc-when-download-finishes) | Shut down or sleep when a download or program finishes (Windows) |
| [MicLock](https://github.com/PriyanshuGeTRekT/lock-microphone-volume-windows) | Lock your microphone volume so apps can't change it (Windows) |
| [EarGuard](https://github.com/PriyanshuGeTRekT/windows-max-volume-limiter-headphones) | Set a max volume limit per headphone or speaker (Windows) |
| [CursorCage](https://github.com/PriyanshuGeTRekT/lock-mouse-to-monitor-while-gaming) | Lock your mouse to one monitor while gaming (Windows) |
| [SleepSleuth](https://github.com/PriyanshuGeTRekT/why-wont-my-pc-sleep-windows) | Find out why your PC won't sleep and what woke it (Windows) |
| [WinClicker](https://github.com/PriyanshuGeTRekT/WinClicker) | Auto clicker, key presser and macro recorder that works in the background (Windows) |
| [Brightness Tray](https://github.com/PriyanshuGeTRekT/Universal-Monitor-Brightness-control) | Brightness slider for every monitor (Windows) |
| [Solstice](https://github.com/PriyanshuGeTRekT/solstice-pc-game-streaming-sunshine-moonlight) | One-click PC game streaming to a ROG Ally / handheld (Windows) |
| [Claude Profile Switcher](https://github.com/PriyanshuGeTRekT/Claude-Code-Desktop-Switcher) | Several Claude desktop accounts at once (unofficial) (Win · Mac · Linux) |
| [AgentDeck](https://github.com/PriyanshuGeTRekT/AI-harness-Character-creator) | One GUI to configure your AI coding agents (Win · Mac · Linux) |
| [Clash Rekt Bot](https://github.com/PriyanshuGeTRekT/Clashofclans-REKTBOT) | Free Clash of Clans farming bot (Win · Mac · Linux) |
| [Warden](https://github.com/PriyanshuGeTRekT/warden-mac-safety-check-scam-shield) | Safety check + tech-support scam shield (macOS) |
| [Hearth](https://github.com/PriyanshuGeTRekT/hearth-simple-mac-for-seniors) | Simple big-button Mac for seniors (macOS) |
| [Mulligan](https://github.com/PriyanshuGeTRekT/mulligan-undo-deleted-files-mac) | Undo deleted files on Mac (macOS) |
| [MacMate](https://github.com/PriyanshuGeTRekT/macmate-macos-all-in-one-tool) | All-in-one menu bar app (macOS) |
| [LaneFuse](https://github.com/PriyanshuGeTRekT/use-wifi-and-ethernet-at-the-same-time) | Use Wi-Fi, Ethernet and phone data at the same time (Windows, macOS, Linux) |

Videos on the [GET REKT YouTube channel](https://www.youtube.com/channel/UCMAALSgiUMjkYTxhzrQhMsg).

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 PriyanshuGeTRekT
