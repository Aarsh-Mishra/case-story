# Instructions for coding agents

Read [docs/progress.md](docs/progress.md) first. It has the current state, [what is next](docs/progress.md#what-is-next), and the known gaps. Update it in the same commit as each change.

## Now

The planned app is finished and the finale is over. Nothing is in progress. Make small, tested changes that cannot break the [demo script](docs/demo-script.md), and ask Aarsh before starting a large feature.

## Rules

- **Voice comes first.** Every voice step must also work by tapping and typing.
- **The AI listens, and the code decides.** Never share or confirm anything without a clear yes.
- **Follow the layers.** Frontend: page → logic → crud. Backend: router → logic → crud → models.
- **Keep code simple.** Small functions, clear names, and a one-line description at the top of each file. Comment only to explain why.
- **Keep secrets out.** The Sarvam key lives only in `.env`. Never print, log, or commit it, and never send it to the browser. This repository is public.
- **Keep people's words private.** Do not log speech, issue text, or locations.
- **Use Git carefully.** Work on a new branch, push over SSH with Aarsh's personal account (not `gh`, which is signed in to a work account), and merge to `main` only when Aarsh says so. Do not add GitHub Actions.

## Check every change

Commands are in [Run and test](docs/progress.md#run-and-test). Run the backend tests and the browser tests, then go through the demo script once.
