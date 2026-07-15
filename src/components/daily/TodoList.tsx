import { useState } from "react";
import { Card } from "../ui/Card";
import { Checkbox } from "../ui/Checkbox";
import { newId, type Todo } from "../../lib/model";
import "./daily.css";

interface TodoListProps {
  todos: Todo[];
  onChange: (todos: Todo[]) => void;
}

export function TodoList({ todos, onChange }: TodoListProps) {
  const [draft, setDraft] = useState("");

  const addTodo = () => {
    const text = draft.trim();
    if (!text) return;
    onChange([...todos, { id: newId(), text, done: false }]);
    setDraft("");
  };

  const toggleTodo = (id: string, done: boolean) => {
    onChange(todos.map((t) => (t.id === id ? { ...t, done } : t)));
  };

  return (
    <Card title="Today's to-dos">
      {todos.length === 0 ? (
        <p className="todo-hint">Nothing planned — add something, or plan tonight 🌙</p>
      ) : (
        <ul className="todo-list" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {todos.map((todo) => (
            <li key={todo.id} className="todo-row">
              <Checkbox
                checked={todo.done}
                onChange={(done) => toggleTodo(todo.id, done)}
                label={todo.text}
                strike
              />
            </li>
          ))}
        </ul>
      )}
      <form
        className="todo-add"
        onSubmit={(e) => {
          e.preventDefault();
          addTodo();
        }}
      >
        <label htmlFor="todo-add-input" className="visually-hidden">
          Add a to-do
        </label>
        <input
          id="todo-add-input"
          className="text-input"
          value={draft}
          placeholder="Add a to-do…"
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="todo-add-btn" aria-label="Add to-do">
          +
        </button>
      </form>
    </Card>
  );
}
