---
paths:
  - "app/**"
---
# The menu bar app

- **The panel's title says what matters most now, by a fixed priority** (DECISIONS #31): a disk in trouble, a copy to redo, the job this Mac started, an upload paused or in progress, the uploads done for a few minutes, then connected. Details belong to the rows; a new state takes a place in that order rather than a notice of its own.
- **The app never forces a disk**: it runs `floppy start`, stop and restart only when the user asks (CLAUDE.md, "Never unmount or remount a mounted disk automatically"). Team disks change only through `floppy disks apply` from `team.rs`, which remounts a disk only when it is free and reports it `pending` otherwise; apply never runs while Floppy is stopped (it would start it), nor during install, setup, start, stop or restart.
- **Sign-out and revocation clear the disks first**: `floppy disks clear`, then the Keychain; a failed clear stays pending in `prefs.json` and is retried, since the server revokes without a rotation window on that assumption.
- **A figure in the panel names what it measures** (DECISIONS #36): beside the name or a disk, a bare "x / y GB" reads as the disk's size. This Mac's copies say they are here (`qui`, `su questo Mac`), a limit says it is one (`fino a`), the team's size says where it lives (`nel cloud`).
- **Base CSS rules go in `@layer base`**: outside a layer they beat Tailwind's utilities (a primary button rendered invisible).
- **Tray images are drawn 18 pt high**: the template PNGs are padded to 24x18 for that.
- **The engine is reached only through `engine.rs`**, with the binary from `FLOPPY_BIN` or `$FLOPPY_HOME/bin/floppy` (default `~/.floppy`) and a fixed PATH; tests use fake `floppy` scripts and fake bundles in temp folders, never the real install.
- **The engine is installed only by the bundled `install.sh`** (`installer.rs`), never copied by the app itself; an update over a working disk waits for the user, because `floppy setup` restarts the drive.
