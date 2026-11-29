import { Component } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button, Logo } from './ui';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('StudyRoom interface error:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="fatal-error">
          <Logo />
          <span className="fatal-error-code">A small detour</span>
          <h1>Let&apos;s get you back into focus.</h1>
          <p>The interface hit an unexpected issue. Your study data is safe — reload the page to reconnect.</p>
          <Button onClick={() => window.location.reload()}><RefreshCw size={17} aria-hidden="true" />Reload StudyRoom</Button>
        </main>
      );
    }
    return this.props.children;
  }
}
