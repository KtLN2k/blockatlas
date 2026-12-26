import { Component, type ReactNode } from 'react';
import { reportError } from '../lib/pulse';

/** When a page breaks, say so and offer a way on instead of a blank screen. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(err: unknown) { reportError(err); }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <section className="wrap page empty-page" role="alert">
        <h1>A block fell out of place.</h1>
        <p className="lede">Something on this page broke. Loading it again usually helps.</p>
        <div className="actions center"><button type="button" className="btn dark" onClick={() => window.location.reload()}>Load again</button><a className="btn light" href="/">Home page</a></div>
      </section>
    );
  }
}
