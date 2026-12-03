// Animator -- an application for program-generated drawings.

import { useEffect, useState } from "react";
import { EditorPanel } from "./Editor";
import { runSource } from "./interpreter";
import { renderPath, setDrawing } from "./render";

// Colors given to paths in order, repeating when there are more paths than colors.
const PALETTE = [
  "#4e9af1",
  "#f2a541",
  "#e05a6d",
  "#5cc8a8",
  "#b38cf0",
  "#f0d35a",
  "#6fd36f",
  "#f07fc4",
];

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
  // The error message for the current code, or null when it ran successfully.
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    handleCodeChange(DEFAULT_CODE);
  }, []);
  // After each keystroke in the editor, evaluate user code and animate the paths it
  // returns. Every edit sends a drawing to the canvas, even when it is empty or
  // unchanged. When the code errors, the canvas is cleared and the message shown.
  function handleCodeChange(text: string) {
    setSource(text);
    const result = runSource(10, text);
    if (result.ok) {
      setError(null);
      setDrawing(
        result.paths.map((path, i) => renderPath(path, PALETTE[i % PALETTE.length])),
      );
    } else {
      setError(result.error);
      setDrawing([]);
    }
  }

  // ── View ──
  //
  // Two side-by-side panes: the code editor on the left and its rendered output on
  // the right. The code column can be hidden to expand the right pane.

  // The drawing switcher above the editor lives in these props.
  const libraryProps = {};

  // The right pane's content.
  const animArea = (
    <>
      <canvas id="animation-canvas" className="canvas" />
      {error && <pre className="error-banner">{error}</pre>}
    </>
  );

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
