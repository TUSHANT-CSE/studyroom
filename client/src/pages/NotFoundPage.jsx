import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, EmptyState } from '../components/ui';

export function NotFoundPage() {
  return (
    <main className="not-found-page" id="main-content">
      <EmptyState
        icon={Compass}
        title="This page wandered off"
        description="The link may be outdated, or the room may no longer be available. Your next focus session is still waiting."
        action={<Button as={Link} to="/"><ArrowLeft size={17} aria-hidden="true" />Back to dashboard</Button>}
      />
    </main>
  );
}
