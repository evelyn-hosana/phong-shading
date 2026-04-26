// globals
let gl, prog;
let modelMat, viewMat, projMat;

// track initial light position, intensity and reflectivity constants
const initVals = {
    lightPos: vec4(-5.0, -6.0, 20.0, 1.0),
    diffProd: vec4(0.25, 0.36, 0.2, 1.0),
    specProd: vec4(0.8, 0.77, 0.77, 1.0),
    shininess: 4.0,
    diffInt: 1.0,
    specInt: 1.0,
};

window.onload = function init() {
    const canvas = document.getElementById('gl-canvas');
    gl = initWebGL(canvas);
    prog = initShaders(gl, 'vertex-shader', 'fragment-shader');
    gl.useProgram(prog);
    gl.clearColor(0.3, 0.0, 0.0, 1.0);

    // teapot geometry
    const [verts, norms] = createTeapotGeometry(10);

    // load data into GPU
    setupBuffers(verts, norms);

    // camera and lighting setup
    setupMatrices(canvas);
    setupLighting();

    // setup interactive sliders
    setupPositionSliders(verts.length);
    setupReflectivitySliders(verts.length);
    setupIntensitySliders(verts.length);

    gl.enable(gl.DEPTH_TEST);
    render(verts.length);
};

// setup buffers for vertex and normal data
function setupBuffers(verts, norms) {
    const bufId = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufId);
    gl.bufferData(gl.ARRAY_BUFFER, flatten(verts), gl.STATIC_DRAW);

    const vPos = gl.getAttribLocation(prog, 'vPosition');
    gl.vertexAttribPointer(vPos, 4, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(vPos);

    const normBufId = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBufId);
    gl.bufferData(gl.ARRAY_BUFFER, flatten(norms), gl.STATIC_DRAW);

    const vNorm = gl.getAttribLocation(prog, 'vNormal');
    gl.vertexAttribPointer(vNorm, 4, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(vNorm);
}

// setup matrix uniforms
function setupMatrices(canvas) {
    const eye = vec3(-1.0, 6.0, -5.0);
    const at = vec3(0.0, 1.5, 0.0);
    const up = vec3(-1.0, 9.0, -5.0);

    viewMat = lookAt(eye, at, normalize(up));
    modelMat = mult(mat4(), scale4x4(0.8, 0.8, 0.8));
    const modelViewMat = mult(viewMat, modelMat);
    projMat = perspective(45, canvas.width / canvas.height, 1.0, 50.0);

    gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'M_modelView'), false, flatten(modelViewMat));
    gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'M_projection'), false, flatten(projMat));
}

// setup lighting uniforms
function setupLighting() {
    gl.uniform4fv(gl.getUniformLocation(prog, 'lightPos'), flatten(initVals.lightPos));
    gl.uniform4fv(gl.getUniformLocation(prog, 'ambientProduct'), flatten(vec4(0.2, 0.2, 0.2, 1.0)));
    gl.uniform4fv(gl.getUniformLocation(prog, 'diffuseProduct'), flatten(initVals.diffProd));
    gl.uniform4fv(gl.getUniformLocation(prog, 'specularProduct'), flatten(initVals.specProd));
    gl.uniform1f(gl.getUniformLocation(prog, 'shininess'), initVals.shininess);
}

// light position adjustments
function setupPositionSliders(numVerts) {
    const lightX = document.getElementById('light-x');
    const lightY = document.getElementById('light-y');
    const lightZ = document.getElementById('light-z');

    lightX.value = 0;
    lightY.value = 0;
    lightZ.value = 0;

    const updatePosition = () => {
        const newPos = vec4(
            initVals.lightPos[0] + parseFloat(lightX.value),
            initVals.lightPos[1] + parseFloat(lightY.value),
            initVals.lightPos[2] + parseFloat(lightZ.value),
            1.0
        );
        gl.uniform4fv(gl.getUniformLocation(prog, 'lightPos'), flatten(newPos));
        render(numVerts);
    };

    lightX.addEventListener('input', updatePosition);
    lightY.addEventListener('input', updatePosition);
    lightZ.addEventListener('input', updatePosition);
}

