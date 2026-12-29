// P1 — WebXR Hit-Test & Fallback Kamera. Pasang pada Entity "Camera".
var P1ArPlacement = pc.createScript('p1ArPlacement');

P1ArPlacement.attributes.add('targetCube', {
    type: 'entity',
    title: 'Target Cube',
    description: 'Tarik Entity VirtualCube dari Hierarchy ke kolom ini'
});

P1ArPlacement.prototype.initialize = function () {
    // Background transparan agar kamera fisik terlihat
    if (this.entity.camera) {
        this.entity.camera.clearColor = new pc.Color(0, 0, 0, 0);
    }
    this._yaw = 0; this._pitch = -35; this._dist = 2.4;
    this._createArButton();
    this._bindFallbackTap();

    // Kamera dibuat setinggi HP dipegang dan menunduk, agar lantai (y = 0) terlihat
    this._resetCamera();
    if (this.targetCube) {
        this.targetCube.enabled = true;
        this.targetCube.setLocalScale(0.2, 0.2, 0.2);
        this.targetCube.setPosition(0, 0.1, -1.8); // y = setengah tinggi kubus
    } else {
        alert('Target Cube belum diisi di Inspector Camera');
    }
};

// Mulai langsung di Orbit 3D, kamera mati
P1ArPlacement.prototype.postInitialize = function () {
    this.startOrbit();
};

P1ArPlacement.prototype._createArButton = function () {
    var self = this;
    var bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;bottom:16px;left:12px;z-index:9999;display:flex;gap:8px;';
    [['Orbit 3D', function () { self.startOrbit(); }],
     ['Kamera AR', function () { self.startArOrFallback(); }]].forEach(function (d) {
        var btn = document.createElement('button');
        btn.textContent = d[0];
        btn.style.cssText = 'padding:11px 14px;border:0;border-radius:999px;background:#0369a1;' +
            'color:#fff;font:700 13px system-ui,sans-serif;cursor:pointer;';
        btn.addEventListener('click', d[1]);
        bar.appendChild(btn);
    });
    document.body.appendChild(bar);
};

// Matikan kamera sungguhan (track dihentikan, lampu kamera padam)
P1ArPlacement.prototype._stopCamera = function () {
    this._camWanted = false;
    var v = document.getElementById('p1-cam-video');
    if (!v) return;
    if (v.srcObject) v.srcObject.getTracks().forEach(function (t) { t.stop(); });
    v.remove();
};

P1ArPlacement.prototype.startOrbit = function () {
    if (this._mode === 'WEBXR_AR') this.app.xr.end();
    this._stopCamera();
    this._mode = 'ORBIT_3D';
    this._arStatusMsg = 'Orbit 3D: geser untuk memutar, tap lantai untuk memindah';
    this.entity.camera.clearColor = new pc.Color(0.07, 0.1, 0.16, 1);
    this._applyOrbit();
};

P1ArPlacement.prototype._applyOrbit = function () {
    var y = this._yaw * pc.math.DEG_TO_RAD, p = this._pitch * pc.math.DEG_TO_RAD;
    var h = Math.cos(p) * this._dist;
    this.entity.setPosition(Math.sin(y) * h, -Math.sin(p) * this._dist, -1.7 + Math.cos(y) * h);
    this.entity.setEulerAngles(this._pitch, this._yaw, 0);
};

P1ArPlacement.prototype.startArOrFallback = function () {
    var app = this.app;
    var self = this;

    this._stopCamera();
    this.entity.camera.clearColor = new pc.Color(0, 0, 0, 0);

    // HP dengan WebXR AR (Chrome Android + ARCore)
    if (app.xr && app.xr.isAvailable(pc.XRTYPE_IMMERSIVE_AR)) {
        // Agar HUD dan tombol tetap tampil di dalam sesi AR
        if (app.xr.domOverlay) app.xr.domOverlay.root = document.body;
        app.xr.start(this.entity.camera, pc.XRTYPE_IMMERSIVE_AR, pc.XRSPACE_LOCALFLOOR, {
            callback: function (err) {
                if (err) {
                    console.warn('WebXR gagal, beralih ke Camera Fallback:', err);
                    self._startCameraFallback();
                } else {
                    self._mode = 'WEBXR_AR';
                    self._arStatusMsg = 'WebXR AR aktif: tap layar ke lantai nyata';
                    self._setupWebXrHitTest();
                }
            }
        });
    } else {
        // Laptop atau HP tanpa ARCore
        this._startCameraFallback();
    }
};

