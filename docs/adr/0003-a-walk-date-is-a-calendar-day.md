# A walk's date is a calendar day, never a timestamp

A walk's date travels as `YYYY-MM-DD` and is stored as a Postgres `date`, never a JavaScript `Date` or a timestamp, so no time zone can move it by a day. Only the browser knows the walker's today, so "defaults to today" is the SPA's job, computed from the local day, and the API accepts any valid day.

## Considered Options

- **A UTC timestamp.** Orders walks finely, but shows the wrong day in the evening west of Greenwich, and a walk has no meaningful time.
