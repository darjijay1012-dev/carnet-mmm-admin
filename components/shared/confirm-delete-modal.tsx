"use client";

import { ModalWrapper } from "./modal-wrapper";

interface ConfirmDeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  itemName: string;
  itemType?: string;
  /** A gentler way out, when there is one. */
  hint?: string;
}

/** Asks once before something is gone for good. */
export function ConfirmDeleteModal({ open, onClose, onConfirm, itemName, itemType = "item", hint }: ConfirmDeleteModalProps) {
  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title={`Delete this ${itemType}?`}
      width="max-w-sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="border border-divider text-text-primary font-medium text-sm rounded-button h-11 px-5 hover:bg-surface-variant transition-colors"
          >
            Keep it
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="bg-error hover:bg-red-700 text-white font-semibold text-sm rounded-button h-11 px-5 transition-colors"
          >
            Yes, delete
          </button>
        </>
      }
    >
      <p className="text-text-primary text-[15px] leading-relaxed">
        <strong>{itemName}</strong>
        {" will be deleted for good. You can't get it back."}
      </p>
      {hint && <p className="text-text-secondary text-sm mt-3">{hint}</p>}
    </ModalWrapper>
  );
}
