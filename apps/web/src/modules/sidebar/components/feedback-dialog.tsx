"use client";

import { useRef, useState } from "react";
import { Button } from "@pages/ui/components/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@pages/ui/components/dialog";
import { Form } from "@pages/ui/components/form";
import { ScrollAreaPrimitive, ScrollBar } from "@pages/ui/components/scroll-area";

/**
 * The feedback composer, opened from the sidebar's feedback button.
 *
 * The composer is the content, so the popup holds a header and the composer directly. A
 * `DialogPanel` would wrap it in a second scroll area inside the composer's own. Focus starts in
 * the textarea (the close button is first in tab order otherwise), and Cmd/Ctrl+Enter sends.
 */
export function FeedbackDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const empty = value.trim().length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="sm:max-w-md" initialFocus={textareaRef}>
        {/* Right padding clears the absolute close button, so a wrapped description never runs under it. */}
        <DialogHeader className="pe-16 pb-4">
          <DialogTitle className="text-balance">Feedback</DialogTitle>
          <DialogDescription className="text-pretty">
            Tell us what feels off, what is missing, or what you want next.
          </DialogDescription>
        </DialogHeader>
        <Form
          className="px-6 pb-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (empty) {
              return;
            }
            setValue("");
            onOpenChange(false);
          }}
        >
          <div className="feedback-composer">
            <ScrollAreaPrimitive.Root className="feedback-composer-scroll">
              <ScrollAreaPrimitive.Viewport
                className="feedback-composer-viewport"
                data-slot="scroll-area-viewport"
              >
                <textarea
                  ref={textareaRef}
                  aria-label="Feedback message"
                  className="feedback-composer-textarea"
                  placeholder="Compose your message"
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
              </ScrollAreaPrimitive.Viewport>
              <ScrollBar className="feedback-composer-scrollbar" orientation="vertical" />
              <ScrollAreaPrimitive.Corner data-slot="scroll-area-corner" />
            </ScrollAreaPrimitive.Root>
            <div className="feedback-composer-toolbar">
              <Button className="feedback-composer-submit" disabled={empty} size="sm" type="submit">
                Send
              </Button>
            </div>
          </div>
        </Form>
      </DialogPopup>
    </Dialog>
  );
}
