import { Printer, FileDown, X } from 'lucide-react';
import emblemImg from '@/assets/images/bordro_logo.png';
import { AY_ADLARI, f2, type BordroInput, type BordroSonuc } from '@/lib/bordro';

interface BordroSlipModalProps {
  open: boolean;
  onClose: () => void;
  input: BordroInput;
  sonuc: BordroSonuc;
  yil: number;
}

export function BordroSlipModal({ open, onClose, input, sonuc, yil }: BordroSlipModalProps) {
  if (!open) return null;

  const ayAd = AY_ADLARI[input.ay] || String(input.ay);

  const handlePrint = () => {
    window.print();
  };

  const handlePdfSave = () => {
    const prevTitle = document.title;
    document.title = `BordroApp_${ayAd}_${yil}`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 600);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bordroSlipTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}>
      <div className="modal-card modal-card-slip">
        <div
          className="modal-header"
          style={{ paddingBottom: 6, marginBottom: 6, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img
              src={emblemImg}
              alt="BordroApp"
              style={{ width: 26, height: 26, borderRadius: 7, objectFit: 'cover' }}
            />
            <h3 id="bordroSlipTitle" className="modal-title" style={{ fontSize: 13.5 }}>
              Bordro Pusulası — {ayAd} {yil}
            </h3>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={14} />
            <span>Kapat</span>
          </button>
        </div>

        <div className="bordro-paper printable-bordro">
          <table className="bordro-sheet">
            <tbody>
              <tr>
                <td className="b-lbl">Dönem</td>
                <td className="b-val-c">
                  {ayAd} {yil}
                </td>
                <td className="b-lbl">Vergi Dilimi</td>
                <td className="b-val-c">%{Math.round(input.vergiOrani * 100)}</td>
                <td className="b-lbl">Saat Ücreti</td>
                <td className="b-val">{f2(input.saatUcreti)}</td>
                <td className="b-lbl">Çalışma Saati</td>
                <td className="b-val">{f2(input.calismaGunSaati)}</td>
              </tr>

              <tr>
                <td colSpan={8} className="b-sec-hdr">
                  KAZANÇLAR
                </td>
              </tr>
              <tr>
                <td colSpan={3} className="b-sub-hdr">
                  GELİR TANIMI
                </td>
                <td colSpan={2} className="b-sub-hdr">
                  SAAT / GÜN
                </td>
                <td className="b-sub-hdr">NET TUTAR</td>
                <td colSpan={2} className="b-sub-hdr">
                  BRÜT TUTAR
                </td>
              </tr>
              <tr>
                <td colSpan={3}>Normal Çalışma</td>
                <td colSpan={2} className="b-val-c">
                  {f2(input.calismaGunSaati)}
                </td>
                <td className="b-val">-</td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.normalBrut)}
                </td>
              </tr>
              <tr>
                <td colSpan={3}>Gece Zammı</td>
                <td colSpan={2} className="b-val-c">
                  {f2(input.geceZammi)}
                </td>
                <td className="b-val">-</td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.geceBrut)}
                </td>
              </tr>
              <tr>
                <td colSpan={3}>Fazla Mesai</td>
                <td colSpan={2} className="b-val-c">
                  {f2(input.fm100)}
                </td>
                <td className="b-val">-</td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.fmBrut)}
                </td>
              </tr>
              <tr>
                <td colSpan={3}>Ulusal Bayram</td>
                <td colSpan={2} className="b-val-c">
                  {f2(input.ulusal100)}
                </td>
                <td className="b-val">-</td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.ulusalBrut)}
                </td>
              </tr>
              <tr>
                <td colSpan={3}>Dini Bayram</td>
                <td colSpan={2} className="b-val-c">
                  {f2(input.dini150)}
                </td>
                <td className="b-val">-</td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.diniBrut)}
                </td>
              </tr>
              <tr>
                <td colSpan={3}>Resmi Tatil FM</td>
                <td colSpan={2} className="b-val-c">
                  {f2(input.resmi200)}
                </td>
                <td className="b-val">-</td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.resmiBrut)}
                </td>
              </tr>
              <tr>
                <td colSpan={3}>Yol Ücreti</td>
                <td colSpan={2} className="b-val-c">
                  -
                </td>
                <td className="b-val">-</td>
                <td colSpan={2} className="b-val">
                  {f2(input.yolUcreti)}
                </td>
              </tr>
              <tr>
                <td colSpan={3}>İkramiye (30 Günlük)</td>
                <td colSpan={2} className="b-val-c">
                  -
                </td>
                <td className="b-val">{f2(sonuc.ikramiyeNet)}</td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.ikrBrut)}
                </td>
              </tr>
              <tr className="b-tot-row">
                <td colSpan={5}>TOPLAM KAZANÇ</td>
                <td className="b-val">{f2(sonuc.ikramiyeNet)}</td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.brut)}
                </td>
              </tr>

              <tr>
                <td colSpan={8} className="b-sec-hdr">
                  ÖZEL KESİNTİLER
                </td>
              </tr>
              <tr>
                <td colSpan={4} className="b-sub-hdr">
                  KESİNTİ TANIMI
                </td>
                <td colSpan={4} className="b-sub-hdr">
                  TUTAR
                </td>
              </tr>
              <tr>
                <td colSpan={4}>Sendika Kesintisi</td>
                <td colSpan={4} className="b-val">
                  {f2(sonuc.sendika)}
                </td>
              </tr>
              <tr>
                <td colSpan={4}>Vakıf Kesintisi</td>
                <td colSpan={4} className="b-val">
                  {f2(sonuc.vakifNet)}
                </td>
              </tr>
              <tr>
                <td colSpan={4}>Net BES Kesintisi</td>
                <td colSpan={4} className="b-val">
                  {f2(input.besKesintisi)}
                </td>
              </tr>
              <tr className="b-tot-row">
                <td colSpan={4}>ÖZEL KESİNTİ TOPLAMI</td>
                <td colSpan={4} className="b-val">
                  {f2(sonuc.ozelKesintiToplam)}
                </td>
              </tr>

              <tr>
                <td colSpan={8} className="b-sec-hdr">
                  YASAL KESİNTİLER
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="b-lbl">
                  Sigorta Matrahı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.brut)}
                </td>
                <td colSpan={2} className="b-lbl">
                  Sigorta Şahıs Tutarı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.sgk)}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="b-lbl">
                  Gelir Vergisi Matrahı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.matrah)}
                </td>
                <td colSpan={2} className="b-lbl">
                  İşsizlik Şahıs Tutarı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.issizlik)}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="b-lbl">
                  Damga Vergisi Matrahı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.brut)}
                </td>
                <td colSpan={2} className="b-lbl">
                  Gelir Vergisi Tutarı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.gv)}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="b-lbl">
                  GVİ / DVİ İstisna
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.vergiIstisnasi)}
                </td>
                <td colSpan={2} className="b-lbl">
                  Damga Vergisi
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.dv)}
                </td>
              </tr>
              <tr className="b-tot-row">
                <td colSpan={6}>YASAL KESİNTİLER TOPLAMI</td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.yasalKesintiToplam)}
                </td>
              </tr>

              <tr>
                <td colSpan={8} className="b-sec-hdr">
                  ÖDEME VE KESİNTİ TOPLAMLARI
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="b-lbl">
                  Brüt Kazanç Toplamı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.brut)}
                </td>
                <td colSpan={2} className="b-lbl">
                  Yasal Kesintiler Toplamı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.yasalKesintiToplam)}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="b-lbl">
                  Özel Kesintiler Toplamı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.ozelKesintiToplam)}
                </td>
                <td colSpan={4} rowSpan={2} className="b-net-box">
                  NET ÖDENEN MAAŞ
                  <br />
                  <span style={{ fontSize: 14 }}>{f2(sonuc.net)} TL</span>
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="b-lbl">
                  Kesintiler Toplamı
                </td>
                <td colSpan={2} className="b-val">
                  {f2(sonuc.yasalKesintiToplam + sonuc.ozelKesintiToplam)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          className="modal-footer"
          style={{ paddingTop: 6, marginTop: 6, flexShrink: 0, gap: 6 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Kapat
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handlePdfSave}>
            <FileDown size={13} />
            <span>PDF</span>
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handlePrint}>
            <Printer size={13} />
            <span>Yazdır</span>
          </button>
        </div>
      </div>
    </div>
  );
}
