// P5 — Panel IoT. Pasang pada Entity "Camera".
var P5Iot = pc.createScript('p5Iot');

P5Iot.attributes.add('dataUrl', {
    type: 'string', default: '',
    title: 'URL JSON IoT (kosong = simulasi)'
});
P5Iot.attributes.add('batasSuhu', { type: 'number', default: 32, title: 'Ambang suhu (°C)' });

P5Iot.prototype.initialize = function () {
    var self = this;
    this._suhu = 29;
    this._timer = 0;

    this._box = document.createElement('div');
    this._box.id = 'p5-iot';
    this._box.style.cssText = 'position:fixed;top:142px;left:10px;z-index:9997;max-width:300px;' +
        'background:rgba(15,23,42,.88);color:#f8fafc;padding:8px 11px;border-radius:10px;' +
        'font:12px/1.4 system-ui,sans-serif;';
    this._text = document.createElement('div');
    var btn = document.createElement('button');
    btn.textContent = 'Reset alarm';
    btn.style.cssText = 'margin-top:5px;padding:5px 9px;border:0;border-radius:6px;background:#475569;color:#fff;';
    btn.addEventListener('click', function () { self._suhu = 28; self._read(); });
    this._box.appendChild(this._text);
    this._box.appendChild(btn);
    document.body.appendChild(this._box);

    // Bola indikator di samping kubus
    this._mat = new pc.StandardMaterial();
    this._lamp = new pc.Entity('IotLamp');
    this._lamp.addComponent('render', { type: 'sphere' });
    this._lamp.render.meshInstances[0].material = this._mat;
    this._lamp.setLocalScale(0.07, 0.07, 0.07);
    this.app.root.addChild(this._lamp);
    this._read();
};

P5Iot.prototype._read = function () {
    var self = this;
    if (!this.dataUrl) {
        this._suhu = pc.math.clamp(this._suhu + (Math.random() - 0.4) * 1.2, 24, 38);
        this._show({
            id_alat: 'SIM-LAB-01', waktu: new Date().toISOString(),
            suhu: this._suhu, satuan_suhu: '°C', kelembapan: 65,
            lokasi: 'Lab RPL', status_data: 'valid', perintah: ['reset_alarm']
        }, 'SIMULASI');
        return;
    }
    fetch(this.dataUrl, { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (d) { self._show(d, 'JSON'); })
        .catch(function (e) { self._show(null, e.message); });
};

P5Iot.prototype._show = function (d, sumber) {
    // Tolak data rusak atau nilai tidak wajar
    var ok = d && d.status_data === 'valid' && typeof d.suhu === 'number' && d.suhu > -20 && d.suhu < 80;
    var panas = ok && d.suhu > this.batasSuhu;
    var c = !ok ? [0.5, 0.5, 0.5] : panas ? [0.9, 0.2, 0.2] : [0.1, 0.7, 0.3];
    this._mat.diffuse = new pc.Color(c[0], c[1], c[2]);
    this._mat.emissive = new pc.Color(c[0] * 0.5, c[1] * 0.5, c[2] * 0.5);
    this._mat.update();
    this._text.textContent = !ok
        ? 'IoT: data tidak valid (' + sumber + ')'
        : 'IoT ' + d.id_alat + ' (' + sumber + '), ' + d.lokasi + ': ' + d.suhu.toFixed(1) + ' ' +
          d.satuan_suhu + ', ' + d.kelembapan + '%. ' + (panas ? 'PANAS' : 'Aman') +
          ', ' + new Date(d.waktu).toLocaleTimeString('id-ID');
};

P5Iot.prototype.update = function (dt) {
    this._timer += dt;
    if (this._timer >= 2) { this._timer = 0; this._read(); }
    var p1 = this.entity.script.p1ArPlacement;
    var cube = p1 && p1.targetCube;
    if (!cube) return;
    this._lamp.enabled = cube.enabled;
    var q = cube.getPosition();
    this._lamp.setPosition(q.x - 0.24, q.y, q.z);
};
