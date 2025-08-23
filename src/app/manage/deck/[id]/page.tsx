import React from "react";
import DeckDetailClient from "./DeckDetailClient";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  return <DeckDetailClient deckId={parseInt(id, 10)} />;
}