P1ArPlacement.prototype._resetCamera = function () {
    this.entity.setPosition(0, 1.4, 0);
    this.entity.setEulerAngles(-35, 0, 0);
};

// Taruh kubus dengan alasnya tepat di titik lantai
P1ArPlacement.prototype._placeCube = function (x, floorY, z) {
    this._floorY = floorY;
    this.targetCube.enabled = true;
    this.targetCube.setPosition(x, floorY + this.targetCube.getLocalScale().y * 0.5, z);
};

// Jaga alas kubus tetap menempel walau skalanya diubah (mis. oleh P4)
P1ArPlacement.prototype.update = function () {
    // Lantai kotak-kotak, hanya di Orbit 3D
    if (this._mode === 'ORBIT_3D') {
        var abu = new pc.Color(0.4, 0.6, 0.8);
        for (var i = -6; i <= 6; i++) {
            var k = i * 0.25;
            this.app.drawLine(new pc.Vec3(k, 0, -3.2), new pc.Vec3(k, 0, -0.2), abu);
            this.app.drawLine(new pc.Vec3(-1.5, 0, -1.7 + k), new pc.Vec3(1.5, 0, -1.7 + k), abu);
        }
    }
    if (!this.targetCube) return;
    var p = this.targetCube.getPosition();
    this._cubeY = (this._floorY || 0) + this.targetCube.getLocalScale().y * 0.5;
    if (Math.abs(p.y - this._cubeY) > 0.001) {
        this.targetCube.setPosition(p.x, this._cubeY, p.z);
    }
};

P1ArPlacement.prototype._setupWebXrHitTest = function () {
    var self = this;
    var xr = this.app.xr;

    // Di AR, kubus baru muncul setelah lantai nyata di-tap
    if (this.targetCube) this.targetCube.enabled = false;

    xr.once('end', function () {
        if (self._mode === 'WEBXR_AR') { self._mode = 'ORBIT_3D'; self.startOrbit(); }
        if (self.targetCube) self._placeCube(0, 0, -1.8);
    });

    var gagal = function () {
        self._arStatusMsg = 'Hit-test tidak didukung di perangkat ini';
        alert(self._arStatusMsg);
        xr.end();
    };
    if (!xr.hitTest || !xr.hitTest.supported) return gagal();

    // Hit-test dari titik sentuhan layar
    xr.hitTest.start({
        profile: 'generic-touchscreen',
        callback: function (err, source) {
            if (err) return gagal();
            source.on('result', function (position) {
                if (!self.targetCube) return;
                self._placeCube(position.x, position.y, position.z);
                self._arStatusMsg = 'Kubus terpasang di lantai';
            });
        }
    });
};

P1ArPlacement.prototype._startCameraFallback = function () {
    var self = this;
    this._mode = 'CAMERA_FALLBACK';
    this._resetCamera();
    this._arStatusMsg = 'Mode Non-ARCore: tap/klik layar untuk memindah kubus';
    this._camWanted = true;
    if (document.getElementById('p1-cam-video')) return;

    var fail = function (text) {
        self._arStatusMsg = text;
        alert(text + '\nAlamat: ' + location.href + '\nDalam bingkai: ' + (window.self !== window.top));
    };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        fail('Browser tidak menyediakan akses kamera (harus HTTPS)');
        return;
    }

    var video = document.createElement('video');
    video.id = 'p1-cam-video';
    video.autoplay = true;
    video.muted = true;
    video.setAttribute('playsinline', '');
    video.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;';
    // Latar halaman dibuat transparan agar tidak menutupi video
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.prepend(video);

    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        .then(function (stream) {
            if (!self._camWanted || !video.isConnected) { // sudah kembali ke Orbit
                stream.getTracks().forEach(function (t) { t.stop(); });
                return;
            }
            video.srcObject = stream;
            return video.play();
        })
        .catch(function (err) {
            video.remove(); // agar Mulai AR bisa dicoba lagi
            fail('Kamera gagal: ' + err.name + ' - ' + err.message);
        });
};

