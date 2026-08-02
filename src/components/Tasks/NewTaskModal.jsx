import { useState } from "react";
import Modal from "../common/Modal.jsx";
import { ApiError } from "../../api/httpClient.js";

export default function NewTaskModal({ initialName, onClose, onCreate }) {
  const [name, setName] = useState(initialName || "");
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [nameError, setNameError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError("Заголовок не может быть пустым");
      return;
    }
    setNameError(null);
    setError(null);
    setSubmitting(true);
    try {
      await onCreate({ name: trimmedName, text });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось создать задачу");
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Новая задача" eyebrow="Создание" onClose={onClose} width="md">
      <form onSubmit={handleSubmit}>
        {error ? <div className="form-banner">{error}</div> : null}

        <div className={`field ${nameError ? "has-error" : ""}`}>
          <label htmlFor="new-task-name">Заголовок</label>
          <input
            id="new-task-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(null);
            }}
            autoFocus
          />
          {nameError ? <span className="field-error">{nameError}</span> : null}
        </div>

        <div className="field">
          <label htmlFor="new-task-text">Описание</label>
          <textarea
            id="new-task-text"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Необязательно"
          />
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? "Добавляю…" : "Отправить"}
        </button>
      </form>
    </Modal>
  );
}
