import {useEffect, useRef, useState} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import {Check, Copy, Download} from 'lucide-react';

export function ShareQrCard() {
  const [shareUrl, setShareUrl] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.href.split('#')[0] : '',
  );
  const [copied, setCopied] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/share-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {shareUrl?: string} | null) => {
        if (active && data?.shareUrl) {
          setShareUrl(data.shareUrl);
        }
      })
      .catch(() => {
        // Keep current window URL fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopyUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadQr = () => {
    const svg = qrContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgSource = serializer.serializeToString(svg);
    const blob = new Blob([svgSource], {type: 'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Zeynep_Aytekin_CV_QR.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="border border-[#E2DBD0] bg-[#FAF7F2] p-6 sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 space-y-3">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#6B1D2F]">
            Shareable Profile &amp; QR Code
          </p>
          <h3 className="font-serif text-2xl font-medium text-[#1A1615]">
            Scan or Share Directly
          </h3>
          <p className="text-sm leading-relaxed text-[#5C534E]">
            Use this link or QR code on printed résumés, portfolios, or email signatures for immediate mobile and desktop access.
          </p>
          <p className="break-all font-mono text-xs text-[#5C534E]">
            {shareUrl}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="inline-flex min-h-[42px] items-center gap-2 border border-[#1A1615] px-4 py-2 text-xs font-medium tracking-wider uppercase text-[#1A1615] transition-colors hover:bg-[#1A1615] hover:text-[#FAF7F2] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy URL</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex min-h-[42px] items-center gap-2 border border-[#E2DBD0] px-4 py-2 text-xs font-medium tracking-wider uppercase text-[#5C534E] transition-colors hover:border-[#6B1D2F] hover:text-[#6B1D2F] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save QR</span>
            </button>
          </div>
        </div>

        <div
          ref={qrContainerRef}
          className="flex shrink-0 items-center justify-center self-start border border-[#E2DBD0] bg-[#FAF7F2] p-4 sm:self-center"
        >
          <QRCodeSVG
            value={shareUrl || 'https://zeynepaytekin.cv'}
            size={132}
            bgColor="#FAF7F2"
            fgColor="#6B1D2F"
            level="M"
          />
        </div>
      </div>
    </div>
  );
}
