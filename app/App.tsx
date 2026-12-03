// Animator -- an application for program-generated drawings.

import { useEffect, useRef, useState } from "react";
import { loadLibrary, promptDrawingName, saveLibrary, type Library } from "./data";
import { EditorPanel } from "./Editor";
import { examples } from "./examples";
import { runSource } from "./interpreter";
import { renderPath, resetClock, setDrawing, setSpeed } from "./render";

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

// The code a new drawing starts with.
const NEW_DRAWING_CODE =
  "fn draw(shape_slider: Int) -> List(Path) {\n  [Path(Line(Point(0, 0), Point(100, 100)), 0, 10, 2)]\n}\n";

// The shape slider's range and starting value.
const SHAPE_MIN = 0;
const SHAPE_MAX = 100;
const SHAPE_START = 10;

// The speed slider's range, as a multiple of normal speed. Negative plays backward.
const SPEED_MIN = -3;
const SPEED_MAX = 3;
const SPEED_STEP = 0.1;

// ── The app ───────────────────────────────────────────────────────────────────

export default function App() {
  // The library of drawings, loaded once from localStorage (or the examples).
  const [library, setLibrary] = useState<Library>(() => loadLibrary(examples));
  // The open drawing's source, for the editor: its text and a key that replaces
  // what's in the editor when it changes (see CodeEditor). Typing changes neither.
  const [doc, setDoc] = useState(() => ({
    text: sourceOf(library, library.current),
    key: 0,
  }));
  // Whether the code editor is shown.
  const [codeOpen, setCodeOpen] = useState(true);
  // The error message for the current code, or null when it ran successfully.
  const [error, setError] = useState<string | null>(null);
  // The value passed to draw as shape_slider.
  const [shapeSlider, setShapeSlider] = useState(SHAPE_START);
  // The animation's speed, and whether it is paused (speed 0 without losing the
  // slider's setting).
  const [speed, setSpeedValue] = useState(1);
  const [paused, setPaused] = useState(false);

  // The latest library and slider value, so handlers always see current values.
  const libraryRef = useRef(library);
  libraryRef.current = library;
  const shapeRef = useRef(shapeSlider);
  shapeRef.current = shapeSlider;

  // On load, draw the drawing that was open.
  useEffect(() => {
    animate(sourceOf(library, library.current), shapeSlider);
  }, []);

  // Evaluate source with a shape_slider value and animate the paths it returns.
  // Every call sends a drawing to the canvas, even an empty or unchanged one. When
  // the code errors, the canvas is cleared and the message shown.
  function animate(source: string, slider: number) {
    const result = runSource(slider, source);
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

  // Replace the library, saving it to localStorage.
  function updateLibrary(next: Library) {
    libraryRef.current = next;
    setLibrary(next);
    saveLibrary(next);
  }

  // After each keystroke in the editor: save the open drawing's new code and
  // animate it.
  function handleCodeChange(text: string) {
    const lib = libraryRef.current;
    updateLibrary({
      ...lib,
      drawings: lib.drawings.map((d) =>
        d.name === lib.current ? { name: d.name, source: text } : d,
      ),
    });
    animate(text, shapeRef.current);
  }

  // Open the drawing with this name: show its code and animate it from the start.
  function openDrawing(name: string, lib: Library = libraryRef.current) {
    const source = sourceOf(lib, name);
    updateLibrary({ ...lib, current: name });
    setDoc((d) => ({ text: source, key: d.key + 1 }));
    resetClock();
    animate(source, shapeRef.current);
  }

  // Ask for a name and add a new drawing with that name. An empty name means the
  // user cancelled. A name that's already taken opens that drawing instead.
  function newDrawing() {
    const name = promptDrawingName().trim();
    if (name === "") return;
    const lib = libraryRef.current;
    if (lib.drawings.some((d) => d.name === name)) {
      openDrawing(name, lib);
      return;
    }
    const next: Library = {
      ...lib,
      drawings: [...lib.drawings, { name, source: NEW_DRAWING_CODE }],
    };
    openDrawing(name, next);
  }

  // Move the shape slider: redraw with the new value, leaving the speed alone.
  function handleShapeSlider(value: number) {
    setShapeSlider(value);
    shapeRef.current = value;
    animate(sourceOf(libraryRef.current, libraryRef.current.current), value);
  }

  // Move the speed slider: change the speed, leaving the drawing alone.
  function handleSpeedSlider(value: number) {
    setSpeedValue(value);
    setPaused(false);
    setSpeed(value);
  }

  function togglePause() {
    if (paused) {
      setPaused(false);
      setSpeed(speed);
    } else {
      setPaused(true);
      setSpeed(0);
    }
  }

  function restart() {
    resetClock();
  }

  // ── View ──
  //
  // Two side-by-side panes: the code editor on the left and its rendered output on
  // the right. The code column can be hidden to expand the right pane.

  // The drawing switcher above the editor lives in these props.
  const libraryProps = {
    drawingNames: library.drawings.map((d) => d.name),
    currentDrawing: library.current,
    onSelectDrawing: (name: string) => openDrawing(name),
    onNewDrawing: newDrawing,
  };

  // The controls over the animation.
  const controls = (
    <div className="control-panel">
      <label className="control">
        <span className="control-label">shape_slider</span>
        <input
          type="range"
          data-test-id="shape-slider"
          min={SHAPE_MIN}
          max={SHAPE_MAX}
          step={1}
          value={shapeSlider}
          onChange={(e) => handleShapeSlider(Number(e.target.value))}
        />
        <span className="control-value">{shapeSlider}</span>
      </label>
      <label className="control">
        <span className="control-label">speed</span>
        <input
          type="range"
          data-test-id="speed-slider"
          min={SPEED_MIN}
          max={SPEED_MAX}
          step={SPEED_STEP}
          value={speed}
          onChange={(e) => handleSpeedSlider(Number(e.target.value))}
        />
        <span className="control-value">{paused ? "paused" : `${speed.toFixed(1)}×`}</span>
      </label>
      <div className="control-buttons">
        <button className="ctrl-btn" onClick={togglePause}>
          {paused ? "Play" : "Pause"}
        </button>
        <button className="ctrl-btn" onClick={restart}>
          Restart
        </button>
      </div>
    </div>
  );

  // The right pane's content.
  const animArea = (
    <>
      <canvas id="animation-canvas" className="canvas" />
      {controls}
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

// The source of the drawing with this name, or "" if there isn't one.
function sourceOf(library: Library, name: string): string {
  return library.drawings.find((d) => d.name === name)?.source ?? "";
}
