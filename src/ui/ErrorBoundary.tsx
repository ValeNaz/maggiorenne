import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "./primitives/Button";

const SAVE_KEY = "maggiorenne-save";

interface State {
  failed: boolean;
}

/** Ultima rete di sicurezza: messaggio gentile e pulsante che azzera il salvataggio. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[maggiorenne] Errore nella UI", error, info.componentStack);
  }

  private restart = (): void => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } finally {
      window.location.reload();
    }
  };

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="paper-desk flex h-full items-center justify-center p-4">
        <div role="alert" className="paper-sheet max-w-md p-6 shadow-hard-lg">
          <p className="label-typed">Errore di protocollo</p>
          <h1 className="mt-1 text-3xl font-extrabold">Ops, la pratica si è inceppata.</h1>
          <p className="mt-3 text-lg">
            Qualcosa non ha funzionato. Ricominciando da capo cancelli il salvataggio e riparti da
            zero.
          </p>
          <Button variant="primary" size="lg" className="mt-5" onClick={this.restart}>
            Ricomincia
          </Button>
        </div>
      </main>
    );
  }
}
