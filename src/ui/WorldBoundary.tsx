import { Component, type ReactNode } from 'react';

type Props = { onError: () => void; children: ReactNode };
type State = { failed: boolean };

/** If the 3D island fails to load or crashes, quietly switch to the 2D island instead. */
export class WorldBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('3D island unavailable, showing the 2D island instead.', error);
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Shown while the 3D island's code downloads. */
export function WorldLoading() {
  return (
    <div className="w3-loading" role="status">
      <span className="w3-loading-mark" aria-hidden="true" />
      <span>Building the island…</span>
    </div>
  );
}
