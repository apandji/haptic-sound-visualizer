# haptics-drive: per-reading EEG, events, raw signal, baseline drives

A change to `washu-dev/haptics-drive`, delivered here because the session that
wrote it could not push to that repository. It is five commits on top of
haptics-drive `main` at `72e8ee0` ("Restore README content and formatting").

| File | What it is |
|------|------------|
| `eeg-readings-events-baseline.bundle` | All five commits, as a git bundle. Use this. |
| `0001-eeg-readings-events-raw-baseline.patch` | First commit as a readable patch, as a fallback. |
| `0002-live-brainwave-chart.patch` | Second commit (live brainwave chart) as a patch, as a fallback. |
| `0003-eeg-mac-auto.patch` | Third commit (`--eeg-mac auto`) as a patch, as a fallback. |
| `0004-eeg-native-bluetooth.patch` | Fourth commit (`--eeg-port native`) as a patch, as a fallback. |
| `0005-pin-brainflow.patch` | Fifth commit (pins `brainflow==5.20.1`) as a patch, as a fallback. |

## What changed

- **EEG band powers are stored one row per reading** (`brainwave_readings`), written about once a second during the
  drive instead of as one JSON blob at the end. Missing or invalid values are `NULL` and the row is flagged `exclude = 1`.
- **Haptic onsets/offsets and speed-limit changes are stored as events** (`trial_events`), on the same clock as the readings.
- **Raw EEG samples are saved per trial** to `Carla/PythonAPI/examples/eeg_raw/trial_<id>_<time>.csv.gz`.
- **Baseline drives:** a "Baseline drive (no haptics)" checkbox on the Test page. Haptics are forced off and the trial is tagged.
- **Live brainwave chart:** Live Telemetry on the Test page shows the five EEG bands over a rolling 60 seconds, under the speed chart.
- **Analyze** reads the new rows, marks lane alerts and speed-limit changes on the band chart, and badges baseline trials.

`EEG_DATA.md` in haptics-drive (added by this change) describes the tables and has an example query.

## Apply it and push

In a clone of haptics-drive, with this repository checked out next to it:

```bash
git fetch ../haptic-sound-visualizer/patches/haptics-drive/eeg-readings-events-baseline.bundle eeg-readings-events-baseline:eeg-readings-events-baseline
```

```bash
git checkout eeg-readings-events-baseline
```

```bash
git push -u origin eeg-readings-events-baseline
```

**Already have the branch** (from an earlier version of this bundle)? Update it instead, while on the branch:

```bash
git pull --ff-only ../haptic-sound-visualizer/patches/haptics-drive/eeg-readings-events-baseline.bundle eeg-readings-events-baseline
```

```bash
git push
```

Fallback, if the bundle cannot be fetched: `git checkout -b eeg-readings-events-baseline origin/main`, then
`git am ../haptic-sound-visualizer/patches/haptics-drive/000*.patch`.

## Run sheet

Start from a fresh database: delete `Carla/PythonAPI/examples/haptics_drive.db` if one exists.

**1. Mock run (any machine, no hardware).**

```bash
python -m pip install -r requirements.txt
```

```bash
python ./Carla/PythonAPI/examples/launcher.py --mock-eeg --mock-carla
```

In the browser: create a session, go through to Simulation Control, tick **Baseline drive (no haptics)**, start the
simulation, let it run for a minute, stop it. Untick the box and do a second, normal drive. Then open Analyze and check:

- during each drive, Live Telemetry shows a moving brainwave chart under the speed chart;
- both trials are listed, the first with a **Baseline** badge;
- the normal drive's band chart shows dotted lane-alert markers;
- `Carla/PythonAPI/examples/eeg_raw/` contains one `.csv.gz` per trial.

**2. Real run (Windows workstation, CARLA running, headset on).**

```bash
python ./Carla/PythonAPI/examples/launcher.py --eeg-port COM5
```

Replace `COM5` with the Ganglion dongle's port. The launcher's default port is a Linux path and will not work on
Windows. If the headset is not the one whose Bluetooth address is the launcher default, add `--eeg-mac auto` to let
the dongle find the board (as haptic-sound-visualizer does), or `--eeg-mac` followed by the board's address.

If the dongle cannot be opened (BrainFlow prints `failed to Open Ganglion Device 13`), first check
`python -m pip show brainflow` says 5.20.1: 5.24.0 failed this way on the lab iMac and 5.20.1 connected. Failing that, `--eeg-port native` skips
the dongle and uses the computer's own Bluetooth. This path has not been tried against a real headset.

Repeat the baseline drive and the normal drive, then check the same three things, plus:

- the terminal prints `[raw] Recording raw EEG to ...` when a drive starts and `[raw] Saved N raw EEG samples ...` when
  it ends, with N close to 200 x the drive's length in seconds;
- no `[raw] Warning: gap of ...` lines;
- the terminal prints `Labeled N EEG readings and saved M events for trial ...` a few seconds after each drive.

## What was and was not verified

Verified in a Linux cloud session: the full test suite (220 passed, 1 skipped), a mock session with a baseline drive
and a normal drive, the Test and Analyze pages in a browser, and the raw-recording code against BrainFlow's built-in
simulated board.

Not verified: a real Ganglion headset, real CARLA with the wheel and vest, and Windows. Whether haptics are fully
silent during a baseline drive depends on the simulator's existing "no haptics" switch, which could not be exercised here.