P1ArPlacement.prototype._bindFallbackTap = function () {
    var self = this;
    var canvas = this.app.graphicsDevice.canvas;

    var onTap = function (e) {
        // Abaikan sentuhan pada tombol dan panel P4
        if (e.target && e.target.closest && e.target.closest('button, #p4-cloud-hud')) return;
        if (self._mode === 'WEBXR_AR' || !self.entity.camera || !self.targetCube) return;

        var cam = self.entity.camera;
        var rect = canvas.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var a = cam.screenToWorld(x, y, cam.nearClip);
        var b = cam.screenToWorld(x, y, cam.farClip);

        // Potongan garis a-b dengan lantai y = 0 (tanpa pc.Plane)
        var t = a.y / (a.y - b.y);
        if (!(t > 0 && t <= 1)) {
            self._arStatusMsg = 'Tap area lantai (bagian bawah layar)';
            return;
        }
        var hitX = a.x + (b.x - a.x) * t;
        var hitZ = a.z + (b.z - a.z) * t;
        self._placeCube(hitX, 0, hitZ);
        self._arStatusMsg = 'Kubus dipindah ke (' + hitX.toFixed(2) + ', ' + hitZ.toFixed(2) + ')';
    };

    var pts = {}, moved = 0, drag = false;
    var ui = function (e) { return e.target !== canvas; };
    var down = function (e) {
        if (ui(e)) return;
        if (!Object.keys(pts).length) moved = 0;
        pts[e.pointerId] = { x: e.clientX, y: e.clientY };
        // Sentuhan mengenai kubus = seret kubus, selain itu = putar kamera
        var r = canvas.getBoundingClientRect();
        var sc = self.entity.camera.worldToScreen(self.targetCube.getPosition());
        drag = Object.keys(pts).length === 1 && self._mode !== 'WEBXR_AR' &&
            Math.hypot(e.clientX - r.left - sc.x, e.clientY - r.top - sc.y) < 60;
    };
    var move = function (e) {
        var p = pts[e.pointerId];
        if (!p) return;
        var dx = e.clientX - p.x, dy = e.clientY - p.y;
        var ids = Object.keys(pts);
        moved += Math.abs(dx) + Math.abs(dy);
        if (drag && ids.length === 1) {
            onTap(e);
        } else if (self._mode === 'ORBIT_3D') {
            if (ids.length === 2) {
                var o = pts[ids[0] == e.pointerId ? ids[1] : ids[0]];
                var before = Math.hypot(p.x - o.x, p.y - o.y);
                var after = Math.hypot(e.clientX - o.x, e.clientY - o.y);
                if (after > 0) self._dist = pc.math.clamp(self._dist * before / after, 0.8, 6);
                moved += 20;
            } else {
                self._yaw -= dx * 0.35;
                self._pitch = pc.math.clamp(self._pitch - dy * 0.25, -80, -10);
            }
            self._applyOrbit();
        }
        p.x = e.clientX; p.y = e.clientY;
    };
    var up = function (e) {
        if (!pts[e.pointerId]) return;
        delete pts[e.pointerId];
        if (moved < 10 && e.type === 'pointerup') onTap(e);
    };
    var wheel = function (e) {
        if (ui(e) || self._mode !== 'ORBIT_3D') return;
        self._dist = pc.math.clamp(self._dist * (e.deltaY > 0 ? 1.1 : 0.9), 0.8, 6);
        self._applyOrbit();
    };
    canvas.style.touchAction = 'none';
    var list = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['wheel', wheel]];
    list.forEach(function (l) { window.addEventListener(l[0], l[1]); });
    this.on('destroy', function () { list.forEach(function (l) { window.removeEventListener(l[0], l[1]); }); });
};

// Terapkan ulang posisi kamera setelah semua script lain selesai update
P1ArPlacement.prototype.postUpdate = function () {
    if (this._mode === 'ORBIT_3D') this._applyOrbit();
};