# Photo files are deleted by a sweep of a table the database fills

A find's photo is two files in a bucket. A database cannot roll back a bucket write. `finds.photo_id` identifies a completed upload, and `photo_deletions` records files to delete. Triggers insert the old photo ID when a find is deleted, replaced, or cleared. An upload reserves its new ID for 15 minutes before writing either file. It removes that reservation in the transaction that points the find at the photo.

The sweep leases one deletable row in a short transaction, then releases the database connection before deleting files from S3. It removes the row after both deletes succeed. A failed or timed out delete leaves the row for retry. The lease expires after one minute, so a crash cannot hold it forever. Repeated deletes are safe because a leased ID has no live upload claim. A sweep runs after photo changes. At startup and every hour, recovery also lists `photos/` and queues IDs absent from both tables. It reads both tables in one repeatable-read transaction so a concurrent upload swap cannot look untracked. Recovery catches a write that finishes after its claim was swept, including a process crash before it could queue itself.

## Considered Options

- **Delete files in the route after the database call.** A crash or a bucket error between the two leaves files nothing remembers, and deleting a walk cascades through rows the route never sees.
- **Delete files first, then the row.** A failure in between leaves a row pointing at a missing file, which the user sees as a broken photo.
- **Hold a database lock during S3 deletion.** A stalled S3 call holds a pool connection and can block ordinary requests. A short lease avoids routine duplicate work. If a delete outlives the lease, two workers can delete the same keys without harming a live photo.
- **Queue a failed upload only in its error handler.** The process can crash after a late write and before it queues the ID. Listing the bucket closes that gap.
- **Bucket lifecycle rules.** They expire by age, not by whether a find still points at the file.

## Consequences

A failed bucket delete keeps its row for the next sweep. A crash after an upload leaves a claim that expires and is swept. Bucket recovery also finds files that arrive after their claim was removed. An orphan can remain until the next hourly recovery when its request does not reach the error handler. Truncating `finds` fires no row trigger; bucket recovery will then queue its former photo files.
