# Senaryo

**Ses:** ikinci tekil şahıs, şimdiki zaman, kuru mizah. Anlatıcı şaşırmaz, olayı söyler geçer. Kısa cümle, bol nokta. Kahraman konuşmaz; yan karakter en fazla bir iki replik söyler.

**Süre:** 45–60 sn için 95–120 kelime, 9–11 satır. Hız yaklaşık 130–135 kelime/dk; satır araları 0,3–0,6 sn.

## Yapı
1. **Durumun ortası (0–4 sn).** "On bir bin metre derindesin. Ve cam, çatladı."
2. **Geri adım.** Nasıl buraya gelindi ya da ölçek: tek somut sayı.
3. **Kural.** Bu yerde neyin seni öldüreceği, bedende hissedilen bir benzetmeyle: "tırnağının üstüne bir ton."
4. **Beklenmeyen misafir.** Kapı çalar, biri cama vurur, duvar titrer.
5. **Açıklama.** Gerçek bilgi burada, görüntüyle kanıtlanarak.
6. **Dönüş.** Korkulan şey zararsız ya da dokunaklı çıkar.
7. **Son cümle.** 3–7 kelime: ilk satırı ters çeviren şaka ya da soru.

## Kurallar
- Her satırda **çizilebilir** bir fiil ya da nesne olsun. Çizilemeyen cümleyi at.
- Filmde en fazla 5 sayı. Sayıyı yazıyla yaz ("otuz üç kilometre"), ekranda rakamla göster.
- Virgül, sesin duracağı yerdir: "Güneş, bin metrede senden vazgeçti."
- Sayı, tarih ve özel adları iki kaynaktan doğrula. Tartışmalıysa "bugünkü tahmine göre" de ya da çıkar.
- "Hoş geldiniz", "bu videoda", "abone ol" yok.

## Biçim
```json
{ "baslik": "…", "dil": "tr", "model": "eleven_v4",
  "sesler": { "anlatici": { "id": "SES_ID", "ad": "…" }, "cocuk": { "id": "SES_ID" } },
  "satirlar": [ { "id": "1", "metin": "…" }, { "id": "3", "kim": "cocuk", "metin": "…" } ] }
```
Satır kimlikleri `sahne.js` ve `miks.json` içinde çapa olur: `"3:sesin-.1"` = 3. satırdaki "sesin" kelimesinden 0,1 sn önce. Metni değiştirirsen çapaları da gözden geçir.
