import { useEffect, useRef, useState } from "react";
import { ownerPhotoUrl } from "@/api/finds/owner-photo-url.utils";
import { useRemoveFindPhoto } from "@/api/finds/use-remove-find-photo";
import { useUpdateFind } from "@/api/finds/use-update-find";
import { useUploadFindPhoto } from "@/api/finds/use-upload-find-photo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DeleteFindDialog } from "./delete-find-dialog";
import { FindForm } from "./find-form";
import { FindPhoto } from "./find-photo";
import type { FindPhotoState } from "./photo-selection.types";
import type { OpenFindProps } from "./open-find.types";
import { useOpener } from "./use-opener";
import { usePhotoSelection } from "./use-photo-selection";

export const OpenFind = ({
  walkId,
  find,
  draftNote,
  onClose,
}: OpenFindProps) => {
  const [noteEditor, setNoteEditor] = useState(
    draftNote === undefined
      ? null
      : { initial: draftNote, blank: draftNote.trim() === "" },
  );
  const editing = noteEditor !== null;
  const focusOpener = useOpener();
  const section = useRef<HTMLElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const edited = useRef(false);
  const { updateFind, isUpdating, error, resetUpdate } = useUpdateFind(
    walkId,
    find.id,
  );
  const {
    uploadFindPhoto,
    isUploading,
    error: uploadError,
    resetUpload,
  } = useUploadFindPhoto(walkId, find.id);
  const {
    removeFindPhoto,
    isRemoving,
    error: removeError,
    resetRemove,
  } = useRemoveFindPhoto(walkId, find.id);
  const [lastAction, setLastAction] = useState<
    { kind: "upload"; photo: File } | { kind: "remove" } | null
  >(null);
  const { selection, pick, clear } = usePhotoSelection();
  const photoBusy = isUploading || isRemoving;
  const sendPhoto = (photo: File) => {
    resetRemove();
    setLastAction({ kind: "upload", photo });
    uploadFindPhoto(photo, { onSuccess: clear });
  };
  const hasNote = Boolean(find.note?.trim());
  const hasPhoto = find.photoId !== null;

  let photoState: FindPhotoState = selection;
  if (selection.kind === "selected" && lastAction?.kind === "upload") {
    const { photo } = lastAction;
    if (isUploading) photoState = { kind: "uploading", url: selection.url };
    else if (uploadError) {
      photoState = {
        kind: "failed",
        url: selection.url,
        retry: () => sendPhoto(photo),
      };
    }
  }

  useEffect(() => {
    section.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (!editing) resetUpdate();
  }, [editing, resetUpdate]);
  useEffect(() => {
    if (editing) edited.current = true;
    else if (edited.current) editButton.current?.focus();
  }, [editing]);

  return (
    <section
      ref={editing ? undefined : section}
      tabIndex={-1}
      aria-labelledby={editing ? "find-form-title" : "open-find-title"}
      className="flex flex-col gap-2 outline-none"
      onKeyDown={(event) => {
        if (
          event.key !== "Escape" ||
          event.defaultPrevented ||
          !(event.target instanceof Node) ||
          !event.currentTarget.contains(event.target)
        )
          return;
        event.preventDefault();
        onClose();
        focusOpener();
      }}
    >
      {noteEditor ? (
        <FindForm
          initialNote={noteEditor.initial}
          isSaving={isUpdating}
          failed={error !== null}
          allowEmpty={hasPhoto}
          saveBlocked={photoBusy}
          onNoteChange={(note) => {
            const blank = note.trim() === "";
            if (blank !== noteEditor.blank)
              setNoteEditor({ ...noteEditor, blank });
          }}
          onSave={(note) =>
            updateFind({ note }, { onSuccess: () => setNoteEditor(null) })
          }
          onCancel={() => setNoteEditor(null)}
        />
      ) : (
        <>
          <h2 id="open-find-title" className="type-title">
            {find.title}
          </h2>
          {find.note && <p className="whitespace-pre-wrap">{find.note}</p>}
        </>
      )}
      <FindPhoto
        savedUrl={find.photoId ? ownerPhotoUrl(find.photoId) : undefined}
        state={photoState}
        disabled={isUpdating || photoBusy}
        onPick={async (file) => {
          resetUpload();
          resetRemove();
          const photo = await pick(file);
          if (photo) sendPhoto(photo);
        }}
        remove={
          hasPhoto
            ? hasNote && !noteEditor?.blank
              ? {
                  kind: "allowed",
                  onRemove: () => {
                    resetUpload();
                    setLastAction({ kind: "remove" });
                    removeFindPhoto(undefined, { onSuccess: clear });
                  },
                }
              : { kind: "blocked" }
            : undefined
        }
      />
      {lastAction?.kind === "remove" && removeError && (
        <Alert variant="destructive">
          <AlertDescription className="text-current">
            Couldn't remove the photo.
          </AlertDescription>
        </Alert>
      )}
      {!editing && (
        <div className="flex gap-2">
          <Button
            ref={editButton}
            type="button"
            variant="outline"
            onClick={() => {
              setNoteEditor({ initial: find.note ?? "", blank: !hasNote });
            }}
          >
            Edit
          </Button>
          <DeleteFindDialog walkId={walkId} findId={find.id} />
        </div>
      )}
    </section>
  );
};
