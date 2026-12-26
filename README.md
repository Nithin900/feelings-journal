# Feelings journal

A phone-friendly emotions journal based on the RULER skills, the Mood Meter, the Meta-Moment and the Blueprint in Marc Brackett's *Permission to Feel* (2019).

**Open it:** https://nithin900.github.io/feelings-journal/

- Entries are saved in your browser on your own device. Nothing is sent to this repo or to any server.
- Works offline once opened. Add it to your home screen to use it like an app.
- The Reminder tab adds a daily repeating event to your phone's calendar.
- The Entries tab can save and restore a backup file. Don't commit a backup here, since this repo is public.

## Change the text

Edit `journal.md`, then run `python3 tools/build.py` and push. Run the build after any change in `docs/`, so phones pick up the new version. GitHub Pages serves the `docs` folder on `main`.

Renaming a heading above a template gives it a new id, and entries already saved under the old one lose their labels.

The prompts are written or adapted for this journal. It isn't an official RULER product, and the book isn't included.
