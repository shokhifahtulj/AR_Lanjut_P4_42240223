// P7 — Kunci Skala 1:1. Pasang pada Entity "Camera".
var P7ScaleLock = pc.createScript('p7ScaleLock');

P7ScaleLock.attributes.add('skalaKunci', { type: 'number', default: 0.25, title: 'Skala Terkunci 1:1 (m)' });
P7ScaleLock.attributes.add('skalaBebas', { type: 'number', default: 0.36, title: 'Skala Bebas (m)' });

P7ScaleLock.prototype.initialize = function () {
    var self = this;
    this._kunci = true;

    var btn = document.createElement('button');
    btn.style.cssText =
        'position:fixed;bottom:62px;right:12px;z-index:9999;padding:8px 12px;border:0;' +
        'border-radius:8px;color:#fff;font:600 12px system-ui,sans-serif;cursor:pointer;';
    var tulis = function () {
        btn.textContent = self._kunci
            ? 'P7 Terkunci 1:1 (' + self.skalaKunci.toFixed(2) + ' m)'
            : 'P7 Bebas (' + self.skalaBebas.toFixed(2) + ' m)';
        btn.style.background = self._kunci ? '#15803d' : '#b45309';
    };
    btn.addEventListener('click', function () { self._kunci = !self._kunci; tulis(); });
    tulis();
    document.body.appendChild(btn);

    // Reset Posisi Kubus
    var reset = document.createElement('button');
    reset.textContent = 'P7 Reset Posisi Kubus';
    reset.style.cssText = btn.style.cssText + 'bottom:104px;background:#0369a1;';
    var info = document.createElement('div');
    info.style.cssText =
        'position:fixed;bottom:146px;right:12px;z-index:9999;display:none;max-width:300px;padding:8px 11px;' +
        'border-radius:8px;background:rgba(15,23,42,.92);color:#f8fafc;font:12px system-ui,sans-serif;';
    info.textContent = 'Info: Posisi kubus direset 1.2 m di depan kamera.';
    reset.addEventListener('click', function () {
        if (!self._resetPosisi()) return;
        info.style.display = 'block';
        clearTimeout(self._infoTimer);
        self._infoTimer = setTimeout(function () { info.style.display = 'none'; }, 6000);
    });
    document.body.appendChild(reset);
    document.body.appendChild(info);
    this.on('destroy', function () { btn.remove(); reset.remove(); info.remove(); });
};

// Posisi baru = camera.position + camera.forward * 1.2 m
P7ScaleLock.prototype._resetPosisi = function () {
    var p1 = this.entity.script.p1ArPlacement;
    var cube = p1 && p1.targetCube;
    if (!cube) return false;
    var t = this.entity.forward.clone().mulScalar(1.2).add(this.entity.getPosition());
    cube.enabled = true;
    // Acuan lantai ikut dipindah agar P1 tidak menurunkan kubus lagi
    p1._floorY = t.y - cube.getLocalScale().y * 0.5;
    cube.setPosition(t);
    return true;
};

// postUpdate: diterapkan setelah script lain, sehingga skala dari Cloud (P4) tidak menimpa
P7ScaleLock.prototype.postUpdate = function () {
    var p1 = this.entity.script.p1ArPlacement;
    var cube = p1 && p1.targetCube;
    if (!cube) return;
    var s = this._kunci ? this.skalaKunci : this.skalaBebas;
    cube.setLocalScale(s, s, s);
    // Alas kubus tetap menempel di lantai
    var q = cube.getPosition();
    cube.setPosition(q.x, (p1._floorY || 0) + s * 0.5, q.z);
};
