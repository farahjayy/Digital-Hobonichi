import { useState } from "react";
import { newId, type Todo } from "../../lib/model";
import { Icon } from "../ui/Icon";
import "./night.css";

interface TomorrowTodosProps {
  todos: Todo[];
  onChange: (todos: Todo[]) => void;
  /** Today's unchecked todos, shown as a muted read-only reminder. */
  leftovers: Todo[];
}

export function TomorrowTodos({ todos, onChange, leftovers }: TomorrowTodosProps) {
  const [draft, setDraft] = useState("");

  const addTodo = () => {
    const text = draft.trim();
    if (!text) return;
    onChange([...todos, { id: newId(), text, done: false }]);
    setDraft("");
  };

  const removeTodo = (id: string) => {
    onChange(todos.filter((t) => t.id !== id));
  };

  const moveTodo = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= todos.length) return;
    const next = [...todos];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item!);
    onChange(next);
  };

  return (
    <div>
      {leftovers.length > 0 ? (
        <div className="leftover-list">
          <p className="leftover-title">Still open from today</p>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {leftovers.map((t) => (
              <li key={t.id} className="leftover-item">
                <span className="leftover-dot" aria-hidden="true" />
                {t.text}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {todos.map((todo, index) => (
          <li key={todo.id} className="night-todo-row">
            <span className="night-todo-text">{todo.text}</span>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Move "${todo.text}" up`}
              disabled={index === 0}
              onClick={() => moveTodo(index, -1)}
            >
              <Icon name="chevronUp" size={18} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Move "${todo.text}" down`}
              disabled={index === todos.length - 1}
              onClick={() => moveTodo(index, 1)}
            >
              <Icon name="chevronDown" size={18} />
            </button>
            <button
              type="button"
              className="icon-btn danger"
              aria-label={`Remove "${todo.text}"`}
              onClick={() => removeTodo(todo.id)}
            >
              <Icon name="close" size={18} />
            </button>
          </li>
        ))}
      </ul>

      <form
        className="todo-add"
        onSubmit={(e) => {
          e.preventDefault();
          addTodo();
        }}
      >
        <label htmlFor="night-todo-input" className="visually-hidden">
          Add a to-do for tomorrow
        </label>
        <input
          id="night-todo-input"
          className="text-input"
          value={draft}
          placeholder="Something for tomorrow…"
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="todo-add-btn" aria-label="Add to-do">
          +
        </button>
      </form>
    </div>
  );
}
