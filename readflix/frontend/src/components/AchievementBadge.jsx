function AchievementBadge({ achievement }) {
  return (
    <div
      className={`achievement-badge ${
        achievement.unlocked ? "achievement-unlocked" : "achievement-locked"
      }`}
    >
      <div className="achievement-icon">
        {achievement.unlocked ? "🏆" : "🔒"}
      </div>

      <div className="achievement-content">
        <h4>{achievement.title}</h4>
        <p>{achievement.description}</p>
      </div>
    </div>
  );
}

export default AchievementBadge;