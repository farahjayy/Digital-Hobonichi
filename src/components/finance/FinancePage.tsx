import { useMemo, useState, type CSSProperties } from "react";
import { useJournalStore } from "../../store/journalStore";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { Collapsible } from "../ui/Collapsible";
import { Icon } from "../ui/Icon";
import {
  CATEGORY_SUGGESTIONS,
  categoriesIn,
  colorTokenForCategory,
  formatMoney,
  isQuickAddError,
  parseQuickAdd,
  totalOf,
} from "../../lib/finance";
import { parseFinanceBulkText } from "../../lib/financeImport";
import { addMonthsTo, formatMonthTitle, fromDayKey, todayKey, toMonthKey } from "../../lib/dates";
import type { FinanceEntry } from "../../lib/model";
import "./finance.css";
import "../daily/daily.css";
import "../night/night.css";

const CATEGORY_LIST_ID = "finance-category-suggestions";

function chipStyle(category: string): CSSProperties {
  return { "--chip-color": `var(${colorTokenForCategory(category)})` } as CSSProperties;
}

interface FormState {
  date: string;
  amount: string;
  category: string;
  note: string;
}

function emptyForm(defaultDate: string): FormState {
  return { date: defaultDate, amount: "", category: "", note: "" };
}

export function FinancePage() {
  const [cursor, setCursor] = useState(() => new Date());
  const [filter, setFilter] = useState<string>("all");
  const [quickText, setQuickText] = useState("");
  const [quickError, setQuickError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const monthKey = toMonthKey(cursor);
  const defaultDate =
    monthKey === toMonthKey(new Date()) ? todayKey() : `${monthKey}-01`;
  const [form, setForm] = useState<FormState>(() => emptyForm(defaultDate));

  const month = useJournalStore((s) => s.journal?.finance[monthKey]);
  const addFinanceEntry = useJournalStore((s) => s.addFinanceEntry);
  const updateFinanceEntry = useJournalStore((s) => s.updateFinanceEntry);
  const deleteFinanceEntry = useJournalStore((s) => s.deleteFinanceEntry);
  const importFinanceEntries = useJournalStore((s) => s.importFinanceEntries);

  const [bulkText, setBulkText] = useState("");
  const [importedMessage, setImportedMessage] = useState("");
  const bulkParsed = useMemo(
    () => (bulkText.trim() ? parseFinanceBulkText(bulkText) : { entries: [], errors: [] }),
    [bulkText],
  );

  const entries = useMemo(
    () => [...(month?.entries ?? [])].sort((a, b) => b.date.localeCompare(a.date)),
    [month],
  );
  const categories = useMemo(() => categoriesIn(entries), [entries]);
  const visibleEntries = filter === "all" ? entries : entries.filter((e) => e.category === filter);
  const visibleTotal = totalOf(visibleEntries);

  const changeMonth = (delta: number) => {
    const next = addMonthsTo(cursor, delta);
    setCursor(next);
    setFilter("all");
    setEditingId(null);
    setForm(emptyForm(toMonthKey(next) === toMonthKey(new Date()) ? todayKey() : `${toMonthKey(next)}-01`));
  };

  const submitQuickAdd = () => {
    const result = parseQuickAdd(quickText);
    if (isQuickAddError(result)) {
      setQuickError(result.error);
      return;
    }
    addFinanceEntry(monthKey, {
      date: defaultDate,
      amount: result.amount,
      category: result.category,
      note: result.note || undefined,
    });
    setQuickText("");
    setQuickError("");
  };

  const submitForm = () => {
    const amount = parseFloat(form.amount);
    const category = form.category.trim();
    if (!Number.isFinite(amount) || amount <= 0 || !category || !form.date) return;
    const payload = {
      date: form.date,
      amount,
      category,
      note: form.note.trim() || undefined,
    };
    if (editingId) {
      updateFinanceEntry(monthKey, editingId, payload);
    } else {
      addFinanceEntry(monthKey, payload);
    }
    setEditingId(null);
    setForm(emptyForm(defaultDate));
  };

  const startEditing = (entry: FinanceEntry) => {
    setEditingId(entry.id);
    setForm({
      date: entry.date,
      amount: String(entry.amount),
      category: entry.category,
      note: entry.note ?? "",
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setForm(emptyForm(defaultDate));
  };

  const submitBulkImport = () => {
    if (bulkParsed.entries.length === 0) return;
    importFinanceEntries(bulkParsed.entries);
    setCursor(fromDayKey(bulkParsed.entries[0]!.date));
    setImportedMessage(
      `Imported ${bulkParsed.entries.length} ${bulkParsed.entries.length === 1 ? "entry" : "entries"}.`,
    );
    setBulkText("");
  };

  return (
    <>
      <h1 className="view-title">Finance</h1>
      <p className="views-hint">Just a record — no budgets, no limits.</p>

      <div className="finance-month-nav">
        <button
          type="button"
          className="day-nav-btn"
          aria-label="Previous month"
          onClick={() => changeMonth(-1)}
        >
          ‹
        </button>
        <span className="finance-month-label">{formatMonthTitle(cursor)}</span>
        <button
          type="button"
          className="day-nav-btn"
          aria-label="Next month"
          onClick={() => changeMonth(1)}
        >
          ›
        </button>
      </div>

      <Card title="Quick add">
        <form
          className="finance-quick-add"
          onSubmit={(e) => {
            e.preventDefault();
            submitQuickAdd();
          }}
        >
          <label htmlFor="finance-quick-input" className="visually-hidden">
            Quick add: amount, description, category
          </label>
          <input
            id="finance-quick-input"
            className="text-input"
            value={quickText}
            placeholder="15, nasi lemak, food"
            onChange={(e) => {
              setQuickText(e.target.value);
              if (quickError) setQuickError("");
            }}
          />
          <button type="submit" className="todo-add-btn" aria-label="Add from text">
            +
          </button>
        </form>
        <p className={quickError ? "finance-hint error" : "finance-hint"} role={quickError ? "alert" : undefined}>
          {quickError || "Format: amount, description, category"}
        </p>

        <div className="finance-divider">
          <span className="finance-divider-line" />
          <span className="finance-divider-text">or fill in manually</span>
          <span className="finance-divider-line" />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitForm();
          }}
        >
          <div className="finance-form-grid">
            <div>
              <label htmlFor="finance-date" className="field-label">
                Date
              </label>
              <input
                id="finance-date"
                className="text-input"
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="finance-amount" className="field-label">
                Amount
              </label>
              <input
                id="finance-amount"
                className="text-input"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>
          </div>
          <div style={{ marginBottom: "var(--space-3)" }}>
            <label htmlFor="finance-category" className="field-label">
              Category
            </label>
            <input
              id="finance-category"
              className="text-input"
              list={CATEGORY_LIST_ID}
              placeholder="e.g. Food, Transport"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            />
            <datalist id={CATEGORY_LIST_ID}>
              {Array.from(new Set([...CATEGORY_SUGGESTIONS, ...categories])).map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div style={{ marginBottom: "var(--space-3)" }}>
            <label htmlFor="finance-note" className="field-label">
              Note (optional)
            </label>
            <input
              id="finance-note"
              className="text-input"
              placeholder="Note"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            />
          </div>
          <div className="finance-form-actions">
            <button type="submit" className="night-btn primary" style={{ background: "var(--accent)" }}>
              {editingId ? "Save changes" : "Add entry"}
            </button>
            {editingId ? (
              <button type="button" className="night-btn secondary" onClick={cancelEditing}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </Card>

      <Card>
        <Collapsible title="Paste from notes">
          <p className="finance-hint" style={{ marginBottom: "var(--space-2)" }}>
            Paste day-by-day notes and they'll be parsed into entries:
          </p>
          <pre className="finance-bulk-example">
            {"20 July, Monday\n7, nasi goreng, food\n3.5, jagung, food"}
          </pre>
          <label htmlFor="finance-bulk-text" className="visually-hidden">
            Paste finance notes
          </label>
          <textarea
            id="finance-bulk-text"
            className="text-area finance-bulk-textarea"
            rows={6}
            placeholder="20 July, Monday&#10;7, nasi goreng, food&#10;3.5, jagung, food"
            value={bulkText}
            onChange={(e) => {
              setBulkText(e.target.value);
              setImportedMessage("");
            }}
          />
          {bulkText.trim() ? (
            <p className="finance-hint" style={{ marginTop: "var(--space-2)" }}>
              Found {bulkParsed.entries.length}{" "}
              {bulkParsed.entries.length === 1 ? "entry" : "entries"}
              {bulkParsed.errors.length > 0
                ? `, ${bulkParsed.errors.length} line${bulkParsed.errors.length === 1 ? "" : "s"} skipped`
                : ""}
              .
            </p>
          ) : null}
          {bulkParsed.errors.length > 0 ? (
            <ul className="finance-bulk-errors">
              {bulkParsed.errors.map((err) => (
                <li key={err.line}>
                  Line {err.line}: {err.message}
                </li>
              ))}
            </ul>
          ) : null}
          <button
            type="button"
            className="night-btn primary"
            style={{ background: "var(--accent)", marginTop: "var(--space-3)" }}
            disabled={bulkParsed.entries.length === 0}
            onClick={submitBulkImport}
          >
            {bulkParsed.entries.length === 0
              ? "Import entries"
              : `Import ${bulkParsed.entries.length} ${bulkParsed.entries.length === 1 ? "entry" : "entries"}`}
          </button>
          {importedMessage ? (
            <p role="status" className="finance-hint" style={{ marginTop: "var(--space-2)" }}>
              {importedMessage}
            </p>
          ) : null}
        </Collapsible>
      </Card>

      <div className="finance-chip-row" role="group" aria-label="Filter by category">
        <button
          type="button"
          className={filter === "all" ? "finance-chip active" : "finance-chip"}
          onClick={() => setFilter("all")}
        >
          Total
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={filter === cat ? "finance-chip active" : "finance-chip"}
            style={chipStyle(cat)}
            onClick={() => setFilter(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <Card className="finance-total-card">
        <p className="finance-total-label">
          {filter === "all" ? "Total spending" : `Total — ${filter}`}
        </p>
        <p className="finance-total-amount">{formatMoney(visibleTotal)}</p>
        <p className="finance-total-count">
          {visibleEntries.length} {visibleEntries.length === 1 ? "entry" : "entries"}
        </p>
      </Card>

      {visibleEntries.length === 0 ? (
        <EmptyState icon="wallet" message="Nothing logged here yet." />
      ) : (
        <Card title={filter === "all" ? "All entries" : `${filter} entries`}>
          {visibleEntries.map((entry) => (
            <div key={entry.id} className="finance-entry-row">
              <div className="finance-entry-left">
                <span className="finance-entry-category" style={chipStyle(entry.category)}>
                  {entry.category}
                </span>
                <div style={{ minWidth: 0 }}>
                  <p className="finance-entry-note">{entry.note || entry.date}</p>
                  <p className="finance-entry-date">{entry.date}</p>
                </div>
              </div>
              <div className="finance-entry-right">
                <span className="finance-entry-amount">{formatMoney(entry.amount)}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Edit entry: ${entry.note || entry.category}`}
                  onClick={() => startEditing(entry)}
                >
                  <Icon name="edit" size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Delete entry: ${entry.note || entry.category}`}
                  onClick={() => deleteFinanceEntry(monthKey, entry.id)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
