// A one-button notice popup.
//
// The Destructive Actions section needs to report that a lookup found nothing
// without offering a way to proceed. That is not a yes-popup (there is nothing
// to confirm) and not a challenge, so it shares the same frame and draws a
// single Close button. It exists so a refusal is announced in the operator's
// line of sight, with the same focus and Esc behaviour as the other two.

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { PopupFrame } from "./YesPopup";

export interface NoticePopupProps {
  open: boolean;
  title: string;
  children?: ReactNode;
  closeLabel: string;
  onClose: () => void;
}

export function NoticePopup({ open, title, children, closeLabel, onClose }: NoticePopupProps) {
  return (
    <PopupFrame
      open={open}
      title={title}
      describedBy="notice-popup-body"
      onCancel={onClose}
      actions={
        <Button type="button" variant="outline" onClick={onClose}>
          {closeLabel}
        </Button>
      }
    >
      {children}
    </PopupFrame>
  );
}
