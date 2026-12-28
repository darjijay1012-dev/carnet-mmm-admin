"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface ModalWrapperProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: string;
  footer?: React.ReactNode;
  /** For a window with a lot filled in: a tap beside it must not throw that away. */
  keepOpen?: boolean;
}

export function ModalWrapper({ open, onClose, title, children, width = "max-w-lg", footer, keepOpen }: ModalWrapperProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Dialog.Content
            className={cn(
              "bg-surface rounded-modal shadow-modal w-full relative flex flex-col max-h-[90vh]",
              width
            )}
            onClick={(e) => e.stopPropagation()}
            onPointerDownOutside={(e) => keepOpen && e.preventDefault()}
          >
            <div className="flex items-center justify-between gap-3 p-4 sm:p-6 border-b border-divider flex-shrink-0">
              <Dialog.Title className="text-text-primary font-semibold text-xl">{title}</Dialog.Title>
              <button
                onClick={onClose}
                aria-label="Close"
                className="text-text-secondary hover:text-text-primary transition-colors rounded-lg w-11 h-11 -mr-2.5 -my-2.5 flex items-center justify-center flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto flex-1">{children}</div>
            {footer && (
              <div className="p-4 sm:p-6 border-t border-divider flex-shrink-0 flex flex-wrap items-center justify-end gap-3">
                {footer}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
