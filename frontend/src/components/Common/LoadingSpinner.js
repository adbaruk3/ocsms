import React from 'react';

export default function LoadingSpinner({ fullPage = false }) {
  if (fullPage) {
    return (
      <div className="spinner-overlay">
        <div className="text-center">
          <div className="spinner-border text-primary mb-2" role="status"></div>
          <div className="text-muted small">Loading...</div>
        </div>
      </div>
    );
  }
  return (
    <div className="text-center py-4">
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    </div>
  );
}
