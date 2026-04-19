# Raster vs Mathematical Rendering

> **The Next-Paradigm Trap: Reclaiming the 1:1 Connection**

An interactive demonstration comparing two fundamental approaches to digital drawing: **pixel-pushing raster** (Canvas 2D) versus **mathematical distance fields** (SDF via WebGL).

## The Latency Paradox

The Quantel Paintbox (1981) achieved **1-frame UI lag (~16ms)**. Modern drawing applications typically suffer from **50-100ms** of latency.

Why? Your stroke travels through:
```
Digitizer driver → OS event loop → JS/Swift thread → Metal/Vulkan → GPU compositor
```

Each layer adds latency. This project explores whether we can do better.

## The Experiment

Try this for 1 hour:
1. Open any drawing app, record slow-motion, count frames between pen and line
2. Write minimal FRP loop in raw WebGL that draws a dot at cursor
3. The difference in "feel" is the reason to build your own

## Demo

Open `index.html` in a modern browser. You'll see two canvases:

| Approach | Technology | Description |
|----------|------------|-------------|
| **Raster** | Canvas 2D | Traditional pixel-pushing: draws lines as sequences of pixels |
| **Mathematical** | WebGL2 SDF | Distance field rendering: evaluates signed distance functions per-pixel at 120fps |

### Controls
- **Draw**: Click and drag in either canvas
- **Clear**: Clear the raster canvas
- **Grid**: Toggle grid overlay

## Technical Details

### Raster Approach (app.js:21-67)
```javascript
// Traditional immediate-mode pixel pushing
rasterCtx.strokeStyle = '#ff6b35';
rasterCtx.lineWidth = 2.5;
rasterCtx.beginPath();
rasterCtx.moveTo(x1, y1);
rasterCtx.lineTo(x2, y2);
rasterCtx.stroke();
```

### Mathematical Approach (app.js:25-80)
```glsl
// SDF (Signed Distance Function) shader
float sdCircle(vec2 p, float r) { return length(p) - r; }

// Per-pixel evaluation at 120fps
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  // Mathematical grid (not pixel-pushed!)
  // SDF circle at cursor
  float d = sdCircle(uv - m, 0.05);
  col = mix(col, vec3(0.0, 0.83, 0.67), 1.0 - smoothstep(0.0, 0.015, abs(d)));
}
```

## Verdict

> We have the power to make a Paintbox equivalent for $500 today, but we don't because we've settled for "good enough" general-purpose software. Building your own is about reclaiming that 1:1 connection between hand and light.

## Project Structure

```
raster-vs-math/
├── index.html      # Main HTML structure
├── app.js          # Core logic: raster + SDF WebGL
├── style.css       # Dark theme styling
└── README.md       # This file
```

## Quick Start

1. **Clone**: `git clone https://github.com/stussysenik/raster-vs-math.git`
2. **Open**: Launch `index.html` in Chrome, Firefox, or Safari
3. **Draw**: Test both approaches side-by-side

## Browser Support

- Chrome/Edge: Full support (WebGL2)
- Firefox: Full support
- Safari: Limited WebGL2 support, falls back to WebGL1

## License

MIT License - feel free to use, modify, and share.

---

*Built with EDN + hiccup inspiration — demonstrating the paradigm shift.*
