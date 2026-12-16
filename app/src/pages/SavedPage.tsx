import { FeedCard } from "../components/FeedCard";
import { useApp } from "../context/AppContext";

export function SavedPage() {
  const { savedItems } = useApp();

  return (
    <div className="page page--saved">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>Saved to read</h1>
        <p className="lede">Stories you tucked away for later.</p>
      </header>

      {savedItems.length === 0 ? (
        <div className="empty-state">
          <h2>No saves yet</h2>
          <p>Tap Save on a feed item to keep it here.</p>
        </div>
      ) : (
        <div className="feed-list">
          {savedItems.map((item, index) => (
            <div
              key={item.id}
              className="feed-list__item"
              style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
            >
              <FeedCard item={item} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
