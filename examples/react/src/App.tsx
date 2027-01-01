import { initTabs } from "@luz-ds/core";
import { useEffect, useRef, useState } from "react";
import { ThemeMode } from "./ThemeMode";

export function App() {
  const view = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState("");

  // The tabs did not exist when LUZ started: start them once they are on the page
  useEffect(() => initTabs(view.current!), []);

  return (
    <>
      <main ref={view} className="o-container">
        <h1>My app</h1>

        <nav className="luz-tabs" aria-label="Project">
          <a className="luz-tab" href="#details">Details</a>
          <a className="luz-tab" href="#danger">Delete</a>
        </nav>

        <section id="details" className="luz-tabpanel">
          <form className="form" onSubmit={(event) => { event.preventDefault(); setSaved(name); }}>
            <div className="luz-field">
              <label className="luz-field__label" htmlFor="name">Project name</label>
              <input id="name" className="luz-input" type="text" required value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <button className="luz-btn luz-btn--primary" type="submit">Save changes</button>
            <p role="status">{saved && `Saved: ${saved}`}</p>
          </form>
        </section>

        <section id="danger" className="luz-tabpanel">
          <button className="luz-btn luz-btn--secondary" type="button" onClick={() => dialog.current?.showModal()}>Delete project</button>
        </section>

        <dialog ref={dialog} aria-labelledby="delete-title">
          <h2 id="delete-title">Delete this project?</h2>
          <form method="dialog">
            <button className="luz-btn luz-btn--secondary">Cancel</button>
            <button className="luz-btn luz-btn--primary">Delete project</button>
          </form>
        </dialog>
      </main>

      <ThemeMode />
    </>
  );
}
