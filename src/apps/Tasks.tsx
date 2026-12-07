import { useState } from "react";
import {
  Plus,
  Check,
  Trash2,
  ListTodo,
  LayoutGrid,
  CalendarDays,
  Flag,
} from "lucide-react";
import { useOS, uid } from "../core/store";
import type { Task } from "../core/types";
export default function Tasks() {
  const s = useOS();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [category, setCategory] = useState("Personal");
  const [view, setView] = useState("all");
  const [kanban, setKanban] = useState(false);
  const completed = s.tasks.filter((t) => t.done).length;
  const patch = (id: string, p: Partial<Task>) =>
    s.setTasks(s.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const tasks = s.tasks.filter((t) =>
    view === "all" || view === "done"
      ? view === "all" || t.done
      : view === "today"
        ? t.due === new Date().toLocaleDateString("en-CA")
        : !t.done,
  );
  return (
    <div className="tasks-app">
      <header className="page-header">
        <div>
          <div className="eyebrow">ONE THING AT A TIME</div>
          <h1>A little more clarity.</h1>
          <p>
            {s.tasks.length
              ? `${completed} of ${s.tasks.length} tasks complete`
              : "Your day, at your pace."}
          </p>
        </div>
        <button onClick={() => setKanban(!kanban)}>
          <LayoutGrid size={17} />
          {kanban ? "List view" : "Board view"}
        </button>
      </header>
      <div className="task-progress">
        <span
          style={{
            width: s.tasks.length
              ? (completed / s.tasks.length) * 100 + "%"
              : "0%",
          }}
        />
      </div>
      <form
        className="task-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          s.setTasks([
            ...s.tasks,
            {
              id: uid(),
              title: title.trim(),
              done: false,
              due,
              priority,
              category,
            },
          ]);
          setTitle("");
        }}
      >
        <div>
          <Plus size={19} />
          <input
            required
            aria-label="New task"
            placeholder="What would you like to do?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <input
          type="date"
          aria-label="Due date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
        />
        <select
          aria-label="Task priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as Task["priority"])}
        >
          <option value="low">Low priority</option>
          <option value="medium">Medium priority</option>
          <option value="high">High priority</option>
        </select>
        <input
          aria-label="Task category"
          placeholder="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <button className="primary">Add task</button>
      </form>
      <div className="segmented task-filters">
        {["all", "active", "today", "done"].map((v) => (
          <button
            key={v}
            className={view === v ? "selected" : ""}
            onClick={() => setView(v)}
          >
            {v}
          </button>
        ))}
      </div>
      <div className={kanban ? "kanban" : "task-list"}>
        {(kanban ? ["To do", "Done"] : ["Tasks"]).map((column) => (
          <section key={column}>
            {kanban && <h3>{column}</h3>}
            {tasks
              .filter((t) => !kanban || t.done === (column === "Done"))
              .map((t) => (
                <article key={t.id} className={t.done ? "done" : ""}>
                  <button
                    className="task-check"
                    aria-label={
                      "Mark " + t.title + (t.done ? " incomplete" : " complete")
                    }
                    onClick={() => patch(t.id, { done: !t.done })}
                  >
                    {t.done && <Check size={15} />}
                  </button>
                  <div>
                    <input
                      className="task-title"
                      aria-label="Task title"
                      value={t.title}
                      onChange={(e) => patch(t.id, { title: e.target.value })}
                    />
                    <small>
                      {t.category}
                      {t.due && (
                        <>
                          {" "}
                          · <CalendarDays size={12} />
                          {t.due}
                        </>
                      )}
                    </small>
                  </div>
                  <select
                    aria-label={"Priority for " + t.title}
                    value={t.priority}
                    className={"priority " + t.priority}
                    onChange={(e) =>
                      patch(t.id, {
                        priority: e.target.value as Task["priority"],
                      })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                  <button
                    aria-label={"Delete " + t.title}
                    onClick={() =>
                      s.setTasks(s.tasks.filter((v) => v.id !== t.id))
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </article>
              ))}
          </section>
        ))}
        {!tasks.length && (
          <div className="empty">
            <ListTodo size={34} />
            <h3>Room to breathe.</h3>
            <p>Add a task to start shaping your day.</p>
          </div>
        )}
      </div>
      <footer className="app-status">
        Due-date reminders appear while PixelOS is open.
      </footer>
    </div>
  );
}
