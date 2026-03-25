"use client";

import React from "react";
import { Button } from "@/components/ui/button";

interface Props { children: React.ReactNode; }
interface State { hasError: boolean; error?: Error; }

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[50vh] items-center justify-center px-4">
          <div className="text-center">
            <h2 className="text-2xl font-bold">Something went wrong</h2>
            <p className="text-muted-foreground mt-2 max-w-md">{this.state.error?.message || "An unexpected error occurred."}</p>
            <Button className="mt-4" onClick={() => this.setState({ hasError: false })}>Try Again</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
