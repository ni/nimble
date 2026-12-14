# Query Builder Interaction Design

## Overview

The FV query builder lets users construct filters, apply them to a host
application. The query editor can also be
used independently when an application only needs to edit an expression.

### Background

The builder combines a token-based editor with an apply workflow and optional
Nigel assistance. See the [high-level design](./HLD.md) for the data contracts and
host responsibilities.

## Usage

Use the builder in an application toolbar when users need to compose and apply
filters. Use the editor alone when the application
provides its own apply, persistence, or surrounding workflow. Neither component
executes a query.

### Anatomy

- An icon-only filter button opens the query popover.
- The popover contains the query editor, optional Nigel controls, and Apply
  and Cancel footer actions.
- The editor displays condition chips, AND/OR controls, parentheses, an
  insertion caret, and a condition-editing popover.

### Related Components

The editor uses Nimble controls and FV components, including the multi-select
for static collection choices and date-time picker for date-only values. The
builder supplies the apply workflow around the editor.

## Design

### Configuration

The host supplies field and operator definitions, the current query, labels,
and an optional option resolver. Nigel can be hidden. The editor
supports inline and formatted layouts; formatted layout indents nested groups
without changing the expression.

### Behavior

#### Editing conditions and expressions

Users insert conditions at the caret using field autocomplete or Add
condition. A condition chip opens an editor for its field, operator,
and operand; its remove action removes the condition. Changing a field or
operand kind clears an incompatible value; changing an operator with the same
field and operand kind preserves the value and revalidates it.

AND and OR join conditions or groups. Parentheses express explicit grouping,
including nesting up to four levels. Incomplete expressions remain editable
and show validation feedback rather than being presented as valid queries.
The editor retains unfinished number, date, and structured input in the draft.
An empty query is valid and means no filtering.

Closing a condition editor retains its edits. While it is open, the chip
summary remains stable so that editing does not move its popover; it updates
when the popover closes. Value dropdowns must remain usable outside the
condition popover's bounds.

#### Applying

Apply validates the draft, closes the popover, and applies the query; an
invalid draft stays open with its issues. Cancel, Escape, and clicking outside
close the popover without applying and keep the draft for the next time it
opens.

#### Nigel

When enabled, Ask Nigel opens a prompt. Sending it requests a generated query
from the host, which may provide a preview for review. The component does not
call an AI service itself.

### Mouse Interactions

Users can click chips to edit, remove conditions with their remove buttons,
toggle logical operators, and use the footer actions. The query
popover is initially anchored to the filter button and may open above it
when needed. Its header can be dragged to move it and its bottom corner
dragged to resize it. Double-clicking the header restores its anchored
position; closing also resets position while retaining the resized dimensions.
The popover stays within the viewport and scrolls its contents as needed.

### Non-Mouse Interactions

The filter button and footer actions are keyboard accessible. Condition chips can be activated with Enter or
Space, and their remove controls are separately accessible. The query input
supports token navigation and deletion, autocomplete, and parenthesis entry.
Insertion previews can be activated by keyboard without Tab itself inserting
a token. Escape dismisses the active overlay; closing a condition popover with
Escape returns focus to its chip.

The query popover is a named nonmodal dialog. Focus it with Shift+Tab from its
first control to move it with arrow keys, or resize it with Shift+arrow keys;
arrow keys inside form controls retain their normal behavior. Labels,
expanded states, validation messages, and operation errors are exposed to
assistive technology.

## Future Considerations

Backend query translation, authorization, persistence, and AI integration are
host responsibilities. An Angular-specific adapter is not part of this design.
