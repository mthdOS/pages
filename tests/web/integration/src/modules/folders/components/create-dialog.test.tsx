// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { CreateFolderDialog } from "@modules/folders/components/create-dialog";

vi.mock("@modules/folders/lib/api", () => ({
  createFolder: vi.fn(),
}));

function renderDialog(open: boolean) {
  const queryClient = new QueryClient();

  return render(
    <QueryClientProvider client={queryClient}>
      <CreateFolderDialog open={open} />
    </QueryClientProvider>,
  );
}

describe("CreateFolderDialog", () => {
  test("offers Cancel and Create folder, with no second close control", () => {
    renderDialog(true);

    for (const name of ["Cancel", "Create folder"]) {
      expect(screen.getByRole("button", { name })).toBeTruthy();
    }
    // Cancel is the way out; a corner X would be redundant.
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  test("renders the trigger as a circular icon button", () => {
    renderDialog(false);

    const trigger = screen.getByRole("button", { name: "Create folder" });

    // The pill radius comes from the flavour: the pages flavour sets --corner-pill to a full capsule.
    expect(trigger.classList.contains("rounded-(--corner-pill)")).toBe(true);
    expect(trigger.classList.contains("rounded-md")).toBe(false);
    expect(trigger.classList.contains("size-(--control-xs)")).toBe(true);
  });
});
