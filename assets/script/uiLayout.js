// Tata letak HUD & tombol (HP dan laptop). Pasang pada Entity "Camera".
var UiLayout = pc.createScript('uiLayout');

UiLayout.prototype.initialize = function () {
    this._siap = false;
};

// Dijalankan pada frame pertama, setelah semua panel dan tombol dibuat
UiLayout.prototype.update = function () {
    if (this._siap) return;
    this._siap = true;

    var css = document.createElement('style');
    css.textContent =
        '#ui-root{position:fixed;inset:0;z-index:9998;display:flex;flex-direction:column;justify-content:space-between;' +
        'gap:8px;box-sizing:border-box;pointer-events:none;' +
        'padding:max(8px,env(safe-area-inset-top)) 8px max(8px,env(safe-area-inset-bottom));}' +
        '.ui-col{display:flex;flex-direction:column;gap:6px;align-items:flex-start;width:360px;max-width:100%;min-height:0;}' +
        '#ui-top{flex:0 1 auto;overflow:hidden;}' +
        '#ui-bottom{flex:0 0 auto;}' +
        '#ui-root #p2-pipeline-hud,#ui-root #p4-cloud-hud,#ui-root #p5-iot,#ui-root .ui-info{' +
        'position:static!important;margin:0!important;max-width:100%!important;box-sizing:border-box;}' +
        '#ui-root #p4-cloud-hud,#ui-root #p5-iot,#ui-root .ui-info,#ui-bar button{pointer-events:auto;}' +
        '#ui-bar{display:flex;flex-wrap:wrap;gap:6px;width:100%;}' +
        '#ui-bar > div{display:contents!important;}' +
        '#ui-bar button{position:static!important;margin:0!important;flex:1 1 auto;min-height:36px;' +
        'padding:7px 10px!important;border-radius:8px!important;font:600 12px system-ui,sans-serif!important;}' +
        '#ui-root.ui-tutup #p2-pipeline-hud,#ui-root.ui-tutup #p4-cloud-hud,#ui-root.ui-tutup #p5-iot{display:none!important;}' +
        // HP tegak: huruf dan jarak diperkecil
        '@media (max-width:600px){' +
        '#ui-root #p2-pipeline-hud,#ui-root #p4-cloud-hud,#ui-root #p5-iot{font-size:10px!important;line-height:1.35!important;padding:6px 8px!important;}' +
        '#ui-root #p5-iot button,#ui-root #p4-cloud-hud button{font-size:10px!important;padding:4px 7px!important;}' +
        '#ui-bar button{font-size:11px!important;}}' +
        // HP mendatar: panel di kiri, tombol di kanan
        '@media (max-height:500px){' +
        '#ui-root{flex-direction:row;}' +
        '.ui-col{width:48%;max-width:360px;}' +
        '#ui-top{height:100%;overflow-y:auto;pointer-events:auto;}' +
        '#ui-bottom{justify-content:flex-end;max-height:100%;overflow-y:auto;pointer-events:auto;}' +
        '#ui-root #p2-pipeline-hud,#ui-root #p4-cloud-hud,#ui-root #p5-iot{font-size:10px!important;padding:5px 8px!important;}}';
    document.head.appendChild(css);

    var buat = function (id, cls, induk) {
        var el = document.createElement('div');
        el.id = id;
        el.className = cls;
        induk.appendChild(el);
        return el;
    };
    var root = buat('ui-root', '', document.body);
    var atas = buat('ui-top', 'ui-col', root);
    var bawah = buat('ui-bottom', 'ui-col', root);
    var pindah = function (el, tujuan) { if (el) tujuan.appendChild(el); };
    var tombol = Array.prototype.slice.call(document.querySelectorAll('body > button'));
    var cari = function (awal) {
        return tombol.filter(function (b) { return b.textContent.indexOf(awal) === 0; })[0];
    };
    var orbit = Array.prototype.slice.call(document.querySelectorAll('body > div > button'))
        .filter(function (b) { return b.textContent === 'Orbit 3D'; })[0];
    var barOrbit = orbit && orbit.parentNode;
    var info = Array.prototype.slice.call(document.querySelectorAll('body > div'))
        .filter(function (d) { return d.textContent.indexOf('Info: Posisi') === 0; })[0];

    pindah(document.getElementById('p2-pipeline-hud'), atas);
    pindah(document.getElementById('p5-iot'), atas);
    pindah(document.getElementById('p4-cloud-hud'), bawah);
    if (info) { info.classList.add('ui-info'); pindah(info, bawah); }

    var bar = buat('ui-bar', '', bawah);
    pindah(barOrbit, bar);
    pindah(cari('Uji Cahaya'), bar);
    pindah(cari('P7 Terkunci') || cari('P7 Bebas'), bar);
    pindah(cari('P7 Reset'), bar);

    var hud = document.createElement('button');
    hud.textContent = 'Sembunyikan HUD';
    hud.style.cssText = 'border:0;background:#475569;color:#fff;';
    hud.addEventListener('click', function () {
        var tutup = root.classList.toggle('ui-tutup');
        hud.textContent = tutup ? 'Tampilkan HUD' : 'Sembunyikan HUD';
    });
    bar.appendChild(hud);
};
