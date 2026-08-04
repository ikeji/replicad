import React from "react";
import styled from "styled-components";

const Wrapper = styled.div`
  position: absolute;
  top: 0.5em;
  left: 0.75em;
  display: flex;
  flex-wrap: wrap;
  gap: 0.3em 0.9em;
  font-size: 0.7em;
  color: var(--color-primary-light);
  opacity: 0.8;
  pointer-events: none;
  user-select: none;

  & kbd {
    font-family: inherit;
    border: 1px solid var(--color-primary-light);
    border-radius: 3px;
    padding: 0 0.35em;
    margin-right: 0.3em;
  }
`;

const SHORTCUTS = [
  ["0", "Default"],
  ["1", "Front"],
  ["2", "Top"],
  ["3", "Right"],
  ["4", "Rear"],
  ["5", "Bottom"],
  ["6", "Left"],
  ["F", "Fit"],
];

export default function ViewShortcutsHelp() {
  return (
    <Wrapper>
      {SHORTCUTS.map(([key, label]) => (
        <span key={key}>
          <kbd>{key}</kbd>
          {label}
        </span>
      ))}
    </Wrapper>
  );
}
