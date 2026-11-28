import React from "react";

export default function EmptyState({ children }) {
  return (
    <div className="empty-state p-8 text-center text-gray-500">
      <p>{children}</p>
    </div>
  );
}
