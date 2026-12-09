# The client gives a new route point its id

The route editor saves the whole route on every edit, and the walker can edit a point before the save that created it has returned. So the SPA gives each new route point a UUID the moment it appears, and `PUT /route` stores an id no point has yet as a new point with that id. An id that belongs to a point of another walk still gets 400 and saves nothing, and a point sent without an id still gets one from the server.

## Considered Options

- **The server issues every id.** Keeps the server from accepting ids it never issued, but the SPA would need temporary local keys, a queue that builds each body only when it is sent, and a mapping from local keys to server ids after every response, applied to the map, the selection and the pending saves.

## Consequences

The server must check the sent ids against every walk, inside the save's transaction and before writing, so a point of another walk is refused instead of being read as new. A client can choose a point's id, so ids are never proof that the server created a point.
