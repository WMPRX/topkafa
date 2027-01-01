# Kamera ve plan kitaplığı

Birim metre; x sağ, y yukarı, z izleyiciye doğru. Kahramanlar saçsız 1,54 m, kafa merkezi y≈1,36, omuz 1,05, bel 0,8; yetişkin yan kadronun başı 15–20 cm daha yukarıdadır (`karakter.md` tablosu). `r` = eğiklik (derece). `p` planın 0→1 ilerleyişi. Kamera **hep hafifçe yaşar**: plan boyunca 5–15 cm yaklaşma ya da kayma.

| Plan | `S.kam` | Not |
|---|---|---|
| Uçsuz genel (EWS) | `g:[-9+p*2,1.4,13], h:[0,3,-6], fov:58, r:3` | insan karenin %5–10'u; ölçek hissi |
| Alçak genel (WS) | `g:[.7,.42,3.6-p*.5], h:[-.1,1.5,-3], fov:60, r:-4` | ufuk alçak, mekân yükselir |
| Bel (MS) | `g:[.4,1.1,2.2-p*.15], h:[.1,1.1,0], fov:52, r:3` | iki kişi yan yana |
| Göğüs (MCU) | `g:[.42,1.22,1.55-p*.16], h:[.12,1.18,0], fov:48, r:3` | ifadesiz bakışlar |
| Yüz (CU) | `g:[-.12,1.24,1.15-p*.08], h:[0,1.33,0], fov:46, r:-4` | yarı ışık |
| Alttan yüz | `g:[.3,.82,.92], h:[0,1.3,-.2], fov:56, r:-6` | çöküş, hayret |
| El/nesne (ECU) | nesneye 25–60 cm, `fov:38–44, r:±8` | ön plan bulanık |
| Omuz üstü (OTS) | `g:[-.5,1.45,1.6], h:[.4,1.4,-3], fov:50` | kocaman ense karenin %30–40'ı |
| Tepeden | `g:[0,5.4-p*.9,.02], h:[0,0,0], fov:48` | sayı ve düzen gösterir |
| Kuyudan yukarı | `g:[.6,.4,.85], h:[0,6,-.2], fov:62, r:-9+p*5` | halat, kule, gök |
| Profil | kamera x ekseninde, özne z'ye bakar | burun buruna, el uzatma |
| Yan takip | kamera ve özne aynı hızda, `FX.yatayHiz` | koşu, sörf |
| Önden koşu | `g.z = özne.z+1.75`, `FX.hizCizgi` | `S.net` yakın |
| Öznel (POV) | göz hizası, iki el kadraj altından girer, 8 mm titreme | avuçta nesne |
| Kesit | duvarsız dekor, yandan, `fov:46` | teknik açıklama |
| Grafik ek | `duz(c,u,t,p,L)` | darbe karesi, çizgi şema, siluet |

## Dizim örneği (bir satır, 3 plan)
"Kolundan tutuyorsun. Ekmekler kalıyor." → ECU el kavrar (0,9 sn, ilk 0,17 sn'de temas, 0,1 sn hız çizgisi) → alçak yan takip, iki kişi koşar (1,3 sn) → boş oda, tavan iner (1,4 sn).

## Odak
`S.net([x,y,z], uzak, yakın)` odak uzaklığını verir. O uzaklığa yakın bir yüz varsa odak **göze kilitlenir**, `S.net` verilmezse karedeki en belirgin yüz seçilir. Bulanıklık gerçek mercekten hesaplanır: yaklaştıkça ve `fov` daraldıkça artar.
- Özne nesneyse (ECU) ve arkada yüz varsa: `S.mercek({ goz: 0 })`.
- Nesnenin önü arkası bulanıklaşıyorsa diyaframı kıs: `S.mercek({ f: 3.2 })`. Varsayılan 1.2.
- Her yer net olsun (şema, uzay): `S.mercek({ kapali: 1 })`.

## Sarsıntı
Yalnız darbede: `const [sx,sy] = sarsinti(u, vurusAni, 60, .6)` ve `sars:[sx*.001, sy*.001]`. 0,3 sn'de söner. Sürekli titreme yalnız korku ya da motor içindir (3–6 mm).
