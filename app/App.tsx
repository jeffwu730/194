// Animator -- an application for program-generated drawings.

import { useEffect, useState } from "react";
import { EditorPanel } from "./Editor";
import { runSource } from "./interpreter";

const DEFAULT_CODE =
  "fn draw(shape_slider: Int) -> List(Path) {\n  [Path(Line(Point(0, 0), Point(100, 100)), 0, 10, 2)]\n}\n";
// ── The app ───────────────────────────────────────────────────────────────────

export default function App() {
  // The code in the editor.
  const [source, setSource] = useState("");
  // Whether the code editor is shown.
  const [codeOpen, setCodeOpen] = useState(true);
  // The text that the editor starts with, and a key that replaces what's in the
  // editor when it changes (see CodeEditor). Typing changes neither.
  const [doc] = useState({ text: DEFAULT_CODE, key: 0 });
  const [output, setOutput] = useState("");

  useEffect(() => {
    handleCodeChange(DEFAULT_CODE);
  }, []);
  // After each keystroke in the editor, evaluate user code and report errors.
  function handleCodeChange(text: string) {
    setSource(text);
    const result = runSource(10, text);
    setOutput(result.ok ? JSON.stringify(result.paths, null, 1) : result.error);
  }

  // ── View ──
  //
  // Two side-by-side panes: the code editor on the left and its rendered output on
  // the right. The code column can be hidden to expand the right pane.

  // The drawing switcher above the editor lives in these props.
  const libraryProps = {};

  // The right pane's content.
  const animArea = <pre className="output">{output}</pre>;

  return (
    <div className={codeOpen ? "app" : "app code-hidden"}>
      {/* The code column still exists even when hidden (CSS collapses it) so the
          mounted CodeMirror editor keeps its state across show/hide. */}
      <div className="code-col">
        <EditorPanel
          source={doc.text}
          sourceKey={doc.key}
          onChange={handleCodeChange}
          onCollapse={() => setCodeOpen(false)}
          {...libraryProps}
        />
      </div>
      <div className="canvas-area">
        {/* The button that brings the code column back. Nothing is rendered while
            the column is already showing (its own header holds the button that
            hides it). */}
        {!codeOpen && (
          <button
            className="icon-btn reveal-code"
            title="Show code"
            onClick={() => setCodeOpen(true)}
          >
            ⟩
          </button>
        )}
        {animArea}
      </div>
    </div>
  );
}
