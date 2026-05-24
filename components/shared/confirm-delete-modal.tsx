"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { ModalWrapper } from "./modal-wrapper";

interface ConfirmDeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  itemName: string;
  itemType?: string;
}

export function ConfirmDeleteModal({ open, onClose, onConfirm, itemName, itemType = "item" }: ConfirmDeleteModalProps) {
  const [typedName, setTypedName] = useState("");
  const canDelete = typedName === itemName;

  const handleConfirm = () => {
    if (canDelete) {
      onConfirm();
      onClose();
      setTypedName("");
    }
  };

  return (
    <ModalWrapper
      open={open}
      onClose={() => { onClose(); setTypedName(""); }}
      title={`Delete ${itemType}?`}
      width="max-w-sm"
      footer={
        <>
          <button
            onClick={() => { onClose(); setTypedName(""); }}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!canDelete}
            className="bg-error hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-button h-11 px-4 transition-colors"
          >
            Delete Permanently
          </button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center gap-4">
        <div className="w-12 h-12 bg-error-surface rounded-full flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-error" />
        </div>
        <p className="text-text-secondary text-sm">
          This will permanently delete <strong className="text-text-primary">&quot;{itemName}&quot;</strong> and cannot be undone.
        </p>
        <div className="w-full text-left">
          <label className="text-text-secondary text-xs font-medium mb-1 block">
            Type <strong>{itemName}</strong> to confirm
          </label>
          <input
            type="text"
            value={typedName}
            onChange={(e) => setTypedName(e.target.value)}
            placeholder={itemName}
            className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-error w-full font-normal"
          />
        </div>
      </div>
    </ModalWrapper>
  );
}
