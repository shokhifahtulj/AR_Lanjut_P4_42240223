// P4 — Cloud JSON Sync, Latensi & Offline Fallback. Pasang pada Entity "VirtualCube".
var P4CloudSync = pc.createScript('p4CloudSync');

P4CloudSync.attributes.add('cloudEndpointUrl', {
    type: 'string',
    default: 'https://shokhifahtulj.github.io/AR_Lanjut_P4_42240223/cloud_status.json',
    title: 'Cloud JSON Endpoint',
    description: 'URL GitHub Raw / GitHub Pages atau Firebase RTDB (.json)'
});
P4CloudSync.attributes.add('pollInterval', {
    type: 'number',
    default: 3.0,
    title: 'Interval Sync (detik)'
});

P4CloudSync.prototype.initialize = function () {
    this._timer = 0;
    this._syncCount = 0;
    this._simulateOffline = false;
    this._lastPayload = null;

    // Material unik agar warna kubus mudah diubah dari Cloud
    var comp = this.entity.render || this.entity.model;
    if (comp && comp.meshInstances && comp.meshInstances.length > 0) {
        this._cubeMat = comp.meshInstances[0].material.clone();
        comp.meshInstances[0].material = this._cubeMat;
    }
    this._createCloudHud();
    this.syncNow();
};

P4CloudSync.prototype._createCloudHud = function () {
    var self = this;
    var btnStyle = 'padding:5px 9px;border:0;border-radius:6px;color:#fff;font-size:11px;cursor:pointer;';
    var box = document.createElement('div');
    box.id = 'p4-cloud-hud';
    box.style.cssText =
        'position:fixed;bottom:62px;left:10px;z-index:9998;max-width:340px;' +
        'background:rgba(15,23,42,0.88);color:#f8fafc;padding:10px 12px;border-radius:10px;' +
        'border:1px solid rgba(34,197,94,0.45);font-family:system-ui,sans-serif;' +
        'font-size:12px;line-height:1.45;';
    box.innerHTML =
        '<strong style="color:#4ade80">CLOUD-AR SYNC (P4 • PlayCanvas)</strong><br>' +
        'Jaringan: <span id="p4-net">CONNECTING...</span> | Latensi: <b id="p4-ms">- ms</b><br>' +
        'Alarm: <b id="p4-alarm">-</b> | Sync: <span id="p4-cnt">0</span><br>' +
        'Pesan: <span id="p4-msg">Memuat payload cloud...</span>' +
        '<div style="margin-top:6px;display:flex;gap:6px;">' +
        '<button id="p4-btn-sync" style="' + btnStyle + 'background:#0284c7;">Sync</button>' +
        '<button id="p4-btn-off" style="' + btnStyle + 'background:#475569;">Simulasi Offline: OFF</button>' +
        '</div>';
    document.body.appendChild(box);

    document.getElementById('p4-btn-sync').addEventListener('click', function () { self.syncNow(); });
    document.getElementById('p4-btn-off').addEventListener('click', function () {
        self._simulateOffline = !self._simulateOffline;
        this.textContent = 'Simulasi Offline: ' + (self._simulateOffline ? 'ON' : 'OFF');
        self.syncNow();
    });
};

P4CloudSync.prototype.update = function (dt) {
    this._timer += dt;
    if (this._timer >= this.pollInterval) {
        this._timer = 0;
        this.syncNow();
    }
};

P4CloudSync.prototype.syncNow = function () {
    var self = this;
    var start = performance.now();
    if (this._simulateOffline) {
        this._applyFallback('Simulasi jaringan terputus', 0);
        return;
    }
    var sep = this.cloudEndpointUrl.indexOf('?') !== -1 ? '&' : '?';
    fetch(this.cloudEndpointUrl + sep + 't=' + Date.now(), { cache: 'no-store' })
        .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
        })
        .then(function (data) {
            if (self._simulateOffline) return; // respons lama yang terlambat
            var ms = Math.round(performance.now() - start);
            self._lastPayload = data;
            try { localStorage.setItem('pc_p4_cloud_cache', JSON.stringify(data)); } catch (e) {}
            self._syncCount++;
            document.getElementById('p4-net').textContent = 'ONLINE';
            document.getElementById('p4-net').style.color = '#4ade80';
            document.getElementById('p4-ms').textContent = ms + ' ms';
            document.getElementById('p4-cnt').textContent = String(self._syncCount);
            self._applyVisual(data, false);
        })
        .catch(function (err) {
            self._applyFallback(err.message, Math.round(performance.now() - start));
        });
};

P4CloudSync.prototype._applyFallback = function (errMsg, ms) {
    document.getElementById('p4-net').textContent = 'OFFLINE FALLBACK';
    document.getElementById('p4-net').style.color = '#fbbf24';
    document.getElementById('p4-ms').textContent = ms + ' ms';

    var cached = this._lastPayload;
    if (!cached) {
        try { cached = JSON.parse(localStorage.getItem('pc_p4_cloud_cache') || 'null'); } catch (e) {}
    }
    if (cached) {
        this._applyVisual(cached, true);
    } else {
        document.getElementById('p4-msg').textContent = 'Offline & cache kosong (' + errMsg + ')';
    }
};

P4CloudSync.prototype._applyVisual = function (data, isCached) {
    var status = (data.status_alarm || 'AMAN').toUpperCase();
    var color = new pc.Color(0.09, 0.64, 0.29); // AMAN: hijau
    var badgeHex = '#4ade80';
    if (status === 'DARURAT') {
        color = new pc.Color(0.86, 0.15, 0.15);
        badgeHex = '#f87171';
    } else if (status === 'SIAGA') {
        color = new pc.Color(0.92, 0.70, 0.03);
        badgeHex = '#facc15';
    }
    if (this._cubeMat) {
        this._cubeMat.diffuse = color;
        this._cubeMat.update();
    }
    var s = Number(data.model_scale) || 0.2;
    this.entity.setLocalScale(s, s, s);

    var alarmEl = document.getElementById('p4-alarm');
    alarmEl.textContent = status + (isCached ? ' (CACHE)' : '');
    alarmEl.style.color = badgeHex;
    document.getElementById('p4-msg').textContent = (data.pesan || '-') + ' | ' + (data.mahasiswa_nim || '');
};
