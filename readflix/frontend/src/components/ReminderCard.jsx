function ReminderCard({ reminder, onDelete }) {
  return (
    <div className="reminder-card">
      <div className="reminder-card-top">
        <div>
          <h4>{reminder.label || "Нагадування"}</h4>
          <p>Час: {reminder.time}</p>
        </div>

        {onDelete && (
          <button
            className="btn btn-danger small"
            onClick={() => onDelete(reminder.id)}
          >
            Видалити
          </button>
        )}
      </div>
    </div>
  );
}

export default ReminderCard;