// light intensity adjustments
function setupIntensitySliders(numVerts) {
    const diffIntSlider = document.getElementById('diffuse-intensity');
    const specIntSlider = document.getElementById('specular-intensity');

    diffIntSlider.value = initVals.diffInt;
    specIntSlider.value = initVals.specInt;

    const updateIntensity = () => {
        const diffInt = parseFloat(diffIntSlider.value);
        const specInt = parseFloat(specIntSlider.value);

        const newDiffProd = vec4(
            initVals.diffProd[0] * diffInt,
            initVals.diffProd[1] * diffInt,
            initVals.diffProd[2] * diffInt,
            1.0
        );
        const newSpecProd = vec4(
            initVals.specProd[0] * specInt,
            initVals.specProd[1] * specInt,
            initVals.specProd[2] * specInt,
            1.0
        );

        gl.uniform4fv(gl.getUniformLocation(prog, 'diffuseProduct'), flatten(newDiffProd));
        gl.uniform4fv(gl.getUniformLocation(prog, 'specularProduct'), flatten(newSpecProd));
        render(numVerts);
    };

    diffIntSlider.addEventListener('input', updateIntensity);
    specIntSlider.addEventListener('input', updateIntensity);
}

// reflectivity adjustments (and shininess)
function setupReflectivitySliders(numVerts) {
    const diffR = document.getElementById('diffuse-r');
    const diffG = document.getElementById('diffuse-g');
    const diffB = document.getElementById('diffuse-b');
    const specR = document.getElementById('specular-r');
    const specG = document.getElementById('specular-g');
    const specB = document.getElementById('specular-b');
    const shin = document.getElementById('shininess');

    diffR.value = initVals.diffProd[0];
    diffG.value = initVals.diffProd[1];
    diffB.value = initVals.diffProd[2];
    specR.value = initVals.specProd[0];
    specG.value = initVals.specProd[1];
    specB.value = initVals.specProd[2];
    shin.value = initVals.shininess;

    const updateReflectivity = () => {
        const diffProd = vec4(
            parseFloat(diffR.value),
            parseFloat(diffG.value),
            parseFloat(diffB.value),
            1.0
        );
        const specProd = vec4(
            parseFloat(specR.value),
            parseFloat(specG.value),
            parseFloat(specB.value),
            1.0
        );
        const shininess = parseFloat(shin.value);

        gl.uniform4fv(gl.getUniformLocation(prog, 'diffuseProduct'), flatten(diffProd));
        gl.uniform4fv(gl.getUniformLocation(prog, 'specularProduct'), flatten(specProd));
        gl.uniform1f(gl.getUniformLocation(prog, 'shininess'), shininess);

        render(numVerts);
    };

    diffR.addEventListener('input', updateReflectivity);
    diffG.addEventListener('input', updateReflectivity);
    diffB.addEventListener('input', updateReflectivity);
    specR.addEventListener('input', updateReflectivity);
    specG.addEventListener('input', updateReflectivity);
    specB.addEventListener('input', updateReflectivity);
    shin.addEventListener('input', updateReflectivity);
}

// render teapot
function render(numVerts) {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, numVerts);
}

// lookAt helper function
function lookAt(eye, at, up) {
    let zAxis = normalize(subtract(eye, at)); // forward vector
    let xAxis = normalize(cross(up, zAxis)); // right vector
    let yAxis = cross(zAxis, xAxis); // up vector

    let translation = translate4x4(-eye[0], -eye[1], -eye[2]);

    let rotation = mat4(
        xAxis[0], xAxis[1], xAxis[2], 0,
        yAxis[0], yAxis[1], yAxis[2], 0,
        zAxis[0], zAxis[1], zAxis[2], 0,
        0, 0, 0, 1
    );

    return mult(rotation, translation);
}

// perspective helper function
function perspective(fovy, aspect, near, far) {
    let f = 1.0 / Math.tan(radians(fovy) / 2);
    let d = near - far;

    return mat4(
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) / d, (2 * far * near) / d,
        0, 0, -1, 0
    );
}