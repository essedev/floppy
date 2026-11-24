# Cycles

Log of the work done, most recent first. Plans are in [ROADMAP.md](ROADMAP.md), the reasons behind the choices in [ARCHITECTURE.md](ARCHITECTURE.md).

## 17. The site online, with a teaser (24/11/2026)

- **Online** (DECISIONS #13): `floppy.esse.dev` on Cloudflare Workers, before the product is finished, so it promises only what runs today: self-hosting, no sign-in link, a video that streams first and is local once opened, the small-file cost measured on the first instance (about 0.2 s).
- **The landing in plain words**: it spoke to whoever runs the server (buckets, a private link, the control plane's diagram); now to the people who use the disk: the same disk on every Mac, space only for what you open, the apps they already use. Three steps replace the diagram; S3, Docker and licenses stay where they help whoever sets it up.
- **The teaser** (DECISIONS #35, concept I variant C): a Motio project in `promo/`, two languages and two shapes, under the landing's hero with a poster each. Its second cut is one story: the team's 3 TB as a wall of clips to scale, the Mac's 512 GB, the wall lifted into the cloud while the faceplate takes in only the opened projects, the Finder on two Macs with a clip arriving 0.6 s later, the price growing with each colleague, the end card as the faceplate. Slides move by whole pixels, and all 748 frames are identical across renders; the frames picture and music must agree on live in `promo/src/timeline.ts`.
- **Music**: three sketches synthesised from code (`promo/music/`): the disk drive playing, dub techno, electro-funk; same length as the teaser, -16 LUFS, deterministic.
- **Licenses**: the root LICENSE says which parts are not MIT: the control plane (`server/`, `meta/`, `web/`) under AGPL-3.0 (DECISIONS #3), the fonts under the OFL; the README states lead, status and license in both languages.
- **Next**: choose the music by ear and mix it into the teaser.

## 16. Two weeks of use, read from two Macs (06/11/2026)

- **The feedback**: two people of the pilot team wrote down two weeks of use (about 660 GB of video from one Mac, daily work with Claude on the other), with their logs. Kept outside the repository: they name people and clients.
- **The disk leaving the Finder**: the 1 GiB VM ran out eight times in a week, seven in fifty minutes, and the kernel killed Samba, since JuiceFS shields itself; 0.2.7's heap limit never reached that Mac, because an engine update does not remount a mounted disk. The VM now has 2 GiB (1.5 under 16 GB) and 512 MiB more per disk, Samba and the replica go last, a 1 GiB swap file catches a peak, and the first apply after an update remounts each disk once nobody uses it (DECISIONS #32). Measured at 2 GiB: three 2 GB copies with the bucket read in parallel, JuiceFS at 431 MB at most, never under 1,085 MB available.
- **Copies broken by an update**: "Update now" restarted the VM in the middle of a 16 GB copy; it and "Restart" now stay off while this Mac uploads.
- **Floppy read as a 29 GB disk nearly full**: the share's top reported the VM's own filesystem. Samba now answers a disk's size (`floppy-dfree`); the Finder asked the disk folder already, so copies were never refused, measured with 1.2 GB shown free and a 2 GB copy.
- **Low space on the Mac**: below half the reserve the agent freed an empty cache with a line and a notification every two minutes, 36 times in a week; now once per stretch, then quietly only for a cache grown back.
- **Already answered by 0.2.7**: the big copies failing with "write: Invalid argument" (the line, DECISIONS #30), a copy cut short told in the panel (DECISIONS #31). Who uploaded what is in the app's Activity tab, not in `floppy activity`, which is this Mac's own.
- **What is on this Mac** (DECISIONS #33): each project's row says how much of it is here, from JuiceFS's `warmup --check` (`floppy cached`); a video opened from a folder mostly not here brings "Make available" for that folder, once a day. The tester had asked for both; "Make available" existed, unfound.
- **The server through a link** (DECISIONS #34): `floppy://connect?server=...`, "Open in Floppy" on the web's start page; the app asks before taking it.
- **Smaller ones**: Lima stopped logging a failed listen on 445 at every start (a second ignore rule, on 0.0.0.0); the release scripts can notarize once there is a Developer ID; `cp`'s "Attribute not found" did not reproduce with any extended attribute or over an existing file.
- **0.2.9, after 0.2.8 went out**: the app update shows its download (the DMG is about 430 MB and "Aggiorno Floppy" sat still for minutes, taken for stuck), and texts of something under way show the LED blinking instead of an ellipsis.
- **0.2.10**: Settings laid out like macOS System Settings, sections on the left (account, disks, space, general, updates, support), with "Check for updates" reading the latest release at once.
- **Next**: the testers' update with a restart; an Apple Developer account for the notarization.

## 15. Big copies on slow lines (31/10-01/11/2026)

- **The failure reproduced**: a tester's big videos failed halfway with "write: Invalid argument". On the local stack, at 10 Mbps with a 2 s router queue, JuiceFS's 20 parallel uploads held the metadata's commands up to 12 s behind the blocks, past its 5 s write timeout, and the copy failed with "Operation timed out"; at 40 Mbps with 3 s they waited 3.5 s.
- **The bench**: `deploy/local/upload-bench.py` copies to a team disk on the development VM under netem lines (10 to 500 Mbps, short and long router queues, a 60 s outage), or to a real bucket with `STACK=manual`, and checks the copy, the line's use, the metadata's wait, memory and whether the Mac slept; each run keeps a trace of the controller's state.
- **Uploads shaped under the line** (DECISIONS #30): `floppy-uplink` in the VM, cake at a rate found from the round trip to a host JuiceFS talks to. The metadata's wait fell to 92-112 ms on the slow lines, the copy at 83-89% of the line; a fixed `--max-uploads 4` left 2.4 s at 10 Mbps and cut a real line to OVH from 664 to 178 Mbps. Its first version passed every simulated line and fell to 4 Mbps on the real one: Wi-Fi's one-tick delay spikes cut the rate, and a shaper carrying 70-82% of its rate never met the growth condition. Fixed, it gave 576 Mbps there; a simulated Wi-Fi line and a long copy are now in `macos/tests/uplink_test.py`.
- **Memory**: at 500 Mbps the kernel killed Samba and the services, not JuiceFS, which sets its own OOM score to -1000. JuiceFS now runs under `GOMEMLIMIT`, a share of the VM's memory per mounted disk, with the write buffer at two thirds of it.
- **The Mac awake**: idle sleep stopped the VM mid-upload, twice during the bench, and a copy across it failed with an I/O error. The app holds `caffeinate -i` while this Mac writes to a disk or makes something available, and two minutes after.
- **What this Mac uploads** (DECISIONS #31, concept H c3): the panel's title says when a copy is still sending, paused for the line, done or arrived cut short, the disk's row says how much is left and how long, and a copy cut short sits under its disk with its menu. The outcome is read from the file in the VM: the Finder's "copy in progress" mark, a video's boxes. Tried on the development VM with Finder copies of 300 MB and 2 GB under a 40 Mbps line cut for 60 s and 5 min, a truncated clip and a marked one.
- **Next**: release 0.2.7 with these and the Finder-forbidden characters fix, then the tester's logs after it (ROADMAP 2).

## 14. Claude on Floppy (22/10/2026)

- **Two servers and one skill** (DECISIONS #29): the team's state is on the control plane and a Mac's copies are in its VM, which the control plane never reaches, so Claude gets `floppy` (the team) and `floppy-mac` (this Mac), and one skill (`server/src/floppy_server/mcp/SKILL.md`) that tells them apart.
- **The team's server**: `/mcp/` on the control plane, behind its own OAuth 2.1 authorization server at the origin's root (PKCE, dynamic registration, Client ID Metadata Documents; migration 0006, `oauth_clients`, `oauth_authorizations`, `oauth_tokens`). A token acts as one membership, its scopes (`floppy:read`, `write`, `admin`) from each tool's hints, the role read on every call; each tool calls the router function of its REST endpoint, and the ones that would carry an S3 key or a password stay in the admin web. 32 tests in `server/tests/test_mcp.py`.
- **The admin web**: the consent page (`/autorizza`, behind the usual sign-in by mail) and a "Claude" page with the setup command, the address for claude.ai and the person's connections, each disconnectable.
- **This Mac's server**: `floppy-app mcp` on stdio, through the `floppy` command like the app: the disks' state, make available, free up space, this Mac's and the colleagues' activity, the trash, undo a rename, start; it never unmounts. 13 tests.
- **Deploy**: Traefik routes `/mcp` and the OAuth paths to the control plane (`deploy/docker-compose.yml`, `deploy/local/compose.yml`), and `deploy/check/check.py` has two new checks, not run yet.
- **Next**: the deploy to the first instance, a sign-in from Claude Code and from claude.ai against it, and a release that carries `floppy-app mcp` (ROADMAP 1).

## 13. The first people on it (21-22/10/2026)

- **Getting started without help**: a member who signed in found an empty page pointing to an install link no mail carried, and the released app does not know a self-hosted team's address. The admin web now opens on a start page with the Homebrew command, this server's address to type in the app and the disks the person sees (`GET /access/mine`); the invitation mail says so (DECISIONS #12).
- **The space for copies**: a tester read "Spazio massimo per Floppy: 12,9 GB" as the team disk's size. Settings now explains the copies and sets their space in steps of 5 GB (`cache_mb` in the disks file), up to everything the Mac spares; Floppy's own pick is rounded and kept once. A bigger choice grows the VM's disk at the next restart (`limactl edit --disk`, measured 12 to 25 GiB with the filesystem following), and an info note on the panel says what the figure means.
- **The panel**: menus float from their row one at a time, with icons, groups and what the space actions do (concept-g, variant A); the disk's state is centred on its row; the menu bar icon stays a template image after a change of state (it went black on a tinted bar); a globe opens the team's web.
- **Updates from the panel** (DECISIONS #10): the app reads its latest GitHub release once a day and installs it through `brew upgrade` in a shell of its own; Homebrew does not quit an app it runs inside, so the shell ends the old app and opens the new one (from 0.2.6). The control plane takes the latest version from the same releases, so the admin web flags outdated apps again.
- **The Keychain**: without a Developer ID every build asks for the Mac's password once per item read, so the two secrets became one item: one question per update.
- **Admin web**: light and dark only, starting from the system's.
- **Names with `/` or `:`**: Samba's `catia` stores the characters Windows forbids as U+F001-F027, and the activity and trash carry that form: the app drew a missing glyph, Show in Finder pointed at a path the Mac does not have, and warmup and free on such a folder looked for the Mac's name in the VM. The app now shows the Finder's name (`finderName`), Show in Finder translates back (`mac_path`) and the command encodes the path as Samba stores it (`vm_path`).
- **`v0.2.1` to `v0.2.6`**: six releases in two days, the instance redeployed with each server or web change; e2e 20 steps, engine tests 12.
- **Next**: the team on the instance, CapCut in the pilot, a Developer ID if the Keychain question bothers the testers.

## 12. Two people on one disk (18-19/10/2026)

- **Measured first** (ROADMAP): an open Finder window never showed a colleague's file, a clip being copied is visible at 0 bytes and grows in 64 MB steps, the Finder deletes at once and only JuiceFS's hidden trash keeps the file. Concept f decided the answers (DECISIONS #27).
- **The trash**: `floppy trash` lists each disk's trash, a deleted folder as one entry, and puts entries back with `RENAME_NOREPLACE`, never over a file, as "name (ripristinato)" when the name is taken. The app's disk window has it as a tab.
- **The activity**: Samba's `full_audit` in its own log, read by `floppy-activity` in the VM into events kept 30 days (the macOS client's 35 s leases, saves by rename and Samba 4.22's temporary folder names measured on a real audit log); the app sends the team disks' part to the control plane (`file_events`, migration 0005, the one table the application role may delete from) and takes back everyone's. The Activity tab groups close operations, says who, restores and undoes a rename from the row; the trash says who deleted.
- **Live and undo**: "arriving" and "in use" on the panel's project rows, a warning when this Mac opens a file a colleague is still copying, notices with undo for a mass delete and a folder renamed, the colleague told when their rename is undone.
- **The Finder at once** (DECISIONS #28): `floppy-notify` turns the replica's key events into Samba's own change notifications; a colleague's file appears in an open window in 0.6 s, against a control without it that stayed unchanged for 15 s.
- **End to end with two devices**: `deploy/local/e2e.py` now has a colleague (the second device, mounted read-write) and the member's app with its activity; 20 steps pass. Found on the way: an undone rename left no event, a truncating open is recorded as written, the Finder's AppleScript reads the disk rather than the window, and the Mac keeps a folder for minutes after its window closed (178 s, then more than 300 s), which delays a lowered access as much.
- **Updates under a mounted disk**: `floppy setup` restarted Samba every time, and a restarted Samba turns the Mac's open files into I/O errors; it now restarts only when its configuration or package changed, and the end to end run checks an update with a clip open and a Finder window open (the first update to this version still restarts it, for `kernel change notify`).
- **`v0.2.0`**: the app with the trash, the activity and the Finder at once, released with its cask.
- **Next**: deploy the control plane (migration 0005, the activity the app now sends), CapCut in the pilot.

## 11. Online (18/10/2026)

- **The first instance**: `deploy/docker-compose.yml` on a Dokploy host, built from the repository; the shared Traefik got only the provider block of `deploy/traefik/traefik.yml`, kept its default timeouts, and serves one certificate per disk name (`FLOPPY_META_CERT_SCOPE=host`), so no DNS token sits in it. The disks' names resolve to the host without the CDN proxy, which passes only HTTP. Behind the CDN the control plane believes `X-Forwarded-For` from the proxy's network and the CDN's ranges, so rate limits count the client. Mail through SMTP.
- **The team's disk**: manual mode on OVH Milan, bucket versioning on with old versions kept 7 days; mounted on a Mac from the cask, read-write, metadata in replica mode.
- **`v0.1.1`**: the engine mounts the share by the VM's name, `smb://drive@floppy/Floppy`, mapped to the VM's address in its `nsmb.conf` block (no DNS, no mDNS: any host on the LAN could answer a `.local` name, and SMB signing is off), with the IP as fallback, so the Finder reads "floppy"; each install finds its own share. Release notes now come from the Conventional Commits since the previous tag (`scripts/release-notes.sh`, as in Relay).
- **Next**: backups before real files, the team invited, the measures on OVH.

## 10. The team version end to end (17-18/10/2026)

- **Per-disk permissions** (DECISIONS #23-#25, superseding #19 and #22): each person has none, read or read-write on each disk, enforced with one Valkey instance and one bucket per disk. Proven in the spike first: `spike/perdisk.py` (read-only mounts, users and keys, a tampered mount, access lowered while mounted, hidden disks, per-bucket keys on Garage), an immutable share root after a `0555` root and `--all-squash` both failed, and `spike/metatls.py`, the disks' instances behind Traefik on one TLS port routed by name.
- **Control plane** (migration 0003): disks with their own instance and bucket, access per person and per disk written as owed state, applied live and finished by the reconciler, key rotations and windows per disk, and a device configuration with the metadata CA, the Valkey user and each disk's S3 region.
- **Meta service** (`meta/`): one valkey-server per disk as child processes behind an internal API, reached by an opaque label, AOF with `appendfsync always` plus RDB, ACL users saved every 30 s, Traefik's routes over its HTTP provider.
- **Engine**: team disks in `macos/` beside the single-user mode, per disk a Valkey replica and a patched JuiceFS mount under the immutable root, driven by `floppy disks apply` and `floppy disks clear` and never forcing a busy disk; Samba's directory leases off, since the macOS client kept every listed folder open; a kernel lock for the engine; `install.sh` without a `config.env`. The tester zip now carries the patched JuiceFS, its version naming the patch set.
- **App**: sign-in by code or link with PKCE, registration and heartbeat, secrets only in the Keychain; the engine installed and updated from the app bundle (`make app`, the cask in `packaging/homebrew`, DECISIONS #26); the team's disks in the panel and Settings; sign-out and revocation clear the disks before the Keychain.
- **Web**: access as a people-by-disks matrix, disk creation with its bucket and key (manual) or nothing (managed), invitations that list disks, keys and rotations per disk.
- **Deploy**: `deploy/docker-compose.yml` for Dokploy, with the web and the API on one origin and each disk's Valkey on the same 443; `deploy/check/check.py` verifies it behind Dokploy's own Traefik configuration, whose default timeouts turned out to be enough (idle connections held for 10 minutes). Self-hosting pages on the site.
- **End to end** (`deploy/local/`, `e2e.py`): a local instance, a real VM and the app's own code. Sign-in by code in 0.6 s, the disks mounted 5-10 s later, a read-only disk refusing writes, a second device reading the same data, a lowered access remounted read-only 70-72 s later, a revocation cleared in 2-3 s. Found on the way: a managed Garage disk refused uploads because JuiceFS signed with `us-east-1`; each disk's region now reaches the mount.
- **First release**: `v0.1.0` on GitHub with its cask in `essedev/homebrew-floppy`, signed with a stable self-signed identity (`scripts/setup-signing.sh`) so an update keeps the app's Keychain access; installed from the cask on a clean Mac against the local stack.
- **Manual mode on OVH Milan**: `STACK=manual` runs a second local instance whose disks bring their own bucket and key, and `e2e.py` drives it against a real bucket beside a real install: the creation probe, the volume under its own prefix, the region the mounts sign with, the key in no file or argv, 55 MB/s written and 57 MB/s read cold from the Mac. Found on the way: a development VM took the real install's share for its own, so each install now finds its share by the VM address it mounted it from.
- **Without a DNS token**: `FLOPPY_META_CERT_SCOPE=host` gives each disk's route a certificate of its own name from the host's HTTP resolver, for a shared Traefik that should hold no DNS token (DECISIONS #25); the wildcard stays the default.
- **Web**: a panel under the access matrix explains how access works.

## 9. The team product takes shape (17/10/2026)

- **Shared design system** (`design/tokens.css`, `design/mark/`): the tokens, detail set A and the final marks for every surface; colour lives only in the LED, the slot included.
- **Mac app** (`app/`, Tauri from the Portsage skeleton): the menu bar icon in five states, the panel with the Grafite faceplate, Settings and first run; it reads the engine through `floppy status --json`. Tested against a fake engine only.
- **Admin web** (`web/`): every screen of concept E on a typed contract, with a fake API or the real server; "devices" instead of Macs; pages at full width.
- **Control plane** (`server/`, phases 1 and 2): the schema (DATABASE_SCHEMA.md, DECISIONS #16-#22), sign-in by link, code and invitation, people, devices with one Valkey user each, disks with a real `juicefs format`, key rotation, audit log, rate limits, mail in Italian and English, storage modes with team, per-person and per-device S3 keys and a Garage adapter. 142 tests on real PostgreSQL, Valkey and Garage.
- **JuiceFS patch 0003**: `config` and `format` take the S3 key from the environment. A volume formatted without a key lets each Mac mount with its own key from the environment, so per-person and per-device keys need no mount patch (verified on Garage).
- **Site**: a landing for teams sharing big files, with use cases, written for the finished product; header controls drawn from the faceplate; docs pages aligned; Starlight kept for the docs only.
- **Architecture page**: the target architecture only, a plain-words explanation of blocks and caching, and a section on the JuiceFS patches.
- **Name**: Floppy (DECISIONS #14); no live FLOPPY mark for software in the EU; Italian marks from the 1990s still to check on UIBM.
- **In progress**: per-disk permissions (none, read, read-write) with one Valkey instance and one bucket per disk, being verified in the spike before the decisions and the code change.

## 8. The data path (17/10/2026)

- **Bench and link** (`spike/data-bench.sh`, the `shaped` profile): cold reads inside the Linux box and from the Mac, seeks, scrubbing. JuiceFS's own download limit, used so far to simulate the link, lets a megabyte through and then stalls: a seek took 34 ms alone and 390 ms right after another. The link is now a token bucket on Toxiproxy.
- **Causes found**: a cold read downloads the whole block (4 MB); after a jump the readahead of the abandoned position competes with the new one; through its cache the macOS SMB client sends 128 KB pieces out of order and up to 40 MB ahead, and JuiceFS turned them into range requests and downloaded blocks twice.
- **Choices** (DECISIONS #15): 1 MB blocks, 4 MB readahead, a second JuiceFS patch that reads whole blocks inside a sequential stream, with its Go test. In `floppy-mount` for new volumes; the patched JuiceFS reaches the product with the build (ROADMAP).
- **Results at 100 Mbps**: cold reads over SMB 86-93% of the line (target 80%), a cold seek 0.38 s (target 0.4), the first read after a jump 0.40 s, no read over 1.5 s. The acceptance suite passes 17 of 17, `t03` included. At 1 Gbps: 82% of the line, seeks 0.09 s.
- **Not needed**: SMB multichannel. **Still to confirm**: the same numbers on OVH Milan.

## 7. The name: Floppy (17/10/2026)

- **Name chosen** (DECISIONS #14): no active "Floppy" in storage, sync or video, and the only relevant US mark (FLOPPY, Hyperfoo, Inc.) is cancelled. EUIPO and UIBM are still to check; domains are set aside.
- **Renamed from Fluix to Floppy** in one pass: the command (`macos/bin/floppy`), the disk and its mount point `/Volumes/Floppy`, the VM, the `floppy-mount` service, `~/.floppy` and `/var/lib/floppy`, the launchd agent `dev.esse.floppy`, the `# floppy begin/end` block in `nsmb.conf`, the spike (bucket, PostgreSQL user, containers and Docker volumes), the docs, the concepts and the site. The rejected "Floppy" visual direction in the identity concept is now "Diskette". The entries below keep the names of their time.
- **Existing installs keep the old name**: there is no migration code. An install made from an earlier zip is removed with its own `~/.fluix/bin/fluix uninstall`; a new zip installs Floppy beside it. The spike's state from before the rename (the PostgreSQL user, the bucket, `~/.fluix-spike`) does not carry over either.

## 6. Shared metadata that stays fast over the WAN (17/10/2026)

- **Step 0 measured** (`spike/meta-bench.sh`, `spike/meta-access.sh`): with the metadata in PostgreSQL behind a simulated 15 ms link, creating 450 files from the Finder took 820 s and listing 300 files 117 s, against 14 s and 0.24 s with SQLite in the VM. Inside the VM, without Samba, the same listing took 0.12 s: Samba asks JuiceFS about 2,700 questions for it (lookups of `._` names, extended attributes), each a round trip.
- **Architecture chosen** after comparing alternatives (DECISIONS #5): central Valkey with a replica in each VM, JuiceFS patched to read from it (`spike/juicefs-replica`, on v1.4.1), writes as optimistic transactions at one round trip (DECISIONS #6), offline as read-only.
- **Acceptance suite** (`spike/acceptance.py`): two clients, the Mac over SMB, 17 checks; 16 pass with the third round of the patch. Cold listing of 300 files 0.29 s (74.6 s without the replica), a new file visible on the other Mac in 0.01 s, 100 small files in 14.2 s (158 s), offline browsing works and writes fail in 0.1 s, the link back in 0.9 s (34 s), a slow master (1.2 s +/- 0.6 s) never turns the disk read-only, read-your-writes, concurrent renames, revocation. The one failure is a cold read over SMB that sometimes ends in an I/O error, also with local metadata: it moves to the data-path spike, with SMB capping cold reads at about half the line.
- **The patch in three rounds**: reads from the local replica with read-your-writes; writes as optimistic transactions at one round trip; offline only on unambiguous unreachability or 10 s without any answer from the master. A latent bug fixed on the way: after a reformat, a lagging replica could look up to date.
- **Found while testing**: macOS refuses a second SMB mount of the same server and share even on another port; a gentle unmount can leave a stale SMB session that answers I/O errors; the spike needs the SMB timeout raised for `localhost` too.

## 5. Team architecture, identity and the app's design (16-17/10/2026)

- **Team architecture**: login in the browser, a control plane off the data path, the same code self-hosted or hosted, MIT for the app and AGPL-3.0 for the control plane, only standard S3 and database protocols (DECISIONS #2-#4). Drawn in [architecture.html](architecture.html).
- **Identity**: four directions compared ([concept-b-identity](concepts/concept-b-identity.html)); chosen the drive with the Grafite faceplate and the Essenziale icons, and a vocabulary of details taken from the object (DECISIONS #11).
- **Concepts of every surface**: the app panel, settings and notifications ([concept-c-app](concepts/concept-c-app.html), dynamic on the choices), first run and sign-in ([concept-d-onboarding](concepts/concept-d-onboarding.html)), the admin web ([concept-e-admin](concepts/concept-e-admin.html)); every open decision set (DECISIONS #12).
- **Tauri** confirmed over Swift, **Homebrew** as the only channel, **Astro and Starlight** for the site (DECISIONS #9, #10, #13).
- **Name**: "Fluix" collides with Fluix Limited in software; a new name is being chosen (DECISIONS #14).
- **The tester's run** on the 08/10 zip ended well.

## 4. Offline install and open source (16/10/2026)

- **Debian packages in the zip**: Samba, FUSE and their whole dependency closure (94 `.deb`, 38 MB) ship as a local apt repository, fetched by `package.sh` from a `debian:trixie` container with an empty dpkg status. The install no longer reaches any external host; `deb.debian.org` stays as a fallback. Tested on a VM from the zip's image with `deb.debian.org` blocked (18 packages installed from the zip) and with a corrupted `.deb` (fallback taken, same 18 packages).
- **Renamed to Fluix** and prepared as a public repository: command, disk, VM, services and data folder carry the new name, the documentation is in English with an Italian README, MIT license. The git history was rewritten to drop the old name and private references.
- **`make check`**: `bash -n`, `shellcheck` and the prose language check on every script; shellcheck found an unguarded `rm -rf` in `install.sh`, fixed.

## 3. A tester's second install: DNS and log (08/10/2026)

- **What happened**: creating the VM failed because the office DNS answers SERVFAIL for `cloud.debian.org` (already the cause of the silent failure on 6/10). On the rerun, `install.sh` said "Updating" on a VM that never finished, the start hung and `lima.log` went past 50 GB, filling the disk. The tester's diagnosis, verified: the error blocks ended up in the log. The 9.7 GB copy on 6/10 had run at 14 MB/s, the tester's upload.
- **Fixes**: Debian image and JuiceFS inside the zip (406 MB), VM created from the local file (verified in Lima's log); a completed-install marker, with a half-made VM deleted and recreated; messages only on the terminal, a trap that fires once, the log trimmed past 50 MB, a 5-minute start timeout.
- **Tested**: the tester's state reproduced with the real Lima and an unreachable image (half-made VM recognized and recreated, log without error blocks); a clean install from the new zip in about 90 s, a 35 GiB VM disk.
- **Found while testing**: fd 3, inherited by Lima's host agent, kept the install's terminal open; closed for limactl.
- **Delivery**: zip rebuilt with `CACHE_SIZE_MB=15360` (cache up to 15 GB, VM up to about 25 GB on the Mac) and handed to the tester, who reinstalled; the test is in progress ([ROADMAP.md](ROADMAP.md)). The orphan volumes of the failed installs were deleted from the bucket.

## 2. A tester's first run and the space guards (06/10/2026)

- **Incident**: on the tester's Mac (macOS 27.0.1, 16 GB of RAM, 10 GB free out of 228) uploading 9.9 GB and using CapCut filled the Mac's disk. The VM's file could not grow any more, the VM's filesystem failed, CapCut saw "disconnected from server" and every command in the VM answered `Input/output error`. The 9.9 GB were already all on OVH. The first install had also failed silently.
- **Cause**: JuiceFS's space check looks at the VM, not the Mac.
- **Fixes**: a cache ceiling computed from the Mac's space and a VM disk sized on that ceiling; an agent every 2 minutes that restarts the VM and services, frees the cache when the Mac is nearly full and mounts the disk if it is missing; `fstrim` after `free`; a `status` that sees a broken VM; errors that show the log; an explicit update in `install.sh`.
- **Found while testing the fixes**: after the Mac slept the agent remounted the disk as `Fluix-1`, which breaks CapCut projects; an impatient agent force-unmounted a disk busy with a copy; `systemctl is-active` on two units missed a stopped Samba. Fixed and retested: 3 clips copied with 5 agent checks in parallel, identical byte for byte.
- **For the tester**: a clean reinstall after freeing space; the orphan volume to delete from the bucket (done in cycle 3).

## 1. From the analysis to the test package (06/10/2026)

**Goal**: find out whether a remote disk on S3 holds up for video editing on a Mac, and get to something a tester can try.

**Done**:

- **Analysis**: the streaming filesystem category (LucidLink, SpaceFS), the choice of JuiceFS on OVH, costs and alternatives ([ARCHITECTURE.md](ARCHITECTURE.md)).
- **Local spike** (`spike/`): Garage in Docker as S3, latency and bandwidth simulated with Toxiproxy, JuiceFS in a Linux container shared to the Mac over SMB. JuiceFS directly on the Mac needs macFUSE's kernel extension (FUSE-T and FSKit are not enough), the Linux machine with SMB does not.
- **macOS package** (`macos/`, `scripts/package.sh`): a Lima VM with the `vz` backend, the `fluix` command, a zip with `install.sh`, no administrator rights. One volume per Mac generated at install time, so the same zip goes to several people.
- **Test on OVH Milan**: a test bucket with a dedicated user. Uncached playback at 12 MB/s on a 170 Mbps home line, cold seeks around a second, cached like a local disk. Fixed along the way: the `Fluix-1` mount point and caching of uploaded files (`--cache-large-write`).
- **VM RAM**: from 2,060 to 1,035 MB on the Mac, with `memory` at 1 GiB and `--buffer-size` at 256 MB, with the same performance.
- **Panel mockup** for the menu bar (`docs/concepts/concept-a-panel.html`), three variants A, B and C.

**Decisions**: a Linux machine with SMB instead of macFUSE; macOS only with the system layer isolated; a private zip instead of Homebrew for the test; a Tauri app from Portsage instead of Swift, with a first version limited to what the command does. Reasons in [ARCHITECTURE.md](ARCHITECTURE.md).

**Next step**: the test on a tester's Mac ([ROADMAP.md](ROADMAP.md)).
