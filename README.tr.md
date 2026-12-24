# ChapterHop

**Claude Code sohbetin uzadı. Tek komut yaz, yeni bir sohbette kaldığın yerden devam et.**

[English](README.md)

![Uzun bir sohbette /chapterhop yazılınca yeni sohbet açılıyor ve işin nerede kaldığını söylüyor](assets/demo.gif)

*Bir geçişin canlandırması.*

Uzun sohbet her istekte baştan okunur: yavaşlar, limitini hızlı bitirir, unutmaya başlar. Yeni sohbet bunu çözer ama her şeyi yeniden anlatman gerekir.

`/chapterhop` önemli olan her şeyi tek dosyaya yazar, aynı klasörde yeni sohbet açar ve seni oraya geçirir. Yeni sohbet dosyayı okur, nerede kaldığınızı söyler ve devam etmek için onayını bekler.

## Kurulum

```
claude plugin install chapterhop --marketplace eylmz864000/chapterhop
```

Claude Code sürümün `--marketplace`'i tanımıyorsa:

```
claude plugin marketplace add eylmz864000/chapterhop
claude plugin install chapterhop@chapterhop
```

Sonra yeni bir sohbet aç. Node.js 18 ya da üstü gerekir.

## Kullanım

| Yaz | Ne olur |
|---|---|
| `/chapterhop` | Handoff'u yazar, yeni sohbeti açar, seni oraya geçirir |
| `/chapterhop testleri düzelt` | Aynısı; ilk sıradaki iş "testleri düzelt" olur |
| `/chapterhop resume` | Kendi açtığın sohbette handoff'tan devam eder |
| `/chapterhop settings` | Ayarları gösterir ya da değiştirir |

Komut listesinde `/chapterhop:chapterhop` diye görünebilir; aynı komuttur.

Yeni sohbet yalnız Claude masaüstü uygulamasında (Code sekmesi) kendiliğinden açılır. Terminalde dosya yazılır; yeni sohbeti sen açıp `/chapterhop resume` yazarsın.

## Ayarlar: ek her şey kapalı gelir

Varsayılan hâliyle yalnız `.handoff/` klasörüne yazar ve bu klasörü `.git/info/exclude` ile commit'lerinin dışında tutar. Bu liste yalnız senin bilgisayarında durur.

| Ayar | Varsayılan | Açılınca |
|---|---|---|
| `commit` | kapalı | `.handoff/` her geçişte commit edilir. Dosyalarda bilgisayarındaki yollar yazar; açık depoda dikkat et |
| `claudeMd` | kapalı | Projenin `CLAUDE.md` dosyasına, kalıcı kaynakları not etmesini söyleyen tek satır ekler |
| `archive` | kapalı | Yalnız masaüstü. En yeni sohbetler kalır; eskiler yedeklenir, yedek kontrol edilir, sonra arşivlenir. Hiçbir şey silinmez |
| `keep` | 5 | `archive` açıkken kaç sohbet kalacağı |

Açmak için örneğin `/chapterhop settings arşivi aç, 8 sohbet kalsın` yaz. Yedekler ev klasöründeki `ChapterHop-Backups` içindedir; sohbetlerin tamamını içerir, özel tut.

## Bilmen gerekenler

- Script internete bağlanmaz.
- Windows'ta denendi. Mac'teki masaüstü uygulamasında denenmedi.
- Telefondan Remote Control ile bağlıyken uygulama yeni sohbet açmayı reddedebilir; ChapterHop ne yapacağını söyler.
- İlk handoff'u bir kez okuyup yanlışı düzelt; onu Claude yazıyor.

## Lisans

[MIT](LICENSE) · Efe Yılmaz
