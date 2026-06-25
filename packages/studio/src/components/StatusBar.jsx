import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { observer } from "mobx-react";

import useEditorStore from "../visualiser/editor/useEditorStore";

const StatusBarWrapper = styled.div`
  position: absolute;
  bottom: 0;
  right: 0;
  display: flex;
  gap: 1.5em;
  align-items: center;
  padding: 0.2em 0.8em;
  font-size: 0.75em;
  color: var(--color-primary-light);
  background-color: var(--bg-color);
  border-top-left-radius: 6px;
  border-top: 1px solid var(--color-primary-light);
  border-left: 1px solid var(--color-primary-light);
  pointer-events: none;
  user-select: none;
`;

const formatDuration = (ms) => {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
};

const formatAgo = (ms) => {
  const seconds = Math.round(ms / 1000);
  if (seconds < 1) return "just now";
  if (seconds < 60) return `${seconds} s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ago`;
};

const formatTime = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString();
};

export default observer(function StatusBar() {
  const store = useEditorStore();
  const [, setNow] = useState(Date.now());

  // Re-render every second so the "ago" value stays up to date.
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  if (store.processing) {
    return (
      <StatusBarWrapper>
        <span>Building…</span>
      </StatusBarWrapper>
    );
  }

  if (!store.lastBuildAt) return null;

  return (
    <StatusBarWrapper>
      <span title="Last build time">Built at {formatTime(store.lastBuildAt)}</span>
      <span title="Time since last build">{formatAgo(Date.now() - store.lastBuildAt)}</span>
      <span title="Build duration">took {formatDuration(store.lastBuildDuration)}</span>
    </StatusBarWrapper>
  );
});
