// P3 — Depth Mask Occlusion & Light Estimation. Pasang pada Entity "OcclusionCylinder".
var P3OcclusionLight = pc.createScript('p3OcclusionLight');

P3OcclusionLight.attributes.add('directionalLight', {
    type: 'entity',
    title: 'Directional Light',
    description: 'Tarik Entity Light dari Hierarchy untuk Light Estimation'
});

P3OcclusionLight.attributes.add('enableDepthMask', {
    type: 'boolean',
    default: true,
    title: 'Aktifkan Depth Mask (ColorMask 0)',
    description: 'Silinder tak terlihat namun memotong objek 3D di belakangnya'
});

P3OcclusionLight.prototype.initialize = function () {
    this._isDimMode = false;
    this._applyDepthMask();
    this._createLightTestButton();

    var app = this.app;
    if (app.xr) {
        app.xr.on('start', function () {
            if (app.xr.type === pc.XRTYPE_IMMERSIVE_AR && app.xr.lightEstimation) {
                app.xr.lightEstimation.start();
            }
        });
    }
};

P3OcclusionLight.prototype._applyDepthMask = function () {
    var comp = this.entity.render || this.entity.model;
    if (!comp || !comp.meshInstances) return;
    var mask = this.enableDepthMask;

    // Masker harus digambar SEBELUM kubus, jadi urutan gambar layer World diatur manual
    var world = this.app.scene.layers.getLayerByName('World');
    if (world) world.opaqueSortMode = pc.SORTMODE_MANUAL;

    comp.meshInstances.forEach(function (mi) {
        // Klone material agar tidak menimpa material VirtualCube
        var mat = mi.material.clone();
        mat.depthWrite = true;
        mat.redWrite = !mask;
        mat.greenWrite = !mask;
        mat.blueWrite = !mask;
        mat.alphaWrite = !mask;
        mat.update();
        mi.material = mat;
        mi.drawOrder = mask ? -1 : 0;
        if (mask) mi.castShadow = false;
    });
};

P3OcclusionLight.prototype._createLightTestButton = function () {
    var self = this;
    var btn = document.createElement('button');
    btn.textContent = 'Uji Cahaya P3: TERANG';
    btn.style.cssText =
        'position:fixed;bottom:16px;right:12px;z-index:9999;padding:8px 12px;border:0;' +
        'border-radius:8px;background:#334155;color:#fff;font-size:11.5px;font-weight:600;cursor:pointer;';
    btn.addEventListener('click', function () {
        self._isDimMode = !self._isDimMode;
        btn.textContent = self._isDimMode ? 'Uji Cahaya P3: REDUP' : 'Uji Cahaya P3: TERANG';
        if (self.directionalLight && self.directionalLight.light) {
            self.directionalLight.light.intensity = self._isDimMode ? 0.25 : 1.1;
            self.directionalLight.light.color = self._isDimMode
                ? new pc.Color(0.55, 0.65, 0.9)
                : new pc.Color(1, 0.98, 0.92);
        }
    });
    document.body.appendChild(btn);
};

P3OcclusionLight.prototype.update = function () {
    // Sinkronisasi Light Estimation saat mode WebXR AR
    var le = this.app.xr && this.app.xr.lightEstimation;
    if (!le || !le.available) return;
    if (this.directionalLight && this.directionalLight.light) {
        if (typeof le.intensity === 'number') {
            this.directionalLight.light.intensity = Math.max(0.2, le.intensity);
        }
        if (le.color) this.directionalLight.light.color = le.color;
    }
};
