import React from "react";

export function initializeObservability() {}

export function wrapApp<T extends React.ComponentType<any>>(component: T): T {
  return component;
}
