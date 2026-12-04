# Photo files are deleted by a sweep of a table the database fills

A find's photo is two files in a bucket, and a database cannot roll back a bucket, so no order of writes keeps rows and files in step through every crash. Instead every `photos/<id>/` key has its id either in `finds.photo_id` or in `photo_deletions`, and files are deleted only for ids in that table. Triggers on `finds` insert the old id when a find is deleted (alone or through its walk) or its photo is replaced or cleared, so no code path can forget. An upload reserves its new id in `photo_deletions` with a 15-minute claim before writing, and claims it back in the same transaction that points the find at it. A sweep, run after each photo request, at startup and every hour, takes one row at a time with `FOR UPDATE SKIP LOCKED`, deletes its files while holding the row lock, and deletes the row only once the bucket call succeeded.

## Considered Options

- **Delete files in the route after the database call.** A crash or a bucket error between the two leaves files nothing remembers, and deleting a walk cascades through rows the route never sees.
- **Delete files first, then the row.** A failure in between leaves a row pointing at a missing file, which the user sees as a broken photo.
- **Run the sweep without holding the lock across the bucket calls.** Two replicas could erase the same id, and one could erase an id an upload had just claimed back. Holding the lock keeps one writer per id.
- **Bucket lifecycle rules.** They expire by age, not by whether a find still points at the file.

## Consequences

A failed bucket delete keeps its row and is retried by the next sweep, and a crash after an upload wrote its files leaves a claim that expires and is swept. The lock holds a database connection for the length of a bucket delete, which is acceptable with one API replica and a handful of rows. More replicas or a slow bucket would call for a short lease column instead of the row lock. Anything that writes `finds.photo_id` or deletes finds gets the cleanup for free, but truncating `finds` fires no row trigger and leaves its files behind.
