// Minimal shared flag so AdminLayout's sidebar navigation can warn about
// unsaved ArticleEditor changes, mirroring the confirm-before-discard check
// that ArticleEditor's own "back" button already does. A module-level
// mutable ref is intentionally the smallest fix for this scope — no React
// Context or state library needed since only two components care about it.
export const unsavedChangesState = { current: false };

export function setHasUnsavedChanges(value: boolean): void {
  unsavedChangesState.current = value;
}

export function hasUnsavedChanges(): boolean {
  return unsavedChangesState.current;
}
