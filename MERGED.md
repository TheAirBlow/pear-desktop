# Merged changes

This branch is the upstream [Pear Desktop](https://github.com/pear-devs/pear-desktop) `master` branch with the fork's `scrobbler-parity` branch and the open pull requests below.

## Changed on top of the merges

- Settings opens from the top bar or the tray and replaces the Plugins and Options menus. Plugins without a settings schema show their menu inside it.
- Lyrics providers live in their own plugin, which Synced Lyrics enables. Existing provider settings move over on first start.
- Synced Lyrics can skip, and dislike, songs whose lyrics are in a chosen language.
- The Cinemode plugin is off by default and stops cleanly when disabled.
- Dependencies are updated to their latest minor and patch releases. Major releases are held back, as is `virtua` 0.56, which needs Solid 2.

## Pull requests rewritten by hand

- [#4867](https://github.com/pear-devs/pear-desktop/pull/4867) Add Enable Disable Provider And More Provider
- [#4324](https://github.com/pear-devs/pear-desktop/pull/4324) Added a feature to try to detect the language of lyrics. The language… (only the language auto-skip)
- [#4267](https://github.com/pear-devs/pear-desktop/pull/4267) refactor: decouple lyrics providers from synced-lyrics (redone on the current code)

## Merged pull requests

- [#4883](https://github.com/pear-devs/pear-desktop/pull/4883) feat(performance-improvement): fix lag with large playlists
- [#4882](https://github.com/pear-devs/pear-desktop/pull/4882) fix: should not maximize when app is set to be hidden (#1801)
- [#4881](https://github.com/pear-devs/pear-desktop/pull/4881) fix(synced-lyrics): stop the lyrics picker showing over the lyrics mid-song
- [#4880](https://github.com/pear-devs/pear-desktop/pull/4880) feat(synced-lyrics): better LRCLib result selection and per-song lyri…
- [#4878](https://github.com/pear-devs/pear-desktop/pull/4878) feat(gapless-playback): bridge natural track changes without crossfading
- [#4876](https://github.com/pear-devs/pear-desktop/pull/4876) Fix typos in comments
- [#4875](https://github.com/pear-devs/pear-desktop/pull/4875) fix: Resolve Linux window icon through bundled asset
- [#4873](https://github.com/pear-devs/pear-desktop/pull/4873) Replace node-id3 with music-metadata for MP3 downloads
- [#4868](https://github.com/pear-devs/pear-desktop/pull/4868) fix(precise-volume): unregister stale global hotkeys
- [#4866](https://github.com/pear-devs/pear-desktop/pull/4866) feat(full-shuffle): add Full Playlist Shuffle plugin
- [#4865](https://github.com/pear-devs/pear-desktop/pull/4865) feat(system-theme): add System Light/Dark Theme plugin
- [#4864](https://github.com/pear-devs/pear-desktop/pull/4864) Ability to add videos to any place in the playlist using an HTTP request
- [#4863](https://github.com/pear-devs/pear-desktop/pull/4863) fix(synced-lyrics): use new YTMusic browse proxy host
- [#4861](https://github.com/pear-devs/pear-desktop/pull/4861) fix music together plugin sync issues again
- [#4860](https://github.com/pear-devs/pear-desktop/pull/4860) fix(mac): enable Spatial Audio for music playback
- [#4855](https://github.com/pear-devs/pear-desktop/pull/4855) feat(dj-transitions): add DJ-style beat-matched transitions plugin
- [#4854](https://github.com/pear-devs/pear-desktop/pull/4854) fix: harden protocol commands, plugin lifecycle, and config handling
- [#4853](https://github.com/pear-devs/pear-desktop/pull/4853) feat(precise-volume): option to use keyboard volume keys for app volume
- [#4852](https://github.com/pear-devs/pear-desktop/pull/4852) fix(custom-output-device): make output selection reliable
- [#4851](https://github.com/pear-devs/pear-desktop/pull/4851) fix: stop the player bar content from jumping left and back
- [#4850](https://github.com/pear-devs/pear-desktop/pull/4850) fix(precise-volume): work in slider units and keep the player bar in sync
- [#4849](https://github.com/pear-devs/pear-desktop/pull/4849) fix(exponential-volume): apply the curve to the startup volume
- [#4847](https://github.com/pear-devs/pear-desktop/pull/4847) fix(shortcuts): skip invalid saved accelerators instead of throwing
- [#4845](https://github.com/pear-devs/pear-desktop/pull/4845) Remove will-change from hidden button overlays to speed up clicks in long playlists
- [#4840](https://github.com/pear-devs/pear-desktop/pull/4840) feat(in-app-menu): allow hiding the collapsed bar on Linux
- [#4838](https://github.com/pear-devs/pear-desktop/pull/4838) feat(waveform-seekbar): add waveform seekbar plugin
- [#4823](https://github.com/pear-devs/pear-desktop/pull/4823) Enhance README with Winget installation details
- [#4815](https://github.com/pear-devs/pear-desktop/pull/4815) feat(chromecast): enable YouTube Music's native Cast UI
- [#4810](https://github.com/pear-devs/pear-desktop/pull/4810) fix: restore repeat playback presence and macOS fullscreen close behavior
- [#4808](https://github.com/pear-devs/pear-desktop/pull/4808) feat(plugin): add playlist-search plugin
- [#4807](https://github.com/pear-devs/pear-desktop/pull/4807) feat(pitch-shifter): add Pitch Shifter plugin
- [#4804](https://github.com/pear-devs/pear-desktop/pull/4804) fix(synced-lyrics): align LRCLib provider with API guidelines and retry on 5xx/429
- [#4795](https://github.com/pear-devs/pear-desktop/pull/4795) feat(amuse): report ads, a live position and more track info
- [#4791](https://github.com/pear-devs/pear-desktop/pull/4791) fix(synced-lyrics): improve Bengali and Hindi romanization accuracy
- [#4789](https://github.com/pear-devs/pear-desktop/pull/4789) fix(synced-lyrics): apply LRC \[offset:\] to all timestamps before duration calc
- [#4781](https://github.com/pear-devs/pear-desktop/pull/4781) fix(do-not-track): let the pruner pass non-objects through
- [#4780](https://github.com/pear-devs/pear-desktop/pull/4780) fix(song-info): use the title YouTube Music shows in the queue
- [#4779](https://github.com/pear-devs/pear-desktop/pull/4779) fix(in-app-menu): keep submenus on screen in narrow windows
- [#4778](https://github.com/pear-devs/pear-desktop/pull/4778) fix(in-app-menu): keep the sidebar below the title bar
- [#4774](https://github.com/pear-devs/pear-desktop/pull/4774) fix(crossfade): get a playable stream URL again
- [#4772](https://github.com/pear-devs/pear-desktop/pull/4772) perf(performance-improvement): drive cpu-tamer's frame clock with requestAnimationFrame
- [#4768](https://github.com/pear-devs/pear-desktop/pull/4768) fix(mpris): report sub-second position from the player api
- [#4759](https://github.com/pear-devs/pear-desktop/pull/4759) fix(playback-speed): eliminate choppy audio and make speed changes reliable
- [#4754](https://github.com/pear-devs/pear-desktop/pull/4754) feat(sfw-music): add plugin that skips explicit songs
- [#4752](https://github.com/pear-devs/pear-desktop/pull/4752) fix(downloader): prevent window focus on download failure
- [#4750](https://github.com/pear-devs/pear-desktop/pull/4750) fix: support the new YouTube Music player UI in playback controls
- [#4749](https://github.com/pear-devs/pear-desktop/pull/4749) feat: add AutoMix \[Beta\] plugin (Apple Music style transitions)
- [#4748](https://github.com/pear-devs/pear-desktop/pull/4748) feat(playlist-indicator): show which of your playlists contain a song
- [#4746](https://github.com/pear-devs/pear-desktop/pull/4746) fix(precise-volume): support the new YouTube Music player UI
- [#4744](https://github.com/pear-devs/pear-desktop/pull/4744) feat(api-server): add home, browse, playback, radio, lyrics, related and comments endpoints
- [#4732](https://github.com/pear-devs/pear-desktop/pull/4732) feat: add audio only mode plugin
- [#4721](https://github.com/pear-devs/pear-desktop/pull/4721) fix(amuse): send the full 6K Labs query contract so songs are recognized
- [#4718](https://github.com/pear-devs/pear-desktop/pull/4718) feat(plugins): add dismiss-multidevice-popup plugin
- [#4716](https://github.com/pear-devs/pear-desktop/pull/4716) feat(plugins): add always-show-volume-slider plugin
- [#4715](https://github.com/pear-devs/pear-desktop/pull/4715) feat(api-server): add endpoint to enqueue a whole playlist
- [#4711](https://github.com/pear-devs/pear-desktop/pull/4711) feat(mini-player): add compact mini player with synced lyrics
- [#4695](https://github.com/pear-devs/pear-desktop/pull/4695) feat(custom-theme): add folder-based theme engine with CLI, Tokyo Night and Catppuccin Mocha presets
- [#4676](https://github.com/pear-devs/pear-desktop/pull/4676) feat(win): also build a self-contained NSIS installer
- [#4675](https://github.com/pear-devs/pear-desktop/pull/4675) feat(taskbar-mediacontrol): enable the thumbnail toolbar by default
- [#4674](https://github.com/pear-devs/pear-desktop/pull/4674) perf: load only the active language at startup
- [#4673](https://github.com/pear-devs/pear-desktop/pull/4673) perf: show the window without waiting for the page to paint
- [#4671](https://github.com/pear-devs/pear-desktop/pull/4671) In app menu performance fix
- [#4665](https://github.com/pear-devs/pear-desktop/pull/4665) perf(plugins): remove redundant getImageData/putImageData in ambient-mode
- [#4664](https://github.com/pear-devs/pear-desktop/pull/4664) feat(plugins): add Fullscreen Auto-hide plugin
- [#4663](https://github.com/pear-devs/pear-desktop/pull/4663) feat(plugins): add Seek Shortcuts plugin
- [#4662](https://github.com/pear-devs/pear-desktop/pull/4662) feat(plugins): add Smooth Transitions plugin
- [#4661](https://github.com/pear-devs/pear-desktop/pull/4661) fix(core): isolate per-plugin errors in onPlayerApiReady loop
- [#4650](https://github.com/pear-devs/pear-desktop/pull/4650) fix(navigation): clear children of navigation plugin on disable
- [#4646](https://github.com/pear-devs/pear-desktop/pull/4646) feat(plugins): add Skip AI Music
- [#4642](https://github.com/pear-devs/pear-desktop/pull/4642) feat: add toast auto-close plugin
- [#4638](https://github.com/pear-devs/pear-desktop/pull/4638) feat(do-not-track): Add Bypass Age Restriction under do-not-track plugins
- [#4637](https://github.com/pear-devs/pear-desktop/pull/4637) Fixed sponsor block
- [#4633](https://github.com/pear-devs/pear-desktop/pull/4633) feat: add MCP server plugin
- [#4624](https://github.com/pear-devs/pear-desktop/pull/4624) feat(plugins): add Status Bar Lyrics plugin for macOS
- [#4618](https://github.com/pear-devs/pear-desktop/pull/4618) plugin fix(skip-disliked-songs): stop skipping 2 songs
- [#4615](https://github.com/pear-devs/pear-desktop/pull/4615) feat(api-server): playlist playback, queue ops and player-state endpoints
- [#4612](https://github.com/pear-devs/pear-desktop/pull/4612) feat(api-server): expose real-time audio spectrum over REST and WebSocket
- [#4611](https://github.com/pear-devs/pear-desktop/pull/4611) Feat/force shuffle plugin
- [#4603](https://github.com/pear-devs/pear-desktop/pull/4603) feat(plugins): add Cinemode plugin to auto-switch to video mode
- [#4598](https://github.com/pear-devs/pear-desktop/pull/4598) feat(plugins): Settings UI (reworked here, see below)
- [#4596](https://github.com/pear-devs/pear-desktop/pull/4596) feat: add canonical shared-link option
- [#4595](https://github.com/pear-devs/pear-desktop/pull/4595) reliable scrobbler implementation with morphe parity (through `scrobbler-parity`)
- [#4592](https://github.com/pear-devs/pear-desktop/pull/4592) Fix silent podcast/RSS playback (CORS-tainted Web Audio graph)
- [#4591](https://github.com/pear-devs/pear-desktop/pull/4591) feat(api-server): added elapsedMilliseconds value for precision
- [#4585](https://github.com/pear-devs/pear-desktop/pull/4585) nix: Add home manager module
- [#4581](https://github.com/pear-devs/pear-desktop/pull/4581) shortcuts: add seek, speed step, and focus-on-double-press keybinds; notify on like/dislike
- [#4580](https://github.com/pear-devs/pear-desktop/pull/4580) feat(big\_romanization): config option to make romaji bigger
- [#4579](https://github.com/pear-devs/pear-desktop/pull/4579) album-color-theme: fix Home page ignoring the theme
- [#4578](https://github.com/pear-devs/pear-desktop/pull/4578) shortcuts: add like/dislike keybinds
- [#4574](https://github.com/pear-devs/pear-desktop/pull/4574) fix: volume api set and get now use the same scale
- [#4573](https://github.com/pear-devs/pear-desktop/pull/4573) fix: show real app info in the about panel
- [#4572](https://github.com/pear-devs/pear-desktop/pull/4572) fix(shortcuts): make "Override media keys" work on Windows and macOS
- [#4571](https://github.com/pear-devs/pear-desktop/pull/4571) feat(shortcuts): enable MPRIS by default on Linux
- [#4570](https://github.com/pear-devs/pear-desktop/pull/4570) feat(plugins): add connection diagnostics to Music Together
- [#4569](https://github.com/pear-devs/pear-desktop/pull/4569) Made the "Build" section look a little bit better.
- [#4567](https://github.com/pear-devs/pear-desktop/pull/4567) feat(plugins): Blocklist — auto-skip blocked artists
- [#4559](https://github.com/pear-devs/pear-desktop/pull/4559) fix: isolate configuration and data paths for windows portable builds
- [#4544](https://github.com/pear-devs/pear-desktop/pull/4544) fix(language-detector): changed tinyld for google Language Detector
- [#4528](https://github.com/pear-devs/pear-desktop/pull/4528) fix(synced-lyrics): korean romanization
- [#4491](https://github.com/pear-devs/pear-desktop/pull/4491) feat(discord): display artist name and avatar in rich presence with caching and optimization
- [#4448](https://github.com/pear-devs/pear-desktop/pull/4448) Make YTM proxy optional in synced-lyrics-plugin
- [#4440](https://github.com/pear-devs/pear-desktop/pull/4440) audio-compressor plugin: add Auto Track Gain to boost quiet tracks
- [#4396](https://github.com/pear-devs/pear-desktop/pull/4396) feat(plugin): audio stream
- [#4357](https://github.com/pear-devs/pear-desktop/pull/4357) Fix repeat mode resetting to off when switching tracks
- [#4311](https://github.com/pear-devs/pear-desktop/pull/4311) Discord RPC artist name fixed
- [#4299](https://github.com/pear-devs/pear-desktop/pull/4299) Add optional macOS vibrancy CSS theme for YouTube Music
- [#4140](https://github.com/pear-devs/pear-desktop/pull/4140) Slack Integration
- [#4103](https://github.com/pear-devs/pear-desktop/pull/4103) add: show YTM user pfp / name in Discord RPC
- [#4093](https://github.com/pear-devs/pear-desktop/pull/4093) feat(plugin): Skip Live Songs - Automatically skip most non-studio recordings
- [#4057](https://github.com/pear-devs/pear-desktop/pull/4057) feat(plugin): Taskbar Progress
- [#2047](https://github.com/pear-devs/pear-desktop/pull/2047) Package for Flatpak

## Left out

### Superseded by another merged PR

- [#4848](https://github.com/pear-devs/pear-desktop/pull/4848) fix(crossfade): stop songs from fading in to silence (by #4774)
- [#4566](https://github.com/pear-devs/pear-desktop/pull/4566) fix(custom-output-device): fix outdated devices and initialization (by #4852)
- [#4242](https://github.com/pear-devs/pear-desktop/pull/4242) fix: resolve volume API reporting 0/stale values (predates the new player UI)
- [#4656](https://github.com/pear-devs/pear-desktop/pull/4656) Playback speed plugin: No preserve pitch option (by #4759)

### Duplicates a merged PR or an existing plugin

- [#4672](https://github.com/pear-devs/pear-desktop/pull/4672) fix: make volume writes round-trip with the reported volume (see #4574)
- [#4701](https://github.com/pear-devs/pear-desktop/pull/4701) feat(plugin/crossfade): implement true simultaneous Spotify-like crossfade with equal power curve (see #4774)
- [#4307](https://github.com/pear-devs/pear-desktop/pull/4307) Fix Crossfade randomly muting music until manual unmute (see #4774)
- [#4713](https://github.com/pear-devs/pear-desktop/pull/4713) feat(shortcuts): add skip forward/backward shortcuts with configurable seconds (see #4581)
- [#4708](https://github.com/pear-devs/pear-desktop/pull/4708) feat(plugins): add Prefer Song plugin (see #4732)
- [#4703](https://github.com/pear-devs/pear-desktop/pull/4703) feat: add option to strip music subdomain from shared links (see #4596)
- [#4605](https://github.com/pear-devs/pear-desktop/pull/4605) feat(playback-speed): add pitch preservation toggle (#4588) (see #4759)
- [#4640](https://github.com/pear-devs/pear-desktop/pull/4640) feat(plugins): add mini player (see #4711)
- [#4043](https://github.com/pear-devs/pear-desktop/pull/4043) Feature/pitch shifter plugin (see #4807)
- [#3291](https://github.com/pear-devs/pear-desktop/pull/3291) feat(plugin): Pitch Shift (see #4807)
- [#4113](https://github.com/pear-devs/pear-desktop/pull/4113) feat(synced-lyrics): NetEase provider (see #4867)
- [#3242](https://github.com/pear-devs/pear-desktop/pull/3242) Add Slack Now Playing plugin (see #4140)
- [#3202](https://github.com/pear-devs/pear-desktop/pull/3202) feat(plugin): playlist and album search plugin (see #4808)
- [#4104](https://github.com/pear-devs/pear-desktop/pull/4104) Plugin: Global Keybinds (see the Shortcuts plugin)
- [#4533](https://github.com/pear-devs/pear-desktop/pull/4533) Feat omniblock (a second ad blocker)
- [#4505](https://github.com/pear-devs/pear-desktop/pull/4505) feat(api-server): add endpoint to play playlists (see #4615)

### Breaking changes

- [#4773](https://github.com/pear-devs/pear-desktop/pull/4773) Rewrite of pear-desktop. (rewrite)
- [#4814](https://github.com/pear-devs/pear-desktop/pull/4814) refactor(plugins): plugin lifecycle, typed IPC and config schemas (plugin refactor)
- [#4003](https://github.com/pear-devs/pear-desktop/pull/4003) misc: replace eslint + prettier with biomejs (replaces ESLint with Biome)
- [#4607](https://github.com/pear-devs/pear-desktop/pull/4607) feat(synced-lyrics): add Google Translate support (renames the product)
- [#4690](https://github.com/pear-devs/pear-desktop/pull/4690) feat: architectural network-level ad filtering and stream separation (removes blocker modes and the age bypass)
- [#4859](https://github.com/pear-devs/pear-desktop/pull/4859) Karaoke Mode (changes the shared audio graph and needs demucs)

### Scrobbler changes, which stay as in `scrobbler-parity`

- [#4276](https://github.com/pear-devs/pear-desktop/pull/4276) Add Libre.fm scrobbler support
- [#4717](https://github.com/pear-devs/pear-desktop/pull/4717) feat(scrobbler): add explicit Log in to Last.fm menu entry
- [#4632](https://github.com/pear-devs/pear-desktop/pull/4632) Better scrobbler: Regex filters and MusicBrainz validation

### Other reasons

- [#4734](https://github.com/pear-devs/pear-desktop/pull/4734) fix: improve lyrics, MPRIS artwork, downloader startup, and IPC isolation (points the repository at the author's fork and bundles unrelated changes)
- [#4792](https://github.com/pear-devs/pear-desktop/pull/4792) feat: add YTM-Immersion plugin (vendors a large extension that talks to unknown servers)
- [#4751](https://github.com/pear-devs/pear-desktop/pull/4751) fix(synced-lyrics): restore MusixMatch provider via user login (restores MusixMatch, which was removed at MusixMatch's request)
- [#4705](https://github.com/pear-devs/pear-desktop/pull/4705) feat(downloader): progress panel and more reliable downloads (does not compile)

### Drafts or unfinished

- [#4824](https://github.com/pear-devs/pear-desktop/pull/4824) feat: add karaoke plugin
- [#4767](https://github.com/pear-devs/pear-desktop/pull/4767) feat(independent-audio): prototype Independent Audio Monitoring
- [#4714](https://github.com/pear-devs/pear-desktop/pull/4714) feat(snappy): preload pages on hover to make page switches faster
- [#4702](https://github.com/pear-devs/pear-desktop/pull/4702) synced lyrics with word sync
- [#4667](https://github.com/pear-devs/pear-desktop/pull/4667) feat: auto-acknowledge content warnings that block playback
- [#4400](https://github.com/pear-devs/pear-desktop/pull/4400) feat(plugins): add Slowed playback plugin
- [#4137](https://github.com/pear-devs/pear-desktop/pull/4137) feat: Interactive notifications, Like/Dislike shortcuts, and Autoplay fixes
- [#3240](https://github.com/pear-devs/pear-desktop/pull/3240) feat(synced-lyrics): lyrics offset

### Stale and conflicting

- [#4551](https://github.com/pear-devs/pear-desktop/pull/4551) feat(downloader): mejorar descargas (concurrencia, reintentos, omitir…
- [#4428](https://github.com/pear-devs/pear-desktop/pull/4428) feat: Desktop workflow enhancements (audio-only, playback recovery, virtual desktop, tray hover mini-player)
- [#4390](https://github.com/pear-devs/pear-desktop/pull/4390) fix(macos): playback, crossfade decipher, packaging, adblocker, dev icon
- [#4350](https://github.com/pear-devs/pear-desktop/pull/4350) feat: Unified Downloader + Taskbar Widget + Audio Visualizer
- [#4349](https://github.com/pear-devs/pear-desktop/pull/4349) feat: Windows 11 Taskbar Widget Mini Player
- [#4348](https://github.com/pear-devs/pear-desktop/pull/4348) feat: Unified Downloader Implementation
- [#3917](https://github.com/pear-devs/pear-desktop/pull/3917) feat(synced-lyrics): add enhanced line effect, improve character display, and fix provider handling
- [#3913](https://github.com/pear-devs/pear-desktop/pull/3913) Improve video toggle plugin: replace dual buttons with single eye icon toggle
- [#3480](https://github.com/pear-devs/pear-desktop/pull/3480) fix(downloader): Implement retry logic for download failures with fal…
- [#3376](https://github.com/pear-devs/pear-desktop/pull/3376) added feature for user agent
- [#2852](https://github.com/pear-devs/pear-desktop/pull/2852) Language update and improvements
- [#2831](https://github.com/pear-devs/pear-desktop/pull/2831) Add custom equalizer plugin with presets (bass booster, rock...) and the ability to add your own presets via a config.json file

### Removed after merging

- [#3642](https://github.com/pear-devs/pear-desktop/pull/3642) feat: button modifier (unfinished: no names or descriptions, on by default, matches English menu text only, leaks page observers)
