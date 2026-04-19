(function() {
  // RASTER (Canvas 2D) - Traditional approach
  // This is how most drawing apps work: push pixels to a framebuffer
  
  const rasterCanvas = document.getElementById('raster-canvas');
  const rasterCtx = rasterCanvas.getContext('2d');
  
  let rasterPoints = [];
  let rasterLast = null;
  
  // MATHEMATICAL (WebGL SDF) - Mathematical approach  
  // This evaluates signed distance functions per-pixel at 120fps
  
  const sdfCanvas = document.getElementById('sdf-canvas');
  const gl = sdfCanvas.getContext('webgl2') || sdfCanvas.getContext('webgl');
  
  // SDF shader - the mathematical heart
  const vsSource = `
    attribute vec2 a_pos;
    void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
  `;
  
  const fsSource = `
    precision highp float;
    uniform vec2 u_res;
    uniform vec2 u_mouse;
    uniform int u_draw;
    
    float sdCircle(vec2 p, float r) { return length(p) - r; }
    
    void main() {
      vec2 uv = gl_FragCoord.xy / u_res;
      vec3 col = vec3(0.02, 0.02, 0.04);
      
      // Mathematical grid (not pixel-pushed!)
      vec2 grid = abs(fract(uv * 14.0 - 0.5) - 0.5);
      col = mix(col, vec3(0.1, 0.1, 0.15), (1.0 - smoothstep(0.0, 0.01, min(grid.x, grid.y))) * 0.2);
      
      // SDF circle at cursor
      if (u_draw == 1) {
        vec2 m = u_mouse / u_res;
        m.y = 1.0 - m.y;
        float d = sdCircle(uv - m, 0.05);
        col = mix(col, vec3(0.0, 0.83, 0.67), 1.0 - smoothstep(0.0, 0.015, abs(d)));
      }
      
      gl_FragColor = vec4(col, 1.0);
    }
  `;
  
  let sdfProgram, mousePos = [0, 0], isDrawing = 0;
  
  // Helper: get canvas coordinates from event
  function getCoords(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height)
    };
  }
  
  // === RASTER HANDLERS (pixel-based) ===
  function drawRasterLine(x1, y1, x2, y2) {
    rasterCtx.strokeStyle = '#ff6b35';
    rasterCtx.lineWidth = 2.5;
    rasterCtx.lineCap = 'round';
    rasterCtx.beginPath();
    rasterCtx.moveTo(x1, y1);
    rasterCtx.lineTo(x2, y2);
    rasterCtx.stroke();
  }
  
  rasterCanvas.addEventListener('pointermove', e => {
    if (e.buttons !== 1) return;
    const pos = getCoords(rasterCanvas, e);
    if (rasterLast) drawRasterLine(rasterLast.x, rasterLast.y, pos.x, pos.y);
    rasterLast = pos;
    rasterPoints.push(pos);
  });
  
  rasterCanvas.addEventListener('pointerdown', e => {
    rasterLast = getCoords(rasterCanvas, e);
    rasterPoints.push(rasterLast);
  });
  
  rasterCanvas.addEventListener('pointerup', () => { rasterLast = null; });
  
  // === SDF HANDLERS (mathematical) ===
  function createShader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }
  
  function initSDF() {
    if (!gl) return;
    const vs = createShader(gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl.FRAGMENT_SHADER, fsSource);
    sdfProgram = gl.createProgram();
    gl.attachShader(sdfProgram, vs);
    gl.attachShader(sdfProgram, fs);
    gl.linkProgram(sdfProgram);
    
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    
    const pos = gl.getAttribLocation(sdfProgram, 'a_pos');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    
    renderSDF();
  }
  
  function renderSDF() {
    if (!gl || !sdfProgram) return;
    gl.viewport(0, 0, sdfCanvas.width, sdfCanvas.height);
    gl.useProgram(sdfProgram);
    
    gl.uniform2f(gl.getUniformLocation(sdfProgram, 'u_res'), sdfCanvas.width, sdfCanvas.height);
    gl.uniform2f(gl.getUniformLocation(sdfProgram, 'u_mouse'), mousePos[0], mousePos[1]);
    gl.uniform1i(gl.getUniformLocation(sdfProgram, 'u_draw'), isDrawing);
    
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(renderSDF);
  }
  
  sdfCanvas.addEventListener('pointermove', e => {
    const pos = getCoords(sdfCanvas, e);
    mousePos = [pos.x, pos.y];
    isDrawing = e.buttons === 1 ? 1 : 0;
  });
  
  sdfCanvas.addEventListener('pointerdown', () => { isDrawing = 1; });
  sdfCanvas.addEventListener('pointerup', () => { isDrawing = 0; });
  
  // Clear button
  document.getElementById('clear').addEventListener('click', () => {
    rasterCtx.clearRect(0, 0, rasterCanvas.width, rasterCanvas.height);
    rasterPoints = [];
    rasterLast = null;
  });
  
  // Grid toggle
  document.getElementById('show-grid').addEventListener('change', e => {
    if (!e.target.checked) {
      rasterCtx.clearRect(0, 0, rasterCanvas.width, rasterCanvas.height);
    }
  });
  
  // Start SDF render loop
  initSDF();
})();